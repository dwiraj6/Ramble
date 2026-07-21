// Vercel serverless entry. Vercel routes all /api/* requests here (see
// vercel.json) and hands the (req, res) to this Express app. The same app powers
// the standalone server, so there is one codebase, two deploy targets.
import { createApp } from '../server/app.js'

const app = createApp()

export default function handler(req, res) {
  return app(req, res)
}
