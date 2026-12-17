
import jwt from 'jsonwebtoken'

export const requireAuth = (req, res, next) => {
  try {
    const token = req.cookies?.apiwatch_token

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      })
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    req.userId = decoded.userId
    next()
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired session. Please log in again.',
    })
  }
}
