import _ from 'lodash'
import { Sequelize } from '../../../db/models'
import { BET_RESULT } from '../../../libs/constants'
import ServiceBase from '../../../libs/serviceBase'

/**
 *
 *
 * @export
 * @class GetAllAtomicRoulettePlacedBetsService
 * @extends {ServiceBase}
 */
export default class GetAllAtomicRoulettePlacedBetsService extends ServiceBase {
  async run () {
    const {
      dbModels: { AtomicRouletteBet: AtomicRouletteBetModel, User: UserModel }
    } = this.context

    const whereCondition = {
      roundId: this.args.roundId,
      betType: this.args.betType,
      result: { [Sequelize.Op.or]: [BET_RESULT.PENDING, BET_RESULT.LOST, BET_RESULT.WON] }
    }
    const filterWithdrawRequest = _.omitBy(whereCondition, _.isNil)

    const bets = await AtomicRouletteBetModel.findAll({
      where: filterWithdrawRequest,
      // useMaster: true,  //use in production
      include: {
        model: UserModel,
        as: 'user'
      }
    })

    const jsonBets = bets.map(bet => bet?.toJSON())

    return jsonBets || []
  }
}
