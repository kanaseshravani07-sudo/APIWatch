
import express from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { User } from './models.js'
import { requireAuth } from './middleware.js'

const router = express.Router()

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000,
}

const createToken = (userId) => {
  return jwt.sign(
    { userId: userId.toString() },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  )
}

const setAuthCookie = (res, userId) => {
  res.cookie('apiwatch_token', createToken(userId), cookieOptions)
}

// REGISTER
router.post('/register', async (req, res) => {
  try {
    const schema = z.object({
      name: z.string().trim().min(2).max(80),
      email: z.email().trim().toLowerCase(),
      password: z.string().min(8).max(72),
    })

    const validation = schema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Please provide valid registration details.',
        errors: validation.error.issues,
      })
    }

    const { name, email, password } = validation.data

    const existingUser = await User.findOne({ email })

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      })
    }

    const hashedPassword = await bcrypt.hash(password, 12)

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
    })

    setAuthCookie(res, user._id)

    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      })
    }

    console.error('Registration error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Unable to create account.',
    })
  }
})

// LOGIN
router.post('/login', async (req, res) => {
  try {
    const schema = z.object({
      email: z.email().trim().toLowerCase(),
      password: z.string().min(1).max(72),
    })

    const validation = schema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email and password.',
      })
    }

    const { email, password } = validation.data

    const user = await User.findOne({ email }).select('+password')

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      })
    }

    setAuthCookie(res, user._id)

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    })
  } catch (error) {
    console.error('Login error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Unable to log in.',
    })
  }
})

// CURRENT USER
router.get('/me', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.userId)

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User account not found.',
      })
    }

    return res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    })
  } catch (error) {
    console.error('Current user error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve user.',
    })
  }
})

// LOGOUT
router.post('/logout', (req, res) => {
  res.clearCookie('apiwatch_token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  })

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  })
})

export default router
