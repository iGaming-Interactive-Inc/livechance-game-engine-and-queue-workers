import { JOB_EXPIRE_BONUS, bonusQueue } from '../queues/bonus.queue'

bonusQueue.add(JOB_EXPIRE_BONUS,
  {}, {
    jobId: JOB_EXPIRE_BONUS,
    removeOnComplete: 100,
    repeat: {
      cron: '0 0 * * *',
      tz: 'UTC'
    }
  })
