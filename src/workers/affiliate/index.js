import path from 'path'
import { affiliateQueue, JOB_DISTRIBUTE_SETTLEMENT } from '../../queues/affiliates.queue'

affiliateQueue.process(JOB_DISTRIBUTE_SETTLEMENT, 1, path.join(__dirname, './affiliate.worker'))
