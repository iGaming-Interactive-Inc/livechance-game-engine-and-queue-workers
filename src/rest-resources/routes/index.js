import express from 'express'
import onHealthCheck from '../../libs/onHealthCheck'
import basicAuthenticationMiddleware from '../middlewares/basicAuthentication.middleware'
import apiRouter from './api'
import bonusRoutes from './bonus.routes'
import crashGameRoutes from './crashGame.routes'
import atomicRouletteRoutes from './atomicRoulette.routes'
import dashboardRoutes from './dashboard.routes'
import affiliatesRoutes from './affiliate.routes'
import signatureVerificationMiddleWare from '../middlewares/signatureVerification.middleware'

const router = express.Router()

router.use('/crash-game', basicAuthenticationMiddleware, crashGameRoutes)
router.use('/atomic-roulette', signatureVerificationMiddleWare, atomicRouletteRoutes)
router.use('/dashboard', basicAuthenticationMiddleware, dashboardRoutes)
router.use('/bonus', basicAuthenticationMiddleware, bonusRoutes)
router.use('/affiliates', basicAuthenticationMiddleware, affiliatesRoutes)
router.use('/api', apiRouter)

router.get('/health-check', async (req, res, next) => {
  try {
    const response = await onHealthCheck()
    res.json(response)
  } catch (error) {
    res.status(503)
    res.send()
  }
})

export default router
