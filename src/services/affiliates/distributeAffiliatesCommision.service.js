import { v4 as uuidv4 } from 'uuid'
import moment from 'moment'
import { minus } from 'number-precision'
import { SETTLEMENT_STATUS, TRANSACTION_STATUS, TRANSACTION_TYPES } from '../../libs/constants'
import ServiceBase from '../../libs/serviceBase'
import { Op } from 'sequelize'

// const schema = {
//   type: 'object',
//   properties: {
//     affiliatedBy: { type: 'string' }
//   }
// }

// const constraints = ajv.compile(schema)

/**
 * Provides service to show associated users stats of given affiliate code
 * @export
 * @class GetAffiliateStatsService
 * @extends {ServiceBase}
 */
export default class DistributeAffiliateCommisionService extends ServiceBase {
  // get constraints () {
  //   return constraints
  // }

  async run () {
    console.log('----------Affiliates start-----------')
    const {
      dbModels: {
        User: UserModel,
        Affiliate: AffiliateModel,
        AffiliateSettlement: AffiliateSettlementModel,
        AffiliateCommisionSetting: AffiliateCommisionSettingModel,
        Transaction: TransactionModel
      },
      sequelizeTransaction
    } = this.context

    const affiliates = await AffiliateModel.findAll({
      where: {
        status: 'ACTIVE'
      },
      transaction: sequelizeTransaction
    })

    if (affiliates && affiliates.length === 0) {
      return { message: 'There is no active affiliates' }
    }

    for (const { dataValues: affiliate } of affiliates) {
      const totalCustomWin = (await TransactionModel.sum('amount', {
        where: {
          transactionType: TRANSACTION_TYPES.WIN,
          status: TRANSACTION_STATUS.SUCCESS,
          createdAt: {
            [Op.gte]: moment().subtract(1, 'days').startOf('day').toDate(), // Greater than or equal to the start of yesterday
            [Op.lt]: moment().subtract(1, 'days').endOf('day').toDate() // Less than the end of yesterday
          }
        },
        include: [{
          model: UserModel,
          where: { affiliatedBy: affiliate.code },
          attributes: ['id', 'userName', 'email', 'active'],
          as: 'user'
        }],
        group: ['user.id'],
        transaction: sequelizeTransaction
      })) || 0

      const totalCustomBet = (await TransactionModel.sum('amount', {
        where: {
          transactionType: TRANSACTION_TYPES.BET,
          status: TRANSACTION_STATUS.SUCCESS,
          createdAt: {
            [Op.gte]: moment().subtract(1, 'days').startOf('day').toDate(), // Greater than or equal to the start of yesterday
            [Op.lt]: moment().subtract(1, 'days').endOf('day').toDate() // Less than the end of yesterday
          }
        },
        include: [{
          model: UserModel,
          where: { affiliatedBy: affiliate.code },
          attributes: ['id', 'userName', 'email', 'active'],
          as: 'user'
        }],
        group: ['user.id'],
        transaction: sequelizeTransaction
      })) || 0

      const totalWin = totalCustomWin
      const totalBet = totalCustomBet
      const totalSystemProfit = minus(totalBet, totalWin)

      const commisionSettingsInfo = await AffiliateCommisionSettingModel.findOne({
        where: {
          affiliateId: affiliate.id
        },
        transaction: sequelizeTransaction
      })

      if (!commisionSettingsInfo) {
        return 'Commision settings is not set for affiliates'
      }

      const affiliatesProfitCommision = (commisionSettingsInfo.profitCommisionPercentage / 100) * totalSystemProfit
      const affiliatesWageredCommision = (commisionSettingsInfo.wageredCommisionPercentage / 100) * totalBet

      if (affiliatesProfitCommision > 0 || affiliatesWageredCommision > 0) {
        await AffiliateSettlementModel.create({
          affiliateId: affiliate.id,
          settlementId: uuidv4(),
          profitCommisionAmount: affiliatesProfitCommision,
          wageredCommisionAmount: affiliatesWageredCommision,
          currentCommisionSetting: {
            profitCommisionPercentage: commisionSettingsInfo.profitCommisionPercentage,
            wageredCommisionPercentage: commisionSettingsInfo.wageredCommisionPercentage
          },
          status: SETTLEMENT_STATUS.PENDING
        },
        { transaction: sequelizeTransaction })
      }
    }
    console.log('----------Affiliates End-----------')

    return { message: 'Affiliate Commision Distributed' }
  }
}
