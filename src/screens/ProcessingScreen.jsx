import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useRamble } from '../context/RambleContext.jsx'
import ProcessingStepper from '../components/ProcessingStepper.jsx'
import { startTranscription, extractTasks } from '../api/mock.js'

// Layout constants for the shatter → settle geometry.
const PER_GROUP = 6 // waveform peaks that collapse into each task card
const CARD_STRIDE = 78 // px between settled card centers
const CARD_TOP = 10

/**
 * ProcessingScreen — the one big orchestrated moment.
 *
 * Two real stages drive the copy ("Transcribing" → "Finding tasks"), backed by
 * the mock API. Once tasks are known, the live waveform BREAKS APART: each
 * cluster of peaks flies down and collapses into a task card that resolves with
 * its real title. When the cards have settled we hand off to the Review screen.
 */
export default function ProcessingScreen() {
  const { lastAudio, completeProcessing, discardDraft } = useRamble()
  const reduce = useReducedMotion()

  const [stage, setStage] = useState(0) // 0 transcribe · 1 extract · 2 done
  const [phase, setPhase] = useState('wave') // 'wave' | 'shatter'
  const [tasks, setTasks] = useState(null)
  const memoRef = useRef(null)
  const doneRef = useRef(false)

  // Run the pipeline once on mount.
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const memo = await startTranscription(lastAudio?.blob, {
        durationSec: lastAudio?.durationSec,
      })
      if (cancelled) return
      memoRef.current = memo
      setStage(1)

      const extracted = await extractTasks(memo.transcript)
      if (cancelled) return
      setTasks(extracted)
      setStage(2)
      // Kick off the signature animation.
      setPhase('shatter')

      // After peaks settle into cards, hand off to Review.
      const settleDelay = reduce ? 300 : 900 + extracted.length * 160
      window.setTimeout(() => {
        if (cancelled || doneRef.current) return
        doneRef.current = true
        completeProcessing(memo, extracted)
      }, settleDelay)
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const taskCount = tasks?.length ?? 0
  const totalBars = Math.max(PER_GROUP, taskCount * PER_GROUP)

  // Precompute a resting amplitude per bar so the line looks like a waveform.
  const restAmp = useMemo(
    () =>
      Array.from({ length: totalBars }, (_, i) => {
        const env = Math.sin((i / totalBars) * Math.PI)
        return 0.25 + 0.6 * env * (0.5 + 0.5 * Math.sin(i * 1.7))
      }),
    [totalBars],
  )

  const regionHeight = Math.max(200, CARD_TOP + Math.max(1, taskCount) * CARD_STRIDE)

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col items-center justify-center px-6 py-16">
      <div className="mb-10 w-full">
        <ProcessingStepper stage={stage} />
      </div>

      {/* the stage where peaks live and become cards */}
      <div className="relative w-full" style={{ height: regionHeight }}>
        {/* WAVE + SHATTER overlay */}
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          {Array.from({ length: totalBars }).map((_, i) => {
            const group = Math.floor(i / PER_GROUP)
            const posInGroup = i % PER_GROUP
            const xPct = (i / Math.max(1, totalBars - 1)) * 100
            const amp = restAmp[i]

            // Target when shattering: descend into this bar's card band.
            const targetY = CARD_TOP + group * CARD_STRIDE + CARD_STRIDE / 2 - 6
            const startY = regionHeight / 2 - 40
            const targetXPct = 8 + posInGroup * 3

            const waveState = reduce
              ? { y: startY, scaleY: amp, opacity: 0.8 }
              : {
                  y: startY,
                  scaleY: [amp * 0.5, amp, amp * 0.4, amp * 0.9],
                  opacity: 0.85,
                }

            const shatterState = {
              y: targetY,
              x: `${targetXPct - xPct}%`,
              scaleY: 0.14,
              opacity: 0,
            }

            return (
              <motion.span
                key={i}
                className="absolute top-0 h-16 w-[3px] rounded-full bg-amber"
                style={{ left: `${xPct}%`, transformOrigin: 'center' }}
                initial={{ y: startY, scaleY: amp, opacity: 0.85 }}
                animate={phase === 'shatter' ? shatterState : waveState}
                transition={
                  phase === 'shatter'
                    ? {
                        duration: reduce ? 0.2 : 0.55,
                        ease: [0.5, 0, 0.2, 1],
                        delay: reduce ? 0 : group * 0.09 + posInGroup * 0.015,
                      }
                    : {
                        duration: 1.1,
                        repeat: Infinity,
                        repeatType: 'mirror',
                        ease: 'easeInOut',
                        delay: (i % PER_GROUP) * 0.05,
                      }
                }
              />
            )
          })}
        </div>

        {/* CARDS that resolve as peaks arrive */}
        <div className="absolute inset-x-0 top-0 flex flex-col gap-3.5">
          <AnimatePresence>
            {phase === 'shatter' &&
              tasks?.map((t, i) => (
                <motion.div
                  key={t.id}
                  initial={{ opacity: 0, y: 14, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{
                    duration: reduce ? 0.2 : 0.5,
                    ease: [0.22, 1, 0.36, 1],
                    delay: reduce ? i * 0.03 : 0.35 + i * 0.16,
                  }}
                  className="flex items-center gap-3 rounded-xl border border-line bg-surface px-3.5 shadow-card"
                  style={{ height: CARD_STRIDE - 14 }}
                >
                  {/* residual peak that "became" the card */}
                  <motion.span
                    initial={{ height: 40, opacity: 0.9 }}
                    animate={{ height: 22, opacity: 1 }}
                    transition={{ duration: 0.5, delay: 0.35 + i * 0.16 }}
                    className="w-[3px] shrink-0 rounded-full bg-amber"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-[15px] font-medium text-ink">
                      {t.title}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-muted">
                      task found
                    </div>
                  </div>
                </motion.div>
              ))}
          </AnimatePresence>
        </div>
      </div>

      {/* quiet escape hatch in case the user changes their mind */}
      <button
        type="button"
        onClick={() => {
          doneRef.current = true
          discardDraft()
        }}
        className="mt-8 text-xs text-muted/60 underline-offset-4 hover:text-muted hover:underline"
      >
        Cancel
      </button>
    </div>
  )
}
