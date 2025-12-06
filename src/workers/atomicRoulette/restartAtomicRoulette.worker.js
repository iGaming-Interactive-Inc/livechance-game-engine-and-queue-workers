import models, { sequelize } from '../../db/models'
import { ROULETTE_GAME_STATE } from '../../libs/constants'
import '../../libs/setUpGraceFullShutDown'
import WorkerBase from '../../libs/workerBase'
import { JOB_ATOMIC_ROULETTE_GAME_START_ROUND, JOB_ATOMIC_ROULETTE_RESULT, atomicRouletteQueue } from '../../queues/atomicRoulette.queue'
import GetCurrentAtomicRouletteStateService from '../../services/game/atomicRoulette/getCurrentAtomicRouletteState.service'
import { getDelayToNextInterval } from '../../utils/atomicRoulette.utils'

class RestartAtomicRouletteWorker extends WorkerBase {
  async run () {
    const { userId, meetingId, isCreatorMode = false } = this.args.job.data

    const result = await GetCurrentAtomicRouletteStateService.run({ userId, meetingId }, { dbModels: models, sequelize })
    if (!result) {
      const roundCount = await models.AtomicRouletteRoundDetail.count({ where: { userId } })
      atomicRouletteQueue.add(JOB_ATOMIC_ROULETTE_GAME_START_ROUND, { JOB_ATOMIC_ROULETTE_GAME_START_ROUND, userId, meetingId, isCreatorMode }, {
        priority: 1,
        delay: getDelayToNextInterval(),
        jobId: `${JOB_ATOMIC_ROULETTE_GAME_START_ROUND}: UserId-${userId}-MeetingId-${meetingId}-RoundId-${roundCount}`
      })
      return
    }

    const { roundId, id, roundState } = result
    let job

    switch (roundState) {
      case ROULETTE_GAME_STATE.STOPPED:
        console.log('start new round', +id + 1)
        job = await atomicRouletteQueue.getJob(`${JOB_ATOMIC_ROULETTE_GAME_START_ROUND}: UserId-${userId}-MeetingId-${meetingId}-RoundId-${+id + 1}`)

        if (job && job.returnvalue === null) {
          await job.moveToFailed('Forced', true)
          await job.remove()
        }

        atomicRouletteQueue.add(JOB_ATOMIC_ROULETTE_GAME_START_ROUND, { JOB_ATOMIC_ROULETTE_GAME_START_ROUND, userId, meetingId, isCreatorMode }, {
          priority: 1,
          delay: getDelayToNextInterval(),
          jobId: `${JOB_ATOMIC_ROULETTE_GAME_START_ROUND}: UserId-${userId}-MeetingId-${meetingId}-RoundId-${+id + 1}`
        })
        break
      case ROULETTE_GAME_STATE.STARTED:
        console.log('betting stopped')
        job = await atomicRouletteQueue.getJob(`${JOB_ATOMIC_ROULETTE_RESULT}: UserId-${userId}-MeetingId-${meetingId}-RoundId-${id}`)

        if (job && job.returnvalue === null) {
          await job.moveToFailed('Forced', true)
          await job.remove()
        }
        atomicRouletteQueue.add(JOB_ATOMIC_ROULETTE_RESULT, { roundId, id, userId, meetingId, isCreatorMode }, {
          priority: 1,
          delay: getDelayToNextInterval() + (20 * 1000),
          jobId: `${JOB_ATOMIC_ROULETTE_RESULT}: UserId-${userId}-MeetingId-${meetingId}-RoundId-${id}`
        })
        break
    }
    return true
  }
}

export default async (job) => {
  const result = await RestartAtomicRouletteWorker.run({ job })
  return result
}
