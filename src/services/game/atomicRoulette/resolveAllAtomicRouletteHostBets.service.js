import { minus, plus, times } from 'number-precision'
import { Sequelize } from '../../../db/models'
import { ATOMIC_ROULETTE_BET_TYPES, BET_RESULT, DEFAULT_GAME_ID, TRANSACTION_TYPES } from '../../../libs/constants'
import ServiceBase from '../../../libs/serviceBase'
import HostWalletEmitter from '../../../socket-resources/emitters/hostWallet.emitter'
import { ROULETTE_BET_TYPES, ROULETTE_RULES } from '../../../utils/atomicRoulette.utils'
import CreateCreditTransactionService from '../common/createCreditTransaction.service'
import GameSettingsService from '../common/gameSettings.service'

/**
 *
 *
 * @export
 * @class ResolveAllAtomicRouletteHostBetsService
 * @extends {ServiceBase}
 */
export default class ResolveAllAtomicRouletteHostBetsService extends ServiceBase {
  async run () {
    const {
      dbModels: {
        HostWallet: HostWalletModel,
        Currency: CurrencyModel,
        Transaction: TransactionModel,
        AtomicRouletteBet: AtomicRouletteBetModel,
        AtomicRouletteRoundDetail: AtomicRouletteRoundDetailModel,
        Host: HostModel
      },
      sequelize,
      sequelizeTransaction
    } = this.context

    const { roundId, hostId } = this.args

    try {
      const atomicRouletteRound = await AtomicRouletteRoundDetailModel.findOne({ where: { roundId, hostId } })

      const atomicRouletteBets = await AtomicRouletteBetModel.findAll({
        where: {
          roundId,
          result: BET_RESULT.PENDING,
          betType: { [Sequelize.Op.or]: [ATOMIC_ROULETTE_BET_TYPES.HOST_BET, ATOMIC_ROULETTE_BET_TYPES.USER_BET_ON_HOST_BOARD, ATOMIC_ROULETTE_BET_TYPES.HOST_BET_CREATOR_MODE] }
        },
        include: [{
          model: TransactionModel,
          as: 'transactions',
          where: { transactionType: { [Sequelize.Op.or]: [TRANSACTION_TYPES.BET, TRANSACTION_TYPES.USER_BET_ON_HOST_BOARD] } }
        }],
        lock: {
          level: sequelizeTransaction.LOCK.UPDATE,
          of: AtomicRouletteBetModel
        },
        skipLocked: true,
        transaction: sequelizeTransaction
      })

      if (!atomicRouletteRound) {
        await sequelizeTransaction?.commit()
        return { bets: 0 }
      }
      const host = await HostModel.findOne({ where: { id: hostId }, transaction: sequelizeTransaction })
      if (!atomicRouletteBets?.length) {
        host.betCount += 1
        await host.save({ transaction: sequelizeTransaction })
        await sequelizeTransaction?.commit()
        return { bets: 0 }
      } else {
        host.betCount = 0
        await host.save({ transaction: sequelizeTransaction })
      }

      const gameSettings = await GameSettingsService.execute({ gameId: DEFAULT_GAME_ID.ATOMIC_ROULETTE }, this.context)
      const hostWallet = await HostWalletModel.findOne({
        where: { ownerId: hostId },
        lock: { level: sequelizeTransaction.LOCK.UPDATE, of: HostWalletModel },
        include: [{
          attributes: ['code'],
          model: CurrencyModel,
          where: { primary: true },
          as: 'currency'
        }]
      })

      let hostTotalWinAmount = 0
      let hostTotalNonCashAmount = 0
      const promises = atomicRouletteBets?.map(async (atomicRouletteBet) => {
        const childSequelizeTransaction = await sequelize.transaction({ transaction: sequelizeTransaction })

        const debitTransaction = atomicRouletteBet.transactions[0]
        const maxProfit = gameSettings.result.maxProfit.filter(gameSetting => gameSetting.coinName === hostWallet.currency.code)[0]
        const betDetails = atomicRouletteBet.betDetails
        let isNonCashAmount
        try {
          let { winningAmount, betAmount } = betDetails.reduce((prev, betDetail) => {
            const rouletteRule = ROULETTE_RULES[betDetail.betType]
            if (betDetail.betType === ROULETTE_BET_TYPES.STRAIGHT) rouletteRule.winningNumbers[betDetail.betNumber] = [betDetail.betNumber]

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
            if (profit > maxProfit.amount) winningAmount = plus(betAmount, maxProfit.amount)
          }

          atomicRouletteBet.result = result
          atomicRouletteBet.winningAmount = winningAmount
          atomicRouletteBet.winningNumber = atomicRouletteRound.winningNumber

          if (atomicRouletteBet.betType === ATOMIC_ROULETTE_BET_TYPES.USER_BET_ON_HOST_BOARD) {
            atomicRouletteBet.transactionType = TRANSACTION_TYPES.USER_WIN_ON_HOST_BOARD
            hostTotalNonCashAmount = plus(hostTotalNonCashAmount, winningAmount)
            isNonCashAmount = true
          } else {
            hostTotalWinAmount = plus(hostTotalWinAmount, winningAmount)
            isNonCashAmount = false
          }

          await CreateCreditTransactionService.execute({ gameId: DEFAULT_GAME_ID.ATOMIC_ROULETTE, userWallet: hostWallet, betData: atomicRouletteBet, debitTransaction, isNonCashAmount }, { ...this.context, sequelizeTransaction: childSequelizeTransaction })
          await atomicRouletteBet.save({ transaction: childSequelizeTransaction })
        } catch (err) {
          await childSequelizeTransaction?.rollback()
        }

        return atomicRouletteBet
      })

      await Promise.all(promises || [])

      await hostWallet.reload({ lock: { level: sequelizeTransaction.LOCK.UPDATE, of: HostWalletModel }, transaction: sequelizeTransaction })

      hostWallet.amount = plus(hostWallet.amount, hostTotalWinAmount)
      hostWallet.nonCashAmount = plus(hostWallet.nonCashAmount, hostTotalNonCashAmount)
      await hostWallet.save({ transaction: sequelizeTransaction })

      HostWalletEmitter.emitHostWalletBalance(hostWallet?.toJSON(), hostId)

      await sequelizeTransaction?.commit()

      return { bets: promises.length }
    } catch (error) {
      this.log.error('Critical Error', { exception: error, context: this.context })
      await sequelizeTransaction?.rollback()
      throw error
    }
  }
}
