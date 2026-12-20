
import mongoose from 'mongoose'

// USER MODEL
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      select: false,
    },
  },
  { timestamps: true }
)

// ENDPOINT MODEL
const endpointSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    url: {
      type: String,
      required: true,
      trim: true,
    },

    method: {
      type: String,
      enum: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'],
      default: 'GET',
    },

    interval: {
      type: Number,
      default: 60,
      min: 30,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
    expectedStatusCode: {
      type: Number,
      min: 100,
      max: 599,
      default: null,
    },
    jsonAssertions: {
      type: [{
        path: { type: String, required: true, maxlength: 200 },
        expectedValue: { type: mongoose.Schema.Types.Mixed },
      }],
      default: [],
    },
  },
  { timestamps: true }
)

// MONITORING RESULT MODEL
const monitoringResultSchema = new mongoose.Schema(
  {
    endpoint: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Endpoint',
      required: true,
      index: true,
    },

    statusCode: {
      type: Number,
      default: null,
    },

    responseTime: {
      type: Number,
      required: true,
      min: 0,
    },

    isSuccess: {
      type: Boolean,
      required: true,
    },

    errorMessage: {
      type: String,
      default: null,
    },

    assertionResults: {
      type: [{
        path: String,
        expectedValue: mongoose.Schema.Types.Mixed,
        actualValue: mongoose.Schema.Types.Mixed,
        passed: Boolean,
      }],
      default: [],
    },

    anomalyDetected: {
      type: Boolean,
      default: false,
    },

    anomalyReason: {
      type: String,
      default: null,
      maxlength: 300,
    },

    baselineResponseTime: {
      type: Number,
      default: null,
      min: 0,
    },

    checkedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { timestamps: false }
)

// INCIDENT MODEL
const incidentSchema = new mongoose.Schema(
  {
    endpoint: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Endpoint',
      required: true,
    },
    status: {
      type: String,
      enum: ['open', 'resolved'],
      default: 'open',
    },
    failureCount: {
      type: Number,
      default: 1,
      min: 1,
    },
    latestError: {
      type: String,
      default: null,
    },
    latestStatusCode: {
      type: Number,
      default: null,
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    lastFailureAt: {
      type: Date,
      default: Date.now,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
)

// Only one open incident is allowed per endpoint.
incidentSchema.index(
  { endpoint: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'open' },
  }
)

export const User = mongoose.model('User', userSchema)
export const Endpoint = mongoose.model('Endpoint', endpointSchema)
export const MonitoringResult = mongoose.model(
  'MonitoringResult',
  monitoringResultSchema
)

export const Incident = mongoose.model('Incident', incidentSchema)

// NOTIFICATION MODEL
const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    endpoint: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Endpoint',
      required: true,
    },
    isSuccess: {
      type: Boolean,
      required: true,
    },
    message: {
      type: String,
      required: true,
      maxlength: 200,
    },
    responseTime: {
      type: Number,
      min: 0,
    },
    checkedAt: {
      type: Date,
      default: Date.now,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
)

notificationSchema.index({ user: 1, createdAt: -1 })


export const Notification = mongoose.model('Notification', notificationSchema)
