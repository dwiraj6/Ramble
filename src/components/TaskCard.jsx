import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { PriorityBadge, PriorityControl } from './PriorityControl.jsx'
import { CheckIcon, TrashIcon, WaveIcon } from './icons.jsx'
import { dueBucket, formatDue, toDateInputValue, fromDateInputValue } from '../lib/format.js'

/**
 * TaskCard — used in two contexts:
 *   variant="review"  every field editable inline, no checkbox
 *   variant="list"    checkbox to complete, inline edit, delete, memo link
 */
export default function TaskCard({
  task,
  variant = 'list',
  onChange,
  onDelete,
  onToggle,
  onOpenMemo,
}) {
  const [editingTitle, setEditingTitle] = useState(false)
  const [editingDate, setEditingDate] = useState(false)
  const titleRef = useRef(null)
  const isReview = variant === 'review'
  const bucket = dueBucket(task.dueDate)
  const done = task.completed

  useEffect(() => {
    if (editingTitle && titleRef.current) {
      titleRef.current.focus()
      titleRef.current.select()
    }
  }, [editingTitle])

  const commitTitle = (val) => {
    const v = val.trim()
    if (v && v !== task.title) onChange?.({ title: v })
    setEditingTitle(false)
  }

  return (
    <motion.div
      layout
      initial={false}
      className={[
        'group relative rounded-xl border bg-surface px-3.5 py-3 shadow-card',
        'transition-colors duration-150',
        done ? 'border-line/40 opacity-70' : 'border-line hover:border-muted/40',
      ].join(' ')}
    >
      <div className="flex items-start gap-3">
        {/* checkbox (list only) */}
        {variant === 'list' && (
          <button
            type="button"
            role="checkbox"
            aria-checked={done}
            aria-label={done ? `Mark "${task.title}" not done` : `Mark "${task.title}" done`}
            onClick={() => onToggle?.(task.id)}
            className={[
              'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors duration-150',
              done
                ? 'border-teal bg-teal text-base'
                : 'border-muted/60 text-transparent hover:border-teal/80',
            ].join(' ')}
          >
            <motion.span
              initial={false}
              animate={done ? { scale: 1, opacity: 1 } : { scale: 0.4, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 700, damping: 26 }}
            >
              <CheckIcon width={14} height={14} strokeWidth={2.6} />
            </motion.span>
          </button>
        )}

        <div className="min-w-0 flex-1">
          {/* title */}
          {editingTitle ? (
            <input
              ref={titleRef}
              defaultValue={task.title}
              onBlur={(e) => commitTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitTitle(e.currentTarget.value)
                if (e.key === 'Escape') setEditingTitle(false)
              }}
              className="field font-medium"
              aria-label="Task title"
            />
          ) : (
            <button
              type="button"
              onClick={() => (onChange ? setEditingTitle(true) : null)}
              className={[
                'w-full text-left text-[15px] font-medium leading-snug',
                onChange ? 'cursor-text hover:text-white' : 'cursor-default',
                done ? 'text-muted line-through decoration-teal/50' : 'text-ink',
              ].join(' ')}
            >
              {task.title}
            </button>
          )}

          {/* meta row */}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {/* due date — monospace, reads like transcript metadata */}
            {editingDate ? (
              <input
                type="date"
                autoFocus
                defaultValue={toDateInputValue(task.dueDate)}
                onBlur={(e) => {
                  onChange?.({ dueDate: fromDateInputValue(e.target.value) })
                  setEditingDate(false)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur()
                  if (e.key === 'Escape') setEditingDate(false)
                }}
                className="field w-auto font-mono text-xs"
                aria-label="Due date"
              />
            ) : (
              <button
                type="button"
                onClick={() => (onChange ? setEditingDate(true) : null)}
                className={[
                  'chip font-mono tabular',
                  bucket === 'overdue'
                    ? 'border-amber/40 bg-amber/10 text-amber'
                    : bucket === 'today'
                      ? 'border-teal/40 bg-teal/10 text-teal'
                      : 'border-line/70 bg-surface-2/40 text-muted',
                  onChange ? 'hover:border-muted/60' : '',
                ].join(' ')}
                aria-label={`Due ${formatDue(task.dueDate)}${
                  bucket === 'overdue' ? ', overdue' : ''
                }`}
              >
                {bucket === 'overdue' && (
                  <span aria-hidden className="font-sans">
                    ⚠
                  </span>
                )}
                {formatDue(task.dueDate)}
              </button>
            )}

            {/* priority */}
            {isReview || onChange ? (
              <PriorityControl
                value={task.priority}
                onChange={(p) => onChange?.({ priority: p })}
              />
            ) : (
              <PriorityBadge priority={task.priority} />
            )}

            {/* memo backlink (list only, unobtrusive) */}
            {variant === 'list' && task.memoId && onOpenMemo && (
              <button
                type="button"
                onClick={() => onOpenMemo(task.memoId)}
                className="ml-auto inline-flex items-center gap-1 text-xs text-muted/70 hover:text-teal transition-colors"
                title="From this memo"
              >
                <WaveIcon width={14} height={14} strokeWidth={1.75} />
                <span className="hidden sm:inline">from memo</span>
              </button>
            )}
          </div>

          {/* extractor note (review only, if present) */}
          {isReview && task.note && (
            <p className="mt-2 border-l-2 border-line pl-2.5 text-xs italic text-muted">
              {task.note}
            </p>
          )}
        </div>

        {/* delete */}
        {onDelete && (
          <button
            type="button"
            onClick={() => onDelete(task.id)}
            className="mt-0.5 rounded-md p-1 text-muted/50 opacity-0 transition-all duration-150 hover:bg-surface-2 hover:text-amber focus-visible:opacity-100 group-hover:opacity-100"
            aria-label={`Delete "${task.title}"`}
          >
            <TrashIcon width={16} height={16} />
          </button>
        )}
      </div>
    </motion.div>
  )
}
