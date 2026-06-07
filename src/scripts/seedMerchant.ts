import { connectMongo, disconnectMongo } from '../libs/mongo'
import { MerchantModel } from '../models/Merchant'

async function main(): Promise<void> {
  await connectMongo()

  const merchant = await MerchantModel.findOneAndUpdate(
    {
      name: 'Test Merchant'
    },
    {
      $set: {
        name: 'Test Merchant',
        feeBps: 250,
        webhookSecret: 'test_webhook_secret'
      }
    },
    {
     upsert: true,
     returnDocument: 'after'
    }
  )

  console.log('Test merchant created/updated')
  console.log(`merchantId=${String(merchant._id)}`)

  await disconnectMongo()
}

main().catch(async (error) => {
  console.error(error)
  await disconnectMongo()
  process.exit(1)
})