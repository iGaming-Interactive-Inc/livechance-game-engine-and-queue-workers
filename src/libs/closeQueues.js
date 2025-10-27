import { crashGameQueue } from '../queues/crashGame.queue'
import { crashGameBetResolverQueue } from '../queues/crashGameBetResolver.queue'
import { demoQueue } from '../queues/demo.queue'
import { emailQueue } from '../queues/email.queue'
import { bonusQueue } from '../queues/bonus.queue'
import { affiliateQueue } from '../queues/affiliates.queue'
import Logger from './logger'
import { xpQueue } from '../queues/xpQueues.queue'

export default async function () {
  await crashGameQueue.close()
  await crashGameBetResolverQueue.close()
  await demoQueue.close()
  await emailQueue.close()
  await bonusQueue.close()
  await affiliateQueue.close()
  await xpQueue.close()

  Logger.info('Close Queues', { message: 'Closed all queues, exiting gracefully' })
}
