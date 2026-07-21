// Priority is conveyed with an explicit text label AND a shape/weight cue —
// never color alone. High gets an amber filled marker, medium a half marker,
// low a hollow one; all three always show their word.

const META = {
  high: { label: 'High', dot: 'full', color: '#E8A33D' },
  medium: { label: 'Medium', dot: 'half', color: '#8B8F9C' },
  low: { label: 'Low', dot: 'empty', color: '#8B8F9C' },
}

const ORDER = ['high', 'medium', 'low']

function Marker({ kind, color }) {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden className="shrink-0">
      <circle cx="5" cy="5" r="4" fill="none" stroke={color} strokeWidth="1.5" />
      {kind === 'full' && <circle cx="5" cy="5" r="2.4" fill={color} />}
      {kind === 'half' && (
        <path d="M5 1.5A3.5 3.5 0 0 1 5 8.5Z" fill={color} transform="translate(0,0)" />
      )}
    </svg>
  )
}

// Read-only badge (task list rows)
export function PriorityBadge({ priority }) {
  const m = META[priority] || META.medium
  return (
    <span
      className="chip border-line/70 bg-surface-2/40"
      style={{ color: m.color }}
      title={`${m.label} priority`}
    >
      <Marker kind={m.dot} color={m.color} />
      {m.label}
    </span>
  )
}

// Editable control — click to cycle through High → Medium → Low.
export function PriorityControl({ value, onChange, id }) {
  const m = META[value] || META.medium
  const cycle = () => {
    const i = ORDER.indexOf(value)
    onChange(ORDER[(i + 1) % ORDER.length])
  }
  return (
    <button
      type="button"
      id={id}
      onClick={cycle}
      className="chip border-line bg-surface-2/50 hover:border-muted/60 transition-colors"
      style={{ color: m.color }}
      aria-label={`Priority: ${m.label}. Click to change.`}
    >
      <Marker kind={m.dot} color={m.color} />
      {m.label}
    </button>
  )
}
