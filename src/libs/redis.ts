import { createClient } from 'redis'
import { env } from '../config/env'

export const redisClient = createClient({
  url: env.REDIS_URL,
  socket: {
    connectTimeout: 5000,
    reconnectStrategy: false
  }
})

redisClient.on('error', (error) => {
  console.error('Redis error:', error)
})

export async function connectRedis(): Promise<void> {
  if (redisClient.isOpen) {
    return
  }

  try {
    console.log('Connecting to Redis...')

    await redisClient.connect()

    console.log('Redis connected')
  } catch (error) {
    console.error('Redis connection error:', error)
    process.exit(1)
  }
}

export async function disconnectRedis(): Promise<void> {
  if (!redisClient.isOpen) {
    return
  }

  await redisClient.quit()
}