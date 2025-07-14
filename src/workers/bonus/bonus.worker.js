import '../../libs/setUpGraceFullShutDown'
import models, { sequelize } from '../../db/models'
import WorkerBase from '../../libs/workerBase'
import DistributeReferralBonusService from '../../services/bonus/distributeReferralBonus.service'

class BonusWorker extends WorkerBase {
  async run () {
    const { result } = await DistributeReferralBonusService.run({}, { dbModels: models, sequelize })
    return { message: 'Bonus Distributed', referralUsers: result }
  }
}

export default async (job) => {
  const result = await BonusWorker.run({ job })
  return result
}
