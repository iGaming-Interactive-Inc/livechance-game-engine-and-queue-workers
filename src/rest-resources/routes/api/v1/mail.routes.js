import express from 'express'
import MailController from '../../../controllers/mail.controller'
import contextMiddleware from '../../../middlewares/context.middleware'
import requestValidationMiddleware from '../../../middlewares/requestValidation.middleware'
import responseValidationMiddleware from '../../../middlewares/responseValidation.middleware'

const mailRoutes = express.Router()

mailRoutes
  .route('/send-mail')
  .post(
    contextMiddleware(true),
    requestValidationMiddleware(),
    MailController.sendMail,
    responseValidationMiddleware()
  )

mailRoutes
  .route('/send-scheduled-mail')
  .post(
    contextMiddleware(true),
    requestValidationMiddleware(),
    MailController.sendScheduledMail,
    responseValidationMiddleware()
  )

mailRoutes
  .route('/send-mail-preview')
  .post(
    contextMiddleware(true),
    requestValidationMiddleware(),
    MailController.sendMailPreview,
    responseValidationMiddleware()
  )

mailRoutes
  .route('/send-custom-mail')
  .post(
    contextMiddleware(true),
    requestValidationMiddleware(),
    MailController.sendCustomMail,
    responseValidationMiddleware()
  )

mailRoutes
  .route('/send-otp-mail')
  .post(
    contextMiddleware(true),
    requestValidationMiddleware(),
    MailController.sendOtpMail,
    responseValidationMiddleware()
  )

export default mailRoutes
