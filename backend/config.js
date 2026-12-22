import Redis from 'ioredis'
import dotenv from 'dotenv'
dotenv.config()

export const redisConnection = new Redis(
  process.env.REDIS_URL || 'redis://127.0.0.1:6379',
  {
    maxRetriesPerRequest: null,
  }
)

redisConnection.on('connect', () => {
  console.log('Redis connected done successfully')
})

redisConnection.on('error', (error) => {
  console.error('Redis connection error:', error.message)
})
