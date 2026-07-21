import { useRef } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useAudioRecorder } from '../hooks/useAudioRecorder.js'
import { useRamble } from '../context/RambleContext.jsx'
import RecordButton from '../components/RecordButton.jsx'
import WaveformVisualizer from '../components/WaveformVisualizer.jsx'
import { PauseIcon, PlayIcon, UploadIcon } from '../components/icons.jsx'
import { formatDuration } from '../lib/format.js'

export default function CaptureScreen() {
  const { beginProcessing } = useRamble()
  const rec = useAudioRecorder()
  const fileRef = useRef(null)

  const isLive = rec.status === 'recording' || rec.status === 'paused'
  const isRecording = rec.status === 'recording'

  const handleMain = async () => {
    if (isLive) {
      const result = await rec.stop()
      beginProcessing(result)
    } else {
      await rec.start()
    }
  }

  const handleFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    beginProcessing({ blob: file, durationSec: 0, fromFile: true, name: file.name })
  }

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col items-center justify-center px-6 py-16 text-center">
      {/* heading — display serif, used sparingly */}
      <AnimatePresence mode="wait">
        {!isLive && (
          <motion.div
            key="heading"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
            className="mb-10"
          >
            <h1 className="font-display text-3xl font-medium leading-tight text-ink">
              Say it out loud.
            </h1>
            <p className="mt-2 text-sm text-muted">
              Ramble on. We'll find the tasks hiding in it.
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* waveform — the through-line, sits right above the button */}
      <div className="mb-8 w-full">
        <WaveformVisualizer
          mode={isRecording ? 'live' : 'idle'}
          levelsRef={rec.levelsRef}
          bars={rec.BARS}
          height={84}
        />
      </div>

      {/* focal point */}
      <RecordButton
        recording={isLive}
        disabled={rec.status === 'requesting'}
        onClick={handleMain}
      />

      {/* live controls: timer + pause/resume */}
      <div className="mt-7 h-12">
        <AnimatePresence mode="wait">
          {isLive ? (
            <motion.div
              key="controls"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              className="flex items-center justify-center gap-4"
            >
              <span
                className="flex items-center gap-2 font-mono text-lg tabular text-ink"
                aria-live="polite"
              >
                <span
                  className={[
                    'inline-block h-2 w-2 rounded-full',
                    isRecording ? 'bg-amber animate-pulse' : 'bg-muted',
                  ].join(' ')}
                  aria-hidden
                />
                {formatDuration(rec.elapsedSec)}
              </span>
              <button
                type="button"
                onClick={isRecording ? rec.pause : rec.resume}
                className="btn-ghost !px-3 !py-2"
                aria-label={isRecording ? 'Pause recording' : 'Resume recording'}
              >
                {isRecording ? (
                  <PauseIcon width={18} height={18} />
                ) : (
                  <PlayIcon width={18} height={18} />
                )}
                <span>{isRecording ? 'Pause' : 'Resume'}</span>
              </button>
            </motion.div>
          ) : (
            <motion.p
              key="hint"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="pt-1 text-xs text-muted"
            >
              {rec.status === 'requesting'
                ? 'Waiting for microphone…'
                : 'Tap to record'}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* mic error, if any — app still usable via upload */}
      {rec.status === 'error' && (
        <p className="mt-2 max-w-xs text-xs text-amber/90">
          {rec.error === 'mic-denied'
            ? 'Microphone access was blocked. You can still upload an audio file below.'
            : "Couldn't reach a microphone. Try uploading an audio file instead."}
        </p>
      )}

      {/* secondary: upload — deliberately quieter than record */}
      {!isLive && (
        <div className="mt-10">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 text-sm text-muted underline-offset-4 transition-colors hover:text-ink hover:underline"
          >
            <UploadIcon width={16} height={16} />
            Upload an audio file
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="audio/*"
            onChange={handleFile}
            className="sr-only"
            aria-label="Upload an audio file"
          />
        </div>
      )}
    </div>
  )
}
