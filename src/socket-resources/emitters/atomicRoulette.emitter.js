import Flatted from 'flatted'
import APIError from '../../errors/api.error'
import { validateData } from '../../helpers/ajv.helpers'
import '../../json-schemas'
import ajv from '../../libs/ajv'
import { SOCKET_EMITTERS, SOCKET_NAMESPACES } from '../../libs/constants'
import { SocketResponseValidationErrorType } from '../../libs/errorTypes'
import Logger from '../../libs/logger'
import socketEmitter from '../../libs/socketEmitter'

const atomicRoulettePlacedBetsSchema = {
  type: 'array',
  items: {
    $ref: '/atomicRouletteBet.json#'
  }
}

const atomicRouletteHostPlacedBetsSchema = {
  type: 'array',
  items: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      userId: { type: 'string' },
      gameId: { type: 'string' },
      roundId: { type: ['string', 'null'] },
      betDetails: { type: 'array' },
      betAmount: { type: 'string' },
      winningNumber: { type: ['number', 'null'] },
      winningAmount: { type: ['number', 'null'] },
      result: { type: 'string' },
      currencyId: { type: 'string' },
      currentGameSettings: { type: 'object' },
      betType: { type: 'string' },
      extraData: { type: ['object', 'null'] },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' },
      user: { $ref: '/user.json' },
      hostUser: { $ref: '/user.json' }
    }
  }
}

const atomicRouletteRoundSchema = {
  $ref: '/atomicRouletteRoundDetail.json#'
}

const atomicRouletteRoundStartedSchema = {
  type: 'object',
  properties: {
    id: { $ref: '/atomicRouletteRoundDetail.json#/properties/id' },
    roundId: { $ref: '/atomicRouletteRoundDetail.json#/properties/roundId' },
    userId: { $ref: '/atomicRouletteRoundDetail.json#/properties/userId' },
    roundState: { $ref: '/atomicRouletteRoundDetail.json#/properties/roundState' },
    roundSignature: { $ref: '/atomicRouletteRoundDetail.json#/properties/roundSignature' },
    serverSeedHash: { $ref: '/atomicRouletteRoundDetail.json#/properties/serverSeedHash' },
    nextServerSeedHash: { $ref: '/atomicRouletteRoundDetail.json#/properties/nextServerSeedHash' },
    createdAt: { $ref: '/atomicRouletteRoundDetail.json#/properties/createdAt' }
  }
}

const atomicRouletteTimerSchema = {
  $ref: '/atomicRouletteTimer.json#'
}

ajv.addSchema(atomicRouletteTimerSchema, 'emitAtomicRouletteWaitingTimer')
ajv.addSchema(atomicRouletteRoundStartedSchema, 'emitAtomicRouletteRoundStarted')
ajv.addSchema(atomicRouletteRoundSchema, 'emitAtomicRouletteRoundStopped')
ajv.addSchema(atomicRouletteRoundSchema, 'emitAtomicRouletteRoundResult')
ajv.addSchema(atomicRoulettePlacedBetsSchema, 'emitAtomicRoulettePlacedBets')
ajv.addSchema(atomicRouletteHostPlacedBetsSchema, 'emitAtomicRouletteHostPlacedBets')

/**
 * Atomic Roulette Game Emitter for Emitting things related to the /atomic-roulette namespace
 *
 * @export
 * @class AtomicRouletteEmitter
 */
export default class AtomicRouletteEmitter {
  static async emitAtomicRouletteWaitingTimer (payload) {
    const room = '/MeetingId:' + payload.meetingId
    payload = Flatted.parse(Flatted.stringify(payload))
    try {
      const [isValid, errors] = validateData('emitAtomicRouletteWaitingTimer', payload)
      if (isValid) {
        socketEmitter.of(SOCKET_NAMESPACES.ATOMIC_ROULETTE).to(room).emit(SOCKET_EMITTERS.ATOMIC_ROULETTE_WAITING_TIMER, { data: payload })
      } else {
        Logger.info(SocketResponseValidationErrorType.name, { message: SocketResponseValidationErrorType.description, fault: errors })
      }
    } catch (error) {
      Logger.info('Error In Emitter', { message: 'Error in Emitter while emitting on Atomic Roulette Game Waiting Timer' })
      Logger.info('Actual Error', { exception: error })
    }
  }

  static async emitAtomicRouletteRoundResult (payload) {
    try {
      const room = '/MeetingId:' + payload.meetingId
      payload = Flatted.parse(Flatted.stringify(payload))
      const [isValid, errors] = validateData('emitAtomicRouletteRoundResult', payload.result)
      if (isValid) {
        socketEmitter.of(SOCKET_NAMESPACES.ATOMIC_ROULETTE).to(room).emit(SOCKET_EMITTERS.ATOMIC_ROULETTE_RESULT, { data: payload })
      } else {
        Logger.info(SocketResponseValidationErrorType.name, { message: SocketResponseValidationErrorType.description, fault: errors })
        socketEmitter.of(SOCKET_NAMESPACES.ATOMIC_ROULETTE).to(room).emit(SOCKET_EMITTERS.ATOMIC_ROULETTE_RESULT, new APIError())
      }
    } catch (error) {
      Logger.info('Error In Emitter', { message: 'Error in Emitter while emitting on Atomic Roulette result' })
      Logger.info('Actual Error', { exception: error })
    }
  }

  static async emitAtomicRoulettePlacedBets (payload) {
    try {
      const room = '/MeetingId:' + payload.meetingId
      payload = Flatted.parse(Flatted.stringify(payload))
      const [isValid, errors] = validateData('emitAtomicRoulettePlacedBets', payload.bets)
      if (isValid) {
        socketEmitter.of(SOCKET_NAMESPACES.ATOMIC_ROULETTE).to(room).emit(SOCKET_EMITTERS.ATOMIC_ROULETTE_PLACED_BETS, { data: payload })
      } else {
        Logger.info('Error In Emitter', { message: 'Validation Error', fault: errors })
      }
    } catch (error) {
      Logger.info('Error In Emitter', { message: 'Error in Emitter while emitting on Atomic Roulette Game Placed Bets' })
      Logger.info('Actual Error', { exception: error })
    }
  }

  static async emitAtomicRouletteHostPlacedBets (payload) {
    try {
      const room = '/MeetingId:' + payload.meetingId
      payload = Flatted.parse(Flatted.stringify(payload))
      const [isValid, errors] = validateData('emitAtomicRouletteHostPlacedBets', payload.hostBets)
      if (isValid) {
        socketEmitter.of(SOCKET_NAMESPACES.ATOMIC_ROULETTE).to(room).emit(SOCKET_EMITTERS.ATOMIC_ROULETTE_HOST_PLACED_BETS, { data: payload })
      } else {
        Logger.info('Error In Emitter', { message: 'Validation Error', fault: errors })
      }
    } catch (error) {
      Logger.info('Error In Emitter', { message: 'Error in Emitter while emitting on Atomic Roulette Game Placed Bets' })
      Logger.info('Actual Error', { exception: error })
    }
  }

  static async emitAtomicRouletteRoundStarted (payload) {
    try {
      const room = '/MeetingId:' + payload.meetingId
      payload = Flatted.parse(Flatted.stringify(payload))
      const [isValid, errors] = validateData('emitAtomicRouletteRoundStarted', payload.result)
      if (isValid) {
        socketEmitter.of(SOCKET_NAMESPACES.ATOMIC_ROULETTE).to(room).emit(SOCKET_EMITTERS.ATOMIC_ROULETTE_ROUND_STARTED, { data: payload })
      } else {
        Logger.info('Error In Emitter', { message: 'Validation Error', fault: errors })
      }
    } catch (error) {
      Logger.info('Error In Emitter', { message: 'Error in Emitter while emitting on Atomic Roulette Game Round Started' })
      Logger.info('Actual Error', { exception: error })
    }
  }

  static async emitAtomicRouletteRoundStopped (payload) {
    try {
      const room = '/MeetingId:' + payload.meetingId
      payload = Flatted.parse(Flatted.stringify(payload))
      const [isValid, errors] = validateData('emitAtomicRouletteRoundStopped', payload.result)
      if (isValid) {
        socketEmitter.of(SOCKET_NAMESPACES.ATOMIC_ROULETTE).to(room).emit(SOCKET_EMITTERS.ATOMIC_ROULETTE_ROUND_STOPPED, { data: payload })
      } else {
        Logger.info('Error In Emitter', { message: 'Validation Error', fault: errors })
      }
    } catch (error) {
      Logger.info('Error In Emitter', { message: 'Error in Emitter while emitting on Atomic Roulette Game Round Stopped' })
      Logger.info('Actual Error', { exception: error })
    }
  }

  static async emitAtomicRouletteStreamEnded (payload) {
    try {
      const room = '/MeetingId:' + payload.meetingId
      payload = Flatted.parse(Flatted.stringify(payload))
      const [isValid, errors] = validateData('emitMeetingEnded', payload)

      if (isValid) {
        socketEmitter
          .of(SOCKET_NAMESPACES.ATOMIC_ROULETTE)
          .to(room)
          .emit(SOCKET_EMITTERS.ATOMIC_ROULETTE_STREAM_ENDED, { data: payload })
      } else {
        Logger.info('Error In Emitter', { message: 'Validation Error', fault: errors })
      }
    } catch (error) {
      Logger.info('Error In Emitter', { message: 'Error in Emitter while emitting Meeting Ended notification' })
      Logger.info('Actual Error', { exception: error })
    }
  }
}
