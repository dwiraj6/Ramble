import { config } from '../config.js'

// Tiny leveled logger. During development we log raw Nemotron responses so
// extraction failures are debuggable; we never persist raw audio or full model
// responses — only the parsed transcript + tasks ever reach the database.
const ts = () => new Date().toISOString()

export const logger = {
  info: (...args) => console.log(ts(), '[info]', ...args),
  warn: (...args) => console.warn(ts(), '[warn]', ...args),
  error: (...args) => console.error(ts(), '[error]', ...args),
  debug: (...args) => {
    if (config.logRawResponses) console.log(ts(), '[debug]', ...args)
  },
  // Explicitly for raw model output — gated behind the dev-only flag.
  raw: (label, payload) => {
    if (!config.logRawResponses) return
    const text = typeof payload === 'string' ? payload : JSON.stringify(payload)
    console.log(ts(), '[nemotron:raw]', label, text.slice(0, 4000))
  },
}
