import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useRamble } from '../context/RambleContext.jsx'
import WaveformVisualizer, { peaksFromSeed } from '../components/WaveformVisualizer.jsx'
import { ChevronIcon, MicIcon } from '../components/icons.jsx'
import { formatDuration, formatTimestamp } from '../lib/format.js'

function MemoRow({ memo }) {
  const [open, setOpen] = useState(false)
  const peaks = peaksFromSeed(memo.memoId, 40)

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-4 py-3.5 text-left"
      >
        <div className="w-20 shrink-0 sm:w-28">
          {/* static playback waveform — the shared visualizer, different mode */}
          <WaveformVisualizer mode="static" peaks={peaks} height={34} color="#5FA8A0" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs tabular text-muted">
              {formatTimestamp(memo.createdAt)}
            </span>
            <span className="text-muted/40">·</span>
            <span className="font-mono text-xs tabular text-muted">
              {formatDuration(memo.durationSec)}
            </span>
          </div>
          <p className="mt-1 truncate text-sm text-ink/90">{memo.transcript}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span className="chip border-teal/30 bg-teal/10 text-teal">
            {memo.taskCount} {memo.taskCount === 1 ? 'task' : 'tasks'}
          </span>
          <motion.span
            animate={{ rotate: open ? 0 : -90 }}
            transition={{ duration: 0.2 }}
            className="text-muted"
          >
            <ChevronIcon width={16} height={16} />
          </motion.span>
        </div>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="border-t border-line px-4 py-3.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Full transcript
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted">{memo.transcript}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function MemoHistoryScreen() {
  const { memos, goTo } = useRamble()

  return (
    <div className="mx-auto w-full max-w-xl px-5 pb-28 pt-8">
      <header className="mb-7">
        <h1 className="font-display text-2xl font-medium text-ink">Memos</h1>
        <p className="mt-1 text-sm text-muted">Everything you've recorded, and what it became.</p>
      </header>

      {memos.length === 0 ? (
        <div className="mt-16 flex flex-col items-center text-center">
          <p className="max-w-xs text-sm text-muted">
            No memos yet. Once you record one, it'll live here with its transcript
            and the tasks it produced.
          </p>
          <button onClick={() => goTo('capture')} className="btn-primary mt-6">
            <MicIcon width={18} height={18} />
            Record your first
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {memos.map((m) => (
            <MemoRow key={m.memoId} memo={m} />
          ))}
        </div>
      )}
    </div>
  )
}
