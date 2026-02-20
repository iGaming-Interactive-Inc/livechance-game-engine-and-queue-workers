import { Op } from 'sequelize'
import models, { sequelize } from '../../db/models'
import { ATOMIC_ROULETTE_BET_TYPES } from '../../libs/constants'
import '../../libs/setUpGraceFullShutDown'
import WorkerBase from '../../libs/workerBase'
import GetAllAtomicRoulettePlacedBetsService from '../../services/game/atomicRoulette/getAllAtomicRoulettePlacedBets.service'
import ResolveAllAtomicRouletteBetsService from '../../services/game/atomicRoulette/resolveAllAtomicRouletteBets.service'
import AtomicRouletteEmitter from '../../socket-resources/emitters/atomicRoulette.emitter'

class AtomicRouletteResolveAllBetsWorker extends WorkerBase {
  async run () {
    const sequelizeTransaction = await sequelize.transaction()
    const hostSequelizetransaction = await sequelize.transaction()
    try {
      const result = await ResolveAllAtomicRouletteBetsService.run(this.args.job.data, { dbModels: models, sequelize, sequelizeTransaction })

      const bets = await GetAllAtomicRoulettePlacedBetsService.run({ ...this.args.job.data, betType: ATOMIC_ROULETTE_BET_TYPES.USER_BET }, { dbModels: models, sequelize })
      const hostBets = await GetAllAtomicRoulettePlacedBetsService.run({
        ...this.args.job.data,
        betType: { [Op.or]: [ATOMIC_ROULETTE_BET_TYPES.HOST_BET, ATOMIC_ROULETTE_BET_TYPES.HOST_BET_CREATOR_MODE] }
      }, { dbModels: models, sequelize })

      const { userId, meetingId, isCreatorMode = false } = this.args.job.data
      console.log('✌️isCreatorMode --->', isCreatorMode)
      const host = await models.User.findOne({
        where: { id: userId, isLiveStreamingActive: true },
        attributes: ['id', 'betCount'],
        include: {
          model: models.LiveStreamMetadata,
          where: { meetingId },
          attributes: ['id', 'meetingId'],
          as: 'liveStreams',
          required: true
        },
        transaction: hostSequelizetransaction
      })

      // Only update betCount if host is still streaming
      // (stream might have ended by the time this worker runs)
      if (host) {
        if (!hostBets?.length) {
          host.betCount += 1
          await host.save({ transaction: hostSequelizetransaction })
        } else {
          host.betCount = 0
          await host.save({ transaction: hostSequelizetransaction })
        }
      }

      await hostSequelizetransaction?.commit()

      AtomicRouletteEmitter.emitAtomicRoulettePlacedBets({ bets, meetingId: this.args.job.data.meetingId })
      AtomicRouletteEmitter.emitAtomicRouletteHostPlacedBets({ hostBets, meetingId: this.args.job.data.meetingId })

      return { user: result }
    } catch (err) {
      if (!sequelizeTransaction?.finished) {
        await sequelizeTransaction?.rollback()
      }
      if (!hostSequelizetransaction?.finished) {
        await hostSequelizetransaction?.rollback()
      }
      throw err
    }
  }
}

export default async (job) => {
  const result = await AtomicRouletteResolveAllBetsWorker.run({ job })
  return result
}
