import crypto from 'crypto'

export const verifyHMACSignature = (data, signature, secretKey) => {
  const message = JSON.stringify(data)
  const computedSignature = crypto.createHmac('sha256', secretKey).update(message).digest('hex')
  return signature === computedSignature
}
