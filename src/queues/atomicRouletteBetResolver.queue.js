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

export const

  atomicRouletteBetResolverQueue = new Bull('AtomicRouletteBetResolver-Queue', {
    ...opts
  })

export const JOB_ATOMIC_ROULETTE_RESOLVE_ALL_BETS = 'AtomicRouletteResolveAllBets'
