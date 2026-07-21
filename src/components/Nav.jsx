import { motion } from 'motion/react'
import { useRamble } from '../context/RambleContext.jsx'
import { WaveIcon, ListIcon, HistoryIcon, MicIcon } from './icons.jsx'

const ITEMS = [
  { key: 'capture', label: 'Capture', Icon: MicIcon },
  { key: 'tasks', label: 'Tasks', Icon: ListIcon },
  { key: 'history', label: 'Memos', Icon: HistoryIcon },
]

/**
 * Nav — bottom tab bar on mobile, left rail on desktop. Processing and Review
 * are transient flow screens and intentionally not in the nav.
 */
export default function Nav() {
  const { screen, goTo, tasks } = useRamble()
  const openCount = tasks.filter((t) => !t.completed).length

  return (
    <nav
      aria-label="Primary"
      className={[
        // mobile: fixed bottom bar
        'fixed inset-x-0 bottom-0 z-30 flex items-stretch justify-around border-t border-line bg-base/85 backdrop-blur-md',
        'pb-[env(safe-area-inset-bottom)]',
        // desktop: vertical rail on the left
        'sm:inset-y-0 sm:right-auto sm:bottom-auto sm:left-0 sm:w-[76px] sm:flex-col sm:justify-start sm:gap-1 sm:border-r sm:border-t-0 sm:px-2 sm:pt-6',
      ].join(' ')}
    >
      {/* wordmark — desktop only */}
      <div className="mb-4 hidden select-none flex-col items-center sm:flex">
        <WaveIcon className="text-amber" width={22} height={22} />
        <span className="mt-1 font-display text-[11px] italic text-muted">Ramble</span>
      </div>

      {ITEMS.map(({ key, label, Icon }) => {
        const active = screen === key || (key === 'tasks' && screen === 'review')
        return (
          <button
            key={key}
            type="button"
            onClick={() => goTo(key)}
            aria-current={active ? 'page' : undefined}
            className={[
              'relative flex flex-1 flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors sm:flex-none sm:rounded-xl sm:py-3',
              active ? 'text-amber' : 'text-muted hover:text-ink',
            ].join(' ')}
          >
            {active && (
              <motion.span
                layoutId="nav-active"
                className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-amber sm:inset-x-2 sm:inset-y-1.5 sm:left-0 sm:h-auto sm:w-0.5"
                transition={{ type: 'spring', stiffness: 500, damping: 40 }}
              />
            )}
            <span className="relative">
              <Icon width={22} height={22} />
              {key === 'tasks' && openCount > 0 && (
                <span className="absolute -right-2 -top-1.5 min-w-4 rounded-full bg-teal px-1 text-[9px] font-semibold leading-4 text-base tabular">
                  {openCount}
                </span>
              )}
            </span>
            {label}
          </button>
        )
      })}
    </nav>
  )
}
