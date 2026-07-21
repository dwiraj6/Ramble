import { useEffect, useRef } from 'react'

/**
 * WaveformVisualizer — the app's through-line, shared across contexts.
 *
 * mode:
 *   'idle'     — a gentle, barely-breathing flat line (resting record button)
 *   'live'     — reads levelsRef every frame and draws real mic amplitude
 *   'static'   — draws a fixed set of peaks (memo history / playback)
 *
 * Rendered as individual bar <span>s so callers elsewhere (the processing
 * screen) can treat each peak as a discrete element. Live/idle updates are
 * written straight to the DOM via refs — no React re-render per frame.
 */
export default function WaveformVisualizer({
  mode = 'idle',
  levelsRef,
  bars = 48,
  peaks,
  color = '#E8A33D',
  height = 72,
  className = '',
}) {
  const barRefs = useRef([])
  const rafRef = useRef(null)
  const prefersReduced = useRef(false)

  useEffect(() => {
    prefersReduced.current =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  }, [])

  useEffect(() => {
    if (mode === 'static') return

    let t = 0
    const draw = () => {
      const els = barRefs.current
      for (let i = 0; i < els.length; i++) {
        const el = els[i]
        if (!el) continue
        let amp
        if (mode === 'live' && levelsRef?.current) {
          amp = levelsRef.current[i] ?? 0
        } else {
          // idle: a slow, low-amplitude standing wave — feels alive, not busy
          if (prefersReduced.current) {
            amp = 0.06
          } else {
            const phase = i / els.length
            amp =
              0.06 +
              0.05 * (0.5 + 0.5 * Math.sin(t * 0.9 + phase * Math.PI * 4)) +
              0.02 * Math.sin(t * 2.3 + phase * 9)
          }
        }
        const h = Math.max(2, amp * height)
        el.style.transform = `scaleY(${h / height})`
        el.style.opacity = String(0.35 + Math.min(0.65, amp * 1.4))
      }
      t += 0.016
      rafRef.current = requestAnimationFrame(draw)
    }
    rafRef.current = requestAnimationFrame(draw)
    return () => rafRef.current && cancelAnimationFrame(rafRef.current)
  }, [mode, levelsRef, height])

  const count = mode === 'static' && peaks ? peaks.length : bars

  return (
    <div
      className={`flex items-center justify-center gap-[3px] ${className}`}
      style={{ height }}
      aria-hidden="true"
    >
      {Array.from({ length: count }).map((_, i) => {
        const staticAmp = mode === 'static' && peaks ? peaks[i] : 0.1
        return (
          <span
            key={i}
            ref={(el) => (barRefs.current[i] = el)}
            className="w-[3px] rounded-full"
            style={{
              height,
              background: color,
              transformOrigin: 'center',
              transform:
                mode === 'static'
                  ? `scaleY(${Math.max(0.03, staticAmp)})`
                  : 'scaleY(0.03)',
              opacity: mode === 'static' ? 0.3 + staticAmp * 0.6 : 0.4,
              willChange: 'transform, opacity',
            }}
          />
        )
      })}
    </div>
  )
}

// Deterministic pseudo-waveform for a memo, so history rows look distinct
// but stable across renders. Seeded by the memo id string.
export function peaksFromSeed(seed = '', n = 40) {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0
  const rand = () => {
    h = (h * 1664525 + 1013904223) >>> 0
    return h / 0xffffffff
  }
  return Array.from({ length: n }, (_, i) => {
    const env = Math.sin((i / n) * Math.PI) // fade in/out at the edges
    return 0.12 + rand() * 0.85 * (0.4 + 0.6 * env)
  })
}
