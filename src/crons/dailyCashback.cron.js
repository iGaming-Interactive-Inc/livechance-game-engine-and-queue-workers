import { JOB_DISTRIBUTE_DAILY_CASHBACK, bonusQueue } from '../queues/bonus.queue'

bonusQueue.add(JOB_DISTRIBUTE_DAILY_CASHBACK,
  {}, {
    jobId: JOB_DISTRIBUTE_DAILY_CASHBACK,
    removeOnComplete: 100,
    repeat: {
      cron: '0 0 * * *',
      tz: 'UTC'
    }
  })
