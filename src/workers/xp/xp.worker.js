import models from '../../db/models'
import { calculateUserXp } from '../../helpers/xpCalculationsHelper'
import '../../libs/setUpGraceFullShutDown'
import WorkerBase from '../../libs/workerBase'

class XpWorker extends WorkerBase {
  async run () {
    const { userId, totalXpEarned, game, betId } = this.args.job.data
    const result = await calculateUserXp(models?.User, { userId, totalXpEarned, game, betId })
    return result
  }
}

export default async (job) => {
  const result = await XpWorker.run({ job })
  return result
}
