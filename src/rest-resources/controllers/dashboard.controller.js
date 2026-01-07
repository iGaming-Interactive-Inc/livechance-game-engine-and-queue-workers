import { createBullBoard } from '@bull-board/api'
import { BullAdapter } from '@bull-board/api/bullAdapter'
import { ExpressAdapter } from '@bull-board/express'
import { bonusQueue } from '../../queues/bonus.queue'
import { crashGameQueue } from '../../queues/crashGame.queue'
import { crashGameBetResolverQueue } from '../../queues/crashGameBetResolver.queue'
import { demoQueue } from '../../queues/demo.queue'
import { emailQueue } from '../../queues/email.queue'
import { affiliateQueue } from '../../queues/affiliates.queue'
import { atomicRouletteQueue } from '../../queues/atomicRoulette.queue'
import { atomicRouletteBetResolverQueue } from '../../queues/atomicRouletteBetResolver.queue'
import { xpQueue } from '../../queues/xpQueues.queue'
import { streamImageQueue } from '../../queues/streamImage.queue'

/**
 *
 *
 * @export
 * @class DashboardController
 */
export default class DashboardController {
  /**
   *
   *
   * @static
   * @return {object}
   * @memberof DashboardController
   */
  static dashboard () {
    const serverAdapter = new ExpressAdapter()

    createBullBoard({
      queues: [
        new BullAdapter(demoQueue),
        new BullAdapter(emailQueue),
        new BullAdapter(bonusQueue),
        new BullAdapter(crashGameQueue),
        new BullAdapter(crashGameBetResolverQueue),
        new BullAdapter(atomicRouletteQueue),
        new BullAdapter(atomicRouletteBetResolverQueue),
        new BullAdapter(affiliateQueue),
        new BullAdapter(xpQueue),
        new BullAdapter(streamImageQueue)
      ],
      serverAdapter: serverAdapter
    })

    serverAdapter.setBasePath('/dashboard')
    return serverAdapter.getRouter()
  }
}
