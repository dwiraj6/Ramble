// Standalone server entry: `npm run server`.
// For Vercel serverless, see /api/index.js which reuses the same app.
import { startServer } from './app.js'
import { assertConfig } from './config.js'
import { logger } from './lib/logger.js'

const missing = assertConfig({ requireSupabase: true })
if (missing.length) {
  // Warn but still boot — /api/health and /process error clearly, which is more
  // useful in local dev than refusing to start.
  logger.warn(`Missing env vars: ${missing.join(', ')}. See .env.example.`)
}

startServer()
