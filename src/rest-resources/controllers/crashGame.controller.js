import { crashGameQueue, JOB_RESTART_CRASH_GAME } from '../../queues/crashGame.queue'

/**
 *
 *
 * @export
 * @class CrashGameController
 */
export default class CrashGameController {
  /**
   *
   *
   * @static
   * @param {object} req - object contains all the request params sent from the client
   * @param {object} res - object contains all the response params sent to the client
   * @param {function} next - function to execute next middleware
   * @memberof CrashGameController
   */
  static restartCrashGame (req, res, next) {
    crashGameQueue.add(JOB_RESTART_CRASH_GAME, {
      priority: 1
    })
    res.sendStatus(200)
  }
}
