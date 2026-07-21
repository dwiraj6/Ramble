// Small formatting helpers. Dates/durations are rendered in monospace
// throughout the app so they read like transcript metadata.

export function formatDuration(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds || 0))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
}

const DAY = 24 * 60 * 60 * 1000

function startOfDay(d) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

// 'overdue' | 'today' | 'upcoming' | 'none'
export function dueBucket(isoDate) {
  if (!isoDate) return 'none'
  const today = startOfDay(new Date()).getTime()
  const due = startOfDay(new Date(isoDate)).getTime()
  if (due < today) return 'overdue'
  if (due === today) return 'today'
  return 'upcoming'
}

export function formatDue(isoDate) {
  if (!isoDate) return 'No date'
  const today = startOfDay(new Date()).getTime()
  const due = startOfDay(new Date(isoDate)).getTime()
  const diff = Math.round((due - today) / DAY)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  const d = new Date(isoDate)
  const opts =
    d.getFullYear() === new Date().getFullYear()
      ? { month: 'short', day: 'numeric' }
      : { month: 'short', day: 'numeric', year: 'numeric' }
  const label = d.toLocaleDateString(undefined, opts)
  if (diff < 0) return `${label} · ${Math.abs(diff)}d ago`
  return label
}

export function formatTimestamp(isoDate) {
  const d = new Date(isoDate)
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

// value for <input type="date">
export function toDateInputValue(isoDate) {
  if (!isoDate) return ''
  const d = new Date(isoDate)
  const off = d.getTimezoneOffset()
  const local = new Date(d.getTime() - off * 60 * 1000)
  return local.toISOString().slice(0, 10)
}

export function fromDateInputValue(value) {
  if (!value) return null
  return new Date(`${value}T00:00:00`).toISOString()
}
