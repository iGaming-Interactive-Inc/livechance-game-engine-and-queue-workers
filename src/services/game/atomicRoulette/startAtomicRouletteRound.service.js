import crypto from 'crypto'
import ServiceBase from '../../../libs/serviceBase'
import { Sequelize } from '../../../db/models'
import { ROULETTE_GAME_STATE } from '../../../libs/constants'

/**
 * Start a new Atomic Roulette round with provable fairness
 * Generates server seed and its hash for pre-commitment
 * Winning number will be calculated later when all client seeds are collected
 *
 * @export
 * @class StartAtomicRouletteRoundService
 * @extends {ServiceBase}
 */
export default class StartAtomicRouletteRoundService extends ServiceBase {
  async run () {
    try {
      const {
        dbModels: { AtomicRouletteRoundDetail: AtomicRouletteRoundDetailModel },
        sequelizeTransaction
      } = this.context

      const { userId, meetingId } = this.args

      const roundRunning = await AtomicRouletteRoundDetailModel.findOne({
        where: { userId, roundState: { [Sequelize.Op.ne]: ROULETTE_GAME_STATE.STOPPED }, meetingId },
        transaction: sequelizeTransaction
      })

      if (roundRunning) {
        await sequelizeTransaction?.commit()
        return
      }

      // Check if we have a pre-committed nextServerSeed from the previous round
      // This creates an unbreakable chain: Round N's nextServerSeed becomes Round N+1's serverSeed
      const previousRound = await AtomicRouletteRoundDetailModel.findOne({
        where: {
          userId,
          meetingId,
          roundState: ROULETTE_GAME_STATE.STOPPED,
          nextServerSeed: { [Sequelize.Op.ne]: null }
        },
        order: [['createdAt', 'DESC']],
        transaction: sequelizeTransaction
      })

      let serverSeed
      if (previousRound?.nextServerSeed) {
        // Use pre-committed seed from previous round (proves server didn't manipulate)
        serverSeed = previousRound.nextServerSeed

        // SECURITY: Verify the hash matches what was shown to players
        const verifyHash = crypto.createHash('sha256').update(serverSeed).digest('hex')
        if (verifyHash !== previousRound.nextServerSeedHash) {
          throw new Error('Seed chain integrity violation: nextServerSeed hash mismatch')
        }
      } else {
        // First round for this user/meeting - generate fresh server seed
        serverSeed = crypto.randomBytes(32).toString('hex')
      }

      // Create hash of server seed for pre-commitment (shown to players before round ends)
      const serverSeedHash = crypto.createHash('sha256').update(serverSeed).digest('hex')

      // Generate the NEXT round's server seed and its hash (for pre-commitment chain)
      const nextServerSeed = crypto.randomBytes(32).toString('hex')
      const nextServerSeedHash = crypto.createHash('sha256').update(nextServerSeed).digest('hex')

      // Keep the old hash for backward compatibility with round signature
      const roundHash = crypto.randomBytes(32).toString('hex')

      // Note: winningNumber will be NULL initially
      // It will be calculated when the round ends using collected client seeds
      // SECURITY: nextServerSeed stored in DATABASE (not Redis) - only accessible after round ends
      const atomicRouletteRound = await AtomicRouletteRoundDetailModel.create({
        userId,
        winningNumber: null, // Will be set when round ends
        roundHash, // Legacy field for compatibility
        serverSeed, // New: actual seed used for RNG (from previous round's nextServerSeed OR fresh)
        serverSeedHash, // New: pre-committed hash (shown to players)
        nextServerSeed, // SECURE: Stored in DB for next round (NOT accessible before use)
        nextServerSeedHash, // New: hash of next round's server seed (pre-commitment chain)
        roundState: ROULETTE_GAME_STATE.STARTED,
        meetingId
      }, {
        transaction: sequelizeTransaction
      })

      await sequelizeTransaction?.commit()

      return atomicRouletteRound?.toJSON() || {}
    } catch (error) {
      console.log('Error in StartAtomicRouletteRoundService:', error)
      await sequelizeTransaction?.rollback()
      throw error
    }
  }
}
