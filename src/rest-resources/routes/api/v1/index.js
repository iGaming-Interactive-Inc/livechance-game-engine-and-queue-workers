import express from 'express'
import demoRoutes from './demo.routes'
import mailRoutes from './mail.routes'

const v1Router = express.Router()

v1Router.use('/demo', demoRoutes)
v1Router.use('/mail', mailRoutes)

export default v1Router
