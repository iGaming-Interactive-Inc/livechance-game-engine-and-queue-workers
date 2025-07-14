import ServiceBase from '../../../libs/serviceBase'

/**
 *
 *
 * @export
 * @class GetCurrentAtomicRouletteStateService
 * @extends {ServiceBase}
 */
export default class GetCurrentAtomicRouletteStateService extends ServiceBase {
  async run () {
    const {
      dbModels: { AtomicRouletteRoundDetail: AtomicRouletteRoundDetailModel },
      sequelizeTransaction
    } = this.context

    const currentRound = await AtomicRouletteRoundDetailModel.findOne({
      where: { userId: this.args.userId, meetingId: this.args.meetingId },
      order: [['id', 'DESC']],
      transaction: sequelizeTransaction
    })

    return currentRound?.toJSON() || false
  }
}
