// Server-side grouping so the frontend just renders sections. Buckets a task
// row list into { overdue, today, upcoming, none } by due_date relative to the
// server's current day. Completed tasks stay in their bucket but sink to the
// bottom, matching the list UI.

function startOfDayMs(d) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x.getTime()
}

export function bucketOf(dueDate, todayMs = startOfDayMs(new Date())) {
  if (!dueDate) return 'none'
  const due = startOfDayMs(new Date(dueDate))
  if (Number.isNaN(due)) return 'none'
  if (due < todayMs) return 'overdue'
  if (due === todayMs) return 'today'
  return 'upcoming'
}

export function groupTasks(rows) {
  const todayMs = startOfDayMs(new Date())
  const groups = { overdue: [], today: [], upcoming: [], none: [] }
  for (const t of rows) groups[bucketOf(t.due_date, todayMs)].push(t)

  // completed last; within that, sort by due date then creation.
  const order = (a, b) =>
    Number(a.completed) - Number(b.completed) ||
    (new Date(a.due_date || 0) - new Date(b.due_date || 0)) ||
    new Date(a.created_at || 0) - new Date(b.created_at || 0)

  for (const k of Object.keys(groups)) groups[k].sort(order)
  return groups
}
