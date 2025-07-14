import ejs from 'ejs'
import ServiceBase from '../../libs/serviceBase'
import { emailQueue, JOB_SEND_MAIL } from '../../queues/email.queue'
import ajv from '../../libs/ajv'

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

export default class SendMailService extends ServiceBase {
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
      { email, subject: crmTemplate.subject, htmlTemplate: htmlTemplate(emailDynamicData) },
      { priority: 1 }
    )

    return { message: 'Mail is sent. Please check.' }
  }
}
