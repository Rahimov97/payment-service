import { ErrorRequestHandler } from 'express'
import { ZodError } from 'zod'
import { ApiError } from '../utils/apiError'

export const errorMiddleware: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(400).json({
      error: 'Validation error',
      details: error.issues.map((item) => ({
        path: item.path.join('.'),
        message: item.message
      }))
    })

    return
  }

  if (error instanceof ApiError) {
    res.status(error.statusCode).json({
      error: error.message
    })

    return
  }

  console.error(error)

  res.status(500).json({
    error: 'Internal server error'
  })
}