import express from 'express'
import BonusController from '../controllers/bonus.controller'
import requestValidationMiddleware from '../middlewares/requestValidation.middleware'
import responseValidationMiddleware from '../middlewares/responseValidation.middleware'

const bonusRoutes = express.Router()

bonusRoutes
  .route('/distribute-referral-bonus')
  .get(
    requestValidationMiddleware(),
    BonusController.distributeReferralBonus,
    responseValidationMiddleware()
  )

export default bonusRoutes
