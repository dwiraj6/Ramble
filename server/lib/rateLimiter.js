import { config } from '../config.js'
import { logger } from './logger.js'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/**
 * A small in-process gate around Nemotron calls. Two constraints:
 *   - no more than `maxRequestsPerMinute` starts in any rolling 60s window
 *   - no more than `maxConcurrent` in flight at once
 * A burst of test requests queues and drains smoothly instead of 429-ing.
 *
 * NOTE: in a serverless deployment each cold instance has its own limiter, so
 * this is best-effort there; on the standalone server it's authoritative. The
 * retry-with-backoff in run() covers the serverless gap when the API 429s.
 */
class RateLimiter {
  constructor({ rpm, concurrency }) {
    this.rpm = rpm
    this.concurrency = concurrency
    this.starts = [] // timestamps of recent starts
    this.active = 0
    this.queue = []
  }

  _pruneWindow(now) {
    const cutoff = now - 60_000
    while (this.starts.length && this.starts[0] < cutoff) this.starts.shift()
  }

  _canStart(now) {
    this._pruneWindow(now)
    return this.active < this.concurrency && this.starts.length < this.rpm
  }

  _msUntilSlot(now) {
    this._pruneWindow(now)
    if (this.starts.length < this.rpm) return 0
    // Wait until the oldest start ages out of the 60s window.
    return Math.max(50, this.starts[0] + 60_000 - now)
  }

  async _drain() {
    if (!this.queue.length) return
    const now = Date.now()
    if (!this._canStart(now)) {
      const wait = this.active >= this.concurrency ? 100 : this._msUntilSlot(now)
      setTimeout(() => this._drain(), wait)
      return
    }
    const job = this.queue.shift()
    this.active += 1
    this.starts.push(Date.now())
    job.resolve()
    // Try to fill any remaining slots immediately.
    if (this.queue.length) this._drain()
  }

  // Acquire a slot; resolves when it's this caller's turn to run.
  _acquire() {
    return new Promise((resolve) => {
      this.queue.push({ resolve })
      this._drain()
    })
  }

  _release() {
    this.active = Math.max(0, this.active - 1)
    this._drain()
  }

  /**
   * Schedule `fn` under the limiter, with exponential backoff retry on 429 /
   * 503 from the upstream API. Honors Retry-After when present.
   */
  async run(fn, { retries = 3 } = {}) {
    await this._acquire()
    try {
      let attempt = 0
      // eslint-disable-next-line no-constant-condition
      while (true) {
        try {
          return await fn()
        } catch (err) {
          const status = err?.status || err?.response?.status
          const retriable = status === 429 || status === 503 || status === 500
          if (!retriable || attempt >= retries) throw err
          const retryAfter = Number(err?.headers?.['retry-after']) * 1000
          const backoff = Number.isFinite(retryAfter) && retryAfter > 0
            ? retryAfter
            : Math.min(8000, 500 * 2 ** attempt) + Math.random() * 250
          attempt += 1
          logger.warn(`NIM ${status} — backing off ${Math.round(backoff)}ms (attempt ${attempt}/${retries})`)
          await sleep(backoff)
        }
      }
    } finally {
      this._release()
    }
  }
}

export const nimLimiter = new RateLimiter({
  rpm: config.maxRequestsPerMinute,
  concurrency: config.maxConcurrent,
})
