import { AnimatePresence, motion } from 'motion/react'
import TaskCard from './TaskCard.jsx'

/**
 * TaskListGroup — a titled bucket of tasks (Overdue / Today / Upcoming / No date).
 * The heading count is monospace to echo the transcript-metadata treatment.
 */
export default function TaskListGroup({ title, tone = 'muted', tasks, onToggle, onChange, onDelete, onOpenMemo }) {
  if (!tasks.length) return null
  const toneColor =
    tone === 'overdue' ? 'text-amber' : tone === 'today' ? 'text-teal' : 'text-muted'

  return (
    <section className="mb-7">
      <div className="mb-2.5 flex items-baseline gap-2 px-0.5">
        <h2 className={`text-xs font-semibold uppercase tracking-wider ${toneColor}`}>
          {title}
        </h2>
        <span className="font-mono text-xs tabular text-muted/60">{tasks.length}</span>
      </div>
      <div className="flex flex-col gap-2.5">
        <AnimatePresence mode="popLayout" initial={false}>
          {tasks.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.18 } }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              <TaskCard
                task={t}
                variant="list"
                onToggle={onToggle}
                onChange={(p) => onChange(t.id, p)}
                onDelete={onDelete}
                onOpenMemo={onOpenMemo}
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </section>
  )
}
