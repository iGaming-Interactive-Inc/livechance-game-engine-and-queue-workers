import { sendResponse } from '../../helpers/response.helpers'
import SendCustomMailService from '../../services/mail/sendCustomMail.service'
import SendEmailForPreviewService from '../../services/mail/sendEmailForPreview.service'
import SendMailService from '../../services/mail/sendMail.service'
import SendOtpMailService from '../../services/mail/sendOtpMail.service'
import SendScheduledMailService from '../../services/mail/sendScheduledMail.service'

/**
 * Mail Controller for handling all the request of /mail path
 *
 * @export
 * @class MailController
 */
export default class MailController {
  /**
   * Controller method to handle the request for /send-mail path
   *
   * @static
   * @param {object} req - object contains all the request params sent from the client
   * @param {object} res - object contains all the response params sent to the client
   * @param {function} next - function to execute next middleware
   * @memberof MailController
   */
  static async sendMail (req, res, next) {
    try {
      const { result, successful, errors } = await SendMailService.execute(req.body, req.context)
      sendResponse({ req, res, next }, { result, successful, serviceErrors: errors })
    } catch (error) {
      next(error)
    }
  }

  /**
   * Controller method to handle the request for /send-scheduled-mail path
   *
   * @static
   * @param {object} req - object contains all the request params sent from the client
   * @param {object} res - object contains all the response params sent to the client
   * @param {function} next - function to execute next middleware
   * @memberof MailController
   */
  static async sendScheduledMail (req, res, next) {
    try {
      const { result, successful, errors } = await SendScheduledMailService.execute(req.body, req.context)
      sendResponse({ req, res, next }, { result, successful, serviceErrors: errors })
    } catch (error) {
      next(error)
    }
  }

  /**
   * Controller method to handle the request for /send-mail-preview path
   *
   * @static
   * @param {object} req - object contains all the request params sent from the client
   * @param {object} res - object contains all the response params sent to the client
   * @param {function} next - function to execute next middleware
   * @memberof MailController
   */
  static async sendMailPreview (req, res, next) {
    try {
      const { result, successful, errors } = await SendEmailForPreviewService.execute(req.body, req.context)
      sendResponse({ req, res, next }, { result, successful, serviceErrors: errors })
    } catch (error) {
      next(error)
    }
  }

  static async sendCustomMail (req, res, next) {
    try {
      const { result, successful, errors } = await SendCustomMailService.execute(req.body, req.context)
      sendResponse({ req, res, next }, { result, successful, serviceErrors: errors })
    } catch (error) {
      next(error)
    }
  }

  static async sendOtpMail (req, res, next) {
    try {
      const { result, successful, errors } = await SendOtpMailService.execute(req.body, req.context)
      sendResponse({ req, res, next }, { result, successful, serviceErrors: errors })
    } catch (error) {
      next(error)
    }
  }
}
