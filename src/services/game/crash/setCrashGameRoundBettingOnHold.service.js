import ServiceBase from '../../../libs/serviceBase'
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
 * @class SetCrashGameRoundBettingOnHoldService
 * @extends {ServiceBase}
 */
export default class SetCrashGameRoundBettingOnHoldService extends ServiceBase {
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
        roundState: CRASH_GAME_STATE.STARTED
      },
      transaction: sequelizeTransaction
    })

    if (!roundDetail) {
      this.addError('InvalidGameRoundErrorType', `no round found with details roundId ${this.args.roundId}`)
      return
    }

    roundDetail.roundState = CRASH_GAME_STATE.ON_HOLD
    roundDetail.onHoldAt = new Date()

    await roundDetail.save({ transaction: sequelizeTransaction })

    await sequelizeTransaction?.commit()

    return roundDetail?.toJSON() || {}
  }
}
