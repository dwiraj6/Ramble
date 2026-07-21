import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useRamble } from '../context/RambleContext.jsx'
import TaskCard from '../components/TaskCard.jsx'
import TranscriptPanel from '../components/TranscriptPanel.jsx'
import { saveTasks } from '../api/mock.js'
import { PlusIcon, CheckIcon } from '../components/icons.jsx'

const uid = () => Math.random().toString(36).slice(2, 10)

export default function ReviewScreen() {
  const { draft, commitDraft, discardDraft } = useRamble()
  const [tasks, setTasks] = useState(() => draft?.tasks ?? [])
  const [saving, setSaving] = useState(false)

  if (!draft) {
    // Guard: nothing to review (e.g. refreshed). Send them to capture.
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-6 text-center text-muted">
        Nothing to review right now.
      </div>
    )
  }

  const patch = (id, p) =>
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...p } : t)))
  const remove = (id) => setTasks((prev) => prev.filter((t) => t.id !== id))
  const addManual = () =>
    setTasks((prev) => [
      ...prev,
      { id: uid(), title: 'New task', dueDate: null, priority: 'medium', note: '', completed: false },
    ])

  const handleSave = async () => {
    setSaving(true)
    await saveTasks(tasks, draft)
    commitDraft(tasks)
  }

  return (
    <div className="mx-auto w-full max-w-xl px-5 pb-40 pt-8 sm:pb-28">
      <header className="mb-6">
        <p className="font-mono text-xs uppercase tracking-wide text-teal">Step 2 of 2</p>
        <h1 className="mt-1 font-display text-2xl font-medium text-ink">
          Does this look right?
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          Extraction isn't perfect. Fix anything that's off, drop what doesn't
          belong, then save.
        </p>
      </header>

      {/* editable task cards */}
      <div className="flex flex-col gap-3">
        <AnimatePresence mode="popLayout">
          {tasks.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.18 } }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            >
              <TaskCard
                task={t}
                variant="review"
                onChange={(p) => patch(t.id, p)}
                onDelete={remove}
              />
            </motion.div>
          ))}
        </AnimatePresence>

        {tasks.length === 0 && (
          <div className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
            No tasks left. Add one manually, or head back and try again.
          </div>
        )}
      </div>

      {/* add manually */}
      <button
        type="button"
        onClick={addManual}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line py-3 text-sm text-muted transition-colors hover:border-muted/60 hover:text-ink"
      >
        <PlusIcon width={16} height={16} />
        Add a task manually
      </button>

      {/* source transcript, collapsed */}
      <div className="mt-6">
        <TranscriptPanel transcript={draft.transcript} durationSec={draft.durationSec} />
      </div>

      {/* commit bar — primary action, pinned above the mobile nav */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-base/90 px-5 pb-[calc(env(safe-area-inset-bottom)+68px)] pt-3 backdrop-blur-md sm:static sm:mt-8 sm:border-0 sm:bg-transparent sm:p-0 sm:pb-0 sm:backdrop-blur-none">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <button type="button" onClick={discardDraft} className="btn-ghost">
            Discard
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || tasks.length === 0}
            className="btn-primary flex-1"
          >
            {saving ? (
              'Saving…'
            ) : (
              <>
                <CheckIcon width={18} height={18} strokeWidth={2.2} />
                Save {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
