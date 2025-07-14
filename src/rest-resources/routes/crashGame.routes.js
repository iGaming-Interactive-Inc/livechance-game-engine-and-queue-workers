import express from 'express'
import CrashGameController from '../controllers/crashGame.controller'

const crashGameRouter = express.Router()

crashGameRouter.get('/restart', CrashGameController.restartCrashGame)

export default crashGameRouter
