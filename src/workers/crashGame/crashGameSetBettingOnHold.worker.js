import models, { sequelize } from '../../db/models'
import '../../libs/setUpGraceFullShutDown'
import WorkerBase from '../../libs/workerBase'
import { crashGameQueue, JOB_CRASH_GAME_START_GRAPH_TIMER } from '../../queues/crashGame.queue'
import GetAllCrashGamePlacedBetsService from '../../services/game/crash/getAllCrashGamePlacedBets.service'
import SetCrashGameRoundBettingOnHoldService from '../../services/game/crash/setCrashGameRoundBettingOnHold.service'
import CrashGameEmitter from '../../socket-resources/emitters/crashGame.emitter'

class CrashGameSetBettingOnHoldWorker extends WorkerBase {
  async run () {
    const sequelizeTransaction = await sequelize.transaction()
    try {
      const jobData = this.args.job.data

      const result = await SetCrashGameRoundBettingOnHoldService.run({ roundId: jobData.roundId }, { dbModels: models, sequelize, sequelizeTransaction })

      const bets = await GetAllCrashGamePlacedBetsService.run({ roundId: jobData.roundId }, { dbModels: models, sequelize })

      CrashGameEmitter.emitCrashGameRoundBettingOnHold(result)
      CrashGameEmitter.emitCrashGamePlacedBets(bets)

      await crashGameQueue.add(JOB_CRASH_GAME_START_GRAPH_TIMER, {
        roundId: result.roundId,
        id: result.id
      }, {
        priority: 1,
        jobId: `${JOB_CRASH_GAME_START_GRAPH_TIMER}: RoundId-${jobData.id}`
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
  const result = await CrashGameSetBettingOnHoldWorker.run({ job })
  return result
}
