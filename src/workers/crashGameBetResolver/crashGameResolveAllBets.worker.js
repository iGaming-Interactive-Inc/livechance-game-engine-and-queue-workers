import models, { sequelize } from '../../db/models'
import '../../libs/setUpGraceFullShutDown'
import WorkerBase from '../../libs/workerBase'
import GetAllCrashGamePlacedBetsService from '../../services/game/crash/getAllCrashGamePlacedBets.service'
import ResolveAllCrashBetsService from '../../services/game/crash/resolveAllCrashBets.service'
import CrashGameEmitter from '../../socket-resources/emitters/crashGame.emitter'

class CrashGameResolveAllBetsWorker extends WorkerBase {
  async run () {
    const sequelizeTransaction = await sequelize.transaction()
    try {
      const result = await ResolveAllCrashBetsService.run(this.args.job.data, { dbModels: models, sequelize, sequelizeTransaction })

      const bets = await GetAllCrashGamePlacedBetsService.run(this.args.job.data, { dbModels: models, sequelize })
      CrashGameEmitter.emitCrashGamePlacedBets(bets)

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
  const result = await CrashGameResolveAllBetsWorker.run({ job })
  return result
}
