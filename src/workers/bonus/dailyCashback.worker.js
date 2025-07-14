import '../../libs/setUpGraceFullShutDown'
import models, { sequelize } from '../../db/models'
import WorkerBase from '../../libs/workerBase'
import DistributeDailyCashbackService from '../../services/bonus/distributeDailyCashback.service'

class DailyCashbackWorker extends WorkerBase {
  async run () {
    await DistributeDailyCashbackService.run({}, { dbModels: models, sequelize })
    return { message: 'Daily Cashback Distributed' }
  }
}

export default async (job) => {
  const result = await DailyCashbackWorker.run({ job })
  return result
}
