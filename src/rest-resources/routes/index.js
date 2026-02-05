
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
import { GetObjectCommand } from '@aws-sdk/client-s3'
import { streamToString } from '../../utils/aws.util'
import s3 from '../../configs/aws.config'

const router = express.Router()

const BUILD_INFO_BUCKET = process.env.AWS_S3_BUCKET_NAME
console.log('✌️BUILD_INFO_BUCKET --->', BUILD_INFO_BUCKET);
const ENVIRONMENT = process.env.NODE_ENV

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

router.get('/build-info', async (req, res, next) => {
  try {
    const key = `build-info/${ENVIRONMENT}.json`
    console.log('✌️key --->', key)

    const command = new GetObjectCommand({
      Bucket: BUILD_INFO_BUCKET,
      Key: key
    })

    const data = await s3.send(command)
    console.log('✌️data --->', data)

    const body = await streamToString(data.Body)
    const buildInfo = JSON.parse(body)
    // remove image from response payload
    if (buildInfo && typeof buildInfo === 'object') {
      delete buildInfo.image
    }
    console.log('✌️buildInfo --->', buildInfo)
    res.json(buildInfo)
  } catch (err) {
    console.log('✌️err --->', err)
    console.error('build-info error:', err)
    res.status(503).json({ error: 'build_info_unavailable' })
  }
})

export default router
