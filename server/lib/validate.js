import { Errors } from './errors.js'

const PRIORITIES = new Set(['low', 'medium', 'high'])

// Pull a JSON object out of a model response that may (despite instructions)
// wrap it in prose or ```json fences. Returns a parsed object or throws.
export function parseModelJson(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    throw Errors.extractionFailed('Model returned an empty response.')
  }
  let text = rawText.trim()

  // Strip markdown code fences if present.
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fence) text = fence[1].trim()

  // Try direct parse first; fall back to the outermost {...} slice.
  const attempts = [text]
  const first = text.indexOf('{')
  const last = text.lastIndexOf('}')
  if (first !== -1 && last !== -1 && last > first) attempts.push(text.slice(first, last + 1))

  for (const candidate of attempts) {
    try {
      return JSON.parse(candidate)
    } catch {
      /* try next */
    }
  }
  throw Errors.extractionFailed('Model response was not valid JSON.', { sample: text.slice(0, 300) })
}

const isoOrNull = (v) => {
  if (v == null || v === '') return null
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return null // tolerate a bad date rather than failing the whole memo
  return d.toISOString()
}

/**
 * Validate + normalize the model's parsed object into our exact contract:
 *   { transcript: string, tasks: [{ title, due_date, priority }] }
 * Never trust raw model output — coerce and drop anything malformed.
 */
export function validateExtraction(obj, { fallbackTranscript = '' } = {}) {
  if (!obj || typeof obj !== 'object') {
    throw Errors.extractionFailed('Model response had no usable structure.')
  }

  const transcript =
    typeof obj.transcript === 'string' && obj.transcript.trim()
      ? obj.transcript.trim()
      : fallbackTranscript

  if (!Array.isArray(obj.tasks)) {
    throw Errors.extractionFailed('Model response was missing the tasks array.')
  }

  const tasks = obj.tasks
    .map((t) => {
      if (!t || typeof t !== 'object') return null
      const title = typeof t.title === 'string' ? t.title.trim() : ''
      if (!title) return null // a task with no title is unusable
      const priority = PRIORITIES.has(t.priority) ? t.priority : 'medium'
      return { title, due_date: isoOrNull(t.due_date), priority }
    })
    .filter(Boolean)

  return { transcript, tasks }
}

// ---- Request-body validators (confirm / patch) -----------------------------

export function validateConfirmBody(body) {
  if (!body || typeof body !== 'object') throw Errors.badRequest('Missing request body.')

  const recorded_at = isoOrNull(body.recorded_at) || new Date().toISOString()
  const transcript = typeof body.transcript === 'string' ? body.transcript : ''

  if (!Array.isArray(body.tasks)) throw Errors.badRequest('`tasks` must be an array.')

  const tasks = body.tasks.map((t, i) => {
    if (!t || typeof t !== 'object') throw Errors.badRequest(`Task ${i} is invalid.`)
    const title = typeof t.title === 'string' ? t.title.trim() : ''
    if (!title) throw Errors.badRequest(`Task ${i} is missing a title.`)
    const priority = PRIORITIES.has(t.priority) ? t.priority : 'medium'
    return { title, due_date: isoOrNull(t.due_date), priority, completed: !!t.completed }
  })

  return { recorded_at, transcript, tasks }
}

export function validatePatchBody(body) {
  if (!body || typeof body !== 'object') throw Errors.badRequest('Missing request body.')
  const patch = {}

  if ('title' in body) {
    if (typeof body.title !== 'string' || !body.title.trim())
      throw Errors.badRequest('`title` must be a non-empty string.')
    patch.title = body.title.trim()
  }
  if ('due_date' in body) patch.due_date = isoOrNull(body.due_date)
  if ('priority' in body) {
    if (!PRIORITIES.has(body.priority)) throw Errors.badRequest('`priority` must be low|medium|high.')
    patch.priority = body.priority
  }
  if ('completed' in body) patch.completed = !!body.completed

  if (Object.keys(patch).length === 0) throw Errors.badRequest('No editable fields provided.')
  return patch
}
