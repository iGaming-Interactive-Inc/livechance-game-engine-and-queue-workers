import { Op } from 'sequelize'
import { minus, plus, times } from 'number-precision'
import { ATOMIC_ROULETTE_BET_TYPES, ATOMIC_ROULETTE_RTP, BET_RESULT, DEFAULT_GAME_ID, TRANSACTION_TYPES } from '../../../libs/constants'
import ServiceBase from '../../../libs/serviceBase'
import WalletEmitter from '../../../socket-resources/emitters/wallet.emitter'
import { ROULETTE_BET_TYPES, ROULETTE_RULES } from '../../../utils/atomicRoulette.utils'
import CreateCreditTransactionService from '../common/createCreditTransaction.service'
import GameSettingsService from '../common/gameSettings.service'
import iBankrollHelper from '../../../helpers/iBankroll.helper'

/**
 *
 *
 * @export
 * @class ResolveAllAtomicRouletteBetsService
 * @extends {ServiceBase}
 */
export default class ResolveAllAtomicRouletteBetsService extends ServiceBase {
  async run () {
    const {
      dbModels: {
        Wallet: WalletModel,
        Currency: CurrencyModel,
        Transaction: TransactionModel,
        AtomicRouletteBet: AtomicRouletteBetModel,
        AtomicRouletteRoundDetail: AtomicRouletteRoundDetailModel
      },
      sequelize,
      sequelizeTransaction
    } = this.context

    const { roundId, userId, isCreatorMode = false } = this.args

    try {
      const atomicRouletteRound = await AtomicRouletteRoundDetailModel.findOne({ where: { roundId, userId } })

      const atomicRouletteBets = await AtomicRouletteBetModel.findAll({
        where: {
          roundId,
          result: BET_RESULT.PENDING
        },
        include: [{
          model: TransactionModel,
          as: 'transactions',
          where: {
            transactionType: {
              [Op.or]: [TRANSACTION_TYPES.CREATOR_MODE_BET, TRANSACTION_TYPES.BET]
            }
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
          of: AtomicRouletteBetModel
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

          // Skip wallet updates only for host's own creator-mode bets (fake SC)
          const isCreatorModeBet = atomicRouletteBet.betType === ATOMIC_ROULETTE_BET_TYPES.HOST_BET_CREATOR_MODE && +atomicRouletteBet.userId === +userId
          if (!isCreatorModeBet) {
            await userWallet.reload({
              lock: { level: sequelizeTransaction.LOCK.UPDATE, of: WalletModel },
              transaction: sequelizeTransaction
            })
          }
          // Add 4-second delay before updating wallet and emitting balance
          await new Promise(resolve => setTimeout(resolve, 4000))
          if (!isCreatorModeBet) {
            userWallet.amount = plus(userWallet.amount, winningAmount)
            WalletEmitter.emitUserWalletBalance(userWallet?.toJSON(), userWallet.ownerId)
          }

          await CreateCreditTransactionService.execute({
            gameId: DEFAULT_GAME_ID.ATOMIC_ROULETTE,
            userWallet,
            betData: atomicRouletteBet,
            debitTransaction,
            isCreatorMode: isCreatorModeBet
          }, {
            ...this.context,
            sequelizeTransaction: childSequelizeTransaction
          })

          await atomicRouletteBet.save({ transaction: childSequelizeTransaction })
          if (!isCreatorModeBet) {
            await userWallet.save({ transaction: childSequelizeTransaction })
          }

          await childSequelizeTransaction?.commit()

          // Publish to iBankroll after transaction is committed (non-blocking)
          if (!isCreatorModeBet && debitTransaction?.transactionId) {
            // Capture balances before and after
            const balance_before = minus(userWallet.amount, winningAmount);
            const balance_after = userWallet.amount;
            const status = 'settled';
              iBankrollHelper.publishCasinoBetFromTransaction(atomicRouletteBet.transactionId, {
                amount: betAmount,
                payout: winningAmount,
                balance_before,
                balance_after,
                status,
                edge: 100 - Number(ATOMIC_ROULETTE_RTP),
                provider_response: {
                  game: 'atomic_roulette',
                  round_id: roundId,
                  category: 'normal',
                  winning_number: atomicRouletteRound.winningNumber,
                  bet_result: result,
                  winning_amount: winningAmount,
                  bet_details: betDetails
                },
                round_closed: true,
                game_type: 'atomic_roulette',
                provider_type: 'roulette'
              }).catch(err => {
                // Already logged in helper, just catch to prevent unhandled promise rejection
                this.log.warn('iBankroll publish failed (non-critical)', { error: err.message })
              })
          }
        } catch (err) {
          if (!childSequelizeTransaction?.finished) {
            await childSequelizeTransaction?.rollback()
          }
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
