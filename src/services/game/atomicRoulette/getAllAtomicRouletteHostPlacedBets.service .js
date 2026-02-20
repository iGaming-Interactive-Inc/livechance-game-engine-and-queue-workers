import { Sequelize } from '../../../db/models'
import { BET_RESULT, USER_TYPES } from '../../../libs/constants'
import ServiceBase from '../../../libs/serviceBase'

/**
 *
 *
 * @export
 * @class GetAllAtomicRouletteHostPlacedBetsService
 * @extends {ServiceBase}
 */
export default class GetAllAtomicRouletteHostPlacedBetsService extends ServiceBase {
  async run () {
    const {
      dbModels: {
        AtomicRouletteBet: AtomicRouletteBetModel,
        User: UserModel,
        Host: HostModel
      }
    } = this.context

    const whereCondition = {
      roundId: this.args.roundId,
      betType: this.args.betType,
      result: { [Sequelize.Op.or]: [BET_RESULT.PENDING, BET_RESULT.LOST, BET_RESULT.WON] }
    }

    const bets = await AtomicRouletteBetModel.findAll({
      where: whereCondition,
      useMaster: true,  //use in production
      attributes: ['id', 'actioneeType', 'actioneeId', 'gameId', 'roundId', 'betDetails', 'betAmount', 'winningNumber', 'winningAmount', 'result', 'currencyId', 'betType']
    })

    const enrichedBets = await Promise.all(
      bets.map(async (bet) => {
        if (bet.actioneeType === USER_TYPES.USER) {
          return {
            ...bet.toJSON(),
            user: await UserModel.findOne({
              where: { id: bet.actioneeId },
              attributes: ['id', 'email', 'userName', 'firstName', 'lastName']
            })
          }
        } else if (bet.actioneeType === USER_TYPES.HOST) {
          return {
            ...bet.toJSON(),
            hostUser: await HostModel.findOne({
              where: { id: bet.actioneeId },
              attributes: ['id', 'email', 'userName', 'firstName', 'lastName', 'isLiveStreamingActive']
            })
          }
        }
        return bet.toJSON()
      })
    )

    return enrichedBets || []
  }
}
