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
    attempts: 5,
    backoff: 60000,
    removeOnComplete: 1000
  }
}

export const atomicRouletteQueue = new Bull('AtomicRoulette-Queue', {
  ...opts
})

export const JOB_ATOMIC_ROULETTE_GAME_START_ROUND = 'AtomicRouletteStartRound'
export const JOB_ATOMIC_ROULETTE_START_TIMER = 'AtomicRouletteStartTimer'
export const JOB_ATOMIC_ROULETTE_RESULT = 'AtomicRouletteResult'
export const JOB_ATOMIC_ROULETTE_STOP_ROUND = 'AtomicRouletteStopRound'
export const JOB_RESTART_ATOMIC_ROULETTE = 'RestartAtomicRoulette'
