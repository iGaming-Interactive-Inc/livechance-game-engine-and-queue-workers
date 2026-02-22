import models, { sequelize } from '../../db/models'
import '../../libs/setUpGraceFullShutDown'
import WorkerBase from '../../libs/workerBase'
import { atomicRouletteQueue, JOB_ATOMIC_ROULETTE_START_TIMER, JOB_ATOMIC_ROULETTE_STOP_ROUND } from '../../queues/atomicRoulette.queue'
import StartAtomicRouletteRoundService from '../../services/game/atomicRoulette/startAtomicRouletteRound.service'
import AtomicRouletteEmitter from '../../socket-resources/emitters/atomicRoulette.emitter'

class AtomicRouletteStartRoundWorker extends WorkerBase {
  async run () {
    const sequelizeTransaction = await sequelize.transaction()
    const hostSequelizetransaction = await sequelize.transaction()
    try {
      const { userId, meetingId, isCreatorMode = false } = this.args.job.data
      const result = await StartAtomicRouletteRoundService.run({ userId, meetingId }, { dbModels: models, sequelize, sequelizeTransaction })
      const host = await models.User.findOne({
        where: { id: userId },
        include: {
          model: models.LiveStreamMetadata,
          where: { isLiveStreamActive: true, meetingId },
          as: 'liveStreams'
        },
        transaction: hostSequelizetransaction
      })

      const liveStream = host?.liveStreams?.length ? host?.liveStreams[0] : null

      // Check if `createdAt` exceeds 1 hour
      if (liveStream?.defaultStreamUrl) {
        // const createdAt = serverDayjs(liveStream.createdAt)
        // const oneHourAgo = serverDayjs().subtract(100, 'hour') // Extended to 100 hours
        // if (createdAt.isBefore(oneHourAgo)) {
        //   await atomicRouletteQueue.add(JOB_ATOMIC_ROULETTE_STOP_ROUND, {
        //     roundId: result.roundId,
        //     id: result.id,
        //     userId,
        //     meetingId
        //   }, {
        //     priority: 1,
        //     jobId: `${JOB_ATOMIC_ROULETTE_STOP_ROUND}: UserId-${userId}-MeetingId-${meetingId}-RoundId-${result.id}`
        //   })

        //   host.betCount = 0
        //   host.isLiveStreamingActive = false
        //   liveStream.isLiveStreamActive = false

        //   await liveStream?.save({ transaction: hostSequelizetransaction })
        //   await host?.save({ transaction: hostSequelizetransaction })
        //   await hostSequelizetransaction?.commit()
        //   AtomicRouletteEmitter.emitAtomicRouletteStreamEnded({ meetingId, message: 'strem ended' })
        //   return
        // }
      }
      // Code to stop stream after 10 bets if not placing any bets
      // Disabled: breaks 24/7 streams (banana bot) that have no defaultStreamUrl
      // if (host?.betCount >= 10 && !liveStream?.defaultStreamUrl) {
      //   host.betCount = 0
      //   host.isLiveStreamingActive = false
      //   liveStream.isLiveStreamActive = false
      //   liveStream.updatedAt = new Date()
      //   liveStream.endTime = new Date()

      //   await liveStream?.save({ transaction: hostSequelizetransaction })
      //   await host?.save({ transaction: hostSequelizetransaction })
      //   await hostSequelizetransaction?.commit()

      //   await atomicRouletteQueue.add(JOB_ATOMIC_ROULETTE_STOP_ROUND, {
      //     roundId: result.roundId,
      //     id: result.id,
      //     userId,
      //     meetingId,
      //     isCreatorMode
      //   }, {
      //     priority: 1,
      //     jobId: `${JOB_ATOMIC_ROULETTE_STOP_ROUND}: UserId-${userId}-MeetingId-${meetingId}-RoundId-${result.id}`
      //   })
      //   AtomicRouletteEmitter.emitAtomicRouletteStreamEnded({ meetingId, message: 'stream ended' })
      //   return
      // }
      AtomicRouletteEmitter.emitAtomicRouletteRoundStarted({ result, meetingId })

      await atomicRouletteQueue.add(JOB_ATOMIC_ROULETTE_START_TIMER, {
        userId,
        meetingId,
        roundId: result.roundId,
        id: result.id,
        isCreatorMode
      }, {
        priority: 1,
        jobId: `${JOB_ATOMIC_ROULETTE_START_TIMER}: UserId-${userId}-MeetingId-${meetingId}-RoundId-${result.id}`
      })
    } catch (err) {
      if (!sequelizeTransaction.finished) {
        await sequelizeTransaction.rollback()
      }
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
  const result = await AtomicRouletteStartRoundWorker.run({ job })
  return result
}
