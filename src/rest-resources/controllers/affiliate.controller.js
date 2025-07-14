import { JOB_DISTRIBUTE_SETTLEMENT, affiliateQueue } from '../../queues/affiliates.queue'

/**
 * affiliate Controller for handling all the request of /affiliate path
 *
 * @export
 * @class AffiliateController
 */
export default class AffiliateController {
  /**
   * Controller method to handle the request for / path
   *
   * @static
   * @param {object} req - object contains all the request params sent from the client
   * @param {object} res - object contains all the response params sent to the client
   * @param {function} next - function to execute next middleware
   * @memberof AffiliateController
   */
  static async distributeAffiliateSettlement (req, res, next) {
    affiliateQueue.add(JOB_DISTRIBUTE_SETTLEMENT)
    res.sendStatus(200)
  }
}
