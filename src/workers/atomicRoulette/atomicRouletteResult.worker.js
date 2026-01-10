import Timer from 'easytimer.js'
import models, { sequelize } from '../../db/models'
import { ROULETTE_GAME_STATE } from '../../libs/constants'
import '../../libs/setUpGraceFullShutDown'
import WorkerBase from '../../libs/workerBase'
import { atomicRouletteQueue, JOB_ATOMIC_ROULETTE_STOP_ROUND } from '../../queues/atomicRoulette.queue'
import { atomicRouletteBetResolverQueue, JOB_ATOMIC_ROULETTE_RESOLVE_ALL_BETS } from '../../queues/atomicRouletteBetResolver.queue'
import GetAtomicRouletteRoundDetailByIdService from '../../services/game/atomicRoulette/getAtomicRouletteRoundDetailById.service'
import AtomicRouletteGenerateResultService from '../../services/game/atomicRoulette/atomicRouletteGenerateResult.service'
import AtomicRouletteEmitter from '../../socket-resources/emitters/atomicRoulette.emitter'
import config from '../../configs/app.config'

class AtomicRouletteResultWorker extends WorkerBase {
  async run () {
    const sequelizeTransaction = await sequelize.transaction()
    try {
      const jobData = this.args.job.data
      const isCreatorMode = jobData?.isCreatorMode || false
      const timerInstance = new Timer()

      // Fetch round details (READ operation - no lock needed)
      const result = await GetAtomicRouletteRoundDetailByIdService.run({
        roundState: ROULETTE_GAME_STATE.STARTED,
        userId: jobData.userId,
        roundId: jobData.roundId,
        meetingId: jobData.meetingId
      }, { dbModels: models, sequelize, sequelizeTransaction })

      // Create a promise that resolves when timer completes
      // This ensures we wait for the timer before committing transaction
      await new Promise((resolve, reject) => {
        // Start timer for waiting period (socket updates)
        timerInstance.start({
          startValues: [0, 5, 0, 0, 0],
          precision: 'seconds',
          countdown: true,
          callback: () => {
            // Emit timer updates to clients
            AtomicRouletteEmitter.emitAtomicRouletteWaitingTimer({
              betHold: true,
              runningStatus: true,
              ...timerInstance.getTotalTimeValues(),
              roundId: jobData.roundId,
              meetingId: jobData.meetingId
            })
          }
        })

        // Handle timer completion - ALL within same transaction
        timerInstance.addEventListener('stopped', async () => {
          try {
            const { AtomicRouletteBet: AtomicRouletteBetModel, AtomicRouletteRoundDetail: AtomicRouletteRoundDetailModel } = models

            console.log('Calculating winning number for Atomic Roulette Round ID:', jobData.roundId)

            // Fetch all bets for this round to collect client seeds
            // Using raw: true for performance (no Sequelize instances)
            let bets = []
            try {
              bets = await AtomicRouletteBetModel.findAll({
                where: { roundId: jobData.roundId },
                attributes: ['clientSeed'],
                raw: true,
                transaction: sequelizeTransaction // SAME transaction!
              })
            } catch (error) {
              console.error('Error fetching bets for AtomicRouletteResultWorker:', error)
            }

            console.log(`Found ${bets.length} bets for Round ID:`, jobData.roundId)

            // Collect unique client seeds (optimized)
            const clientSeeds = [...new Set(
              bets
                .map(bet => bet.clientSeed)
                .filter(seed => seed && seed.trim()) // Filter out null/undefined/empty
            )]

            // Use default seed if no client seeds provided
            if (clientSeeds.length === 0) {
              console.log('No client seeds found, using default seed')
              clientSeeds.push(config.get('atomic_roulette_game.default_client_seed'))
            }

            // Get the round to access server seed
            const round = await AtomicRouletteRoundDetailModel.findOne({
              where: { roundId: jobData.roundId },
              attributes: ['serverSeed', 'roundId'],
              raw: true,
              transaction: sequelizeTransaction // SAME transaction!
            })

            if (!round || !round.serverSeed) {
              throw new Error(`Round ${jobData.roundId} not found or missing server seed`)
            }

            // Generate winning number using provably fair algorithm
            const winningNumber = await AtomicRouletteGenerateResultService.run({
              serverSeed: round.serverSeed,
              clientSeeds,
              nonce: 0
            })

            console.log(`Generated winning number ${winningNumber} for Round ID:`, jobData.roundId)

            // Update round with winning number - CRITICAL UPDATE in same transaction
            await AtomicRouletteRoundDetailModel.update(
              { winningNumber },
              {
                where: { roundId: jobData.roundId },
                transaction: sequelizeTransaction // SAME transaction!
              }
            )

            // Update result object for emission
            const updatedResult = { ...result, winningNumber }

            // Emit results to clients (outside transaction - socket operations)
            AtomicRouletteEmitter.emitAtomicRouletteRoundResult({
              result: updatedResult,
              meetingId: jobData.meetingId
            })

            AtomicRouletteEmitter.emitAtomicRouletteWaitingTimer({
              betHold: true,
              runningStatus: false,
              seconds: 0,
              roundId: jobData.roundId,
              meetingId: jobData.meetingId
            })

            // Queue bet resolution job (outside transaction - queue operations)
            atomicRouletteBetResolverQueue.add(JOB_ATOMIC_ROULETTE_RESOLVE_ALL_BETS, {
              roundId: jobData.roundId,
              userId: jobData.userId,
              meetingId: jobData.meetingId,
              isCreatorMode
            }, {
              priority: 1,
              jobId: `${JOB_ATOMIC_ROULETTE_RESOLVE_ALL_BETS}: UserId-${jobData.userId}-MeetingId-${jobData.meetingId}-RoundId-${jobData.id}`
            })

            // Queue round stop job (outside transaction - queue operations)
            await atomicRouletteQueue.add(JOB_ATOMIC_ROULETTE_STOP_ROUND, {
              roundId: jobData.roundId,
              id: jobData.id,
              userId: jobData.userId,
              meetingId: jobData.meetingId,
              isCreatorMode
            }, {
              priority: 1,
              jobId: `${JOB_ATOMIC_ROULETTE_STOP_ROUND}: UserId-${jobData.userId}-MeetingId-${jobData.meetingId}-RoundId-${jobData.id}`
            })

            // Resolve the promise - timer completed successfully
            resolve()
          } catch (err) {
            console.error('Error in timer callback for AtomicRouletteResultWorker:', err)
            // Reject the promise - this will trigger rollback
            reject(err)
          }
        })
      })

      // If we reach here, timer completed successfully
      // Commit the transaction with all changes
      await sequelizeTransaction.commit()

    } catch (err) {
      console.error('Error in AtomicRouletteResultWorker:', err)
      if (!sequelizeTransaction.finished) {
        await sequelizeTransaction.rollback()
      }
      throw err
    }

    return true
  }
}

export default async (job) => {
  const result = await AtomicRouletteResultWorker.run({ job })
  return result
}
