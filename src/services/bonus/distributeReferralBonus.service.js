import { plus } from 'number-precision'
import ServiceBase from '../../libs/serviceBase'
import {
  BONUS_STATUS,
  BONUS_TYPES,
  PAYMENT_METHODS,
  REFERRAL_BONUS_STATUS,
  TRANSACTION_STATUS,
  TRANSACTION_TYPES,
  USER_TYPES
} from '../../libs/constants'

/**
 * Provides the service to distribute referral bonus
 * @export
 * @class DistributeReferralBonus
 * @extends {ServiceBase}
 */
export default class DistributeReferralBonusService extends ServiceBase {
  async run () {
    const {
      dbModels: {
        User: UserModel,
        Transaction: TransactionModel,
        ReferralBonus: ReferralBonusModel,
        UserBonus: UserBonusModel,
        Wallet: WalletModel
      },
      sequelize
    } = this.context

    const sequelizeTransaction = await sequelize.transaction()

    const whereCondition = {
      paymentMethod: PAYMENT_METHODS.GAME,
      transactionType: TRANSACTION_TYPES.BET
    }

    const activeReferralBonus = await ReferralBonusModel.findOne({
      where: { status: REFERRAL_BONUS_STATUS.TRUE },
      transaction: sequelizeTransaction
    })
    if (!activeReferralBonus) {
      return { message: 'There is no active referral bonus' }
    }

    const referralUsers = await UserBonusModel.findAll({
      where: {
        kind: BONUS_TYPES.REFERRAL,
        status: BONUS_STATUS.ACTIVE
      },
      include: [{
        model: UserModel,
        as: 'user',
        include: [{
          model: WalletModel,
          where: { currencyId: activeReferralBonus.currencyId },
          lock: { level: sequelizeTransaction.LOCK.UPDATE, of: WalletModel },
          as: 'wallets'
        }]
      },
      {
        model: UserModel,
        where: { userType: USER_TYPES.USER },
        as: 'referredUser',
        include: [{
          model: TransactionModel,
          required: true,
          where: whereCondition,
          as: 'transactions'
        }]
      }],
      transaction: sequelizeTransaction
    })

    for (const referralUser of referralUsers) {
      await referralUser.user.wallets[0].reload({ lock: { level: sequelizeTransaction.LOCK.UPDATE, of: WalletModel }, transaction: sequelizeTransaction })

      referralUser.user.wallets[0].nonCashAmount = plus(referralUser.user.wallets[0].nonCashAmount, activeReferralBonus.amount)

      await referralUser.user.wallets[0].save({ transaction: sequelizeTransaction })

      await TransactionModel.create({
        actioneeType: USER_TYPES.USER,
        actioneeId: referralUser.userId,
        amount: activeReferralBonus.amount,
        status: TRANSACTION_STATUS.SUCCESS,
        transactionType: TRANSACTION_TYPES.DEPOSIT,
        targetWalletId: referralUser.user.wallets[0].id,
        paymentMethod: PAYMENT_METHODS.BONUS
      },
      { transaction: sequelizeTransaction })

      await UserBonusModel.update({
        status: BONUS_STATUS.CLAIMED,
        bonusAmount: activeReferralBonus.amount
      }, {
        where: { id: referralUser.id },
        individualHooks: true,
        transaction: sequelizeTransaction
      })
    }

    sequelizeTransaction.commit()

    return {
      referralUsers: referralUsers.map(referralUser => referralUser?.toJSON()) || []
    }
  }
}
