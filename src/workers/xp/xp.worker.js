import { calculateUserXp } from '../../helpers/xpCalculationsHelper'
import '../../libs/setUpGraceFullShutDown'
import WorkerBase from '../../libs/workerBase'
import models, { sequelize } from '../../db/models'



class XpWorker extends WorkerBase {
  async run () {
    const { userId, totalXpEarned, game, betId } = this.args.job.data
    const { User } = { dbModels: models }
    const result = await calculateUserXp(models?.User, { userId, totalXpEarned, game, betId })
    return result
  }
}

export default async (job) => {
  const result = await XpWorker.run({ job })
  return result
}
