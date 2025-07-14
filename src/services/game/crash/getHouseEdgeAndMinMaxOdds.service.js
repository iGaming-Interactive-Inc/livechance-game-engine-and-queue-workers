import ServiceBase from '../../../libs/serviceBase'

/**
 *
 *
 * @export
 * @class GetHouseEdgeAndMinMaxOddsService
 * @extends {ServiceBase}
 */
export default class GetHouseEdgeAndMinMaxOddsService extends ServiceBase {
  async run () {
    const {
      dbModels: {
        GameSetting: GameSettingModel
      },
      sequelizeTransaction
    } = this.context

    const { houseEdge, minOdds, maxOdds } = await GameSettingModel.findOne({
      where: {
        gameId: this.args.gameId
      },
      transaction: sequelizeTransaction
    })

    return { houseEdge, minOdd: minOdds, maxOdd: maxOdds }
  }
}
