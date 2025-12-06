import Timer from 'easytimer.js'
import models, { sequelize } from '../../db/models'
import { ROULETTE_GAME_STATE } from '../../libs/constants'
import '../../libs/setUpGraceFullShutDown'
import WorkerBase from '../../libs/workerBase'
import { atomicRouletteQueue, JOB_ATOMIC_ROULETTE_STOP_ROUND } from '../../queues/atomicRoulette.queue'
import { atomicRouletteBetResolverQueue, JOB_ATOMIC_ROULETTE_RESOLVE_ALL_BETS } from '../../queues/atomicRouletteBetResolver.queue'
import GetAtomicRouletteRoundDetailByIdService from '../../services/game/atomicRoulette/getAtomicRouletteRoundDetailById.service'
import AtomicRouletteEmitter from '../../socket-resources/emitters/atomicRoulette.emitter'

class AtomicRouletteResultWorker extends WorkerBase {
  async run () {
    const sequelizeTransaction = await sequelize.transaction()
    try {
      const jobData = this.args.job.data
      const isCreatorMode = jobData?.isCreatorMode || false
      const timerInstance = new Timer()
      const result = await GetAtomicRouletteRoundDetailByIdService.run({ roundState: ROULETTE_GAME_STATE.STARTED, userId: jobData.userId, roundId: jobData.roundId, meetingId: jobData.meetingId }, { dbModels: models, sequelize, sequelizeTransaction })

      timerInstance.start({
        startValues: [0, 5, 0, 0, 0],
        precision: 'seconds',
        countdown: true,
        callback: () => {
          AtomicRouletteEmitter.emitAtomicRouletteWaitingTimer({ betHold: true, runningStatus: true, ...timerInstance.getTotalTimeValues(), roundId: jobData.roundId, meetingId: jobData.meetingId })
        }
      })

      timerInstance.addEventListener('stopped', async () => {
        AtomicRouletteEmitter.emitAtomicRouletteRoundResult({ result, meetingId: jobData.meetingId })
        AtomicRouletteEmitter.emitAtomicRouletteWaitingTimer({ betHold: true, runningStatus: false, seconds: 0, roundId: jobData.roundId, meetingId: jobData.meetingId })

        atomicRouletteBetResolverQueue.add(JOB_ATOMIC_ROULETTE_RESOLVE_ALL_BETS, {
          roundId: jobData.roundId,
          userId: jobData.userId,
          meetingId: jobData.meetingId,
          isCreatorMode
        }, {
          priority: 1,
          jobId: `${JOB_ATOMIC_ROULETTE_RESOLVE_ALL_BETS}: UserId-${jobData.userId}-MeetingId-${jobData.meetingId}-RoundId-${jobData.id}`
        })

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
      })
    } catch (err) {
      if (!sequelizeTransaction.finished) {
        await sequelizeTransaction.rollback()
      }
      console.log(err)
      throw err
    } finally {
      if (!sequelizeTransaction.finished) {
        await sequelizeTransaction.commit()
      }
    }

    return true
  }
}

export default async (job) => {
  const result = await AtomicRouletteResultWorker.run({ job })
  return result
}
