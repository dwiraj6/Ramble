-- Ramble — Supabase / Postgres schema
-- Run this in the Supabase SQL editor (or `supabase db` migration).
-- The backend connects with the SERVICE key and bypasses RLS; RLS is still
-- enabled so the anon/public key can never read or write these tables directly.

create extension if not exists "pgcrypto";  -- for gen_random_uuid()

-- ---------------------------------------------------------------------------
-- memos: one row per confirmed voice memo (raw audio is never stored)
-- ---------------------------------------------------------------------------
create table if not exists memos (
  id           uuid primary key default gen_random_uuid(),
  recorded_at  timestamptz not null,
  transcript   text not null default '',
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- tasks: extracted (then user-confirmed) action items
-- ---------------------------------------------------------------------------
create table if not exists tasks (
  id          uuid primary key default gen_random_uuid(),
  memo_id     uuid not null references memos(id) on delete cascade,
  title       text not null,
  due_date    timestamptz,
  priority    text not null default 'medium'
                check (priority in ('low', 'medium', 'high')),
  completed   boolean not null default false,
  created_at  timestamptz not null default now()
);

create index if not exists tasks_memo_id_idx  on tasks(memo_id);
create index if not exists tasks_due_date_idx  on tasks(due_date);
create index if not exists tasks_completed_idx on tasks(completed);

-- ---------------------------------------------------------------------------
-- task_corrections: append-only diff log of user edits vs. model output.
-- Feeds future prompt tuning; nothing consumes it yet, but we log from day one.
-- ---------------------------------------------------------------------------
create table if not exists task_corrections (
  id              uuid primary key default gen_random_uuid(),
  task_id         uuid not null references tasks(id) on delete cascade,
  field           text not null,   -- 'title' | 'due_date' | 'priority'
  original_value  text,
  corrected_value text,
  created_at      timestamptz not null default now()
);

create index if not exists task_corrections_task_id_idx on task_corrections(task_id);

-- ---------------------------------------------------------------------------
-- confirm_memo(): the single durable write. Inserts the memo and all of its
-- tasks atomically (a plpgsql function runs in one transaction) so the Review
-- screen's "Save tasks" is all-or-nothing.
-- ---------------------------------------------------------------------------
create or replace function confirm_memo(
  p_recorded_at timestamptz,
  p_transcript  text,
  p_tasks       jsonb
) returns json
language plpgsql
as $$
declare
  v_memo_id uuid;
  v_tasks   json;
begin
  insert into memos (recorded_at, transcript)
  values (coalesce(p_recorded_at, now()), coalesce(p_transcript, ''))
  returning id into v_memo_id;

  with ins as (
    insert into tasks (memo_id, title, due_date, priority, completed)
    select
      v_memo_id,
      t.title,
      t.due_date,
      coalesce(nullif(t.priority, ''), 'medium'),
      coalesce(t.completed, false)
    from jsonb_to_recordset(coalesce(p_tasks, '[]'::jsonb))
      as t(title text, due_date timestamptz, priority text, completed boolean)
    where coalesce(btrim(t.title), '') <> ''
    returning id, memo_id, title, due_date, priority, completed, created_at
  )
  select coalesce(json_agg(ins), '[]'::json) into v_tasks from ins;

  return json_build_object('memo_id', v_memo_id, 'tasks', v_tasks);
end;
$$;

-- ---------------------------------------------------------------------------
-- Lock the tables down to the service role only.
-- ---------------------------------------------------------------------------
alter table memos            enable row level security;
alter table tasks            enable row level security;
alter table task_corrections enable row level security;
-- (No policies = no access for anon/authenticated keys. The backend uses the
--  service_role key, which bypasses RLS. If you later add end-user auth, add
--  per-user policies keyed on a user_id column here.)
