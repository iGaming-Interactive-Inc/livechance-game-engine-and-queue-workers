import { minus, plus, times } from 'number-precision'
import { BET_RESULT, DEFAULT_GAME_ID, TRANSACTION_TYPES } from '../../../libs/constants'
import ServiceBase from '../../../libs/serviceBase'
import WalletEmitter from '../../../socket-resources/emitters/wallet.emitter'
import { ROULETTE_BET_TYPES, ROULETTE_RULES } from '../../../utils/atomicRoulette.utils'
import CreateCreditTransactionService from '../common/createCreditTransaction.service'
import GameSettingsService from '../common/gameSettings.service'

/**
 *
 *
 * @export
 * @class ResolveAllAtomicRouletteHostsBetsService
 * @extends {ServiceBase}
 */
export default class ResolveAllAtomicRouletteHostsBetsService extends ServiceBase {
  async run () {
    const {
      dbModels: {
        HostWallet: HostWalletModel,
        Wallet: WalletModel,
        Currency: CurrencyModel,
        HostBetTransaction: HostBetTransactionModel,
        AtomicRouletteHostBet: AtomicRouletteHostBetModel,
        AtomicRouletteRoundDetail: AtomicRouletteRoundDetailModel
      },
      sequelize,
      sequelizeTransaction
    } = this.context

    const { roundId, hostId } = this.args

    try {
      const atomicRouletteRound = await AtomicRouletteRoundDetailModel.findOne({ where: { roundId, hostId } })

      const atomicRouletteBets = await AtomicRouletteHostBetModel.findAll({
        where: {
          roundId,
          result: BET_RESULT.PENDING
        },
        include: [{
          model: HostBetTransactionModel,
          as: 'hostTransactions',
          where: { transactionType: TRANSACTION_TYPES.BET },
          include: [{
            model: HostWalletModel,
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
          of: AtomicRouletteHostBetModel
        },
        skipLocked: true,
        transaction: sequelizeTransaction
      })

      if (!atomicRouletteRound) {
        await sequelizeTransaction?.commit()
        return { bets: 0 }
      }

      const gameSettings = await GameSettingsService.execute({ gameId: DEFAULT_GAME_ID.ATOMIC_ROULETTE }, this.context)

      const promises = atomicRouletteBets?.map(async (atomicRouletteBet) => {
        const childSequelizeTransaction = await sequelize.transaction({ transaction: sequelizeTransaction })

        const debitTransaction = atomicRouletteBet.transactions[0]
        const maxProfit = gameSettings.result.maxProfit.filter(gameSetting => gameSetting.coinName === debitTransaction.sourceWallet.currency.code)[0]
        const userWallet = debitTransaction.sourceWallet
        const betDetails = atomicRouletteBet.betDetails

        try {
          let { winningAmount, betAmount } = betDetails.reduce((prev, betDetail) => {
            const rouletteRule = ROULETTE_RULES[betDetail.betType]
            if (betDetail.betType === ROULETTE_BET_TYPES.STRAIGHT) {
              rouletteRule.winningNumbers[betDetail.betNumber] = [betDetail.betNumber]
            }

            prev.betAmount = plus(prev.betAmount, betDetail.amount)
            if (rouletteRule.winningNumbers[betDetail.betNumber].includes(atomicRouletteRound.winningNumber)) {
              prev.winningAmount = plus(prev.winningAmount, times(betDetail.amount, rouletteRule.payout))
            }

            return prev
          }, { winningAmount: 0, betAmount: 0 })

          let result = BET_RESULT.LOST
          if (winningAmount > 0) {
            result = BET_RESULT.WON
            const profit = minus(winningAmount, betAmount)
            if (profit > maxProfit.amount) {
              winningAmount = plus(betAmount, maxProfit.amount)
            }
          }

          atomicRouletteBet.result = result
          atomicRouletteBet.winningAmount = winningAmount
          atomicRouletteBet.winningNumber = atomicRouletteRound.winningNumber

          await userWallet.reload({
            lock: { level: sequelizeTransaction.LOCK.UPDATE, of: WalletModel },
            transaction: sequelizeTransaction
          })

          // Add 4-second delay before updating wallet
          await new Promise(resolve => setTimeout(resolve, 4000))

          userWallet.amount = plus(userWallet.amount, winningAmount)

          WalletEmitter.emitUserWalletBalance(userWallet?.toJSON(), userWallet.ownerId)

          await CreateCreditTransactionService.execute({
            gameId: DEFAULT_GAME_ID.ATOMIC_ROULETTE,
            userWallet,
            betData: atomicRouletteBet,
            debitTransaction
          }, {
            ...this.context,
            sequelizeTransaction: childSequelizeTransaction
          })

          await atomicRouletteBet.save({ transaction: childSequelizeTransaction })
          await userWallet.save({ transaction: childSequelizeTransaction })
        } catch (err) {
          await childSequelizeTransaction?.rollback()
        }

        return atomicRouletteBet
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
