import { connectMongo, disconnectMongo } from '../libs/mongo'
import { BalanceOperationModel } from '../models/BalanceOperation'

async function main(): Promise<void> {
  await connectMongo()

  const invoiceId = process.argv[2]

  if (!invoiceId) {
    throw new Error('invoiceId argument is required')
  }

  const count = await BalanceOperationModel.countDocuments({
    invoiceId
  })

  const operations = await BalanceOperationModel.find({
    invoiceId
  }).lean()

  console.log(`Balance operations count: ${count}`)
  console.log(JSON.stringify(operations, null, 2))

  await disconnectMongo()
}

main().catch(async (error) => {
  console.error(error)
  await disconnectMongo()
  process.exit(1)
})