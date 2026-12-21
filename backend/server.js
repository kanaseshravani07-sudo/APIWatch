import express from 'express'
import { createServer } from 'node:http'
import { Server as SocketIOServer } from 'socket.io'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import cors from 'cors'
import dotenv from 'dotenv'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { rateLimit } from 'express-rate-limit'
import authRoutes from './routes.js'
import endpointRoutes from './endpoints.js'
import { Endpoint } from './models.js'
import { monitoringQueue, scheduleEndpoint } from './queue.js'
import { redisConnection } from './config.js'
import swaggerUi from 'swagger-ui-express'
import swaggerJsdoc from 'swagger-jsdoc'

dotenv.config()

const app = express()
const httpServer = createServer(app)

const io = new SocketIOServer(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL,
    credentials: true,
  },
})

io.use((socket, next) => {
  try {
    cookieParser()(socket.request, {}, (error) => {
      if (error) return next(new Error('Invalid authentication cookie'))

      const token = socket.request.cookies?.apiwatch_token

      if (!token) return next(new Error('Authentication required'))

      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        socket.data.userId = decoded.userId
        next()
      } catch {
        next(new Error('Invalid or expired session'))
      }
    })
  } catch {
    next(new Error('Invalid or expired session'))
  }
})

io.on('connection', (socket) => {
  socket.join(`user:${socket.data.userId}`)
  console.log('Authenticated Socket.IO client connected')
})

// Receive monitoring events from the API and background worker.
const monitoringSubscriber = redisConnection.duplicate()

monitoringSubscriber.on('error', (error) => {
  console.error('Redis subscriber error:', error.message)
})

monitoringSubscriber.on('message', (channel, message) => {
  if (channel !== 'apiwatch:monitoring-events') return

  try {
    const event = JSON.parse(message)
    io.to(`user:${event.userId}`).emit('monitoring:update', event)
  } catch (error) {
    console.error('Invalid monitoring event:', error.message)
  }
})

// Swagger / OpenAPI documentation
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'APIWatch API',
      version: '1.0.0',
      description: 'API monitoring and reliability platform API documentation.',
    },
    servers: [
      {
        url: process.env.API_URL || 'http://localhost:5001',
        description: 'API server',
      },
    ],
    components: {
      securitySchemes: {
        cookieAuth: {
          type: 'apiKey',
          in: 'cookie',
          name: 'apiwatch_token',
          description: 'JWT authentication cookie set after login.',
        },
      },
    },
  },
  apis: ['./routes.js', './endpoints.js'],
}

const swaggerSpecification = swaggerJsdoc(swaggerOptions)

// Security middleware
app.use(helmet())

app.use(cors({
  origin: process.env.FRONTEND_URL,
  credentials: true,
}))

app.use(express.json({ limit: '10kb' }))
app.use(cookieParser())

// General API rate limiting.
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 1000,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
}))

// Stricter protection against login and registration abuse.
const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
})

app.use('/api/auth/login', authRateLimit)
app.use('/api/auth/register', authRateLimit)

// Interactive API documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpecification))

// API readiness check
app.get('/api/health', (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1

  res.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,
    message: databaseConnected
      ? 'APIWatch backend is healthy'
      : 'APIWatch database is unavailable',
    database: databaseConnected ? 'Connected' : 'Disconnected',
    timestamp: new Date().toISOString(),
  })
})

// Authentication routes
app.use('/api/auth', authRoutes)
app.use('/api/endpoints', endpointRoutes)

// Consistent JSON response for unknown API routes.
app.use('/api', (req, res) => {
  return res.status(404).json({
    success: false,
    message: 'API route not found.',
  })
})

// Centralized Express error handler.
app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error)
  }

  const statusCode = Number(error.status || error.statusCode)
  const safeStatusCode =
    Number.isInteger(statusCode) && statusCode >= 400 && statusCode <= 599
      ? statusCode
      : 500

  if (safeStatusCode >= 500) {
    console.error('Unhandled API error:', error.message)
  }

  const message =
    error.type === 'entity.parse.failed'
      ? 'Invalid JSON request body.'
      : error.type === 'entity.too.large'
        ? 'Request body is too large.'
        : safeStatusCode >= 500
          ? 'Internal server error.'
          : error.message || 'Request failed.'

  return res.status(safeStatusCode).json({
    success: false,
    message,
  })
})

let isShuttingDown = false

const shutdown = async (signal) => {
  if (isShuttingDown) return
  isShuttingDown = true

  console.log(`\n${signal} received. Shutting down APIWatch server...`)

  try {
    await new Promise((resolve) => {
      io.close(resolve)
    })
    console.log('HTTP server and Socket.IO closed')
  } catch (error) {
    console.error('HTTP shutdown error:', error.message)
    process.exitCode = 1
  }

  try {
    await monitoringQueue.close()
    console.log('Monitoring queue closed')
  } catch (error) {
    console.error('Queue shutdown error:', error.message)
    process.exitCode = 1
  }

  try {
    if (monitoringSubscriber.status !== 'end') {
      await monitoringSubscriber.quit()
    }
    console.log('Redis subscriber closed')
  } catch (error) {
    console.error('Redis subscriber shutdown error:', error.message)
    monitoringSubscriber.disconnect()
    process.exitCode = 1
  }

  try {
    if (redisConnection.status !== 'end') {
      await redisConnection.quit()
    }
    console.log('Redis connection closed')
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

  console.log('APIWatch server shutdown complete')
}

const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is missing from environment variables')
    }

    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI is missing from environment variables')
    }

    await mongoose.connect(process.env.MONGODB_URI)
    console.log('MongoDB connected successfully')

    const PORT = process.env.PORT || 5001

    httpServer.listen(PORT, () => {
      console.log(`APIWatch server running on port ${PORT}`)

      monitoringSubscriber
        .subscribe('apiwatch:monitoring-events')
        .then(() => {
          console.log('Redis monitoring subscriber connected')
        })
        .catch((error) => {
          console.error('Redis subscription initialization failed:', error.message)
        })

      Endpoint.find({ isActive: true })
        .then(async (activeEndpoints) => {
          await Promise.all(activeEndpoints.map(scheduleEndpoint))
          console.log(`Restored schedules for ${activeEndpoints.length} active endpoints`)
        })
        .catch((error) => {
          console.error('Failed to restore monitoring schedules:', error.message)
        })
    })
  } catch (error) {
    console.error('Server startup failed:', error.message)
    process.exitCode = 1
    await shutdown('Startup failure')
  }
}

process.once('SIGINT', () => shutdown('SIGINT'))
process.once('SIGTERM', () => shutdown('SIGTERM'))

startServer()
