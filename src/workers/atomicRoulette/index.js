import path from 'path'
import { atomicRouletteQueue, JOB_ATOMIC_ROULETTE_GAME_START_ROUND, JOB_ATOMIC_ROULETTE_RESULT, JOB_ATOMIC_ROULETTE_START_TIMER, JOB_ATOMIC_ROULETTE_STOP_ROUND, JOB_RESTART_ATOMIC_ROULETTE } from '../../queues/atomicRoulette.queue'

atomicRouletteQueue.process(JOB_ATOMIC_ROULETTE_GAME_START_ROUND, 10, path.join(__dirname, './atomicRouletteStartRound.worker'))

atomicRouletteQueue.process(JOB_ATOMIC_ROULETTE_START_TIMER, 10, path.join(__dirname, './atomicRouletteStartTimer.worker'))

atomicRouletteQueue.process(JOB_ATOMIC_ROULETTE_RESULT, 10, path.join(__dirname, './atomicRouletteResult.worker'))

atomicRouletteQueue.process(JOB_ATOMIC_ROULETTE_STOP_ROUND, 10, path.join(__dirname, './atomicRouletteStopRound.worker'))

atomicRouletteQueue.process(JOB_RESTART_ATOMIC_ROULETTE, 10, path.join(__dirname, './restartAtomicRoulette.worker'))
