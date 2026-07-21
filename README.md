# Ramble

Turn rambling voice memos into structured, editable tasks. Record (or upload)
a memo, and a single audio-native model call transcribes it **and** extracts the
action items hiding inside — you review and fix them before anything is saved.

- **Frontend** — React (Vite) + Tailwind + Framer Motion. Mobile-first, fully
  responsive. Audio-grounded visual language; the waveform is the through-line,
  and the record→process moment where the live waveform breaks apart and settles
  into task cards is the app's signature animation.
- **Backend** — Node.js + Express, deployable standalone **or** as Vercel
  serverless functions. Supabase (Postgres) for storage. NVIDIA Nemotron (Omni)
  via the NIM API is the only AI provider — one call per memo does both
  transcription and extraction.

## Screens

Capture · Processing (the waveform-to-cards moment) · Review & confirm ·
Task list (grouped by due date) · Memo history.

## Stack

| | |
|---|---|
| UI | React 19, Vite, Tailwind CSS, Framer Motion |
| API | Express 5 (ESM), Multer |
| AI | NVIDIA Nemotron Omni via NIM (OpenAI-compatible endpoint) |
| DB | Supabase / Postgres |

## Getting started

```bash
npm install
```

### Frontend (dev)

```bash
npm run dev            # http://localhost:5173
```

The frontend currently runs against mock API responses in `src/api/mock.js`,
so the whole UI is reviewable without a backend or keys.

### Backend

1. Create the database — run [`db/schema.sql`](db/schema.sql) in the Supabase
   SQL editor (tables + the transactional `confirm_memo()` function + RLS).
2. Configure env — copy `.env.example` to `.env` and fill in:

   | var | purpose |
   |---|---|
   | `NVIDIA_API_KEY` | NIM key — **server-side only, never sent to the browser** |
   | `NEMOTRON_MODEL` | Omni model id (default single-call model) |
   | `EXTRACTION_MODE` | `single` (one Omni call) or `split` (transcribe + text extract) |
   | `SUPABASE_URL` / `SUPABASE_SERVICE_KEY` | Postgres storage (service key) |
   | `ALLOWED_ORIGIN` | CORS lock to the frontend origin (never `*`) |

3. Run it:

   ```bash
   npm run server        # http://localhost:8787
   ```

## API

| Method | Route | Purpose |
|---|---|---|
| `POST` | `/api/memos/process` | audio upload → `{ transcript, tasks }` (saves nothing) |
| `POST` | `/api/memos/confirm` | commit user-edited memo + tasks in one transaction |
| `GET` | `/api/tasks` | tasks grouped into overdue / today / upcoming / none |
| `PATCH` | `/api/tasks/:id` | edit or complete a task (+ logs a correction diff) |
| `DELETE` | `/api/tasks/:id` | delete a task |
| `GET` | `/api/memos` | memo history |
| `GET` | `/api/health` | config sanity check |

Every response uses one error shape: `{ error: { code, message } }`.

## Deploy (Vercel)

`vercel.json` builds the Vite frontend to `dist/` and routes `/api/*` to the
Express app in `api/index.js`. Set the same env vars in the Vercel project
settings.

## Notes

- One Omni call per memo (vs. separate STT + extraction) roughly doubles
  effective headroom against the free tier's ~40 RPM ceiling; a rate limiter
  with backoff smooths bursts.
- Raw audio and full model responses are never persisted — only the parsed
  transcript and tasks.
- `EXTRACTION_MODE` switches one-call ↔ two-call by config, not a rewrite.
