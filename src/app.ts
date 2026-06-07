import express from 'express'
import { errorMiddleware } from './middlewares/error.middleware'
import { invoiceRoutes } from './routes/invoice.routes'
import { webhookRoutes } from './routes/webhook.routes'

export const app = express()

app.use('/webhook', express.raw({ type: 'application/json' }))
app.use(express.json())

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok'
  })
})

app.use('/invoice', invoiceRoutes)
app.use('/webhook', webhookRoutes)

app.use(errorMiddleware)