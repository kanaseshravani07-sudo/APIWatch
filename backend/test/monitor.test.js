import { describe, it, mock, beforeEach } from 'node:test'
import assert from 'node:assert/strict'

const state = {
  requests: 0,
  responseStatus: 200,
  responseBody: '{"status":"ok"}',
  requestError: null,
  history: [],
  results: [],
  incidents: [],
  notifications: [],
  events: [],
  notificationError: null,
  redisError: null,
}

class FakeAgent {
  async close() {}
}

mock.module('undici', {
  exports: {
    Agent: FakeAgent,
    request: async () => {
      state.requests++

      if (state.requestError) {
        throw new Error(state.requestError)
      }

      return {
        statusCode: state.responseStatus,
        body: {
          async dump() {},
          async *[Symbol.asyncIterator]() {
            yield Buffer.from(state.responseBody)
          },
        },
      }
    },
  },
})

mock.module('../models.js', {
  exports: {
    MonitoringResult: {
      find: () => ({
        sort() { return this },
        limit() { return this },
        select() { return this },
        lean: async () => state.history,
      }),
      create: async (data) => {
        const result = {
          ...data,
          toObject() { return { ...data } },
        }
        state.results.push(result)
        return result
      },
    },
    Incident: {
      updateMany: async (...args) => state.incidents.push(args),
      findOneAndUpdate: async (...args) => state.incidents.push(args),
    },
    Notification: {
      create: async (data) => {
        if (state.notificationError) throw new Error(state.notificationError)
        state.notifications.push(data)
      },
    },
  },
})

mock.module('../security.js', {
  exports: {
    validatePublicUrl: async (value) => ({
      url: new URL(value),
      addresses: ['93.184.216.34'],
    }),
  },
})

mock.module('../config.js', {
  exports: {
    redisConnection: {
      publish: async (...args) => {
        if (state.redisError) throw new Error(state.redisError)
        state.events.push(args)
      },
    },
  },
})

const { monitorEndpoint } = await import('../monitor.js')

const createEndpoint = (overrides = {}) => ({
  _id: 'endpoint-1',
  user: 'user-1',
  url: 'https://example.com',
  method: 'GET',
  jsonAssertions: [],
  ...overrides,
})

beforeEach(() => {
  state.requests = 0
  state.responseStatus = 200
  state.responseBody = '{"status":"ok"}'
  state.requestError = null
  state.history = []
  state.results = []
  state.incidents = []
  state.notifications = []
  state.events = []
  state.notificationError = null
  state.redisError = null
})

describe('monitorEndpoint', () => {
  it('successfully monitors an endpoint', async () => {
    const result = await monitorEndpoint(createEndpoint())

    assert.equal(result.statusCode, 200)
    assert.equal(result.isSuccess, true)
    assert.equal(result.errorMessage, null)
    assert.equal(state.results.length, 1)
    assert.equal(state.notifications.length, 1)
    assert.equal(state.events.length, 1)
    assert.equal(state.incidents.length, 1)
  })

  it('records a failed HTTP status response', async () => {
    state.responseStatus = 500

    const result = await monitorEndpoint(createEndpoint())

    assert.equal(result.statusCode, 500)
    assert.equal(result.isSuccess, false)
    assert.equal(result.errorMessage, 'HTTP status 500')
    assert.equal(state.incidents.length, 1)
    assert.equal(state.notifications[0].isSuccess, false)
  })

  it('uses the configured expected status code', async () => {
    state.responseStatus = 201

    const result = await monitorEndpoint(
      createEndpoint({ expectedStatusCode: 201 })
    )

    assert.equal(result.isSuccess, true)
    assert.equal(result.statusCode, 201)
  })

  it('fails when the response does not match the expected status code', async () => {
    state.responseStatus = 200

    const result = await monitorEndpoint(
      createEndpoint({ expectedStatusCode: 201 })
    )

    assert.equal(result.isSuccess, false)
    assert.equal(
      result.errorMessage,
      'Expected HTTP 201, received 200'
    )
  })

  it('passes matching JSON assertions', async () => {
    state.responseBody = '{"user":{"name":"Shravani"}}'

    const result = await monitorEndpoint(
      createEndpoint({
        jsonAssertions: [
          { path: 'user.name', expectedValue: 'Shravani' },
        ],
      })
    )

    assert.equal(result.isSuccess, true)
    assert.equal(result.assertionResults.length, 1)
    assert.equal(result.assertionResults[0].passed, true)
  })

  it('fails mismatched JSON assertions', async () => {
    state.responseBody = '{"user":{"name":"Alex"}}'

    const result = await monitorEndpoint(
      createEndpoint({
        jsonAssertions: [
          { path: 'user.name', expectedValue: 'Shravani' },
        ],
      })
    )

    assert.equal(result.isSuccess, false)
    assert.equal(
      result.errorMessage,
      'JSON assertion failed for path: user.name'
    )
    assert.equal(result.assertionResults[0].passed, false)
    assert.equal(state.incidents.length, 1)
  })

  it('fails when the response body contains invalid JSON', async () => {
    state.responseBody = 'this is not JSON'

    const result = await monitorEndpoint(
      createEndpoint({
        jsonAssertions: [
          { path: 'status', expectedValue: 'ok' },
        ],
      })
    )

    assert.equal(result.isSuccess, false)
    assert.equal(
      result.errorMessage,
      'Response body is not valid JSON.'
    )
  })

  it('records network request failures', async () => {
    state.requestError = 'Connection refused'

    const result = await monitorEndpoint(createEndpoint())

    assert.equal(result.isSuccess, false)
    assert.equal(result.statusCode, null)
    assert.equal(result.errorMessage, 'Connection refused')
    assert.equal(state.incidents.length, 1)
  })

  it('does not detect anomalies with fewer than five historical samples', async () => {
    state.history = [
      { responseTime: 1000 },
      { responseTime: 1100 },
      { responseTime: 900 },
      { responseTime: 1050 },
    ]

    const result = await monitorEndpoint(createEndpoint())

    assert.equal(result.baselineResponseTime, null)
    assert.equal(result.anomalyDetected, false)
  })

  it('calculates the median baseline from historical successful checks', async () => {
    state.history = [
      { responseTime: 1000 },
      { responseTime: 1200 },
      { responseTime: 900 },
      { responseTime: 1100 },
      { responseTime: 1050 },
    ]

    const result = await monitorEndpoint(createEndpoint())

    assert.equal(result.baselineResponseTime, 1050)
    assert.equal(result.anomalyDetected, false)
  })

  it('detects unusually slow responses without marking the check as failed', async () => {
    state.history = [
      { responseTime: 1000 },
      { responseTime: 1100 },
      { responseTime: 900 },
      { responseTime: 1050 },
      { responseTime: 950 },
    ]

    const originalNow = Date.now
    let calls = 0

    Date.now = () => {
      calls++
      return calls === 1 ? 1000 : 5000
    }

    try {
      const result = await monitorEndpoint(createEndpoint())

      assert.equal(result.isSuccess, true)
      assert.equal(result.anomalyDetected, true)
      assert.equal(result.baselineResponseTime, 1000)
      assert.match(result.anomalyReason, /exceeded the anomaly threshold/)
    } finally {
      Date.now = originalNow
    }
  })


  it('resolves an open incident after a successful check', async () => {
    const result = await monitorEndpoint(createEndpoint())

    assert.equal(result.isSuccess, true)
    assert.equal(state.incidents.length, 1)
    assert.deepEqual(state.incidents[0][0], {
      endpoint: 'endpoint-1',
      status: 'open',
    })
    assert.equal(state.incidents[0][1].$set.status, 'resolved')
    assert.ok(state.incidents[0][1].$set.resolvedAt instanceof Date)
  })

  it('creates or updates an incident after a failed check', async () => {
    state.responseStatus = 503

    const result = await monitorEndpoint(createEndpoint())

    assert.equal(result.isSuccess, false)
    assert.equal(state.incidents.length, 1)

    const [filter, update, options] = state.incidents[0]

    assert.deepEqual(filter, {
      endpoint: 'endpoint-1',
      status: 'open',
    })
    assert.equal(update.$inc.failureCount, 1)
    assert.equal(update.$set.latestStatusCode, 503)
    assert.equal(options.upsert, true)
    assert.equal(options.new, true)
  })

  it('continues monitoring when notification persistence fails', async () => {
    state.notificationError = 'Notification database unavailable'

    const originalError = console.error
    console.error = () => {}

    try {
      const result = await monitorEndpoint(createEndpoint())

      assert.equal(result.isSuccess, true)
      assert.equal(state.results.length, 1)
      assert.equal(state.events.length, 1)
    } finally {
      console.error = originalError
    }
  })

  it('continues monitoring when Redis publishing fails', async () => {
    state.redisError = 'Redis unavailable'

    const originalError = console.error
    console.error = () => {}

    try {
      const result = await monitorEndpoint(createEndpoint())

      assert.equal(result.isSuccess, true)
      assert.equal(state.results.length, 1)
      assert.equal(state.notifications.length, 1)
    } finally {
      console.error = originalError
    }
  })


  it('rejects JSON assertion responses exceeding the 64 KB limit', async () => {
    state.responseBody = JSON.stringify({
      data: 'x'.repeat(65 * 1024),
    })

    const result = await monitorEndpoint(
      createEndpoint({
        jsonAssertions: [
          { path: 'data', expectedValue: 'small' },
        ],
      })
    )

    assert.equal(result.isSuccess, false)
    assert.equal(
      result.errorMessage,
      'Response body exceeds the 64 KB monitoring limit.'
    )
  })


  it('rejects oversized responses even without JSON assertions', async () => {
    state.responseBody = 'x'.repeat(65 * 1024)

    const result = await monitorEndpoint(createEndpoint())

    assert.equal(result.isSuccess, false)
    assert.equal(
      result.errorMessage,
      'Response body exceeds the 64 KB monitoring limit.'
    )
    assert.equal(state.results.length, 1)
  })

})
