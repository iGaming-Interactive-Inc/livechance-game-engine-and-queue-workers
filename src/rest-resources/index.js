import bodyParser from 'body-parser'
import express from 'express'
import helmet from 'helmet'
import i18n from '../libs/i18n'
import routes from '../rest-resources/routes'
import errorHandlerMiddleware from './middlewares/errorHandler.middleware'

const app = express()

app.use(helmet({ contentSecurityPolicy: false }))

app.use(bodyParser.json())

app.use(i18n.init)

app.use(routes)

app.use(async (req, res) => {
  res.status(404).json({ status: 'Not Found' })
})

app.use(errorHandlerMiddleware)

export default app
