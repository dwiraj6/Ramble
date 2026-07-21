import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronIcon } from './icons.jsx'
import { formatDuration } from '../lib/format.js'

/**
 * TranscriptPanel — collapsible source transcript. Collapsed by default so the
 * tasks stay the focus; expandable when the user wants to check against source.
 */
export default function TranscriptPanel({ transcript, durationSec, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface/60">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-3.5 py-3 text-left"
      >
        <motion.span
          animate={{ rotate: open ? 0 : -90 }}
          transition={{ duration: 0.2 }}
          className="text-muted"
        >
          <ChevronIcon width={18} height={18} />
        </motion.span>
        <span className="text-sm font-medium text-ink">Transcript</span>
        {durationSec != null && (
          <span className="ml-auto font-mono text-xs tabular text-muted">
            {formatDuration(durationSec)}
          </span>
        )}
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="px-3.5 pb-4 pt-1 text-sm leading-relaxed text-muted">
              {transcript}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
