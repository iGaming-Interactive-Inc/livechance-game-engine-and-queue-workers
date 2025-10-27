import { bonusQueue } from '../queues/bonus.queue'
import { crashGameQueue } from '../queues/crashGame.queue'
import { crashGameBetResolverQueue } from '../queues/crashGameBetResolver.queue'
import { demoQueue } from '../queues/demo.queue'
import { emailQueue } from '../queues/email.queue'
import { affiliateQueue } from '../queues/affiliates.queue'
import Logger from './logger'
import { xpQueue } from '../queues/xpQueues.queue'

export default async function () {
  await crashGameQueue.pause(true)
  await crashGameQueue.close()

  await crashGameBetResolverQueue.pause(true)
  await crashGameBetResolverQueue.close()

  await demoQueue.pause(true)
  await demoQueue.close()

  await emailQueue.pause(true)
  await emailQueue.close()

  await bonusQueue.pause(true)
  await bonusQueue.close()

  await affiliateQueue.pause(true)
  await affiliateQueue.close()

  await xpQueue.pause(true)
  await xpQueue.close()

  Logger.info('Pause and Close Queues', { message: 'Paused all queues, exiting gracefully' })
}
