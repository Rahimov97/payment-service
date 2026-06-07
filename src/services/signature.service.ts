import crypto from 'crypto'

export function createHmacSignature(rawBody: Buffer, secret: string): string {
  return crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex')
}

export function verifyHmacSignature(
  rawBody: Buffer,
  secret: string,
  receivedSignature: string
): boolean {
  const expectedSignature = createHmacSignature(rawBody, secret)

  const normalizedReceivedSignature = receivedSignature.startsWith('sha256=')
    ? receivedSignature.slice('sha256='.length)
    : receivedSignature

  const expectedBuffer = Buffer.from(expectedSignature, 'hex')
  const receivedBuffer = Buffer.from(normalizedReceivedSignature, 'hex')

  if (expectedBuffer.length !== receivedBuffer.length) {
    return false
  }

  return crypto.timingSafeEqual(expectedBuffer, receivedBuffer)
}