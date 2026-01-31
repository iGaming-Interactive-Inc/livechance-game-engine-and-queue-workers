import moment from 'moment'
import { minus, plus } from 'number-precision'
import { Op } from 'sequelize'
import { BONUS_STATUS, BONUS_TYPES, PAYMENT_METHODS, TRANSACTION_TYPES, USER_TYPES, WAGERING_STATUS } from '../../libs/constants'
import ServiceBase from '../../libs/serviceBase'
import WalletEmitter from '../../socket-resources/emitters/wallet.emitter'
import { getFutureBonusExpiryDate } from '../../utils/date.utils'

/**
 * Provides service to distribute daily cashback to user every 24 hours according to ranking.
 * @export
 * @class DistributeDailyCashbackService
 * @extends {ServiceBase}
 */
export default class DistributeDailyCashbackService extends ServiceBase {
  async run () {
    const {
      dbModels: {
        User: UserModel,
        Bonus: BonusModel,
        UserBonus: UserBonusModel,
        Transaction: TransactionModel,
        CasinoTransaction: CasinoTransactionModel,
        Wallet: WalletModel,
        PaymentTransaction: PaymentTransactionModel
      },
      sequelizeTransaction
    } = this.context

    let cashbackAmount
    let userBonus

    const users = await UserModel.findAll({
      where: {
        active: true
      },
      transaction: sequelizeTransaction
    })

    if (users && users.length === 0) {
      return { message: 'There is no active users' }
    }

    const bonusSettingsInfo = await BonusModel.findOne({
      where: {
        bonusType: BONUS_TYPES.CASHBACK,
        active: true
      },
      transaction: sequelizeTransaction
    })

    if (!bonusSettingsInfo) {
      return 'bonus is not set'
    }

    const expiryDate = getFutureBonusExpiryDate((bonusSettingsInfo.daysToClear * 24))

    for (const { dataValues: user } of users) {
      const totalCustomWin = (await TransactionModel.sum('amount', {
        where: {
          actionee_id: user.id,
          transactionType: TRANSACTION_TYPES.WIN,
          createdAt: {
            [Op.gte]: moment().subtract(1, 'days').startOf('day').toDate(), // Greater than or equal to the start of yesterday
            [Op.lt]: moment().subtract(1, 'days').endOf('day').toDate() // Less than the end of yesterday
          }
        },
        transaction: sequelizeTransaction
      })) || 0

      const totalCustomBet = (await TransactionModel.sum('amount', {
        where: {
          actionee_id: user.id,
          transactionType: TRANSACTION_TYPES.BET,
          createdAt: {
            [Op.gte]: moment().subtract(1, 'days').startOf('day').toDate(), // Greater than or equal to the start of yesterday
            [Op.lt]: moment().subtract(1, 'days').endOf('day').toDate() // Less than the end of yesterday
          }
        },
        transaction: sequelizeTransaction
      })) || 0

      const totalCasinoBet = (await CasinoTransactionModel.sum('amount', {
        where: {
          actionee_id: user.id,
          transactionType: 'debit',
          // isNonCashAmount: false,
          createdAt: {
            [Op.gte]: moment().subtract(1, 'days').startOf('day').toDate(), // Greater than or equal to the start of yesterday
            [Op.lt]: moment().subtract(1, 'days').endOf('day').toDate() // Less than the end of yesterday
          }
        },
        transaction: sequelizeTransaction
      })) || 0

      const totalCasinoWin = (await CasinoTransactionModel.sum('amount', {
        where: {
          actionee_id: user.id,
          transactionType: 'credit',
          createdAt: {
            [Op.gte]: moment().subtract(1, 'days').startOf('day').toDate(), // Greater than or equal to the start of yesterday
            [Op.lt]: moment().subtract(1, 'days').endOf('day').toDate() // Less than the end of yesterday
          }
        },
        transaction: sequelizeTransaction
      })) || 0

      // const totalSportBookBet = (await SportBettingTransactionModel.sum('amount', {
      //   where: {
      //     actionee_id: user.id,
      //     actionType: TRANSACTION_TYPES.BET,
      //     isNonCashAmount: false,
      //     createdAt: {
      //       [Op.gte]: moment().subtract(1, 'days').startOf('day').toDate(), // Greater than or equal to the start of yesterday
      //       [Op.lt]: moment().subtract(1, 'days').endOf('day').toDate() // Less than the end of yesterday
      //     }
      //   },
      //   transaction: sequelizeTransaction
      // })) || 0

      // const totalSportBookWin = (await SportBettingTransactionModel.sum('amount', {
      //   where: {
      //     actionee_id: user.id,
      //     actionType: TRANSACTION_TYPES.WIN,
      //     createdAt: {
      //       [Op.gte]: moment().subtract(1, 'days').startOf('day').toDate(), // Greater than or equal to the start of yesterday
      //       [Op.lt]: moment().subtract(1, 'days').endOf('day').toDate() // Less than the end of yesterday
      //     }
      //   },
      //   transaction: sequelizeTransaction
      // })) || 0

      const totalWin = plus(totalCasinoWin, totalCustomWin)
      const totalBet = plus(totalCustomBet, totalCasinoBet)

      if (totalBet > totalWin) {
        const totalDailyLoss = minus(totalBet, totalWin)
        cashbackAmount = (bonusSettingsInfo.directCreditPercent / 100) * totalDailyLoss

        if (cashbackAmount > 0) {
          userBonus = await UserBonusModel.create({
            bonusId: bonusSettingsInfo.id,
            userId: user.id,
            bonusType: BONUS_TYPES.CASHBACK,
            bonusAmount: parseFloat(cashbackAmount?.toFixed(2)) || 0,
            status: BONUS_STATUS.READY_TO_CLAIM,
            expiresAt: expiryDate,
            wageringStatus: WAGERING_STATUS.COMPLETE,
            readyToClaimAt: Date.now()
          },
          { transaction: sequelizeTransaction })
        }

        const userWallet = await WalletModel.findOne({
          where: { ownerId: user.id, primary: true },
          transaction: sequelizeTransaction
        })

        // await userWallet.reload({ lock: { level: sequelizeTransaction.LOCK.UPDATE, of: WalletModel }, transaction: sequelizeTransaction })
        userWallet.amount = plus(userWallet.amount, userBonus.bonusAmount)
        await userWallet.save({ transaction: sequelizeTransaction })

        const bonusTransactionObj = {
          actioneeType: USER_TYPES.USER,
          actioneeId: user.id,
          amount: bonusSettingsInfo?.directBonusAmount || 0,
          status: 'success',
          transactionType: bonusSettingsInfo.bonusType,
          targetWalletId: userWallet.id,
          currencyId: userWallet.currencyId,
          paymentMethod: PAYMENT_METHODS.BONUS,
          isSuccess: true,
          comments: 'distributing daily cash backs if any'
        }

        const bonusTransaction = await PaymentTransactionModel.create(bonusTransactionObj, { transaction: sequelizeTransaction })

        userBonus.status = BONUS_STATUS.CLAIMED
        userBonus.claimedCount = +1
        userBonus.claimedAt = new Date()
        userBonus.transactionId = bonusTransaction.transactionId

        await userBonus.save({ transaction: sequelizeTransaction })
        WalletEmitter.emitUserWalletBalance(userWallet?.toJSON(), userWallet.ownerId)
      }
    }
    return { message: 'Daily Cashback Distributed' }
  }
}
