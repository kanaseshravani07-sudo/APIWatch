import express from 'express'
import mongoose from 'mongoose'
import cors from 'cors'
import dotenv from 'dotenv'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { rateLimit } from 'express-rate-limit'
import authRoutes from './routes.js'
import endpointRoutes from './endpoints.js'
import swaggerUi from 'swagger-ui-express'
import swaggerJsdoc from 'swagger-jsdoc'

dotenv.config()

const app = express()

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

// API rate limiting
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
}))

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

    const PORT = process.env.PORT || 5001

    app.listen(PORT, () => {
      console.log(`APIWatch server running on port ${PORT}`)
    })
  } catch (error) {
    console.error('Server startup failed:', error.message)
    process.exit(1)
  }
}

startServer()
