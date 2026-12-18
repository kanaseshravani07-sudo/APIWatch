import net from 'node:net'
import { Agent, request } from 'undici'
import { MonitoringResult } from './models.js'
import { validatePublicUrl } from './security.js'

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

  const result = await MonitoringResult.create({
    endpoint: endpoint._id,
    statusCode,
    responseTime: Math.max(0, Date.now() - startedAt),
    isSuccess,
    errorMessage,
    checkedAt: new Date(),
  })

  return result
}
