import { atomicRouletteQueue, JOB_RESTART_ATOMIC_ROULETTE } from '../../queues/atomicRoulette.queue'

/**
 *
 *
 * @export
 * @class AtomicRouletteController
 */
export default class AtomicRouletteController {
  /**
   *
   *
   * @static
   * @param {object} req - object contains all the request params sent from the client
   * @param {object} res - object contains all the response params sent to the client
   * @param {function} next - function to execute next middleware
   * @memberof AtomicRouletteController
   */
  static restartAtomicRoulette (req, res, next) {
    atomicRouletteQueue.add(JOB_RESTART_ATOMIC_ROULETTE, { userId: req.body.userId, meetingId: req.body.meetingId, isCreatorMode: req.body?.isCreatorMode || false }, {
      priority: 1
    })
    res.sendStatus(200)
  }
}
