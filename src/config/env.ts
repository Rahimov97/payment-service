import dotenv from 'dotenv'
import { z } from 'zod'

dotenv.config()

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  MONGO_URI: z.string().min(1),
  REDIS_URL: z.string().min(1),
  WEBHOOK_TIME_TOLERANCE_SECONDS: z.coerce.number().default(300)
})

export const env = envSchema.parse(process.env)