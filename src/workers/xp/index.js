import path from 'path'
import { JOB_CALCULATE_XP, JOB_RECALCULATE_XP, xpQueue } from '../../queues/xpQueues.queue'


xpQueue.process(JOB_CALCULATE_XP, 1, path.join(__dirname, './xp.worker'))
xpQueue.process(JOB_RECALCULATE_XP, 1, path.join(__dirname, './xp.worker'))

console.log('🎯 XP Worker registered for XP calculation and recalculation jobs.')
