import { motion } from 'motion/react'
import { CheckIcon } from './icons.jsx'

/**
 * ProcessingStepper — two explicit stages, not one ambiguous spinner.
 * stage: 0 = transcribing, 1 = finding tasks, 2 = done.
 */
const STEPS = [
  { key: 'transcribe', label: 'Transcribing', sub: 'Turning sound into words' },
  { key: 'extract', label: 'Finding tasks', sub: 'Pulling out what needs doing' },
]

export default function ProcessingStepper({ stage }) {
  return (
    <ol className="mx-auto flex w-full max-w-xs flex-col gap-3">
      {STEPS.map((step, i) => {
        const state = stage > i ? 'done' : stage === i ? 'active' : 'pending'
        return (
          <li
            key={step.key}
            className={[
              'flex items-center gap-3 rounded-xl border px-3.5 py-3 transition-colors duration-300',
              state === 'active'
                ? 'border-amber/40 bg-amber/[0.06]'
                : state === 'done'
                  ? 'border-teal/30 bg-teal/[0.05]'
                  : 'border-line/60 bg-surface/40',
            ].join(' ')}
          >
            <span
              className={[
                'flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
                state === 'done'
                  ? 'bg-teal text-base'
                  : state === 'active'
                    ? 'text-amber'
                    : 'text-muted/50',
              ].join(' ')}
            >
              {state === 'done' ? (
                <CheckIcon width={16} height={16} strokeWidth={2.6} />
              ) : state === 'active' ? (
                <span className="relative flex h-3.5 w-3.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber/60" />
                  <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-amber" />
                </span>
              ) : (
                <span className="h-2.5 w-2.5 rounded-full border border-muted/40" />
              )}
            </span>

            <div className="min-w-0">
              <div
                className={[
                  'text-sm font-medium',
                  state === 'pending' ? 'text-muted/60' : 'text-ink',
                ].join(' ')}
              >
                {step.label}
                {state === 'active' && (
                  <motion.span
                    aria-hidden
                    initial={{ opacity: 0 }}
                    animate={{ opacity: [0, 1, 0] }}
                    transition={{ repeat: Infinity, duration: 1.4 }}
                  >
                    …
                  </motion.span>
                )}
              </div>
              <div className="truncate text-xs text-muted/70">{step.sub}</div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
