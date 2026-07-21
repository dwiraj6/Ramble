import { motion } from 'motion/react'
import { MicIcon, StopIcon } from './icons.jsx'

/**
 * RecordButton — the single focal point of the Capture screen.
 * Idle: amber-outlined mic. Recording: filled amber with a stop glyph and a
 * soft pulsing ring (the studio "on air" light). Press/hover feedback only —
 * the amplitude drama lives in the waveform above it.
 */
export default function RecordButton({ recording, disabled, onClick }) {
  return (
    <div className="relative flex items-center justify-center">
      {/* pulsing ring while live — purely decorative, hidden from AT */}
      {recording && (
        <>
          <span
            aria-hidden
            className="absolute h-24 w-24 rounded-full bg-amber/25 animate-pulse-ring"
          />
          <span
            aria-hidden
            className="absolute h-24 w-24 rounded-full bg-amber/20 animate-pulse-ring"
            style={{ animationDelay: '1s' }}
          />
        </>
      )}

      <motion.button
        type="button"
        onClick={onClick}
        disabled={disabled}
        whileTap={{ scale: 0.94 }}
        whileHover={{ scale: 1.03 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        aria-pressed={recording}
        aria-label={recording ? 'Stop recording' : 'Start recording'}
        className={[
          'relative z-10 flex h-24 w-24 items-center justify-center rounded-full',
          'transition-colors duration-200 disabled:opacity-40',
          recording
            ? 'bg-amber text-base shadow-glow'
            : 'bg-surface text-amber ring-1 ring-inset ring-amber/50 hover:ring-amber shadow-card',
        ].join(' ')}
      >
        {recording ? (
          <StopIcon width={30} height={30} strokeWidth={2} />
        ) : (
          <MicIcon width={32} height={32} strokeWidth={1.75} />
        )}
      </motion.button>
    </div>
  )
}
