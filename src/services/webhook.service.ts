import { Types } from 'mongoose'
import { z } from 'zod'
import { env } from '../config/env'
import { redisClient } from '../libs/redis'
import { BalanceOperationModel } from '../models/BalanceOperation'
import { InvoiceModel } from '../models/Invoice'
import { MerchantModel } from '../models/Merchant'
import { ApiError } from '../utils/apiError'
import { verifyHmacSignature } from './signature.service'

const webhookPayloadSchema = z.object({
  invoiceId: z.string().min(1),
  status: z.enum(['paid', 'failed'])
})

interface HandleWebhookInput {
  rawBody: Buffer
  signature?: string
  timestamp?: string
  nonce?: string
}

function assertValidTimestamp(timestamp?: string): void {
  if (!timestamp) {
    throw new ApiError(400, 'X-Timestamp header is required')
  }

  const timestampMs = Number(timestamp)

  if (!Number.isFinite(timestampMs)) {
    throw new ApiError(400, 'X-Timestamp must be a valid unix timestamp in milliseconds')
  }

  const now = Date.now()
  const diffSeconds = Math.abs(now - timestampMs) / 1000

  if (diffSeconds > env.WEBHOOK_TIME_TOLERANCE_SECONDS) {
    throw new ApiError(401, 'Webhook timestamp is expired')
  }
}

async function assertUniqueNonce(nonce?: string): Promise<void> {
  if (!nonce) {
    throw new ApiError(400, 'X-Nonce header is required')
  }

  const key = `webhook_nonce:${nonce}`

  const result = await redisClient.set(key, '1', {
    NX: true,
    EX: env.WEBHOOK_TIME_TOLERANCE_SECONDS
  })

  if (result !== 'OK') {
    throw new ApiError(409, 'Webhook nonce already used')
  }
}

function parsePayload(rawBody: Buffer) {
  try {
    return webhookPayloadSchema.parse(JSON.parse(rawBody.toString('utf8')))
  } catch {
    throw new ApiError(400, 'Invalid webhook payload')
  }
}

export async function handleWebhook(input: HandleWebhookInput) {
  if (!input.signature) {
    throw new ApiError(400, 'X-Signature header is required')
  }

  assertValidTimestamp(input.timestamp)

  const payload = parsePayload(input.rawBody)

  if (!Types.ObjectId.isValid(payload.invoiceId)) {
    throw new ApiError(400, 'Invalid invoiceId')
  }

  const invoice = await InvoiceModel.findById(payload.invoiceId)

  if (!invoice) {
    throw new ApiError(404, 'Invoice not found')
  }

  const merchant = await MerchantModel.findById(invoice.merchantId)

  if (!merchant) {
    throw new ApiError(404, 'Merchant not found')
  }

  const isSignatureValid = verifyHmacSignature(
    input.rawBody,
    merchant.webhookSecret,
    input.signature
  )

  if (!isSignatureValid) {
    throw new ApiError(401, 'Invalid webhook signature')
  }

  await assertUniqueNonce(input.nonce)

  if (payload.status === 'failed') {
    const updatedInvoice = await InvoiceModel.findOneAndUpdate(
      {
        _id: invoice._id,
        status: 'pending'
      },
      {
        $set: {
          status: 'failed'
        }
      },
      {
        returnDocument: 'after'
      }
    )

    return {
      invoiceId: payload.invoiceId,
      status: updatedInvoice?.status ?? invoice.status,
      processed: Boolean(updatedInvoice)
    }
  }

  const updatedInvoice = await InvoiceModel.findOneAndUpdate(
    {
      _id: invoice._id,
      status: {
        $ne: 'paid'
      }
    },
    {
      $set: {
        status: 'paid',
        creditedAt: new Date()
      }
    },
    {
      returnDocument: 'after'
    }
  )

  if (!updatedInvoice) {
    const currentInvoice = await InvoiceModel.findById(invoice._id)

    return {
      invoiceId: payload.invoiceId,
      status: currentInvoice?.status ?? invoice.status,
      processed: false,
      alreadyProcessed: true
    }
  }

  try {
    await BalanceOperationModel.create({
      invoiceId: updatedInvoice._id,
      merchantId: updatedInvoice.merchantId,
      amountMinor: updatedInvoice.amountToReceiveMinor,
      currency: updatedInvoice.currency,
      type: 'invoice_credit'
    })
  } catch (error: any) {
    if (error?.code !== 11000) {
      throw error
    }
  }

  return {
    invoiceId: payload.invoiceId,
    status: updatedInvoice.status,
    processed: true,
    creditedAmountMinor: updatedInvoice.amountToReceiveMinor
  }
}