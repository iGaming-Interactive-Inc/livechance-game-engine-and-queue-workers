import ServiceBase from '../../../libs/serviceBase'

/**
 *
 *
 * @export
 * @class GetCrashGameRoundDetailByIdService
 * @extends {ServiceBase}
 */
export default class GetCrashGameRoundDetailByIdService extends ServiceBase {
  async run () {
    const {
      dbModels: {
        CrashGameRoundDetail: CrashGameRoundDetailModel
      },
      sequelizeTransaction
    } = this.context

    const round = await CrashGameRoundDetailModel.findOne({
      where: { roundId: this.args.roundId },
      order: [['id', 'DESC']],
      transaction: sequelizeTransaction
    })

    return round?.toJSON() || false
  }
}
