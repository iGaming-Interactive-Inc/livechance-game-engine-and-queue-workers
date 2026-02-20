import APIError from '../../../errors/api.error'
import { PAYMENT_METHODS, TRANSACTION_STATUS, TRANSACTION_TYPES, USER_TYPES } from '../../../libs/constants'
import ServiceBase from '../../../libs/serviceBase'

// const constraints = {
//   gameId: {
//     type: 'number'
//   },
//   userWallet: {
//     type: 'object'
//   },
//   betData: {
//     type: 'object'
//   },
//   debitTransaction: {
//     type: 'object'
//   }
// }

/**
 * @export
 * @class CreateCreditTransactionService
 * @extends {ServiceBase}
 */
export default class CreateCreditTransactionService extends ServiceBase {
  // get constraints() {
  //   return constraints
  // }

  async run () {
    const {
      dbModels: {
        Transaction: TransactionModel
      },
      sequelizeTransaction
    } = this.context

    const {
      betData,
      gameId,
      userWallet,
      debitTransaction,
      isNonCashAmount,
      isCreatorMode = false
    } = this.args

    let transactionData

    try {
      const transactionStatus = betData.transactionType || (
        isCreatorMode
          ? (
              +betData.winningAmount > 0 ? TRANSACTION_TYPES.CREATOR_MODE_WIN : TRANSACTION_TYPES.CREATOR_MODE_LOST
            )
          : TRANSACTION_TYPES.WIN
      )

      // Determine transaction type based on creator mode
      const transactionType = transactionStatus

      // Creating credit transaction entry for bet
      transactionData = await TransactionModel.create({
        actioneeId: betData.actioneeId ? betData.actioneeId : betData.userId,
        actioneeType: betData.actioneeType ? betData.actioneeType : USER_TYPES.USER,
        targetWalletId: userWallet.id,
        amount: +betData.winningAmount,
        betId: betData.id,
        gameId,
        transactionType,
        success: true,
        paymentMethod: PAYMENT_METHODS.GAME,
        transactionId: `${PAYMENT_METHODS.GAME}-${transactionType}-${gameId}-${betData.id}`,
        debitTransactionId: debitTransaction.transactionId,
        status: TRANSACTION_STATUS.SUCCESS,
        isNonCashAmount: isNonCashAmount || false
      }, { transaction: sequelizeTransaction })
    } catch (error) {
      throw new APIError({ name: 'Internal', description: error.message })
    }

    return transactionData
  }
}
