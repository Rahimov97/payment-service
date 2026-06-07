import { Types } from 'mongoose'
import { MerchantModel } from '../models/Merchant'
import { InvoiceModel } from '../models/Invoice'
import { amountToMinor, calculateFeeMinor, minorToAmount } from '../utils/money'
import { ApiError } from '../utils/apiError'

interface CreateInvoiceInput {
  amount: string | number
  currency: string
  merchantId: string
}

function formatInvoice(invoice: any) {
  return {
    invoiceId: String(invoice._id),
    merchantId: String(invoice.merchantId),
    status: invoice.status,
    currency: invoice.currency,

    amount: minorToAmount(invoice.amountMinor),
    fee: minorToAmount(invoice.feeMinor),
    amountToReceive: minorToAmount(invoice.amountToReceiveMinor),

    amountMinor: invoice.amountMinor,
    feeMinor: invoice.feeMinor,
    amountToReceiveMinor: invoice.amountToReceiveMinor,

    feeBps: invoice.feeBps,
    creditedAt: invoice.creditedAt
  }
}

export async function createInvoice(input: CreateInvoiceInput) {
  if (!Types.ObjectId.isValid(input.merchantId)) {
    throw new ApiError(400, 'Invalid merchantId')
  }

  const merchant = await MerchantModel.findById(input.merchantId)

  if (!merchant) {
    throw new ApiError(404, 'Merchant not found')
  }

  const amountMinor = amountToMinor(input.amount)
  const currency = input.currency.toUpperCase()
  const feeMinor = calculateFeeMinor(amountMinor, merchant.feeBps)
  const amountToReceiveMinor = amountMinor - feeMinor

  const invoice = await InvoiceModel.create({
    merchantId: new Types.ObjectId(input.merchantId),
    amountMinor,
    currency,
    feeBps: merchant.feeBps,
    feeMinor,
    amountToReceiveMinor,
    status: 'pending'
  })

  return formatInvoice(invoice)
}

export async function getInvoiceById(invoiceId: string) {
  if (!Types.ObjectId.isValid(invoiceId)) {
    throw new ApiError(400, 'Invalid invoiceId')
  }

  const invoice = await InvoiceModel.findById(invoiceId)

  if (!invoice) {
    throw new ApiError(404, 'Invoice not found')
  }

  return formatInvoice(invoice)
}