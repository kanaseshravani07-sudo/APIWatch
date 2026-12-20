import express from 'express'
import { rateLimit } from 'express-rate-limit'
import mongoose from 'mongoose'
import { z } from 'zod'
import { Endpoint, MonitoringResult, Incident, Notification } from './models.js'
import { requireAuth } from './middleware.js'
import { monitorEndpoint } from './monitor.js'
import { scheduleEndpoint, removeEndpointSchedule } from './queue.js'

const router = express.Router()

// Every endpoint operation requires authentication.
router.use(requireAuth)

// Limit manual monitoring checks to protect external request resources.
const manualCheckRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  keyGenerator: (req) => req.userId,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_req, res) => {
    return res.status(429).json({
      success: false,
      message: 'Manual check limit reached. Please try again in a minute.',
    })
  },
})

// Validation rules for endpoint data.
const endpointSchema = z.object({
  name: z.string().trim().min(2).max(100),
  url: z.string().trim().url().refine((value) => {
    try {
      const parsed = new URL(value)

      return (
        ['http:', 'https:'].includes(parsed.protocol) &&
        !parsed.username &&
        !parsed.password
      )
    } catch {
      return false
    }
  }, 'Please provide a valid HTTP or HTTPS URL without embedded credentials.'),
  method: z.enum(['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE']).default('GET'),
  interval: z.number().int().min(30).max(86400).default(60),
  isActive: z.boolean().default(true),
  expectedStatusCode: z.number().int().min(100).max(599).nullable().optional(),
  jsonAssertions: z.array(
    z.object({
      path: z.string().trim().min(1).max(200),
      expectedValue: z.union([
        z.string().max(1000),
        z.number(),
        z.boolean(),
        z.null(),
      ]),
    })
  ).max(10).optional(),
})

const updateEndpointSchema = endpointSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  'Provide at least one field to update.'
)


/**
 * @openapi
 * components:
 *   schemas:
 *     EndpointInput:
 *       type: object
 *       required:
 *         - name
 *         - url
 *       properties:
 *         name:
 *           type: string
 *           minLength: 2
 *           maxLength: 100
 *           example: Production API
 *         url:
 *           type: string
 *           format: uri
 *           example: https://example.com
 *         method:
 *           type: string
 *           enum: [GET, HEAD, POST, PUT, PATCH, DELETE]
 *           default: GET
 *         interval:
 *           type: integer
 *           minimum: 30
 *           maximum: 86400
 *           default: 60
 *         isActive:
 *           type: boolean
 *           default: true
 *     Endpoint:
 *       allOf:
 *         - $ref: '#/components/schemas/EndpointInput'
 *         - type: object
 *           properties:
 *             _id:
 *               type: string
 *               example: 6b24aedc3a510876117fa5bf
 *             user:
 *               type: string
 *             createdAt:
 *               type: string
 *               format: date-time
 *             updatedAt:
 *               type: string
 *               format: date-time
 *
 * /api/endpoints:
 *   post:
 *     summary: Register a new API endpoint
 *     tags: [Endpoints]
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EndpointInput'
 *     responses:
 *       '201':
 *         description: Endpoint created successfully
 *       '400':
 *         description: Invalid endpoint details
 *       '401':
 *         description: Authentication required
 *   get:
 *     summary: List endpoints belonging to the logged-in user
 *     tags: [Endpoints]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       '200':
 *         description: Endpoint list retrieved successfully
 *       '401':
 *         description: Authentication required
 *
 * /api/endpoints/{id}:
 *   parameters:
 *     - name: id
 *       in: path
 *       required: true
 *       description: MongoDB endpoint ID
 *       schema:
 *         type: string
 *   get:
 *     summary: Retrieve one endpoint
 *     tags: [Endpoints]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       '200':
 *         description: Endpoint retrieved successfully
 *       '400':
 *         description: Invalid endpoint ID
 *       '401':
 *         description: Authentication required
 *       '404':
 *         description: Endpoint not found
 *   patch:
 *     summary: Update an endpoint
 *     tags: [Endpoints]
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             minProperties: 1
 *             properties:
 *               name:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 100
 *               url:
 *                 type: string
 *                 format: uri
 *               method:
 *                 type: string
 *                 enum: [GET, HEAD, POST, PUT, PATCH, DELETE]
 *               interval:
 *                 type: integer
 *                 minimum: 30
 *                 maximum: 86400
 *               isActive:
 *                 type: boolean
 *     responses:
 *       '200':
 *         description: Endpoint updated successfully
 *       '400':
 *         description: Invalid endpoint details or ID
 *       '401':
 *         description: Authentication required
 *       '404':
 *         description: Endpoint not found
 *   delete:
 *     summary: Delete an endpoint
 *     tags: [Endpoints]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       '200':
 *         description: Endpoint deleted successfully
 *       '400':
 *         description: Invalid endpoint ID
 *       '401':
 *         description: Authentication required
 *       '404':
 *         description: Endpoint not found

 *
 * /api/endpoints/{id}/check:
 *   post:
 *     summary: Run an immediate API health check
 *     tags: [Monitoring]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Monitoring check completed
 *       '400':
 *         description: Invalid endpoint ID
 *       '401':
 *         description: Authentication required
 *       '404':
 *         description: Endpoint not found
 *
 * /api/endpoints/{id}/results:
 *   get:
 *     summary: Retrieve monitoring history for an endpoint
 *     tags: [Monitoring]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Monitoring history retrieved
 *       '401':
 *         description: Authentication required
 *       '404':
 *         description: Endpoint not found
 *
 * /api/endpoints/incidents:
 *   get:
 *     summary: List incidents belonging to the logged-in user
 *     tags: [Incidents]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       '200':
 *         description: Incident list retrieved
 *       '401':
 *         description: Authentication required
 *
 * /api/endpoints/notifications:
 *   get:
 *     summary: Retrieve notification history
 *     tags: [Notifications]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       '200':
 *         description: Notifications and unread count retrieved
 *       '401':
 *         description: Authentication required
 *   delete:
 *     summary: Clear all notifications
 *     tags: [Notifications]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       '200':
 *         description: Notifications deleted
 *       '401':
 *         description: Authentication required
 *
 * /api/endpoints/notifications/{id}/read:
 *   patch:
 *     summary: Mark a notification as read
 *     tags: [Notifications]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Notification marked as read
 *       '400':
 *         description: Invalid notification ID
 *       '401':
 *         description: Authentication required
 *       '404':
 *         description: Notification not found
 */

// CREATE ENDPOINT
router.post('/', async (req, res) => {
  let endpoint

  try {
    const validation = endpointSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid endpoint details.',
        errors: validation.error.issues,
      })
    }

    endpoint = await Endpoint.create({
      ...validation.data,
      user: req.userId,
    })

    await scheduleEndpoint(endpoint)

    return res.status(201).json({
      success: true,
      message: 'Endpoint created successfully.',
      endpoint,
    })
  } catch (error) {
    console.error('Create endpoint error:', error.message)

    if (endpoint) {
      const endpointId = endpoint._id.toString()

      const cleanupResults = await Promise.allSettled([
        removeEndpointSchedule(endpointId),
        Endpoint.deleteOne({
          _id: endpoint._id,
          user: req.userId,
        }),
      ])

      for (const result of cleanupResults) {
        if (result.status === 'rejected') {
          console.error('Endpoint creation rollback error:', result.reason.message)
        }
      }
    }

    return res.status(500).json({
      success: false,
      message: 'Unable to create endpoint.',
    })
  }
})

// GET ALL ENDPOINTS FOR THE LOGGED-IN USER
router.get('/', async (req, res) => {
  try {
    const endpoints = await Endpoint.find({
      user: req.userId,
    }).sort({ createdAt: -1 })

    return res.status(200).json({
      success: true,
      count: endpoints.length,
      endpoints,
    })
  } catch (error) {
    console.error('Get endpoints error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve endpoints.',
    })
  }
})

// CHECK AN ENDPOINT NOW
router.post('/:id/check', manualCheckRateLimit, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid endpoint ID.',
      })
    }

    const endpoint = await Endpoint.findOne({
      _id: req.params.id,
      user: req.userId,
    })

    if (!endpoint) {
      return res.status(404).json({
        success: false,
        message: 'Endpoint not found.',
      })
    }

    const result = await monitorEndpoint(endpoint)

    return res.status(200).json({
      success: true,
      message: 'Monitoring check completed.',
      result,
    })
  } catch (error) {
    console.error('Manual monitoring check error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Unable to complete monitoring check.',
    })
  }
})

// GET MONITORING HISTORY FOR AN ENDPOINT
router.get('/:id/results', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid endpoint ID.',
      })
    }

    const endpoint = await Endpoint.findOne({
      _id: req.params.id,
      user: req.userId,
    }).select('_id')

    if (!endpoint) {
      return res.status(404).json({
        success: false,
        message: 'Endpoint not found.',
      })
    }

    const results = await MonitoringResult.find({
      endpoint: endpoint._id,
    }).sort({ checkedAt: -1 }).limit(50)

    return res.status(200).json({
      success: true,
      count: results.length,
      results,
    })
  } catch (error) {
    console.error('Get monitoring history error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve monitoring history.',
    })
  }
})

// GET ALL INCIDENTS FOR THE LOGGED-IN USER
router.get('/incidents', async (req, res) => {
  try {
    const endpointIds = await Endpoint.find({
      user: req.userId,
    }).distinct('_id')

    const incidents = await Incident.find({
      endpoint: { $in: endpointIds },
    })
      .populate('endpoint', 'name url method')
      .sort({ updatedAt: -1 })
      .limit(100)

    return res.status(200).json({
      success: true,
      count: incidents.length,
      incidents,
    })
  } catch (error) {
    console.error('Get incidents error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve incidents.',
    })
  }
})

// GET ONE ENDPOINT
// NOTIFICATION ROUTES

router.get('/notifications', async (req, res) => {
  const notifications = await Notification.find({ user: req.userId })
    .sort({ createdAt: -1 })
    .limit(50)
    .populate('endpoint', 'name url')

  const unreadCount = await Notification.countDocuments({
    user: req.userId,
    isRead: false,
  })

  return res.status(200).json({
    success: true,
    count: notifications.length,
    unreadCount,
    notifications,
  })
})

router.patch('/notifications/:id/read', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid notification ID.',
    })
  }

  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.userId },
    { $set: { isRead: true } },
    { new: true }
  )

  if (!notification) {
    return res.status(404).json({
      success: false,
      message: 'Notification not found.',
    })
  }

  return res.status(200).json({
    success: true,
    notification,
  })
})

router.delete('/notifications', async (req, res) => {
  const result = await Notification.deleteMany({ user: req.userId })

  return res.status(200).json({
    success: true,
    deletedCount: result.deletedCount,
  })
})

router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid endpoint ID.',
      })
    }

    const endpoint = await Endpoint.findOne({
      _id: req.params.id,
      user: req.userId,
    })

    if (!endpoint) {
      return res.status(404).json({
        success: false,
        message: 'Endpoint not found.',
      })
    }

    return res.status(200).json({
      success: true,
      endpoint,
    })
  } catch (error) {
    console.error('Get endpoint error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve endpoint.',
    })
  }
})

// UPDATE ENDPOINT
router.patch('/:id', async (req, res) => {
  let previousEndpoint
  let updatedEndpoint

  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid endpoint ID.',
      })
    }

    const validation = updateEndpointSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid endpoint details.',
        errors: validation.error.issues,
      })
    }

    previousEndpoint = await Endpoint.findOne({
      _id: req.params.id,
      user: req.userId,
    })

    if (!previousEndpoint) {
      return res.status(404).json({
        success: false,
        message: 'Endpoint not found.',
      })
    }

    const previousVersion = previousEndpoint.__v ?? 0

    updatedEndpoint = await Endpoint.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.userId,
        __v: previousVersion,
      },
      {
        $set: validation.data,
        $inc: { __v: 1 },
      },
      {
        new: true,
        runValidators: true,
      }
    )

    if (!updatedEndpoint) {
      return res.status(409).json({
        success: false,
        message: 'Endpoint was modified by another request. Please refresh and try again.',
      })
    }

    await scheduleEndpoint(updatedEndpoint)

    return res.status(200).json({
      success: true,
      message: 'Endpoint updated successfully.',
      endpoint: updatedEndpoint,
    })
  } catch (error) {
    console.error('Update endpoint error:', error.message)

    if (previousEndpoint && updatedEndpoint) {
      const previousValues = {
        name: previousEndpoint.name,
        url: previousEndpoint.url,
        method: previousEndpoint.method,
        interval: previousEndpoint.interval,
        isActive: previousEndpoint.isActive,
        expectedStatusCode: previousEndpoint.expectedStatusCode,
        jsonAssertions: previousEndpoint.jsonAssertions,
      }

      try {
        const restoredEndpoint = await Endpoint.findOneAndUpdate(
          {
            _id: updatedEndpoint._id,
            user: req.userId,
            __v: updatedEndpoint.__v,
          },
          {
            $set: previousValues,
            $inc: { __v: 1 },
          },
          {
            new: true,
            runValidators: true,
          }
        )

        if (restoredEndpoint) {
          await scheduleEndpoint(restoredEndpoint)
          console.log('Endpoint configuration and schedule restored after update failure.')
        } else {
          console.error(
            'Endpoint rollback skipped: a newer concurrent update was detected.'
          )
        }
      } catch (rollbackError) {
        console.error('Endpoint update rollback error:', rollbackError.message)
      }
    }

    return res.status(500).json({
      success: false,
      message: 'Unable to update endpoint.',
    })
  }
})
// DELETE ENDPOINT
router.delete('/:id', async (req, res) => {
  let endpoint
  let scheduleRemoved = false

  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid endpoint ID.',
      })
    }

    endpoint = await Endpoint.findOne({
      _id: req.params.id,
      user: req.userId,
    })

    if (!endpoint) {
      return res.status(404).json({
        success: false,
        message: 'Endpoint not found.',
      })
    }

    const endpointId = endpoint._id.toString()

    await removeEndpointSchedule(endpointId)
    scheduleRemoved = true

    const deletedEndpoint = await Endpoint.findOneAndDelete({
      _id: endpointId,
      user: req.userId,
      __v: endpoint.__v ?? 0,
    })

    if (!deletedEndpoint) {
      const latestEndpoint = await Endpoint.findOne({
        _id: endpointId,
        user: req.userId,
      })

      if (latestEndpoint) {
        await scheduleEndpoint(latestEndpoint)
      }

      scheduleRemoved = false

      return res.status(409).json({
        success: false,
        message: 'Endpoint changed during deletion. Please refresh and try again.',
      })
    }

    return res.status(200).json({
      success: true,
      message: 'Endpoint deleted successfully.',
    })
  } catch (error) {
    console.error('Delete endpoint error:', error.message)

    if (endpoint && scheduleRemoved) {
      try {
        const latestEndpoint = await Endpoint.findOne({
          _id: endpoint._id,
          user: req.userId,
        })

        if (latestEndpoint) {
          await scheduleEndpoint(latestEndpoint)
          console.log('Endpoint schedule restored after deletion failure.')
        } else {
          await removeEndpointSchedule(endpoint._id.toString())
        }
      } catch (rollbackError) {
        console.error('Endpoint deletion rollback error:', rollbackError.message)
      }
    }

    return res.status(500).json({
      success: false,
      message: 'Unable to delete endpoint.',
    })
  }
})

export default router
