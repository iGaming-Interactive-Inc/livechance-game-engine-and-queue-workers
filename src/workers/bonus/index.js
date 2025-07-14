import path from 'path'
import { bonusQueue, JOB_DISTRIBUTE_DAILY_CASHBACK, JOB_DISTRIBUTE_REFERRAL_BONUS, JOB_EXPIRE_BONUS } from '../../queues/bonus.queue'

bonusQueue.process(JOB_DISTRIBUTE_REFERRAL_BONUS, 1, path.join(__dirname, './bonus.worker'))
bonusQueue.process(JOB_DISTRIBUTE_DAILY_CASHBACK, 1, path.join(__dirname, './dailyCashback.worker'))
bonusQueue.process(JOB_EXPIRE_BONUS, 1, path.join(__dirname, './expireBonus.worker'))
