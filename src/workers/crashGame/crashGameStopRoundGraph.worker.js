import models, { sequelize } from '../../db/models'
import '../../libs/setUpGraceFullShutDown'
import WorkerBase from '../../libs/workerBase'
import { crashGameQueue, JOB_CRASH_GAME_STOP_ROUND } from '../../queues/crashGame.queue'
import { crashGameBetResolverQueue, JOB_CRASH_GAME_RESOLVE_ALL_BETS } from '../../queues/crashGameBetResolver.queue'
import StopCrashGameRoundGraphService from '../../services/game/crash/stopCrashGameRoundGraph.service'

class CrashGameStopRoundGraphWorker extends WorkerBase {
  async run () {
    const sequelizeTransaction = await sequelize.transaction()
    try {
      const jobData = this.args.job.data

      await StopCrashGameRoundGraphService.run({ roundId: jobData.roundId }, { dbModels: models, sequelize, sequelizeTransaction })

      crashGameBetResolverQueue.add(JOB_CRASH_GAME_RESOLVE_ALL_BETS, {
        roundId: jobData.roundId
      }, {
        priority: 1,
        jobId: `${JOB_CRASH_GAME_RESOLVE_ALL_BETS}: RoundId-${jobData.id}`
      })

      await crashGameQueue.add(JOB_CRASH_GAME_STOP_ROUND, {
        roundId: jobData.roundId,
        id: jobData.id
      }, {
        priority: 1,
        jobId: `${JOB_CRASH_GAME_STOP_ROUND}: RoundId-${jobData.id}`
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
  const result = await CrashGameStopRoundGraphWorker.run({ job })
  return result
}
