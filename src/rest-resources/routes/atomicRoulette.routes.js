import express from 'express'
import AtomicRouletteController from '../controllers/atomicRoulette.controller'
import contextMiddleware from '../middlewares/context.middleware'
import requestValidationMiddleware from '../middlewares/requestValidation.middleware'
import responseValidationMiddleware from '../middlewares/responseValidation.middleware'

const atomicRouletteRoutes = express.Router()

atomicRouletteRoutes.post('/restart', AtomicRouletteController.restartAtomicRoulette)

const endStreamSchema = {
  bodySchema: {
    type: 'object',
    properties: {
      userId: { type: ['number', 'string'] },
      meetingId: { type: 'string' }
    },
    required: ['userId', 'meetingId']
  },
  responseSchema: {
    default: {
      type: 'object',
      properties: {
        message: { type: 'string' }
      },
      required: ['message']
    }
  }
}

atomicRouletteRoutes.post(
  '/end-stream-from-admin',
  contextMiddleware(true),
  requestValidationMiddleware(endStreamSchema),
  AtomicRouletteController.endStreamFromAdmin,
  responseValidationMiddleware(endStreamSchema)
)

export default atomicRouletteRoutes
