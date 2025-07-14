import ejs from 'ejs'
import ajv from '../../libs/ajv'
import ServiceBase from '../../libs/serviceBase'
import { emailQueue, JOB_SEND_MAIL } from '../../queues/email.queue'

const schema = {
  type: 'object',
  properties: {
    email: { type: 'string' },
    subject: { type: 'string' },
    content: { type: 'string' }
  },
  required: ['email', 'subject', 'content']
}

const constraints = ajv.compile(schema)

/**
 * Provides service to send email template for preview
 * @class SendEmailForPreviewService
 * @extends {ServiceBase}
 */
export default class SendCustomMailService extends ServiceBase {
  get constraints () {
    return constraints
  }

  async run () {
    const { email, subject, content } = this.args
    const htmlTemplate = ejs.compile(content)

    try {
      emailQueue.add(JOB_SEND_MAIL,
        { email, subject, htmlTemplate: htmlTemplate(content) },
        { priority: 1 }
      )
      return {
        message: 'Mail sent successfully.'
      }
    } catch (e) {
      return this.addError('SomethingWentWrongErrorType', 'SomethingWentWrong')
    }
  }
}
