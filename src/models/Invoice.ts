import { Schema, Types, model } from 'mongoose'

export type InvoiceStatus = 'pending' | 'paid' | 'failed'

export interface IInvoice {
  merchantId: Types.ObjectId
  amountMinor: number
  currency: string
  feeBps: number
  feeMinor: number
  amountToReceiveMinor: number
  status: InvoiceStatus
  creditedAt?: Date | null
}

const invoiceSchema = new Schema<IInvoice>(
  {
    merchantId: {
      type: Schema.Types.ObjectId,
      ref: 'Merchant',
      required: true,
      index: true
    },
    amountMinor: {
      type: Number,
      required: true,
      min: 1
    },
    currency: {
      type: String,
      required: true,
      uppercase: true,
      trim: true
    },
    feeBps: {
      type: Number,
      required: true,
      min: 0
    },
    feeMinor: {
      type: Number,
      required: true,
      min: 0
    },
    amountToReceiveMinor: {
      type: Number,
      required: true,
      min: 0
    },
    status: {
      type: String,
      enum: ['pending', 'paid', 'failed'],
      default: 'pending',
      required: true,
      index: true
    },
    creditedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
)

export const InvoiceModel = model<IInvoice>('Invoice', invoiceSchema)