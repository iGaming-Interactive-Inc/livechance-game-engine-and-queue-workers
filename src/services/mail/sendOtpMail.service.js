import ejs from 'ejs'
import ajv from '../../libs/ajv'
import ServiceBase from '../../libs/serviceBase'
import { emailQueue, JOB_SEND_MAIL } from '../../queues/email.queue'

const schema = {
  type: 'object',
  properties: {
    crmId: { type: 'string' },
    email: { type: 'string' },
    emailDynamicData: { type: 'object' }
  },
  required: ['crmId', 'email', 'emailDynamicData']
}

const constraints = ajv.compile(schema)

export default class SendOtpMailService extends ServiceBase {
  get constraints () {
    return constraints
  }

  async run () {
    const {
      dbModels: { CrmTemplate: CrmTemplateModel },
      sequelizeTransaction
    } = this.context

    const { crmId, email, emailDynamicData } = this.args

    const crmTemplate = await CrmTemplateModel.findOne({
      where: { id: crmId },
      raw: true,
      transaction: sequelizeTransaction
    })

    const htmlTemplate = ejs.compile(crmTemplate.content)

    emailQueue.add(JOB_SEND_MAIL,
      { email, subject: emailDynamicData.subject, htmlTemplate: htmlTemplate(emailDynamicData) },
      { priority: 1 }
    )

    return { message: 'Mail is sent. Please check.' }
  }
}
