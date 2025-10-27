import express from 'express'

import contextMiddleware from '../../../middlewares/context.middleware'
import requestValidationMiddleware from '../../../middlewares/requestValidation.middleware'
import XpController from '../../../controllers/xp.controller'
import responseValidationMiddleware from '../../../middlewares/responseValidation.middleware'


const xpRoutes = express.Router()

xpRoutes
  .route('/calculate')
  .post(
    contextMiddleware(true),
    requestValidationMiddleware(),
    XpController.calculateXp,
    responseValidationMiddleware()
  )

export default xpRoutes
