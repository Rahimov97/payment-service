import { app } from './app'
import { env } from './config/env'
import { connectMongo } from './libs/mongo'
import { connectRedis } from './libs/redis'

async function bootstrap(): Promise<void> {
  await connectMongo()
  await connectRedis()

  app.listen(env.PORT, () => {
    console.log(`Server is running on port ${env.PORT}`)
  })
}

bootstrap().catch((error) => {
  console.error('Application startup error:', error)
  process.exit(1)
})