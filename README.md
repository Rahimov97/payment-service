# Payment Service

Small payment invoice service built with Node.js, Express, MongoDB, Mongoose and Redis.

## Features

* Create invoice with fee calculation
* Store amounts in minor currency units to avoid floating point issues
* Receive payment webhook with HMAC-SHA256 signature verification
* Validate webhook timestamp
* Prevent replay attacks using Redis nonce storage
* Idempotent merchant crediting for paid invoices
* Get invoice status by ID
* Basic automated tests

## Tech Stack

* Node.js
* Express
* TypeScript
* MongoDB
* Mongoose
* Redis
* Jest
* Supertest

## Requirements

* Node.js
* MongoDB running locally on port `27017`
* Redis-compatible server running locally on port `6379`

For Windows, Memurai Developer can be used as a Redis-compatible server.

## Installation

```bash
npm install
```

## Environment Variables

Create `.env` file based on `.env.example`:

```env
PORT=3000
MONGO_URI=mongodb://localhost:27017/payment_service
REDIS_URL=redis://127.0.0.1:6379
WEBHOOK_TIME_TOLERANCE_SECONDS=300
```

## Run Development Server

```bash
npm run dev
```

Health check:

```bash
GET /health
```

Expected response:

```json
{
  "status": "ok"
}
```

## Seed Test Merchant

```bash
npm run seed:merchant
```

The command creates or updates a test merchant and prints `merchantId`.

Default test merchant settings:

```txt
feeBps = 250
webhookSecret = test_webhook_secret
```

`250` basis points means `2.5%`.

## API

### Create Invoice

```http
POST /invoice
Content-Type: application/json
```

Request body:

```json
{
  "amount": "100.00",
  "currency": "USD",
  "merchantId": "MERCHANT_ID"
}
```

Response example:

```json
{
  "invoiceId": "INVOICE_ID",
  "merchantId": "MERCHANT_ID",
  "status": "pending",
  "currency": "USD",
  "amount": "100.00",
  "fee": "2.50",
  "amountToReceive": "97.50",
  "amountMinor": 10000,
  "feeMinor": 250,
  "amountToReceiveMinor": 9750,
  "feeBps": 250,
  "creditedAt": null
}
```

### Get Invoice

```http
GET /invoice/:id
```

Response example:

```json
{
  "invoiceId": "INVOICE_ID",
  "merchantId": "MERCHANT_ID",
  "status": "pending",
  "currency": "USD",
  "amount": "100.00",
  "fee": "2.50",
  "amountToReceive": "97.50",
  "amountMinor": 10000,
  "feeMinor": 250,
  "amountToReceiveMinor": 9750,
  "feeBps": 250,
  "creditedAt": null
}
```

### Payment Webhook

```http
POST /webhook
Content-Type: application/json
X-Signature: HMAC_SHA256_HEX_SIGNATURE
X-Timestamp: CURRENT_UNIX_TIMESTAMP_IN_MILLISECONDS
X-Nonce: UNIQUE_NONCE
```

Request body:

```json
{
  "invoiceId": "INVOICE_ID",
  "status": "paid"
}
```

Supported statuses:

```txt
paid
failed
```

Response example:

```json
{
  "invoiceId": "INVOICE_ID",
  "status": "paid",
  "processed": true,
  "creditedAmountMinor": 9750
}
```

Repeated `paid` webhook for the same invoice does not create duplicate balance operations.

## Tests

Run tests:

```bash
npm test
```

Test coverage includes:

* Fee calculation
* HMAC-SHA256 signature verification
* Webhook idempotency

## Build

```bash
npm run build
```

## Assumptions

* Amount is accepted as a string or number, but is stored internally in minor currency units.
* Fee percent is stored as basis points.
* `250` basis points means `2.5%`.
* Webhook signature is calculated using HMAC-SHA256 over the raw request body.
* Webhook timestamp tolerance is 5 minutes by default.
* Redis stores webhook nonces with TTL to prevent replay attacks.
* Merchant crediting is protected by idempotent invoice status update and unique balance operation index.
* Real payment provider integration is out of scope and replaced with test webhook requests.
