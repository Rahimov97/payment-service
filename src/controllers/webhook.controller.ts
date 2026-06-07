import { NextFunction, Request, Response } from 'express'
import { handleWebhook } from '../services/webhook.service'
import { ApiError } from '../utils/apiError'

export async function webhookController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (!Buffer.isBuffer(req.body)) {
      throw new ApiError(400, 'Webhook body must be raw buffer')
    }

    const result = await handleWebhook({
      rawBody: req.body,
      signature: req.header('X-Signature'),
      timestamp: req.header('X-Timestamp'),
      nonce: req.header('X-Nonce')
    })

    res.json(result)
  } catch (error) {
    next(error)
  }
}