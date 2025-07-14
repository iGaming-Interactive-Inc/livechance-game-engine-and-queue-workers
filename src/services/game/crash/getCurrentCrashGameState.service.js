import ServiceBase from '../../../libs/serviceBase'

/**
 *
 *
 * @export
 * @class GetCurrentCrashGameStateService
 * @extends {ServiceBase}
 */
export default class GetCurrentCrashGameStateService extends ServiceBase {
  async run () {
    const {
      dbModels: {
        CrashGameRoundDetail: CrashGameRoundDetailModel
      },
      sequelizeTransaction
    } = this.context

    const currentRound = await CrashGameRoundDetailModel.findOne({
      order: [['id', 'DESC']],
      transaction: sequelizeTransaction
    })

    return currentRound?.toJSON() || false
  }
}
