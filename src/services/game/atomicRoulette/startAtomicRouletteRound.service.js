import crypto from 'crypto'
import ServiceBase from '../../../libs/serviceBase'
import { Sequelize } from '../../../db/models'
import { ROULETTE_GAME_STATE } from '../../../libs/constants'

/**
 *
 *
 * @export
 * @class StartAtomicRouletteRoundService
 * @extends {ServiceBase}
 */
export default class StartAtomicRouletteRoundService extends ServiceBase {
  gameResult (seed, salt) {
    const nBits = 32 // number of most significant bits to use

    // 1. HMAC_SHA256(key=salt, message=seed)
    const hmac = crypto.createHmac('sha256', salt)
    hmac.update(seed)
    seed = hmac.digest('hex')

    // 2. r = 52 most significant bits
    seed = seed.slice(0, nBits / 4)
    const r = parseInt(seed, 16)

    // 3. X = r / 2^52
    const X = r / Math.pow(2, nBits) // uniformly distributed in [0; 1)

    // 4. return max(trunc(X), 100)
    const result = parseInt(X * 38)
    return result
  }

  async run () {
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

    const hash = crypto.randomBytes(32).toString('hex')
    const winningNumber = this.gameResult(hash, '0000000000000000004d6ec16dafe9d8370958664c1dc422f45289fq2264c59526000000121')

    const atomicRouletteRound = await AtomicRouletteRoundDetailModel.create({
      userId,
      winningNumber,
      roundHash: hash,
      roundState: ROULETTE_GAME_STATE.STARTED,
      meetingId
    }, {
      transaction: sequelizeTransaction
    })

    await sequelizeTransaction?.commit()

    return atomicRouletteRound?.toJSON() || {}
  }
}
