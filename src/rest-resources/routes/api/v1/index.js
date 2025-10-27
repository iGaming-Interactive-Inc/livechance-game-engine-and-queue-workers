import express from 'express'
import demoRoutes from './demo.routes'
import mailRoutes from './mail.routes'
import xpRoutes from './xp.routes'

const v1Router = express.Router()

v1Router.use('/demo', demoRoutes)
v1Router.use('/mail', mailRoutes)
v1Router.use('/xp', xpRoutes)

export default v1Router
