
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

    checkedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { timestamps: false }
)

export const User = mongoose.model('User', userSchema)
export const Endpoint = mongoose.model('Endpoint', endpointSchema)
export const MonitoringResult = mongoose.model(
  'MonitoringResult',
  monitoringResultSchema
)
