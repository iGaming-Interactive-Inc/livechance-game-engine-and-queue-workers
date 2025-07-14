import { bonusQueue, JOB_DISTRIBUTE_REFERRAL_BONUS } from '../../queues/bonus.queue'

/**
 * Bonus Controller for handling all the request of /mail path
 *
 * @export
 * @class BonusController
 */
export default class BonusController {
  /**
   * Controller method to handle the request for /send-mail path
   *
   * @static
   * @param {object} req - object contains all the request params sent from the client
   * @param {object} res - object contains all the response params sent to the client
   * @param {function} next - function to execute next middleware
   * @memberof BonusController
   */
  static async distributeReferralBonus (req, res, next) {
    bonusQueue.add(JOB_DISTRIBUTE_REFERRAL_BONUS)
    res.sendStatus(200)
  }
}
