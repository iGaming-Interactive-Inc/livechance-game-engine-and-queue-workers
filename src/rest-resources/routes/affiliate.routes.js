import express from 'express'
import requestValidationMiddleware from '../middlewares/requestValidation.middleware'
import responseValidationMiddleware from '../middlewares/responseValidation.middleware'
import AffiliateController from '../controllers/affiliate.controller'

const affiliatesRoutes = express.Router()

affiliatesRoutes
  .route('/distribute-affiliate-commision')
  .get(
    requestValidationMiddleware(),
    AffiliateController.distributeAffiliateSettlement,
    responseValidationMiddleware()
  )

export default affiliatesRoutes
