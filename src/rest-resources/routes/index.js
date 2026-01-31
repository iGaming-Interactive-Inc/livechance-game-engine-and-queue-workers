
import AWS from 'aws-sdk'
import express from 'express'
import onHealthCheck from '../../libs/onHealthCheck'
import basicAuthenticationMiddleware from '../middlewares/basicAuthentication.middleware'
import signatureVerificationMiddleWare from '../middlewares/signatureVerification.middleware'
import affiliatesRoutes from './affiliate.routes'
import apiRouter from './api'
import atomicRouletteRoutes from './atomicRoulette.routes'
import bonusRoutes from './bonus.routes'
import crashGameRoutes from './crashGame.routes'
import dashboardRoutes from './dashboard.routes'

const router = express.Router()

// // Configure AWS region if provided via env
// if (process.env.AWS_S3_REGION) {
//   AWS.config.update({ region: process.env.AWS_S3_REGION })
// }
const s3 = new AWS.S3()
const BUILD_INFO_BUCKET = process.env.BUILD_INFO_BUCKET
const ENVIRONMENT = process.env.NODE_ENV // or your env naming logic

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

router.get('/build-info', basicAuthenticationMiddleware, async (req, res) => {
  try {
    const key = `build-info/${ENVIRONMENT}.json`

    const data = await s3.getObject({
      Bucket: BUILD_INFO_BUCKET,
      Key: key
    }).promise()
    console.log('✌️data --->', data)

    const buildInfo = JSON.parse(data.Body.toString('utf-8'))
    console.log('✌️buildInfo --->', buildInfo)
    res.json(buildInfo)
  } catch (err) {
    console.log('✌️err --->', err)
    res.status(503).json({
      error: 'build_info_unavailable'
    })
  }
})

export default router
