import { Schema, model } from 'mongoose'

export interface IMerchant {
  name: string
  feeBps: number
  webhookSecret: string
}

const merchantSchema = new Schema<IMerchant>(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    feeBps: {
      type: Number,
      required: true,
      min: 0
    },
    webhookSecret: {
      type: String,
      required: true
    }
  },
  {
    timestamps: true
  }
)

export const MerchantModel = model<IMerchant>('Merchant', merchantSchema)