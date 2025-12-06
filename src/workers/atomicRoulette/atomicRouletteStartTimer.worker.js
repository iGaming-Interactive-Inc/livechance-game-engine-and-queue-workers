import Timer from 'easytimer.js'
import models, { sequelize } from '../../db/models'
import '../../json-schemas'
import '../../libs/setUpGraceFullShutDown'
import WorkerBase from '../../libs/workerBase'
import { JOB_ATOMIC_ROULETTE_RESULT, atomicRouletteQueue } from '../../queues/atomicRoulette.queue'
import GetAllAtomicRoulettePlacedBetsService from '../../services/game/atomicRoulette/getAllAtomicRoulettePlacedBets.service'
import AtomicRouletteEmitter from '../../socket-resources/emitters/atomicRoulette.emitter'
import { ATOMIC_ROULETTE_BET_TYPES } from '../../libs/constants'

class AtomicRouletteStartTimerWorker extends WorkerBase {
  async run () {
    const jobData = this.args.job.data
    const isCreatorMode = jobData?.isCreatorMode || false
    const timerInstance = new Timer()

    const bets = await GetAllAtomicRoulettePlacedBetsService.run({ roundId: jobData.roundId, betType: ATOMIC_ROULETTE_BET_TYPES.USER_BET }, { dbModels: models, sequelize })
    const hostBets = await GetAllAtomicRoulettePlacedBetsService.run({ roundId: jobData.roundId, betType: ATOMIC_ROULETTE_BET_TYPES.HOST_BET }, { dbModels: models, sequelize })
    AtomicRouletteEmitter.emitAtomicRoulettePlacedBets({ bets, meetingId: jobData.meetingId })
    AtomicRouletteEmitter.emitAtomicRouletteHostPlacedBets({ hostBets, meetingId: jobData.meetingId })

    timerInstance.addEventListener('stopped', async () => {
      AtomicRouletteEmitter.emitAtomicRouletteWaitingTimer({ betHold: true, runningStatus: false, seconds: 0, roundId: jobData.roundId, meetingId: jobData.meetingId })
      await atomicRouletteQueue.add(JOB_ATOMIC_ROULETTE_RESULT, {
        roundId: jobData.roundId,
        id: jobData.id,
        userId: jobData.userId,
        meetingId: jobData.meetingId,
        isCreatorMode
      }, {
        priority: 1,
        jobId: `${JOB_ATOMIC_ROULETTE_RESULT}: UserId-${jobData.userId}-MeetingId-${jobData.meetingId}-RoundId-${jobData.id}`
      })
    })

    timerInstance.addEventListener('started', () => {
      AtomicRouletteEmitter.emitAtomicRouletteWaitingTimer({ betHold: false, runningStatus: true, ...timerInstance.getTotalTimeValues(), roundId: jobData.roundId, meetingId: jobData.meetingId })
    })

    timerInstance.start({
      startValues: [0, 20, 0, 0, 0],
      precision: 'seconds',
      countdown: true,
      callback: () => {
        AtomicRouletteEmitter.emitAtomicRouletteWaitingTimer({ betHold: false, runningStatus: true, ...timerInstance.getTotalTimeValues(), roundId: jobData.roundId, meetingId: jobData.meetingId })
      }
    })
  }
}

export default async (job) => {
  const result = await AtomicRouletteStartTimerWorker.run({ job })
  return result
}
