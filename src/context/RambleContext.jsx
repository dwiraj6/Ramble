import { createContext, useCallback, useContext, useMemo, useState } from 'react'

const RambleContext = createContext(null)

// A couple of pre-seeded tasks so a "returning user" lands on a populated
// list rather than an empty state on first load. Clearable via the empty flow.
const seedTasks = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  const iso = (n) => {
    const x = new Date(d)
    x.setDate(x.getDate() + n)
    return x.toISOString()
  }
  return [
    {
      id: 'seed1',
      title: 'Send the podcast edit to Marcus',
      dueDate: iso(0),
      priority: 'high',
      note: '',
      completed: false,
      memoId: 'seed-memo',
    },
    {
      id: 'seed2',
      title: 'Draft the sponsorship one-pager',
      dueDate: iso(2),
      priority: 'medium',
      note: '',
      completed: false,
      memoId: 'seed-memo',
    },
    {
      id: 'seed3',
      title: 'Reply to the listener email about episode 12',
      dueDate: iso(-1),
      priority: 'medium',
      note: '',
      completed: false,
      memoId: 'seed-memo',
    },
    {
      id: 'seed4',
      title: 'Look into a better pop filter',
      dueDate: null,
      priority: 'low',
      note: '',
      completed: false,
      memoId: 'seed-memo',
    },
  ]
}

const seedMemos = () => {
  const d = new Date()
  return [
    {
      memoId: 'seed-memo',
      transcript:
        "Couple of things from the drive home — I need to send Marcus the podcast edit, it's been sitting in my drafts. Should draft that sponsorship one-pager while the idea's fresh. And there was a listener email about episode twelve I keep meaning to reply to. Oh, and a better pop filter, mine keeps popping the p's.",
      durationSec: 34,
      createdAt: new Date(d.getTime() - 1000 * 60 * 60 * 26).toISOString(),
      taskCount: 4,
    },
  ]
}

export function RambleProvider({ children }) {
  const [screen, setScreen] = useState('tasks') // returning users land on the list
  const [tasks, setTasks] = useState(seedTasks)
  const [memos, setMemos] = useState(seedMemos)

  // The in-flight capture → review pipeline.
  const [draft, setDraft] = useState(null) // { memoId, transcript, durationSec, createdAt, tasks }
  const [lastAudio, setLastAudio] = useState(null) // { blob, durationSec }

  const goTo = useCallback((s) => setScreen(s), [])

  const beginProcessing = useCallback((audio) => {
    setLastAudio(audio)
    setScreen('processing')
  }, [])

  const completeProcessing = useCallback((memo, extracted) => {
    setDraft({ ...memo, tasks: extracted })
    setScreen('review')
  }, [])

  const commitDraft = useCallback(
    (finalTasks) => {
      if (!draft) return
      const stamped = finalTasks.map((t) => ({ ...t, memoId: draft.memoId }))
      setTasks((prev) => [...stamped, ...prev])
      setMemos((prev) => [
        {
          memoId: draft.memoId,
          transcript: draft.transcript,
          durationSec: draft.durationSec,
          createdAt: draft.createdAt || new Date().toISOString(),
          taskCount: stamped.length,
        },
        ...prev,
      ])
      setDraft(null)
      setLastAudio(null)
      setScreen('tasks')
    },
    [draft],
  )

  const discardDraft = useCallback(() => {
    setDraft(null)
    setLastAudio(null)
    setScreen('capture')
  }, [])

  // Task list mutations
  const toggleTask = useCallback((id) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
    )
  }, [])

  const updateTask = useCallback((id, patch) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)))
  }, [])

  const deleteTask = useCallback((id) => {
    setTasks((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const memoById = useCallback((id) => memos.find((m) => m.memoId === id), [memos])

  const value = useMemo(
    () => ({
      screen,
      goTo,
      tasks,
      memos,
      draft,
      lastAudio,
      beginProcessing,
      completeProcessing,
      commitDraft,
      discardDraft,
      toggleTask,
      updateTask,
      deleteTask,
      memoById,
    }),
    [
      screen,
      goTo,
      tasks,
      memos,
      draft,
      lastAudio,
      beginProcessing,
      completeProcessing,
      commitDraft,
      discardDraft,
      toggleTask,
      updateTask,
      deleteTask,
      memoById,
    ],
  )

  return <RambleContext.Provider value={value}>{children}</RambleContext.Provider>
}

export function useRamble() {
  const ctx = useContext(RambleContext)
  if (!ctx) throw new Error('useRamble must be used within RambleProvider')
  return ctx
}
