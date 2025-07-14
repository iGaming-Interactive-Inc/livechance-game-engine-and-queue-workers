import Bull from 'bull'
import Redis from 'ioredis'
import queueWorkerRedisClient from '../libs/queueWorkerRedisClient'

const opts = {
  createClient: function (type, opts) {
    switch (type) {
      case 'client':
        return queueWorkerRedisClient.client
      case 'subscriber':
        return queueWorkerRedisClient.publisherClient
      default:
        return new Redis(opts)
    }
  },
  redis: queueWorkerRedisClient.connection,
  defaultJobOptions: {
    repeat: {
      cron: process.env.AFFILIATE_SETTLEMENT_CRON_REPEAT_TIME,
      tz: process.env.AFFILIATE_SETTLEMENT_CRON_TIMEZONE
    },
    attempts: 10,
    backoff: 60000,
    removeOnComplete: 10000
  }
}

export const affiliateQueue = new Bull('Affiliate-Queue', {
  ...opts
})

export const JOB_DISTRIBUTE_SETTLEMENT = 'Distribute-Affiliate-Commision'
