import dotenv from 'dotenv'

dotenv.config()

// Default to the audio-native Omni model so one call does transcription +
// extraction. Swappable purely via env — no code change to point at another
// Nemotron variant.
const DEFAULT_OMNI_MODEL = 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning'
const DEFAULT_TEXT_MODEL = 'nvidia/nemotron-3-nano-30b-a3b'

const bool = (v, fallback = false) => {
  if (v == null) return fallback
  return ['1', 'true', 'yes', 'on'].includes(String(v).toLowerCase())
}
const int = (v, fallback) => {
  const n = parseInt(v, 10)
  return Number.isFinite(n) ? n : fallback
}

export const config = {
  // --- server ---
  port: int(process.env.PORT, 8787),
  // Lock CORS to the deployed frontend, never '*'. Comma-separated list allowed.
  allowedOrigins: (process.env.ALLOWED_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),

  // --- Nemotron / NIM ---
  nvidiaApiKey: process.env.NVIDIA_API_KEY || '',
  nimBaseUrl: process.env.NIM_BASE_URL || 'https://integrate.api.nvidia.com/v1',
  // The Omni (audio-native) model — the default single-call path.
  omniModel: process.env.NEMOTRON_MODEL || DEFAULT_OMNI_MODEL,
  // The text-only model used ONLY in two-call fallback mode.
  textModel: process.env.NEMOTRON_TEXT_MODEL || DEFAULT_TEXT_MODEL,
  // 'single' = one Omni call (audio -> transcript + tasks).
  // 'split'  = Omni transcribes, then a text call extracts. Config, not rewrite.
  extractionMode: (process.env.EXTRACTION_MODE || 'single').toLowerCase(),
  // Prefer response_format json_object when the endpoint supports it.
  useJsonMode: bool(process.env.NIM_JSON_MODE, true),

  // --- rate limiting (free tier ~40 RPM) ---
  // Keep a margin under the ceiling so bursts queue instead of 429-ing.
  maxRequestsPerMinute: int(process.env.NIM_RPM, 35),
  maxConcurrent: int(process.env.NIM_CONCURRENCY, 3),
  nimTimeoutMs: int(process.env.NIM_TIMEOUT_MS, 90_000),

  // --- uploads ---
  maxUploadBytes: int(process.env.MAX_UPLOAD_BYTES, 15 * 1024 * 1024), // 15MB

  // --- supabase ---
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseServiceKey: process.env.SUPABASE_SERVICE_KEY || '',

  // --- misc ---
  isProd: process.env.NODE_ENV === 'production',
  // Verbose raw-response logging during development; off in prod.
  logRawResponses: bool(process.env.LOG_RAW_RESPONSES, process.env.NODE_ENV !== 'production'),
}

// Fail fast with a readable message rather than confusing runtime errors later.
export function assertConfig({ requireSupabase = true } = {}) {
  const missing = []
  if (!config.nvidiaApiKey) missing.push('NVIDIA_API_KEY')
  if (requireSupabase && !config.supabaseUrl) missing.push('SUPABASE_URL')
  if (requireSupabase && !config.supabaseServiceKey) missing.push('SUPABASE_SERVICE_KEY')
  return missing
}
