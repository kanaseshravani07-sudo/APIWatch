import { Queue } from 'bullmq'
import { redisConnection } from './config.js'

export const monitoringQueue = new Queue('apiwatch-monitoring', {
  connection: redisConnection,
})

export const scheduleEndpoint = async (endpoint) => {
  if (!endpoint.isActive) {
    await removeEndpointSchedule(endpoint._id.toString())
    return
  }

  await monitoringQueue.upsertJobScheduler(
    `endpoint-${endpoint._id}`,
    {
      every: endpoint.interval * 1000,
    },
    {
      name: 'monitor-endpoint',
      data: {
        endpointId: endpoint._id.toString(),
      },
    }
  )
}

export const removeEndpointSchedule = async (endpointId) => {
  await monitoringQueue.removeJobScheduler(`endpoint-${endpointId}`)
}
