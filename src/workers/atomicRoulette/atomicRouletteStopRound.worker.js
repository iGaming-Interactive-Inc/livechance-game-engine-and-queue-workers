import models, { sequelize } from '../../db/models'
import { removeAllData } from '../../helpers/redis.helpers'
import { DEFAULT_GAME_ID } from '../../libs/constants'
import '../../libs/setUpGraceFullShutDown'
import WorkerBase from '../../libs/workerBase'
import { atomicRouletteQueue, JOB_ATOMIC_ROULETTE_GAME_START_ROUND } from '../../queues/atomicRoulette.queue'
import GetHostLiveStreamingStateService from '../../services/game/atomicRoulette/getHostLiveStreamingState.service'
import StopAtomicRouletteRoundService from '../../services/game/atomicRoulette/stopAtomicRouletteRound.service'
import AtomicRouletteEmitter from '../../socket-resources/emitters/atomicRoulette.emitter'
import { getDelayToNextInterval } from '../../utils/atomicRoulette.utils'

class AtomicRouletteStopRoundWorker extends WorkerBase {
  async run () {
    const sequelizeTransaction = await sequelize.transaction()
    const hostSequelizetransaction = await sequelize.transaction()
    try {
      const jobData = this.args.job.data
      const isCreatorMode = jobData?.isCreatorMode || false

      const result = await StopAtomicRouletteRoundService.run({ roundId: jobData.roundId, userId: jobData.userId, meetingId: jobData.meetingId }, { dbModels: models, sequelize, sequelizeTransaction })

      AtomicRouletteEmitter.emitAtomicRouletteRoundStopped({ result, meetingId: jobData.meetingId })

      const betCacheKey = `Bet-${DEFAULT_GAME_ID.ATOMIC_ROULETTE}-*`
      await removeAllData(betCacheKey)

      const hostDetails = await GetHostLiveStreamingStateService.run({ userId: jobData.userId, meetingId: jobData.meetingId }, { dbModels: models, sequelize })
      const activeGameId = hostDetails?.liveStreams?.[0]?.activeGameId
      if (hostDetails.isLiveStreamingActive && activeGameId) {
        // Stream is live AND a game is selected — continue the loop
        await atomicRouletteQueue.add(JOB_ATOMIC_ROULETTE_GAME_START_ROUND, { JOB_ATOMIC_ROULETTE_GAME_START_ROUND, userId: jobData.userId, meetingId: jobData.meetingId, isCreatorMode }, {
          priority: 1,
          delay: getDelayToNextInterval(),
          jobId: `${JOB_ATOMIC_ROULETTE_GAME_START_ROUND}: UserId-${jobData.userId}-MeetingId-${jobData.meetingId}-RoundId-${+jobData.id + 1}`
        })
      } else {
        await models.User.update({ betCount: 0 }, { where: { id: jobData.userId }, transaction: hostSequelizetransaction })
        await hostSequelizetransaction?.commit()
      }
    } catch (err) {
      if (!sequelizeTransaction.finished) {
        await sequelizeTransaction.rollback()
      }
      if (!hostSequelizetransaction.finished) {
        await hostSequelizetransaction.rollback()
      }
      console.error('Error in AtomicRouletteStopRoundWorker:', err)
      throw err
    } finally {
      if (!sequelizeTransaction.finished) {
        await sequelizeTransaction.commit()
      }
      if (!hostSequelizetransaction.finished) {
        await hostSequelizetransaction.commit()
      }
    }

    return true
  }
}

export default async (job) => {
  const result = await AtomicRouletteStopRoundWorker.run({ job })
  return result
}
