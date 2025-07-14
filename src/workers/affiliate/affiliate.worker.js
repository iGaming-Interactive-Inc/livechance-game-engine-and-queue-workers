import '../../libs/setUpGraceFullShutDown'
import models, { sequelize } from '../../db/models'
import WorkerBase from '../../libs/workerBase'
import DistributeAffiliateCommisionService from '../../services/affiliates/distributeAffiliatesCommision.service'

class AffiliateWorker extends WorkerBase {
  async run () {
    const { result } = await DistributeAffiliateCommisionService.run({}, { dbModels: models, sequelize })
    return { message: 'Affiliate Commision Distributed', affiliateSettlement: result }
  }
}

export default async (job) => {
  const result = await AffiliateWorker.run({ job })
  return result
}
