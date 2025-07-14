import path from 'path'
import { atomicRouletteBetResolverQueue, JOB_ATOMIC_ROULETTE_RESOLVE_ALL_BETS } from '../../queues/atomicRouletteBetResolver.queue'

atomicRouletteBetResolverQueue.process(JOB_ATOMIC_ROULETTE_RESOLVE_ALL_BETS, 1, path.join(__dirname, './atomicRouletteResolveAllBets.worker'))
