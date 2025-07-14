import { Sequelize } from '../../../db/models'
import { BET_RESULT } from '../../../libs/constants'
import ServiceBase from '../../../libs/serviceBase'

// const constraints = {
//   roundId: {
//     type: 'string'
//   }
// }

/**
 *
 *
 * @export
 * @class GetAllCrashGamePlacedBetsService
 * @extends {ServiceBase}
 */
export default class GetAllCrashGamePlacedBetsService extends ServiceBase {
  // get constraints () {
  //   return constraints
  // }

  async run () {
    const {
      dbModels: {
        CrashGameBet: CrashGameBetModel,
        User: UserModel
      },
      sequelizeTransaction
    } = this.context

    const whereCondition = {
      roundId: this.args.roundId,
      result: { [Sequelize.Op.or]: [null, BET_RESULT.LOST, BET_RESULT.WON] }
    }

    const bets = await CrashGameBetModel.findAll({
      where: whereCondition,
      include: {
        model: UserModel,
        as: 'user'
      },
      transaction: sequelizeTransaction
    })

    const jsonBets = bets.map(bet => bet?.toJSON())

    return jsonBets || []
  }
}
