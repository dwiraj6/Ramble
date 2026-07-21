import { Router } from 'express'
import { asyncHandler, Errors } from '../lib/errors.js'
import { logger } from '../lib/logger.js'
import { supabase } from '../lib/supabase.js'
import { validatePatchBody } from '../lib/validate.js'
import { groupTasks } from '../lib/grouping.js'

const router = Router()

const TASK_COLS = 'id, memo_id, title, due_date, priority, completed, created_at'

/**
 * GET /api/tasks
 * Returns tasks already grouped by due bucket so the frontend just renders
 * sections: { groups: { overdue, today, upcoming, none }, counts }.
 */
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const { data, error } = await supabase()
      .from('tasks')
      .select(TASK_COLS)
      .order('created_at', { ascending: false })

    if (error) throw Errors.database('Could not load tasks.', { hint: error.message })

    const groups = groupTasks(data || [])
    const open = (data || []).filter((t) => !t.completed).length
    res.json({
      groups,
      counts: {
        total: data?.length || 0,
        open,
        done: (data?.length || 0) - open,
        overdue: groups.overdue.length,
        today: groups.today.length,
        upcoming: groups.upcoming.length,
        none: groups.none.length,
      },
    })
  }),
)

/**
 * PATCH /api/tasks/:id
 * Edit title/due_date/priority or toggle completed. For every field that
 * actually changes, insert a task_corrections row (the correction log that can
 * sharpen future extraction prompts) — logged even though nothing consumes it
 * yet. Toggling `completed` is a status change, not an extraction correction,
 * so it is applied but not logged.
 */
router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params
    const patch = validatePatchBody(req.body)

    // Fetch current row so we can diff before overwriting.
    const { data: current, error: getErr } = await supabase()
      .from('tasks')
      .select(TASK_COLS)
      .eq('id', id)
      .maybeSingle()

    if (getErr) throw Errors.database('Could not load the task.', { hint: getErr.message })
    if (!current) throw Errors.notFound('Task not found.')

    // Build correction rows for changed extraction fields.
    const CORRECTABLE = ['title', 'due_date', 'priority']
    const corrections = []
    for (const field of CORRECTABLE) {
      if (field in patch) {
        const before = current[field] ?? null
        const after = patch[field] ?? null
        if (String(before) !== String(after)) {
          corrections.push({
            task_id: id,
            field,
            original_value: before === null ? null : String(before),
            corrected_value: after === null ? null : String(after),
          })
        }
      }
    }

    const { data: updated, error: updErr } = await supabase()
      .from('tasks')
      .update(patch)
      .eq('id', id)
      .select(TASK_COLS)
      .single()

    if (updErr) throw Errors.database('Could not update the task.', { hint: updErr.message })

    if (corrections.length) {
      const { error: corrErr } = await supabase().from('task_corrections').insert(corrections)
      // A failed correction log must not fail the user's edit — log and move on.
      if (corrErr) logger.warn('task_corrections insert failed', corrErr.message)
    }

    res.json({ task: updated })
  }),
)

/**
 * DELETE /api/tasks/:id
 */
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params
    const { data, error } = await supabase()
      .from('tasks')
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle()

    if (error) throw Errors.database('Could not delete the task.', { hint: error.message })
    if (!data) throw Errors.notFound('Task not found.')
    res.json({ deleted: data.id })
  }),
)

export default router
