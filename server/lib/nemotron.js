import OpenAI from 'openai'
import { config } from '../config.js'
import { logger } from './logger.js'
import { nimLimiter } from './rateLimiter.js'
import { Errors } from './errors.js'
import {
  buildExtractionInstruction,
  buildTranscriptionInstruction,
  STRICT_JSON_SUFFIX,
} from './prompt.js'
import { parseModelJson, validateExtraction } from './validate.js'

// NIM is OpenAI-compatible, so we drive it with the OpenAI SDK pointed at the
// NVIDIA base URL. The API key lives only here on the server — never shipped
// to the browser.
let _client = null
function client() {
  if (!_client) {
    _client = new OpenAI({
      apiKey: config.nvidiaApiKey,
      baseURL: config.nimBaseUrl,
      timeout: config.nimTimeoutMs,
      maxRetries: 0, // our rateLimiter owns retry/backoff
    })
  }
  return _client
}

// Map an upload mime/extension to the `format` hint the audio content part
// expects. Kept liberal; NIM Omni accepts the common voice-memo containers.
function audioFormat(mime = '', filename = '') {
  const m = mime.toLowerCase()
  const f = filename.toLowerCase()
  if (m.includes('webm') || f.endsWith('.webm')) return 'webm'
  if (m.includes('wav') || f.endsWith('.wav')) return 'wav'
  if (m.includes('mp4') || m.includes('m4a') || f.endsWith('.m4a') || f.endsWith('.mp4')) return 'm4a'
  if (m.includes('mpeg') || m.includes('mp3') || f.endsWith('.mp3')) return 'mp3'
  if (m.includes('ogg') || f.endsWith('.ogg')) return 'ogg'
  return 'wav'
}

function jsonModeParam() {
  return config.useJsonMode ? { response_format: { type: 'json_object' } } : {}
}

// Low-level: one chat completion, returns the assistant text. Runs through the
// rate limiter (which also handles 429/503 backoff).
async function chat({ model, messages, jsonMode = false, label }) {
  return nimLimiter.run(async () => {
    const res = await client().chat.completions.create({
      model,
      messages,
      temperature: 0.2,
      max_tokens: 2048,
      ...(jsonMode ? jsonModeParam() : {}),
    })
    const text = res?.choices?.[0]?.message?.content ?? ''
    logger.raw(label || model, text)
    return text
  })
}

// Build a user message carrying the raw audio as a base64 content part.
function audioMessage(instruction, audioBuffer, format) {
  return {
    role: 'user',
    content: [
      { type: 'text', text: instruction },
      {
        type: 'input_audio',
        input_audio: { data: audioBuffer.toString('base64'), format },
      },
    ],
  }
}

// ---------------------------------------------------------------------------
// Public: turn an audio buffer into { transcript, tasks }, validated.
// Chooses single-call (Omni audio->JSON) or split (Omni transcribe + text
// extract) purely from config.extractionMode.
// ---------------------------------------------------------------------------
export async function extractFromAudio({ audioBuffer, mime, filename, recordedAtISO }) {
  if (!config.nvidiaApiKey) throw Errors.config('NVIDIA_API_KEY is not set.')
  const format = audioFormat(mime, filename)

  try {
    if (config.extractionMode === 'split') {
      return await extractSplit({ audioBuffer, format, recordedAtISO })
    }
    return await extractSingle({ audioBuffer, format, recordedAtISO })
  } catch (err) {
    // Our own ApiErrors (extraction/config) pass through untouched.
    if (err?.status && err?.code) throw err
    const status = err?.status || err?.response?.status
    logger.error('Nemotron call failed', status || '', err?.message || err)
    if (status === 429) throw Errors.rateLimited()
    throw Errors.upstream('The AI service failed to respond.', { status })
  }
}

// --- single-call: Omni audio -> transcript + tasks JSON in one shot ----------
async function extractSingle({ audioBuffer, format, recordedAtISO }) {
  const instruction = buildExtractionInstruction(recordedAtISO)

  const first = await chat({
    model: config.omniModel,
    jsonMode: true,
    label: 'omni.single#1',
    messages: [audioMessage(instruction, audioBuffer, format)],
  })

  try {
    return validateExtraction(parseModelJson(first))
  } catch (e1) {
    // Retry ONCE with a stricter "JSON only" instruction before failing.
    logger.warn('Single-call JSON parse failed; retrying with strict instruction.')
    const second = await chat({
      model: config.omniModel,
      jsonMode: true,
      label: 'omni.single#2-strict',
      messages: [audioMessage(instruction + STRICT_JSON_SUFFIX, audioBuffer, format)],
    })
    return validateExtraction(parseModelJson(second))
  }
}

// --- split fallback: Omni transcribes, text model extracts -------------------
async function extractSplit({ audioBuffer, format, recordedAtISO }) {
  const transcript = (
    await chat({
      model: config.omniModel,
      jsonMode: false,
      label: 'omni.transcribe',
      messages: [audioMessage(buildTranscriptionInstruction(), audioBuffer, format)],
    })
  ).trim()

  const instruction =
    buildExtractionInstruction(recordedAtISO) +
    `\n\nTranscript:\n"""${transcript}"""`

  const first = await chat({
    model: config.textModel,
    jsonMode: true,
    label: 'text.extract#1',
    messages: [{ role: 'user', content: instruction }],
  })

  try {
    return validateExtraction(parseModelJson(first), { fallbackTranscript: transcript })
  } catch {
    logger.warn('Split extraction JSON parse failed; retrying with strict instruction.')
    const second = await chat({
      model: config.textModel,
      jsonMode: true,
      label: 'text.extract#2-strict',
      messages: [{ role: 'user', content: instruction + STRICT_JSON_SUFFIX }],
    })
    return validateExtraction(parseModelJson(second), { fallbackTranscript: transcript })
  }
}
