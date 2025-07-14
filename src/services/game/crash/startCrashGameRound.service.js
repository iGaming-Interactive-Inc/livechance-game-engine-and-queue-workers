import crypto from 'crypto'
import ServiceBase from '../../../libs/serviceBase'
import { Sequelize } from '../../../db/models'
import { CRASH_GAME_STATE, DEFAULT_GAME_ID } from '../../../libs/constants'
import GetHouseEdgeAndMinMaxOddsService from './getHouseEdgeAndMinMaxOdds.service'

/**
 *
 *
 * @export
 * @class StartCrashGameRoundService
 * @extends {ServiceBase}
 */
export default class StartCrashGameRoundService extends ServiceBase {
  gameResult (seed, salt, settings) {
    const nBits = 52 // number of most significant bits to use

    // 1. HMAC_SHA256(key=salt, message=seed)
    const hmac = crypto.createHmac('sha256', salt)
    hmac.update(seed)
    seed = hmac.digest('hex')

    // 2. r = 52 most significant bits
    seed = seed.slice(0, nBits / 4)
    const r = parseInt(seed, 16)

    // 3. X = r / 2^52
    let X = r / Math.pow(2, nBits) // uniformly distributed in [0; 1)

    // 4. X = 99 / (1-X)
    X = (100 - settings.houseEdge) / (X)

    // 5. return max(trunc(X), 100)
    const result = Math.floor(X)
    return Math.max(settings.minOdd, Math.min(settings.maxOdd, result / 100))
  }

  async run () {
    const {
      dbModels: {
        CrashGameRoundDetail: CrashGameRoundDetailModel
      },
      sequelizeTransaction
    } = this.context

    const roundRunning = await CrashGameRoundDetailModel.findOne({
      where: {
        roundState: {
          [Sequelize.Op.ne]: CRASH_GAME_STATE.STOPPED
        }
      },
      transaction: sequelizeTransaction
    })

    if (roundRunning) {
      await sequelizeTransaction?.commit()
      return
    }

    const getHouseEdgeAndMinMaxOddsResult = await GetHouseEdgeAndMinMaxOddsService.execute({ gameId: DEFAULT_GAME_ID.CRASH }, this.context)

    const hash = crypto.randomBytes(32).toString('hex')
    const crashRate = this.gameResult(hash, '0000000000000000004d6ec16dafe9d8370958664c1dc422f452892264c59526', getHouseEdgeAndMinMaxOddsResult.result)

    const crashGameRound = await CrashGameRoundDetailModel.create({
      crashRate,
      roundHash: hash,
      roundState: CRASH_GAME_STATE.STARTED,
      currentGameSettings: JSON.stringify(getHouseEdgeAndMinMaxOddsResult.result),
      onHoldAt: new Date()
    }, {
      transaction: sequelizeTransaction
    })

    await sequelizeTransaction?.commit()

    return crashGameRound?.toJSON() || {}
  }
}
