import ejs from 'ejs'
import moment from 'moment'
import { Op } from 'sequelize'
import ServiceBase from '../../libs/serviceBase'
import { emailQueue, JOB_SEND_MAIL } from '../../queues/email.queue'
import ajv from '../../libs/ajv'

const schema = {
  type: 'object',
  properties: {
    crmId: { type: 'string' },
    userCategory: { type: 'string' },
    emailTimeSchedule: { type: 'string' }
  },
  required: ['crmId', 'userCategory', 'emailTimeSchedule']
}

const constraints = ajv.compile(schema)

const USER_FILTER_FOR_MAIL = {
  ALL_USERS: 'ALL_USERS',
  ALL_ACTIVE_USERS: 'ALL_ACTIVE_USERS',
  LAST_ACTIVE_USERS_FROM_PAST_ONE_WEEK: 'LAST_ACTIVE_USERS_FROM_PAST_ONE_WEEK',
  LAST_ACTIVE_USERS_FROM_PAST_ONE_MONTH: 'LAST_ACTIVE_USERS_FROM_PAST_ONE_MONTH',
  LAST_ACTIVE_USERS_FROM_PAST_THREE_MONTHS: 'LAST_ACTIVE_USERS_FROM_PAST_THREE_MONTHS',
  LAST_ACTIVE_USERS_FROM_PAST_SIX_MONTHS: 'LAST_ACTIVE_USERS_FROM_PAST_SIX_MONTHS',
  LAST_ACTIVE_USERS_FROM_PAST_ONE_YEAR: 'LAST_ACTIVE_USERS_FROM_PAST_ONE_YEAR',
  ALL_INACTIVE_USERS: 'ALL_INACTIVE_USERS',
  LAST_INACTIVE_USERS_FROM_PAST_ONE_WEEK: 'LAST_INACTIVE_USERS_FROM_PAST_ONE_WEEK',
  LAST_INACTIVE_USERS_FROM_PAST_ONE_MONTH: 'LAST_INACTIVE_USERS_FROM_PAST_ONE_MONTH',
  LAST_INACTIVE_USERS_FROM_PAST_THREE_MONTHS: 'LAST_INACTIVE_USERS_FROM_PAST_THREE_MONTHS',
  LAST_INACTIVE_USERS_FROM_PAST_SIX_MONTHS: 'LAST_INACTIVE_USERS_FROM_PAST_SIX_MONTHS',
  LAST_INACTIVE_USERS_FROM_PAST_ONE_YEAR: 'LAST_INACTIVE_USERS_FROM_PAST_ONE_YEAR'
}

const durationMappingByUserCategory = new Map([
  [USER_FILTER_FOR_MAIL.ALL_USERS, {}],
  [USER_FILTER_FOR_MAIL.ALL_ACTIVE_USERS, { active: true }],
  [USER_FILTER_FOR_MAIL.LAST_ACTIVE_USERS_FROM_PAST_ONE_WEEK, { active: true, lastLogin: { [Op.between]: [moment().subtract(7, 'days'), moment()] } }],
  [USER_FILTER_FOR_MAIL.LAST_ACTIVE_USERS_FROM_PAST_ONE_MONTH, { active: true, lastLogin: { [Op.between]: [moment().subtract(1, 'months'), moment()] } }],
  [USER_FILTER_FOR_MAIL.LAST_ACTIVE_USERS_FROM_PAST_THREE_MONTHS, { active: true, lastLogin: { [Op.between]: [moment().subtract(3, 'months'), moment()] } }],
  [USER_FILTER_FOR_MAIL.LAST_ACTIVE_USERS_FROM_PAST_SIX_MONTHS, { active: true, lastLogin: { [Op.between]: [moment().subtract(6, 'months'), moment()] } }],
  [USER_FILTER_FOR_MAIL.LAST_ACTIVE_USERS_FROM_PAST_ONE_YEAR, { active: true, lastLogin: { [Op.between]: [moment().subtract(1, 'years'), moment()] } }],
  [USER_FILTER_FOR_MAIL.ALL_INACTIVE_USERS, { active: false }],
  [USER_FILTER_FOR_MAIL.LAST_INACTIVE_USERS_FROM_PAST_ONE_WEEK, { active: false, lastLogin: { [Op.between]: [moment().subtract(7, 'days'), moment()] } }],
  [USER_FILTER_FOR_MAIL.LAST_INACTIVE_USERS_FROM_PAST_ONE_MONTH, { active: false, lastLogin: { [Op.between]: [moment().subtract(1, 'months'), moment()] } }],
  [USER_FILTER_FOR_MAIL.LAST_INACTIVE_USERS_FROM_PAST_THREE_MONTHS, { active: false, lastLogin: { [Op.between]: [moment().subtract(3, 'months'), moment()] } }],
  [USER_FILTER_FOR_MAIL.LAST_INACTIVE_USERS_FROM_PAST_SIX_MONTHS, { active: false, lastLogin: { [Op.between]: [moment().subtract(6, 'months'), moment()] } }],
  [USER_FILTER_FOR_MAIL.LAST_INACTIVE_USERS_FROM_PAST_ONE_YEAR, { active: false, lastLogin: { [Op.between]: [moment().subtract(1, 'years'), moment()] } }]
])

export default class SendScheduledMailService extends ServiceBase {
  get constraints () {
    return constraints
  }

  async run () {
    const {
      dbModels: {
        User: UserModel,
        CrmTemplate: CrmTemplateModel
      },
      sequelizeTransaction
    } = this.context

    const { crmId, userCategory, emailTimeSchedule } = this.args
    const filterUsers = durationMappingByUserCategory.get(userCategory || USER_FILTER_FOR_MAIL.ALL_USERS)

    const users = await UserModel.findAll({
      where: filterUsers,
      raw: true,
      transaction: sequelizeTransaction
    })

    const crmTemplate = await CrmTemplateModel.findOne({
      where: { id: crmId },
      raw: true,
      transaction: sequelizeTransaction
    })

    const currentTime = moment()
    const scheduledTime = moment(emailTimeSchedule)
    const timeDiff = scheduledTime.diff(currentTime)

    const htmlTemplate = ejs.compile(crmTemplate.content)

    users.forEach(user => {
      const emailData = {
        appName: 'Live-Chance',
        name: user.userName || 'User'
      }

      if (timeDiff > 0) {
        emailQueue.add(JOB_SEND_MAIL,
          {
            email: user.email,
            subject: crmTemplate.subject,
            htmlTemplate: htmlTemplate(emailData)
          },
          {
            priority: 1,
            delay: timeDiff
          }
        )
      }
    })

    return { message: 'Mail scheduled in the queue' }
  }
}
