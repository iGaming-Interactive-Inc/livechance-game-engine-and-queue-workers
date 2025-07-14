import '../../libs/setUpGraceFullShutDown'
import models, { sequelize } from '../../db/models'
import WorkerBase from '../../libs/workerBase'
import ExpireBonusService from '../../services/bonus/expireBonus.service'

class ExpireBonusWorker extends WorkerBase {
  async run () {
    await ExpireBonusService.run({}, { dbModels: models, sequelize })
    return { message: 'Bonus been expired' }
  }
}

export default async (job) => {
  const result = await ExpireBonusWorker.run({ job })
  return result
}
