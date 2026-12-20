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
  let assertionResults = []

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

    const expectedStatusCode = endpoint.expectedStatusCode
    isSuccess = expectedStatusCode != null
      ? statusCode === expectedStatusCode
      : statusCode >= 200 && statusCode < 300

    if (!isSuccess) {
      errorMessage = expectedStatusCode != null
        ? `Expected HTTP ${expectedStatusCode}, received ${statusCode}`
        : `HTTP status ${statusCode}`
    }

    const assertions = endpoint.jsonAssertions || []
    const MAX_BODY_SIZE = 64 * 1024
    const chunks = []
    let bodySize = 0
    let bodyTooLarge = false
    const reader = response.body[Symbol.asyncIterator]()

    // Enforce the response-size limit for every monitoring request.
    while (true) {
      const { value, done } = await reader.next()
      if (done) break

      bodySize += value.length

      if (bodySize > MAX_BODY_SIZE) {
        bodyTooLarge = true
        await reader.return()
        break
      }

      if (assertions.length > 0) {
        chunks.push(value)
      }
    }

    if (bodyTooLarge) {
      isSuccess = false
      errorMessage = 'Response body exceeds the 64 KB monitoring limit.'
    } else if (assertions.length > 0) {
      let responseJson

      try {
        responseJson = JSON.parse(Buffer.concat(chunks).toString('utf8'))
      } catch {
        isSuccess = false
        errorMessage = 'Response body is not valid JSON.'
      }

      if (responseJson !== undefined) {
        for (const assertion of assertions) {
          const actualValue = assertion.path
            .split('.')
            .reduce((value, key) => {
              if (value === null || value === undefined) return undefined
              return value[key]
            }, responseJson)

          const passed =
            actualValue !== undefined &&
            JSON.stringify(actualValue) === JSON.stringify(assertion.expectedValue)

          assertionResults.push({
            path: assertion.path,
            expectedValue: assertion.expectedValue,
            actualValue: actualValue === undefined ? null : actualValue,
            passed,
          })

          if (!passed) {
            isSuccess = false
            errorMessage = `JSON assertion failed for path: ${assertion.path}`
          }
        }
      }
    }
  } catch (error) {
    errorMessage = (error.message || 'Monitoring request failed.').slice(0, 300)
  } finally {
    if (dispatcher) {
      await dispatcher.close().catch(() => {})
    }
  }

  const checkedAt = new Date()

  const responseTime = Math.max(0, Date.now() - startedAt)
  let baselineResponseTime = null
  let anomalyDetected = false
  let anomalyReason = null

  if (isSuccess) {
    const previousResults = await MonitoringResult.find({
      endpoint: endpoint._id,
      isSuccess: true,
      responseTime: { $gt: 0 },
    })
      .sort({ checkedAt: -1 })
      .limit(20)
      .select('responseTime')
      .lean()

    const historicalTimes = previousResults
      .map((item) => item.responseTime)
      .sort((a, b) => a - b)

    if (historicalTimes.length >= 5) {
      const middle = Math.floor(historicalTimes.length / 2)

      baselineResponseTime = historicalTimes.length % 2
        ? historicalTimes[middle]
        : (historicalTimes[middle - 1] + historicalTimes[middle]) / 2

      const threshold = Math.max(
        baselineResponseTime * 2,
        baselineResponseTime + 250
      )

      if (responseTime > threshold) {
        anomalyDetected = true
        anomalyReason = `Response time (${responseTime} ms) exceeded the anomaly threshold (${Math.round(threshold)} ms).`
      }
    }
  }

  const result = await MonitoringResult.create({
    endpoint: endpoint._id,
    statusCode,
    responseTime,
    isSuccess,
    errorMessage,
    assertionResults,
    anomalyDetected,
    anomalyReason,
    baselineResponseTime,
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
        message: anomalyDetected
          ? 'Performance anomaly detected'
          : isSuccess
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
