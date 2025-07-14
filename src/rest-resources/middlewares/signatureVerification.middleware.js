import config from '../../configs/app.config'
import BaseError from '../../errors/base.error'
import { verifyHMACSignature } from '../../helpers/encryption.helpers'
import { InvalidSignatureErrorType } from '../../libs/errorTypes'

/**
 *
 * @memberof Rest Middleware
 * @export
 * @name signatureVerificationMiddleWare
 * @param {*} req
 * @param {*} res
 * @param {*} next
 */
export default function signatureVerificationMiddleWare (req, res, next) {
  const secretKey = config.get('game_engine_request_validation_security_key')
  const isValid = verifyHMACSignature(req.body, req.headers['x-request-sign'], secretKey)
  next(isValid ? undefined : new BaseError(InvalidSignatureErrorType))
}
