import ServiceBase from '../../libs/serviceBase'
import ajv from '../../libs/ajv'
import { JOB_CALCULATE_XP, xpQueue } from '../../queues/xpQueues.queue'

const schema = {
  type: 'object',
  properties: {
    userId: { type: 'integer' },
    betId: { type: 'integer' },
    game: { type: 'string' },
    totalXpEarned: { type: 'number' }
  },
  required: ['userId', 'betId', 'game', 'totalXpEarned']
}

const constraints = ajv.compile(schema)

export default class CalculateXpService extends ServiceBase {
  get constraints () {
    return constraints
  }

  async run () {
    const { userId, betId, game, totalXpEarned } = this.args

    // Add job to XP Queue
    await xpQueue.add(JOB_CALCULATE_XP, {
      userId,
      betId,
      game,
      totalXpEarned
    }, { priority: 1 })

    return { message: 'XP calculation job added to queue', userId, betId, totalXpEarned }
  }
}
