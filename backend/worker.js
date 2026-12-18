import dotenv from 'dotenv'
import mongoose from 'mongoose'
import { Worker } from 'bullmq'
import { redisConnection } from './config.js'
import { Endpoint } from './models.js'
import { monitorEndpoint } from './monitor.js'

dotenv.config()

const startWorker = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI)
    console.log('Monitoring worker connected to MongoDB')

    const worker = new Worker(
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

    console.log('APIWatch monitoring worker is running')
  } catch (error) {
    console.error('Worker startup failed:', error.message)
    process.exit(1)
  }
}

startWorker()
