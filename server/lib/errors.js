// Single, consistent error shape across every endpoint so the frontend only
// ever handles one thing:  { error: { code, message, details? } }

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message)
    this.status = status
    this.code = code
    this.details = details
  }
}

// Named constructors keep call sites terse and status codes consistent.
export const Errors = {
  badRequest: (msg = 'Invalid request', details) =>
    new ApiError(400, 'BAD_REQUEST', msg, details),
  unsupportedMedia: (msg = 'Unsupported audio format') =>
    new ApiError(415, 'UNSUPPORTED_MEDIA_TYPE', msg),
  payloadTooLarge: (msg = 'Audio file is too large') =>
    new ApiError(413, 'PAYLOAD_TOO_LARGE', msg),
  notFound: (msg = 'Not found') => new ApiError(404, 'NOT_FOUND', msg),
  rateLimited: (msg = 'The AI service is busy. Try again in a moment.') =>
    new ApiError(429, 'RATE_LIMITED', msg),
  // Model returned something we couldn't turn into valid tasks.
  extractionFailed: (msg = "Couldn't read tasks from that memo. Please try again.", details) =>
    new ApiError(422, 'EXTRACTION_FAILED', msg, details),
  upstream: (msg = 'The AI service failed to respond.', details) =>
    new ApiError(502, 'UPSTREAM_ERROR', msg, details),
  config: (msg = 'Server is misconfigured.') => new ApiError(500, 'CONFIG_ERROR', msg),
  internal: (msg = 'Something went wrong.') => new ApiError(500, 'INTERNAL', msg),
  database: (msg = 'Could not save your changes.', details) =>
    new ApiError(500, 'DATABASE_ERROR', msg, details),
}

// Express error-handling middleware. Keep it last in the chain.
export function errorHandler(logger) {
  // eslint-disable-next-line no-unused-vars
  return (err, req, res, _next) => {
    if (err instanceof ApiError) {
      if (err.status >= 500) logger?.error?.(`[${err.code}] ${err.message}`, err.details || '')
      return res.status(err.status).json({
        error: { code: err.code, message: err.message, ...(err.details ? { details: err.details } : {}) },
      })
    }
    // Multer file-size guard surfaces here.
    if (err?.code === 'LIMIT_FILE_SIZE') {
      return res
        .status(413)
        .json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Audio file is too large.' } })
    }
    logger?.error?.('Unhandled error', err)
    return res
      .status(500)
      .json({ error: { code: 'INTERNAL', message: 'Something went wrong.' } })
  }
}

// Wrap async route handlers so thrown/rejected errors reach the middleware.
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next)
