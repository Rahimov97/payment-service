import { Schema, Types, model } from 'mongoose'

export type BalanceOperationType = 'invoice_credit'

export interface IBalanceOperation {
  invoiceId: Types.ObjectId
  merchantId: Types.ObjectId
  amountMinor: number
  currency: string
  type: BalanceOperationType
}

const balanceOperationSchema = new Schema<IBalanceOperation>(
  {
    invoiceId: {
      type: Schema.Types.ObjectId,
      ref: 'Invoice',
      required: true
    },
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
    type: {
      type: String,
      enum: ['invoice_credit'],
      required: true
    }
  },
  {
    timestamps: true
  }
)

balanceOperationSchema.index(
  {
    invoiceId: 1,
    type: 1
  },
  {
    unique: true
  }
)

export const BalanceOperationModel = model<IBalanceOperation>(
  'BalanceOperation',
  balanceOperationSchema
)