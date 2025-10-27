import { sendResponse } from '../../helpers/response.helpers'
import CalculateXpService from '../../services/xp/calculateXp.service.'

export default class XpController {
  static async calculateXp (req, res, next) {
    try {
      const { result, successful, errors } = await CalculateXpService.execute(req.body, req.context)
      sendResponse({ req, res, next }, { result, successful, serviceErrors: errors })
    } catch (err) {
      next(err)
    }
  }
}
