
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
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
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


/**
 * @openapi
 * components:
 *   schemas:
 *     AuthUser:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           example: 6b23882596070155d209103d
 *         name:
 *           type: string
 *           example: Alex Morgan
 *         email:
 *           type: string
 *           format: email
 *           example: alex@example.com
 *     RegisterInput:
 *       type: object
 *       required: [name, email, password]
 *       properties:
 *         name:
 *           type: string
 *           minLength: 2
 *           maxLength: 80
 *         email:
 *           type: string
 *           format: email
 *         password:
 *           type: string
 *           minLength: 8
 *           maxLength: 72
 *     LoginInput:
 *       type: object
 *       required: [email, password]
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *         password:
 *           type: string
 *           minLength: 1
 *           maxLength: 72
 *
 * /api/auth/register:
 *   post:
 *     summary: Create a new user account
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RegisterInput'
 *     responses:
 *       '201':
 *         description: Account created successfully. Sets an authentication cookie.
 *       '400':
 *         description: Invalid registration details
 *       '409':
 *         description: Email already registered
 *       '500':
 *         description: Unable to create account
 *
 * /api/auth/login:
 *   post:
 *     summary: Log in to an existing account
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginInput'
 *     responses:
 *       '200':
 *         description: Login successful. Sets an authentication cookie.
 *       '400':
 *         description: Invalid login details
 *       '401':
 *         description: Invalid email or password
 *       '500':
 *         description: Unable to log in
 *
 * /api/auth/me:
 *   get:
 *     summary: Get the currently authenticated user
 *     tags: [Authentication]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       '200':
 *         description: Current user retrieved successfully
 *       '401':
 *         description: Authentication required or user not found
 *       '500':
 *         description: Unable to retrieve user
 *
 * /api/auth/logout:
 *   post:
 *     summary: Log out the current session
 *     tags: [Authentication]
 *     responses:
 *       '200':
 *         description: Authentication cookie cleared
 */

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

// SHORT-LIVED SOCKET TOKEN
router.post('/socket-token', requireAuth, (req, res) => {
  const token = jwt.sign(
    {
      userId: req.userId.toString(),
      purpose: 'socket',
    },
    process.env.JWT_SECRET,
    { expiresIn: '60s' }
  )

  return res.status(200).json({
    success: true,
    token,
  })
})

// LOGOUT
router.post('/logout', (req, res) => {
  res.clearCookie('apiwatch_token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    path: '/',
  })

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  })
})

export default router
