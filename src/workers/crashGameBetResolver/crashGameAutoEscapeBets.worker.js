import models, { sequelize } from '../../db/models'
import '../../libs/setUpGraceFullShutDown'
import WorkerBase from '../../libs/workerBase'
import AutoPlayerEscapeCrashGameService from '../../services/game/crash/autoPlayerEscapeCrashGame.service'
import GetAllCrashGamePlacedBetsService from '../../services/game/crash/getAllCrashGamePlacedBets.service'
import CrashGameEmitter from '../../socket-resources/emitters/crashGame.emitter'

class CrashGameAutoEscapeBetsWorker extends WorkerBase {
  async run () {
    const sequelizeTransaction = await sequelize.transaction()
    try {
      const result = await AutoPlayerEscapeCrashGameService.run(this.args.job.data, { dbModels: models, sequelize, sequelizeTransaction })

      // if (+result.escaped > 0) {
      const bets = await GetAllCrashGamePlacedBetsService.run(this.args.job.data, { dbModels: models, sequelize })
      CrashGameEmitter.emitCrashGamePlacedBets(bets)
      // }

      return result
    } catch (err) {
      if (!sequelizeTransaction.finished) {
        await sequelizeTransaction.rollback()
      }
      throw err
    }
  }
}

export default async (job) => {
  const result = await CrashGameAutoEscapeBetsWorker.run({ job })
  return result
}
