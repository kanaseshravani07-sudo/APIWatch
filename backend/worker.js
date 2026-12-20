import dotenv from 'dotenv'
import mongoose from 'mongoose'
import { Worker } from 'bullmq'
import { redisConnection } from './config.js'
import { Endpoint } from './models.js'
import { monitorEndpoint } from './monitor.js'

dotenv.config()

let worker
let isShuttingDown = false

const shutdown = async (signal) => {
  if (isShuttingDown) return
  isShuttingDown = true

  console.log(`\n${signal} received. Shutting down monitoring worker...`)

  try {
    if (worker) {
      await worker.close()
      console.log('BullMQ worker closed')
    }
  } catch (error) {
    console.error('Worker shutdown error:', error.message)
    process.exitCode = 1
  }

  try {
    if (redisConnection.status !== 'end') {
      await redisConnection.quit()
      console.log('Redis connection closed')
    }
  } catch (error) {
    console.error('Redis shutdown error:', error.message)
    redisConnection.disconnect()
    process.exitCode = 1
  }

  try {
    await mongoose.disconnect()
    console.log('MongoDB connection closed')
  } catch (error) {
    console.error('MongoDB shutdown error:', error.message)
    process.exitCode = 1
  }
}

const startWorker = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI)
    console.log('Monitoring worker connected to MongoDB')

    worker = new Worker(
      'apiwatch-monitoring',
      async (job) => {
        const endpoint = await Endpoint.findById(job.data.endpointId)

        if (!endpoint || !endpoint.isActive) {
          console.log(`Skipped inactive or deleted endpoint: ${job.data.endpointId}`)
          return
        }

        const result = await monitorEndpoint(endpoint)

        console.log(
          `Checked ${endpoint.name}: ${result.isSuccess ? 'UP' : 'DOWN'} (${result.responseTime} ms)`
        )

        return {
          endpointId: endpoint._id.toString(),
          isSuccess: result.isSuccess,
          responseTime: result.responseTime,
        }
      },
      {
        connection: redisConnection,
        concurrency: 5,
      }
    )

    worker.on('completed', (job) => {
      console.log(`Monitoring job ${job.id} completed`)
    })

    worker.on('failed', (job, error) => {
      console.error(`Monitoring job ${job?.id} failed:`, error.message)
    })

    worker.on('error', (error) => {
      console.error('BullMQ worker error:', error.message)
    })

    console.log('APIWatch monitoring worker is running')
  } catch (error) {
    console.error('Worker startup failed:', error.message)
    process.exitCode = 1
    await shutdown('Startup failure')
  }
}

process.once('SIGINT', () => shutdown('SIGINT'))
process.once('SIGTERM', () => shutdown('SIGTERM'))

startWorker()
