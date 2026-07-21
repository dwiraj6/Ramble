import { useCallback, useEffect, useRef, useState } from 'react'

// Number of amplitude bars the visualizer renders.
const BARS = 48

/**
 * useAudioRecorder — wraps getUserMedia + MediaRecorder + a WebAudio analyser.
 *
 * Exposes:
 *   status: 'idle' | 'requesting' | 'recording' | 'paused' | 'error'
 *   levels: Float array (length BARS), most recent mic amplitudes 0..1
 *   elapsedSec, error, blob
 *   start(), pause(), resume(), stop() -> Promise<{ blob, durationSec }>
 *
 * If mic permission is denied or unavailable, status becomes 'error' but the
 * rest of the app still works — Capture falls back to a synthesized idle wave.
 */
export function useAudioRecorder() {
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState(null)
  const [elapsedSec, setElapsedSec] = useState(0)
  // levels lives in a ref (updated every animation frame) and is mirrored into
  // state only via a version bump the visualizer subscribes to, to avoid
  // re-rendering the whole tree 60x/sec.
  const levelsRef = useRef(new Array(BARS).fill(0))

  const mediaRef = useRef(null)
  const recorderRef = useRef(null)
  const chunksRef = useRef([])
  const audioCtxRef = useRef(null)
  const analyserRef = useRef(null)
  const rafRef = useRef(null)
  const startTimeRef = useRef(0)
  const pausedAccumRef = useRef(0)
  const pauseStartRef = useRef(0)
  const timerRef = useRef(null)

  const tick = useCallback(() => {
    const analyser = analyserRef.current
    if (!analyser) return
    const buf = new Uint8Array(analyser.frequencyBinCount)
    analyser.getByteTimeDomainData(buf)

    // Shift the level history left and push a fresh RMS amplitude on the right,
    // so bars scroll like a live tape readout.
    let sum = 0
    for (let i = 0; i < buf.length; i++) {
      const v = (buf[i] - 128) / 128
      sum += v * v
    }
    const rms = Math.sqrt(sum / buf.length)
    // gentle curve + headroom so quiet speech still moves the bars
    const level = Math.min(1, Math.pow(rms * 3.2, 0.85))

    const arr = levelsRef.current
    arr.copyWithin(0, 1)
    arr[arr.length - 1] = level
    rafRef.current = requestAnimationFrame(tick)
  }, [])

  const cleanup = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    if (timerRef.current) clearInterval(timerRef.current)
    rafRef.current = null
    timerRef.current = null
    if (mediaRef.current) {
      mediaRef.current.getTracks().forEach((t) => t.stop())
      mediaRef.current = null
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {})
    }
    audioCtxRef.current = null
    analyserRef.current = null
  }, [])

  const start = useCallback(async () => {
    setError(null)
    setStatus('requesting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      mediaRef.current = stream

      const AudioCtx = window.AudioContext || window.webkitAudioContext
      const ctx = new AudioCtx()
      audioCtxRef.current = ctx
      const source = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 1024
      analyser.smoothingTimeConstant = 0.75
      source.connect(analyser)
      analyserRef.current = analyser

      chunksRef.current = []
      const recorder = new MediaRecorder(stream)
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data)
      }
      recorder.start()
      recorderRef.current = recorder

      startTimeRef.current = performance.now()
      pausedAccumRef.current = 0
      setElapsedSec(0)
      setStatus('recording')

      rafRef.current = requestAnimationFrame(tick)
      timerRef.current = setInterval(() => {
        const raw = performance.now() - startTimeRef.current - pausedAccumRef.current
        setElapsedSec(raw / 1000)
      }, 200)
    } catch (err) {
      setError(err?.name === 'NotAllowedError' ? 'mic-denied' : 'mic-unavailable')
      setStatus('error')
      cleanup()
    }
  }, [tick, cleanup])

  const pause = useCallback(() => {
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.pause()
      pauseStartRef.current = performance.now()
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      rafRef.current = null
      setStatus('paused')
    }
  }, [])

  const resume = useCallback(() => {
    if (recorderRef.current?.state === 'paused') {
      recorderRef.current.resume()
      pausedAccumRef.current += performance.now() - pauseStartRef.current
      rafRef.current = requestAnimationFrame(tick)
      setStatus('recording')
    }
  }, [tick])

  const stop = useCallback(() => {
    return new Promise((resolve) => {
      const recorder = recorderRef.current
      const durationSec =
        (performance.now() - startTimeRef.current - pausedAccumRef.current) / 1000
      if (!recorder) {
        cleanup()
        setStatus('idle')
        resolve({ blob: null, durationSec: 0 })
        return
      }
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        })
        cleanup()
        setStatus('idle')
        resolve({ blob, durationSec })
      }
      recorder.stop()
    })
  }, [cleanup])

  // reset level history to flat (used when we leave the capture screen)
  const resetLevels = useCallback(() => {
    levelsRef.current = new Array(BARS).fill(0)
  }, [])

  useEffect(() => cleanup, [cleanup])

  return {
    status,
    error,
    elapsedSec,
    levelsRef,
    start,
    pause,
    resume,
    stop,
    resetLevels,
    BARS,
  }
}
