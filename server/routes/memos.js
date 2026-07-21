import { Router } from 'express'
import multer from 'multer'
import { config } from '../config.js'
import { asyncHandler, Errors } from '../lib/errors.js'
import { logger } from '../lib/logger.js'
import { extractFromAudio } from '../lib/nemotron.js'
import { supabase } from '../lib/supabase.js'
import { validateConfirmBody } from '../lib/validate.js'

const router = Router()

// In-memory upload — we never persist raw audio to disk or DB. Size capped so
// oversized uploads are rejected before they ever reach the AI service.
const ACCEPTED = /audio\/(webm|wav|x-wav|wave|mp4|m4a|x-m4a|mpeg|mp3|ogg)/i
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxUploadBytes, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype && !ACCEPTED.test(file.mimetype)) {
      return cb(Errors.unsupportedMedia(`Unsupported audio type: ${file.mimetype}`))
    }
    cb(null, true)
  },
})

/**
 * POST /api/memos/process
 * multipart/form-data: audio=<file>, recorded_at=<ISO string>
 * Runs Nemotron extraction and returns { transcript, tasks } for the Review
 * screen. Writes nothing — nothing is durable until /confirm.
 */
router.post(
  '/process',
  upload.single('audio'),
  asyncHandler(async (req, res) => {
    if (!req.file || !req.file.buffer?.length) {
      throw Errors.badRequest('No audio file was uploaded (field name: "audio").')
    }

    // Anchor relative-date resolution to when the client recorded the memo.
    const recordedAtRaw = req.body?.recorded_at
    const recordedAt = recordedAtRaw && !Number.isNaN(Date.parse(recordedAtRaw))
      ? new Date(recordedAtRaw).toISOString()
      : new Date().toISOString()

    logger.info(
      `process: ${req.file.mimetype || 'unknown'} ${(req.file.size / 1024).toFixed(0)}KB, mode=${config.extractionMode}`,
    )

    const { transcript, tasks } = await extractFromAudio({
      audioBuffer: req.file.buffer,
      mime: req.file.mimetype,
      filename: req.file.originalname,
      recordedAtISO: recordedAt,
    })

    // Echo recorded_at back so the client can pass it straight to /confirm.
    res.json({ transcript, tasks, recorded_at: recordedAt })
  }),
)

/**
 * POST /api/memos/confirm
 * Body: { recorded_at, transcript, tasks: [{ title, due_date, priority, completed? }] }
 * The single durable write — memo + tasks committed together in one DB
 * transaction (Postgres function). Matches the frontend's one "Save tasks".
 *
 * (Alias for the spec's POST /api/memos/:id/confirm — since /process saves
 *  nothing, there is no server id yet, so confirm creates the memo itself.)
 */
router.post(
  '/confirm',
  asyncHandler(async (req, res) => {
    const { recorded_at, transcript, tasks } = validateConfirmBody(req.body)

    const { data, error } = await supabase().rpc('confirm_memo', {
      p_recorded_at: recorded_at,
      p_transcript: transcript,
      p_tasks: tasks,
    })

    if (error) {
      logger.error('confirm_memo rpc failed', error.message)
      throw Errors.database('Could not save your tasks.', { hint: error.message })
    }

    // The function returns { memo_id, tasks: [...] }.
    res.status(201).json({
      memo_id: data.memo_id,
      task_ids: (data.tasks || []).map((t) => t.id),
      tasks: data.tasks || [],
    })
  }),
)

/**
 * GET /api/memos
 * History list: id, recorded_at, transcript, and linked task ids.
 */
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const { data: memos, error } = await supabase()
      .from('memos')
      .select('id, recorded_at, transcript, created_at, tasks(id)')
      .order('recorded_at', { ascending: false })

    if (error) throw Errors.database('Could not load memo history.', { hint: error.message })

    res.json({
      memos: (memos || []).map((m) => ({
        id: m.id,
        recorded_at: m.recorded_at,
        transcript: m.transcript,
        created_at: m.created_at,
        task_ids: (m.tasks || []).map((t) => t.id),
      })),
    })
  }),
)

export default router
