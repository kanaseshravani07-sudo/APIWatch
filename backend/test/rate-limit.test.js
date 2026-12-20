import { describe, it, mock, after } from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'

const state = {
  monitorCalls: 0,
  scheduleError: null,
  createdEndpoints: [],
  deletedEndpoints: [],
  removedSchedules: [],
  endpointRecord: null,
  scheduleCalls: [],
  concurrentUpdate: false,
  removeScheduleError: null,
  deleteError: null,
  deletionEvents: [],
  deletionConcurrentChange: false,
}

mock.module('../middleware.js', {
  exports: {
    requireAuth: (req, res, next) => {
      req.userId = req.headers['x-test-user'] || 'user-1'
      next()
    },
  },
})

mock.module('../models.js', {
  exports: {
    Endpoint: {
      findOne: async () => state.endpointRecord
        ? { ...state.endpointRecord }
        : { _id: '507f1f77bcf86cd799439011' },
      findOneAndUpdate: async (filter, update) => {
        if (!state.endpointRecord) return null

        if (state.concurrentUpdate) {
          state.concurrentUpdate = false
          state.endpointRecord.__v++
          return null
        }

        if (filter.__v !== state.endpointRecord.__v) return null

        Object.assign(state.endpointRecord, update.$set)
        state.endpointRecord.__v += update.$inc.__v

        return { ...state.endpointRecord }
      },
      findOneAndDelete: async (filter) => {
        state.deletionEvents.push('database-delete')

        if (state.deleteError) {
          throw new Error(state.deleteError)
        }

        if (!state.endpointRecord) return null

        if (
          state.deletionConcurrentChange &&
          state.endpointRecord.__v === filter.__v
        ) {
          state.deletionConcurrentChange = false
          state.endpointRecord.__v++
          state.endpointRecord.name = 'Concurrent Edit API'
          return null
        }

        if (filter.__v !== state.endpointRecord.__v) return null

        const deleted = { ...state.endpointRecord }
        state.endpointRecord = null
        return deleted
      },
      create: async (data) => {
        const endpoint = {
          ...data,
          _id: '507f1f77bcf86cd799439012',
        }
        state.createdEndpoints.push(endpoint)
        return endpoint
      },
      deleteOne: async (filter) => {
        state.deletedEndpoints.push(filter)
        return { deletedCount: 1 }
      },
    },
    MonitoringResult: {},
    Incident: {},
    Notification: {},
  },
})

mock.module('../monitor.js', {
  exports: {
    monitorEndpoint: async () => {
      state.monitorCalls++
      return {
        isSuccess: true,
        responseTime: 25,
      }
    },
  },
})

mock.module('../queue.js', {
  exports: {
    scheduleEndpoint: async (endpoint) => {
      state.scheduleCalls.push({ ...endpoint })
      state.deletionEvents.push('schedule-restored')

      if (state.scheduleError) {
        throw new Error(state.scheduleError)
      }
    },
    removeEndpointSchedule: async (id) => {
      state.removedSchedules.push(id)
      state.deletionEvents.push('schedule-removed')

      if (state.removeScheduleError) {
        throw new Error(state.removeScheduleError)
      }
    },
  },
})

const { default: endpointRouter } = await import('../endpoints.js')

const app = express()
app.use(express.json())
app.use('/api/endpoints', endpointRouter)

const server = app.listen(0, '127.0.0.1')

await new Promise((resolve) => server.once('listening', resolve))

const address = server.address()
const baseUrl = `http://127.0.0.1:${address.port}/api/endpoints/507f1f77bcf86cd799439011/check`

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve())
  })
})

describe('Manual monitoring rate limit', () => {
  it('allows five checks per user, blocks the sixth, and isolates users', async () => {
    state.monitorCalls = 0

    const request = (userId) => fetch(baseUrl, {
      method: 'POST',
      headers: {
        'x-test-user': userId,
      },
    })

    for (let i = 0; i < 5; i++) {
      const response = await request('user-1')
      assert.equal(response.status, 200, `Request ${i + 1} should be allowed`)
    }

    const blockedResponse = await request('user-1')
    assert.equal(blockedResponse.status, 429)

    const blockedBody = await blockedResponse.json()
    assert.equal(blockedBody.success, false)
    assert.equal(
      blockedBody.message,
      'Manual check limit reached. Please try again in a minute.'
    )

    const otherUserResponse = await request('user-2')
    assert.equal(otherUserResponse.status, 200)

    assert.equal(state.monitorCalls, 6)
  })
})


describe('Endpoint creation rollback', () => {
  it('deletes the created endpoint and removes its schedule when scheduling fails', async () => {
    state.scheduleError = 'Redis unavailable'
    state.createdEndpoints = []
    state.deletedEndpoints = []
    state.removedSchedules = []

    try {
      const response = await fetch(
        `http://127.0.0.1:${address.port}/api/endpoints`,
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-test-user': 'rollback-user',
          },
          body: JSON.stringify({
            name: 'Rollback Test API',
            url: 'https://example.com',
          }),
        }
      )

      assert.equal(response.status, 500)

      const body = await response.json()
      assert.equal(body.success, false)
      assert.equal(body.message, 'Unable to create endpoint.')

      assert.equal(state.createdEndpoints.length, 1)
      assert.equal(state.deletedEndpoints.length, 1)
      assert.equal(state.removedSchedules.length, 1)

      assert.equal(
        state.deletedEndpoints[0]._id,
        state.createdEndpoints[0]._id
      )
      assert.equal(
        state.deletedEndpoints[0].user,
        'rollback-user'
      )
      assert.equal(
        state.removedSchedules[0],
        state.createdEndpoints[0]._id
      )
    } finally {
      state.scheduleError = null
    }
  })
})


describe('Endpoint update reliability', () => {
  const initialEndpoint = () => ({
    _id: '507f1f77bcf86cd799439011',
    user: 'user-1',
    __v: 0,
    name: 'Original API',
    url: 'https://example.com',
    method: 'GET',
    interval: 60,
    isActive: true,
    expectedStatusCode: null,
    jsonAssertions: [],
  })

  const updateRequest = (userId = 'user-1') => fetch(
    `http://127.0.0.1:${address.port}/api/endpoints/507f1f77bcf86cd799439011`,
    {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        'x-test-user': userId,
      },
      body: JSON.stringify({ name: 'Updated API' }),
    }
  )

  it('updates the endpoint and schedules it successfully', async () => {
    state.endpointRecord = initialEndpoint()
    state.scheduleError = null
    state.scheduleCalls = []

    const response = await updateRequest()

    assert.equal(response.status, 200)

    const body = await response.json()
    assert.equal(body.endpoint.name, 'Updated API')
    assert.equal(state.endpointRecord.name, 'Updated API')
    assert.equal(state.endpointRecord.__v, 1)
    assert.equal(state.scheduleCalls.length, 1)
  })

  it('restores the previous configuration when scheduling fails', async () => {
    state.endpointRecord = initialEndpoint()
    state.scheduleError = 'Redis unavailable'
    state.scheduleCalls = []

    try {
      const response = await updateRequest()

      assert.equal(response.status, 500)

      const body = await response.json()
      assert.equal(body.success, false)

      assert.equal(state.endpointRecord.name, 'Original API')
      assert.equal(state.endpointRecord.url, 'https://example.com')
      assert.equal(state.endpointRecord.__v, 2)

      assert.equal(state.scheduleCalls.length, 2)
      assert.equal(state.scheduleCalls[0].name, 'Updated API')
      assert.equal(state.scheduleCalls[1].name, 'Original API')
    } finally {
      state.scheduleError = null
    }
  })

  it('rejects an update when a concurrent modification changes the version', async () => {
    state.endpointRecord = initialEndpoint()
    state.concurrentUpdate = true
    state.scheduleError = null
    state.scheduleCalls = []

    const response = await updateRequest()

    assert.equal(response.status, 409)
    assert.equal(state.endpointRecord.__v, 1)
    assert.equal(state.endpointRecord.name, 'Original API')
    assert.equal(state.scheduleCalls.length, 0)
  })
})


describe('Endpoint deletion reliability', () => {
  const initialEndpoint = () => ({
    _id: '507f1f77bcf86cd799439011',
    user: 'user-1',
    __v: 0,
    name: 'Deletion Test API',
    url: 'https://example.com',
    method: 'GET',
    interval: 60,
    isActive: true,
    expectedStatusCode: null,
    jsonAssertions: [],
  })

  const deleteRequest = () => fetch(
    `http://127.0.0.1:${address.port}/api/endpoints/507f1f77bcf86cd799439011`,
    {
      method: 'DELETE',
      headers: { 'x-test-user': 'user-1' },
    }
  )

  const reset = () => {
    state.endpointRecord = initialEndpoint()
    state.removeScheduleError = null
    state.deleteError = null
    state.scheduleError = null
    state.scheduleCalls = []
    state.removedSchedules = []
    state.deletionEvents = []
    state.deletionConcurrentChange = false
  }

  it('removes the schedule before successfully deleting the endpoint', async () => {
    reset()

    const response = await deleteRequest()

    assert.equal(response.status, 200)

    const body = await response.json()
    assert.equal(body.success, true)
    assert.equal(state.endpointRecord, null)

    assert.deepEqual(state.deletionEvents, [
      'schedule-removed',
      'database-delete',
    ])
  })

  it('does not delete the endpoint when schedule removal fails', async () => {
    reset()
    state.removeScheduleError = 'Redis unavailable'

    const response = await deleteRequest()

    assert.equal(response.status, 500)
    assert.notEqual(state.endpointRecord, null)

    assert.deepEqual(state.deletionEvents, ['schedule-removed'])
  })

  it('restores the schedule when database deletion fails', async () => {
    reset()
    state.deleteError = 'MongoDB unavailable'

    const response = await deleteRequest()

    assert.equal(response.status, 500)
    assert.notEqual(state.endpointRecord, null)

    assert.deepEqual(state.deletionEvents, [
      'schedule-removed',
      'database-delete',
      'schedule-restored',
    ])

    assert.equal(state.scheduleCalls.length, 1)
    assert.equal(state.scheduleCalls[0].name, 'Deletion Test API')
  })
})


describe('Endpoint deletion concurrency', () => {
  it('preserves and reschedules an endpoint changed during deletion', async () => {
    state.endpointRecord = {
      _id: '507f1f77bcf86cd799439011',
      user: 'user-1',
      __v: 0,
      name: 'Original API',
      url: 'https://example.com',
      method: 'GET',
      interval: 60,
      isActive: true,
      expectedStatusCode: null,
      jsonAssertions: [],
    }
    state.deletionConcurrentChange = true
    state.removeScheduleError = null
    state.deleteError = null
    state.scheduleError = null
    state.scheduleCalls = []
    state.removedSchedules = []
    state.deletionEvents = []

    const response = await fetch(
      `http://127.0.0.1:${address.port}/api/endpoints/507f1f77bcf86cd799439011`,
      {
        method: 'DELETE',
        headers: { 'x-test-user': 'user-1' },
      }
    )

    assert.equal(response.status, 409)

    const body = await response.json()
    assert.equal(body.success, false)

    assert.notEqual(state.endpointRecord, null)
    assert.equal(state.endpointRecord.name, 'Concurrent Edit API')
    assert.equal(state.scheduleCalls.length, 1)
    assert.equal(state.scheduleCalls[0].name, 'Concurrent Edit API')
  })
})
