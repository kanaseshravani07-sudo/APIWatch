import net from 'node:net'
import { Agent, request } from 'undici'
import { MonitoringResult, Incident, Notification } from './models.js'
import { validatePublicUrl } from './security.js'
import { redisConnection } from './config.js'

export const monitorEndpoint = async (endpoint) => {
  const startedAt = Date.now()

  let statusCode = null
  let isSuccess = false
  let errorMessage = null
  let dispatcher = null

  try {
    const { url, addresses } = await validatePublicUrl(endpoint.url)

    // Only allow connections to the IP addresses already validated.
    const validatedHostname = url.hostname.toLowerCase()

    dispatcher = new Agent({
      connect: {
        lookup(hostname, options, callback) {
          if (hostname.toLowerCase() !== validatedHostname) {
            return callback(new Error('Unexpected hostname lookup blocked.'))
          }

          if (options?.all) {
            return callback(null, addresses.map((address) => ({
              address,
              family: net.isIP(address),
            })))
          }

          const address = addresses[0]

          return callback(
            null,
            address,
            net.isIP(address)
          )
        },
      },
    })

    const response = await request(url, {
      dispatcher,
      method: endpoint.method,
      maxRedirections: 0,
      headersTimeout: 10000,
      bodyTimeout: 10000,
      signal: AbortSignal.timeout(10000),
    })

    statusCode = response.statusCode
    isSuccess = statusCode >= 200 && statusCode < 300

    await response.body.dump()

    if (!isSuccess) {
      errorMessage = `HTTP status ${statusCode}`
    }
  } catch (error) {
    errorMessage = (error.message || 'Monitoring request failed.').slice(0, 300)
  } finally {
    if (dispatcher) {
      await dispatcher.close().catch(() => {})
    }
  }

  const checkedAt = new Date()

  const result = await MonitoringResult.create({
    endpoint: endpoint._id,
    statusCode,
    responseTime: Math.max(0, Date.now() - startedAt),
    isSuccess,
    errorMessage,
    checkedAt,
  })

  if (isSuccess) {
    await Incident.updateMany(
      { endpoint: endpoint._id, status: 'open' },
      {
        $set: {
          status: 'resolved',
          resolvedAt: checkedAt,
        },
      }
    )
  } else {
    await Incident.findOneAndUpdate(
      { endpoint: endpoint._id, status: 'open' },
      {
        $set: {
          latestError: errorMessage,
          latestStatusCode: statusCode,
          lastFailureAt: checkedAt,
        },
        $setOnInsert: {
          status: 'open',
          startedAt: checkedAt,
        },
        $inc: { failureCount: 1 },
      },
      { upsert: true, new: true, setDefaultsOnInsert: false }
    )
  }

  // Persist the notification for the endpoint owner.
  if (endpoint.user) {
    try {
      await Notification.create({
        user: endpoint.user,
        endpoint: endpoint._id,
        isSuccess,
        message: isSuccess
          ? 'API check passed successfully'
          : 'API check failed',
        responseTime: result.responseTime,
        checkedAt,
      })
    } catch (error) {
      console.error('Unable to save notification:', error.message)
    }

    try {
      await redisConnection.publish(
        'apiwatch:monitoring-events',
        JSON.stringify({
          userId: endpoint.user.toString(),
          endpointId: endpoint._id.toString(),
          result: result.toObject(),
        })
      )
    } catch (error) {
      console.error('Unable to publish monitoring event:', error.message)
    }
  }

  return result
}
