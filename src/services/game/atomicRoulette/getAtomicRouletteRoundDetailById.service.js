import ServiceBase from '../../../libs/serviceBase'

/**
 *
 *
 * @export
 * @class GetAtomicRouletteRoundDetailByIdService
 * @extends {ServiceBase}
 */
export default class GetAtomicRouletteRoundDetailByIdService extends ServiceBase {
  async run () {
    const {
      dbModels: { AtomicRouletteRoundDetail: AtomicRouletteRoundDetailModel },
      sequelizeTransaction
    } = this.context

    const round = await AtomicRouletteRoundDetailModel.findOne({
      where: { roundId: this.args.roundId, userId: this.args.userId, roundState: this.args.roundState, meetingId: this.args.meetingId },
      order: [['id', 'DESC']],
      transaction: sequelizeTransaction
    })

    return round?.toJSON() || false
  }
}
