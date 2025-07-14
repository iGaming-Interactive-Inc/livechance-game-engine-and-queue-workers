import models, { sequelize } from '../../db/models'
import '../../libs/setUpGraceFullShutDown'
import WorkerBase from '../../libs/workerBase'
import { crashGameQueue, JOB_CRASH_GAME_START_TIMER } from '../../queues/crashGame.queue'
import GetAllCrashGamePlacedBetsService from '../../services/game/crash/getAllCrashGamePlacedBets.service'
import StartCrashGameRoundService from '../../services/game/crash/startCrashGameRound.service'
import CrashGameEmitter from '../../socket-resources/emitters/crashGame.emitter'

class CrashGameStartRoundWorker extends WorkerBase {
  async run () {
    const sequelizeTransaction = await sequelize.transaction()
    try {
      const result = await StartCrashGameRoundService.run({}, { dbModels: models, sequelize, sequelizeTransaction })
      const bets = await GetAllCrashGamePlacedBetsService.run(result, { dbModels: models, sequelize })

      CrashGameEmitter.emitCrashGameRoundStarted(result)
      CrashGameEmitter.emitCrashGamePlacedBets(bets)

      await crashGameQueue.add(JOB_CRASH_GAME_START_TIMER, {
        roundId: result.roundId,
        id: result.id
      }, {
        priority: 1,
        jobId: `${JOB_CRASH_GAME_START_TIMER}: RoundId-${result.id}`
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
  const result = await CrashGameStartRoundWorker.run({ job })
  return result
}
