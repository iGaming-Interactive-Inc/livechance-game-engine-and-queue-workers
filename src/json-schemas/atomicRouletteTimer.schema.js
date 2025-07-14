import ajv from '../libs/ajv'

const atomicRouletteTimerSchema = {
  $id: '/atomicRouletteTimer.json',
  type: 'object',
  properties: {
    seconds: { type: 'number' },
    secondTenths: { type: 'number' },
    runningStatus: { type: 'boolean' },
    betHold: { type: 'boolean' },
    roundId: { type: 'string' }
  }
}

ajv.addSchema(atomicRouletteTimerSchema)
