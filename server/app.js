import express from 'express'
import cors from 'cors'
import { config } from './config.js'
import { logger } from './lib/logger.js'
import { errorHandler, Errors } from './lib/errors.js'
import memosRouter from './routes/memos.js'
import tasksRouter from './routes/tasks.js'

export function createApp() {
  const app = express()
  app.disable('x-powered-by')

  // CORS locked to the configured frontend origin(s) — never '*'. The NVIDIA
  // key never leaves this server, so only our own frontend needs access.
  app.use(
    cors({
      origin(origin, cb) {
        // Allow same-origin / server-to-server / curl (no Origin header).
        if (!origin) return cb(null, true)
        if (config.allowedOrigins.includes(origin)) return cb(null, true)
        return cb(new Error(`Origin not allowed: ${origin}`))
      },
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      maxAge: 86400,
    }),
  )

  // JSON for confirm/patch; multipart is handled per-route by multer.
  app.use(express.json({ limit: '1mb' }))

  // Health check — also reports config sanity without leaking secrets.
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      mode: config.extractionMode,
      model: config.omniModel,
      has_key: Boolean(config.nvidiaApiKey),
      has_db: Boolean(config.supabaseUrl && config.supabaseServiceKey),
    })
  })

  app.use('/api/memos', memosRouter)
  app.use('/api/tasks', tasksRouter)

  // Unknown /api route → consistent 404 shape.
  app.use('/api', (_req, _res, next) => next(Errors.notFound('Unknown endpoint.')))

  app.use(errorHandler(logger))
  return app
}

// Named export used by the standalone entry.
export function startServer() {
  const app = createApp()
  const server = app.listen(config.port, () => {
    logger.info(`Ramble API listening on :${config.port} (mode=${config.extractionMode})`)
    logger.info(`CORS allowed origins: ${config.allowedOrigins.join(', ')}`)
  })
  return server
}
