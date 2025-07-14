import { minus, plus, times } from 'number-precision'
import { Sequelize } from '../../../db/models'
import { DEFAULT_GAME_ID, BET_RESULT, TRANSACTION_TYPES } from '../../../libs/constants'
import ServiceBase from '../../../libs/serviceBase'
import WalletEmitter from '../../../socket-resources/emitters/wallet.emitter'
import CreateCreditTransactionService from '../common/createCreditTransaction.service'
import GameSettingsService from '../common/gameSettings.service'

// const constraints = {
//   roundId: {
//     type: 'string'
//   },
//   secondTenths: {
//     type: 'number'
//   }
// }

/**
 *
 *
 * @export
 * @class ResolveAllCrashBetsService
 * @extends {ServiceBase}
 */
export default class ResolveAllCrashBetsService extends ServiceBase {
  // get constraints() {
  //   return constraints
  // }

  async run () {
    const {
      dbModels: {
        Wallet: WalletModel,
        Currency: CurrencyModel,
        Transaction: TransactionModel,
        CrashGameBet: CrashGameBetModel,
        CrashGameRoundDetail: CrashGameRoundDetailModel
      },
      sequelize,
      sequelizeTransaction
    } = this.context

    try {
      const crashGameRound = await CrashGameRoundDetailModel.findOne({
        where: {
          roundId: this.args.roundId
        }
      })

      const crashGameBets = await CrashGameBetModel.findAll({
        where: {
          roundId: this.args.roundId,
          escapeRate: { [Sequelize.Op.lte]: 1 },
          result: null
        },
        include: [{
          model: TransactionModel,
          as: 'transactions',
          where: {
            transactionType: TRANSACTION_TYPES.BET
          },
          include: [{
            model: WalletModel,
            as: 'sourceWallet',
            include: [
              {
                attributes: ['code'],
                model: CurrencyModel,
                as: 'currency'
              }
            ]
          }]
        }],
        lock: {
          level: sequelizeTransaction.LOCK.UPDATE,
          of: CrashGameBetModel
        },
        skipLocked: true,
        transaction: sequelizeTransaction
      })

      if (!crashGameRound) {
        await sequelizeTransaction?.commit()
        return { bets: 0 }
      }

      const gameSettings = await GameSettingsService.execute({ gameId: DEFAULT_GAME_ID.CRASH }, this.context)

      const promises = crashGameBets?.map(async (crashGameBet) => {
        const childSequelizeTransaction = await sequelize.transaction({ transaction: sequelizeTransaction })
        const debitTransaction = crashGameBet.transactions[0]
        const userWallet = debitTransaction.sourceWallet
        try {
          if (+crashGameRound.crashRate >= +crashGameBet.autoRate) {
            crashGameBet.result = BET_RESULT.WON
            crashGameBet.escapeRate = crashGameBet.autoRate
            crashGameBet.winningAmount = times(crashGameBet.autoRate, crashGameBet.betAmount)

            const currencyCode = debitTransaction.sourceWallet.currency.code
            const maxProfit = gameSettings.result.maxProfit.filter(gameSetting => gameSetting.coinName === currencyCode)[0]

            const profit = minus(crashGameBet.winningAmount, crashGameBet.betAmount)

            if (profit > maxProfit.amount) {
              crashGameBet.winningAmount = plus(crashGameBet.betAmount, maxProfit.amount)
            }

            await userWallet.reload({ lock: { level: sequelizeTransaction.LOCK.UPDATE, of: WalletModel }, transaction: sequelizeTransaction })
            userWallet.amount = plus(userWallet.amount, crashGameBet.winningAmount)

            WalletEmitter.emitUserWalletBalance(userWallet?.toJSON(), userWallet.ownerId)
          } else {
            crashGameBet.result = BET_RESULT.LOST
          }
          await CreateCreditTransactionService.execute({ gameId: DEFAULT_GAME_ID.CRASH, userWallet, betData: crashGameBet, debitTransaction }, { ...this.context, sequelizeTransaction: childSequelizeTransaction })
          await crashGameBet.save({ transaction: childSequelizeTransaction })
          await userWallet.save({ transaction: childSequelizeTransaction })
        } catch (err) {
          await childSequelizeTransaction?.rollback()
        }

        return crashGameBet
      })

      await Promise.all(promises || [])

      await sequelizeTransaction?.commit()

      return { bets: promises.length }
    } catch (error) {
      this.log.error('Critical Error', { exception: error, context: this.context })
      await sequelizeTransaction?.rollback()
      throw error
    }
  }
}
