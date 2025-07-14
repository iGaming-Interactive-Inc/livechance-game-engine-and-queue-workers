import ServiceBase from '../../../libs/serviceBase'
import { Sequelize } from '../../../db/models'
import { CRASH_GAME_STATE } from '../../../libs/constants'

// const constraints = {
//   roundId: {
//     type: 'string'
//   }
// }

/**
 *
 *
 * @export
 * @class StopCrashGameRoundService
 * @extends {ServiceBase}
 */
export default class StopCrashGameRoundService extends ServiceBase {
  // get constraints () {
  //   return constraints
  // }

  async run () {
    const {
      dbModels: {
        CrashGameRoundDetail: CrashGameRoundDetailModel
      },
      sequelizeTransaction
    } = this.context

    const roundDetail = await CrashGameRoundDetailModel.findOne({
      where: {
        roundId: this.args.roundId,
        roundState: {
          [Sequelize.Op.in]: [CRASH_GAME_STATE.ON_HOLD, CRASH_GAME_STATE.GRAPH_FINISHED]
        }
      },
      transaction: sequelizeTransaction
    })

    if (!roundDetail) {
      this.addError('InvalidGameRoundErrorType', `no round found with details roundId ${this.args.roundId}`)
      return
    }

    roundDetail.roundState = CRASH_GAME_STATE.STOPPED
    await roundDetail.save({ transaction: sequelizeTransaction })

    await sequelizeTransaction?.commit()

    return roundDetail?.toJSON() || {}
  }
}
