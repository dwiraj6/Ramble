// ---------------------------------------------------------------------------
// PLACEHOLDER API LAYER
// The backend isn't wired yet. Each function returns a promise that resolves
// with mock data shaped like the real API response will be, so the UI can be
// built and reviewed independently. Swap the bodies for real fetch() calls
// later; keep the signatures and return shapes.
// ---------------------------------------------------------------------------

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const uid = () => Math.random().toString(36).slice(2, 10)

// A small rotating set so repeated recordings don't feel identical in the demo.
const SAMPLE_TRANSCRIPTS = [
  {
    transcript:
      "Okay so um, for tomorrow I really need to email the design contract over to Priya before noon, that's kind of blocking everything. Also we should book the venue for the offsite — I think the deadline for the deposit is Friday? Somebody mentioned it. Oh and remind me to pick up the dry cleaning at some point this week, no rush on that one. And I keep forgetting to renew the domain, ramble dot app, it expires end of the month.",
    tasks: [
      {
        title: 'Email the design contract to Priya',
        due: 'today',
        priority: 'high',
        note: 'Blocking other work — send before noon.',
      },
      {
        title: 'Pay deposit to book the offsite venue',
        due: 'friday',
        priority: 'high',
        note: 'Deadline mentioned as Friday — confirm exact date.',
      },
      { title: 'Pick up dry cleaning', due: 'week', priority: 'low', note: '' },
      {
        title: 'Renew the ramble.app domain',
        due: 'month-end',
        priority: 'medium',
        note: 'Expires end of the month.',
      },
    ],
  },
  {
    transcript:
      "Quick brain dump before I forget — call the plumber back about the kitchen sink, they left a voicemail. Need to finish the Q3 slides, the review is Thursday morning so that's the real deadline. Buy a birthday gift for mom, her birthday's next weekend. And sometime look into that standing desk everyone keeps talking about.",
    tasks: [
      {
        title: 'Call the plumber back about the kitchen sink',
        due: 'today',
        priority: 'medium',
        note: 'They left a voicemail.',
      },
      {
        title: 'Finish the Q3 review slides',
        due: 'thursday',
        priority: 'high',
        note: 'Review is Thursday morning.',
      },
      {
        title: "Buy a birthday gift for mom",
        due: 'next-weekend',
        priority: 'medium',
        note: '',
      },
      {
        title: 'Research standing desks',
        due: null,
        priority: 'low',
        note: 'No rush.',
      },
    ],
  },
]

// Turn the loose "due" hints above into concrete ISO dates relative to now,
// matching the { title, dueDate, priority } shape the real extractor will use.
function resolveDue(hint) {
  if (!hint) return null
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  const add = (n) => {
    const x = new Date(d)
    x.setDate(x.getDate() + n)
    return x.toISOString()
  }
  const nextWeekday = (target) => {
    const x = new Date(d)
    const diff = (target - x.getDay() + 7) % 7 || 7
    x.setDate(x.getDate() + diff)
    return x.toISOString()
  }
  switch (hint) {
    case 'today':
      return d.toISOString()
    case 'week':
      return add(4)
    case 'friday':
      return nextWeekday(5)
    case 'thursday':
      return nextWeekday(4)
    case 'next-weekend':
      return add(9)
    case 'month-end': {
      const x = new Date(d.getFullYear(), d.getMonth() + 1, 0)
      return x.toISOString()
    }
    default:
      return null
  }
}

let _pick = 0

/**
 * startTranscription(blob) -> { transcript, durationSec, memoId }
 * Real version: POST audio to a speech-to-text endpoint.
 */
export async function startTranscription(_audioBlobOrFile, { durationSec = 0 } = {}) {
  await wait(1400)
  const sample = SAMPLE_TRANSCRIPTS[_pick % SAMPLE_TRANSCRIPTS.length]
  return {
    memoId: uid(),
    transcript: sample.transcript,
    durationSec: durationSec || 27 + Math.floor(Math.random() * 40),
    createdAt: new Date().toISOString(),
  }
}

/**
 * extractTasks(transcript) -> Task[]
 * Real version: send transcript to an LLM extraction endpoint.
 * Task shape mirrors what Review/TaskList consume everywhere.
 */
export async function extractTasks(_transcript) {
  await wait(1600)
  const sample = SAMPLE_TRANSCRIPTS[_pick % SAMPLE_TRANSCRIPTS.length]
  _pick += 1 // advance for next recording
  return sample.tasks.map((t) => ({
    id: uid(),
    title: t.title,
    dueDate: resolveDue(t.due),
    priority: t.priority, // 'high' | 'medium' | 'low'
    note: t.note || '',
    completed: false,
  }))
}

/**
 * saveTasks(tasks, memo) -> { savedIds }
 * Real version: POST the confirmed tasks to persist them.
 */
export async function saveTasks(tasks, _memo) {
  await wait(650)
  return { savedIds: tasks.map((t) => t.id) }
}
