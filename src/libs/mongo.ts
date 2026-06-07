import mongoose from 'mongoose'
import { env } from '../config/env'

export async function connectMongo(): Promise<void> {
  try {
    console.log('Connecting to MongoDB...')

    await mongoose.connect(env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000
    })

    console.log('MongoDB connected')
  } catch (error) {
    console.error('MongoDB connection error:', error)
    process.exit(1)
  }
}

export async function disconnectMongo(): Promise<void> {
  await mongoose.disconnect()
}