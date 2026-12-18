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
import { scheduleEndpoint } from './queue.js'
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
  console.log(`Authenticated Socket.IO client connected`)
})

// Receive monitoring events from both the API and background worker.
const monitoringSubscriber = redisConnection.duplicate()

monitoringSubscriber.on('message', (channel, message) => {
  if (channel !== 'apiwatch:monitoring-events') return

  try {
    const event = JSON.parse(message)
    io.to(`user:${event.userId}`).emit('monitoring:update', event)
  } catch (error) {
    console.error('Invalid monitoring event:', error.message)
  }
})

monitoringSubscriber.subscribe('apiwatch:monitoring-events')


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
        url: 'http://localhost:5001',
        description: 'Local development server',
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

// API health check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'APIWatch backend is running',
    database:
      mongoose.connection.readyState === 1
        ? 'Connected'
        : 'Disconnected',
    timestamp: new Date().toISOString(),
  })
})

// Authentication routes
app.use('/api/auth', authRoutes)
app.use('/api/endpoints', endpointRoutes)

// Connect MongoDB and start server
const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is missing from environment variables')
    }

    await mongoose.connect(process.env.MONGODB_URI)

    console.log('MongoDB connected successfully')

    const activeEndpoints = await Endpoint.find({ isActive: true })
    await Promise.all(activeEndpoints.map(scheduleEndpoint))
    console.log(`Restored schedules for ${activeEndpoints.length} active endpoints`)


    const PORT = process.env.PORT || 5001

    httpServer.listen(PORT, () => {
      console.log(`APIWatch server running on port ${PORT}`)
    })
  } catch (error) {
    console.error('Server startup failed:', error.message)
    process.exit(1)
  }
}

startServer()
