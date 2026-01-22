'use strict'

import axios from 'axios'
import config from '../configs/app.config'
import Logger from '../libs/logger'

/**
 * Helper to publish casino bets to iBankroll via Admin Backend API
 * @class IBankrollHelper
 */
class IBankrollHelper {
  constructor () {
    this.adminBackendUrl = config.get('admin_backend_url')
    this.basicAuthUsername = config.get('basic_auth.username')
    this.basicAuthPassword = config.get('basic_auth.password')
    this.basicAuthToken = Buffer.from(`${this.basicAuthUsername}:${this.basicAuthPassword}`).toString('base64')
  }

  /**
   * Publish a casino bet from a transaction ID
   * @param {string} transactionId - Casino transaction UUID
   * @param {object} metadata - Additional metadata to include
   * @returns {Promise<object>} - API response
   */
  async publishCasinoBetFromTransaction (transactionId, metadata = {}) {
    try {
      const url = `${this.adminBackendUrl}/api/v1/ibankroll/casino-bet/transaction/${transactionId}`

      Logger.info('Publishing casino bet to iBankroll:', {
        transactionId,
        url
      })

      // If metadata contains top-level fields, flatten them out
      const {
        amount,
        payout,
        balance_before,
        balance_after,
        status,
        metadata: meta = {},
        ...rest
      } = metadata || {}

      const payload = {
        ...(typeof amount !== 'undefined' ? { amount } : {}),
        ...(typeof payout !== 'undefined' ? { payout } : {}),
        ...(typeof balance_before !== 'undefined' ? { balance_before } : {}),
        ...(typeof balance_after !== 'undefined' ? { balance_after } : {}),
        ...(typeof status !== 'undefined' ? { status } : {}),
        ...rest,
        metadata: meta
      }

      const response = await axios.post(url, payload, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${this.basicAuthToken}`
        },
        timeout: 5000 // 5 second timeout
      })

      Logger.info('Successfully published casino bet to iBankroll:', {
        transactionId,
        success: response.data?.data?.success
      })

      return response.data
    } catch (error) {
      Logger.error('Failed to publish casino bet to iBankroll:', {
        transactionId,
        error: error.message,
        response: error.response?.data
      })
      // Don't throw - just log the error so game flow continues
      return { success: false, error: error.message }
    }
  }

  /**
   * Aggregate and publish casino bets for a round
   * @param {string} roundId - Round ID
   * @param {object} options - Aggregation options
   * @returns {Promise<object>} - API response
   */
  async aggregateCasinoBetsForRound (roundId, options = {}) {
    try {
      const url = `${this.adminBackendUrl}/api/v1/ibankroll/casino-bet/aggregate/${roundId}`

      Logger.info('Aggregating casino bets for round:', {
        roundId,
        url
      })

      const response = await axios.post(url, options, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${this.basicAuthToken}`
        },
        timeout: 5000
      })

      Logger.info('Successfully aggregated casino bets for round:', {
        roundId,
        success: response.data?.data?.success
      })

      return response.data
    } catch (error) {
      Logger.error('Failed to aggregate casino bets for round:', {
        roundId,
        error: error.message,
        response: error.response?.data
      })

      // Don't throw - just log the error so game flow continues
      return { success: false, error: error.message }
    }
  }

  /**
   * Publish a casino bet with full details
   * @param {object} betData - Casino bet data
   * @returns {Promise<object>} - API response
   */
  async publishCasinoBet (betData) {
    try {
      const url = `${this.adminBackendUrl}/api/v1/ibankroll/casino-bet`

      Logger.info('Publishing casino bet to iBankroll:', {
        bet_id: betData.bet_id,
        id: betData.id,
        url
      })

      const response = await axios.post(url, betData, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${this.basicAuthToken}`
        },
        timeout: 5000
      })

      Logger.info('Successfully published casino bet to iBankroll:', {
        bet_id: betData.bet_id,
        id: betData.id,
        success: response.data?.data?.success
      })

      return response.data
    } catch (error) {
      Logger.error('Failed to publish casino bet to iBankroll:', {
        bet_id: betData.bet_id,
        id: betData.id,
        error: error.message,
        response: error.response?.data
      })

      // Don't throw - just log the error so game flow continues
      return { success: false, error: error.message }
    }
  }
}

// Export singleton instance
export default new IBankrollHelper()
