import { BONUS_STATUS } from '../../libs/constants'
import ServiceBase from '../../libs/serviceBase'

/**
 * Provides service to expire bonus to user every 24 hours
 * @export
 * @class ExpireBonusService
 * @extends {ServiceBase}
 */
export default class ExpireBonusService extends ServiceBase {
  async run () {
    const {
      dbModels: {
        UserBonus: UserBonusModel
      },
      sequelizeTransaction, sequelize
    } = this.context

    const todayDate = new Date()

    const userBonus = await UserBonusModel.findAll({
      where: sequelize.where(
        sequelize.fn('DATE', sequelize.col('expires_at')),
        todayDate),
      transaction: sequelizeTransaction
    })

    if (userBonus && userBonus.length === 0) {
      return { message: 'There is no active userBonus for today expiry' }
    }

    for (const { dataValues: bonus } of userBonus) {
      await UserBonusModel.update({
        status: BONUS_STATUS.EXPIRED
      }, {
        where: {
          id: bonus.id
        }
      },
      { transaction: sequelizeTransaction })
    }
    return { message: 'Bonus been expired' }
  }
}
