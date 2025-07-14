import express from 'express'
import AtomicRouletteController from '../controllers/atomicRoulette.controller'

const atomicRouletteRoutes = express.Router()

atomicRouletteRoutes.post('/restart', AtomicRouletteController.restartAtomicRoulette)

export default atomicRouletteRoutes
