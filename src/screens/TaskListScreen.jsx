import { useMemo } from 'react'
import { motion } from 'motion/react'
import { useRamble } from '../context/RambleContext.jsx'
import TaskListGroup from '../components/TaskListGroup.jsx'
import { dueBucket } from '../lib/format.js'
import { MicIcon, WaveIcon } from '../components/icons.jsx'

export default function TaskListScreen() {
  const { tasks, toggleTask, updateTask, deleteTask, goTo } = useRamble()

  const groups = useMemo(() => {
    const g = { overdue: [], today: [], upcoming: [], none: [] }
    // completed tasks sink to the bottom within their bucket
    const sorted = [...tasks].sort((a, b) => Number(a.completed) - Number(b.completed))
    for (const t of sorted) g[dueBucket(t.dueDate)].push(t)
    return g
  }, [tasks])

  const openCount = tasks.filter((t) => !t.completed).length
  const isEmpty = tasks.length === 0

  const openMemo = () => goTo('history')

  return (
    <div className="mx-auto w-full max-w-xl px-5 pb-28 pt-8">
      <header className="mb-7 flex items-end justify-between">
        <div>
          <h1 className="font-display text-2xl font-medium text-ink">Tasks</h1>
          <p className="mt-1 font-mono text-xs tabular text-muted">
            {openCount} open · {tasks.length - openCount} done
          </p>
        </div>
        <button onClick={() => goTo('capture')} className="btn-primary !px-4" aria-label="New recording">
          <MicIcon width={18} height={18} />
          <span className="hidden sm:inline">New memo</span>
        </button>
      </header>

      {isEmpty ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mt-16 flex flex-col items-center text-center"
        >
          <div className="mb-5 rounded-full border border-line bg-surface p-5 text-amber shadow-card">
            <WaveIcon width={30} height={30} />
          </div>
          <h2 className="font-display text-xl text-ink">A clean slate.</h2>
          <p className="mt-2 max-w-xs text-sm text-muted">
            Your next idea is probably easier said than typed. Record a memo and
            we'll turn the useful bits into tasks.
          </p>
          <button onClick={() => goTo('capture')} className="btn-primary mt-6">
            <MicIcon width={18} height={18} />
            Record a memo
          </button>
        </motion.div>
      ) : (
        <>
          <TaskListGroup
            title="Overdue"
            tone="overdue"
            tasks={groups.overdue}
            onToggle={toggleTask}
            onChange={updateTask}
            onDelete={deleteTask}
            onOpenMemo={openMemo}
          />
          <TaskListGroup
            title="Today"
            tone="today"
            tasks={groups.today}
            onToggle={toggleTask}
            onChange={updateTask}
            onDelete={deleteTask}
            onOpenMemo={openMemo}
          />
          <TaskListGroup
            title="Upcoming"
            tasks={groups.upcoming}
            onToggle={toggleTask}
            onChange={updateTask}
            onDelete={deleteTask}
            onOpenMemo={openMemo}
          />
          <TaskListGroup
            title="No date"
            tasks={groups.none}
            onToggle={toggleTask}
            onChange={updateTask}
            onDelete={deleteTask}
            onOpenMemo={openMemo}
          />
        </>
      )}
    </div>
  )
}
