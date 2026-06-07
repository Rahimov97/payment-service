import request from 'supertest'
import { app } from '../src/app'
import { connectMongo, disconnectMongo } from '../src/libs/mongo'
import { connectRedis, disconnectRedis, redisClient } from '../src/libs/redis'
import { BalanceOperationModel } from '../src/models/BalanceOperation'
import { InvoiceModel } from '../src/models/Invoice'
import { MerchantModel } from '../src/models/Merchant'
import { calculateFeeMinor } from '../src/utils/money'
import {
  createHmacSignature,
  verifyHmacSignature
} from '../src/services/signature.service'

const webhookSecret = 'test_webhook_secret'

function buildWebhookRequestBody(invoiceId: string, status: 'paid' | 'failed') {
  return JSON.stringify({
    invoiceId,
    status
  })
}

async function createTestMerchant() {
  return MerchantModel.create({
    name: 'Test Merchant',
    feeBps: 250,
    webhookSecret
  })
}

async function cleanDatabase() {
  await BalanceOperationModel.deleteMany({})
  await InvoiceModel.deleteMany({})
  await MerchantModel.deleteMany({})
}

describe('Payment service', () => {
  beforeAll(async () => {
    await connectMongo()
    await connectRedis()
  })

  beforeEach(async () => {
    await cleanDatabase()
    await redisClient.flushAll()
  })

  afterAll(async () => {
    await cleanDatabase()
    await disconnectRedis()
    await disconnectMongo()
  })

  test('calculates fee correctly', () => {
    const amountMinor = 10000
    const feeBps = 250

    const feeMinor = calculateFeeMinor(amountMinor, feeBps)
    const amountToReceiveMinor = amountMinor - feeMinor

    expect(feeMinor).toBe(250)
    expect(amountToReceiveMinor).toBe(9750)
  })

  test('verifies HMAC signature correctly', () => {
    const rawBody = Buffer.from(
      JSON.stringify({
        invoiceId: 'invoice-id',
        status: 'paid'
      })
    )

    const signature = createHmacSignature(rawBody, webhookSecret)

    expect(verifyHmacSignature(rawBody, webhookSecret, signature)).toBe(true)
    expect(verifyHmacSignature(rawBody, webhookSecret, '0'.repeat(64))).toBe(false)
  })

  test('rejects webhook with invalid signature', async () => {
    const merchant = await createTestMerchant()

    const createInvoiceResponse = await request(app)
      .post('/invoice')
      .send({
        amount: '100.00',
        currency: 'USD',
        merchantId: String(merchant._id)
      })
      .expect(201)

    const invoiceId = createInvoiceResponse.body.invoiceId
    const rawBodyString = buildWebhookRequestBody(invoiceId, 'paid')

    await request(app)
      .post('/webhook')
      .set('X-Signature', '0'.repeat(64))
      .set('X-Timestamp', String(Date.now()))
      .set('X-Nonce', 'invalid-signature-nonce')
      .set('Content-Type', 'application/json')
      .send(rawBodyString)
      .expect(401)

    const invoice = await InvoiceModel.findById(invoiceId)

    expect(invoice?.status).toBe('pending')
  })

  test('webhook paid is idempotent and credits merchant only once', async () => {
    const merchant = await createTestMerchant()

    const createInvoiceResponse = await request(app)
      .post('/invoice')
      .send({
        amount: '100.00',
        currency: 'USD',
        merchantId: String(merchant._id)
      })
      .expect(201)

    const invoiceId = createInvoiceResponse.body.invoiceId
    const rawBodyString = buildWebhookRequestBody(invoiceId, 'paid')
    const rawBodyBuffer = Buffer.from(rawBodyString)
    const signature = createHmacSignature(rawBodyBuffer, webhookSecret)

    await request(app)
      .post('/webhook')
      .set('X-Signature', signature)
      .set('X-Timestamp', String(Date.now()))
      .set('X-Nonce', 'nonce-1')
      .set('Content-Type', 'application/json')
      .send(rawBodyString)
      .expect(200)

    await request(app)
      .post('/webhook')
      .set('X-Signature', signature)
      .set('X-Timestamp', String(Date.now()))
      .set('X-Nonce', 'nonce-2')
      .set('Content-Type', 'application/json')
      .send(rawBodyString)
      .expect(200)

    const invoice = await InvoiceModel.findById(invoiceId)
    const balanceOperationsCount = await BalanceOperationModel.countDocuments({
      invoiceId
    })

    expect(invoice?.status).toBe('paid')
    expect(balanceOperationsCount).toBe(1)
  })
})