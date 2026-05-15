# Todo Planning Tool — Product Spec

## Overview

A personal AI-assisted todo planning tool, optimized for fast mobile capture and consistent browser/phone experience. The core insight: **AI does the scaffolding, you do the judgment**. You type a rough task, AI optionally breaks it into sequenced subtasks, you review and adjust, then assign a day-range window.

---

## Stack

| Layer | Choice | Reason |
|---|---|---|
| Frontend + API | Next.js + TypeScript | One codebase, one deploy |
| Database | Supabase (PostgreSQL) | Free tier, already registered, dashboard for debugging |
| Hosting | Vercel | Free tier, zero-config Next.js deploy |
| AI | Anthropic Claude API | Stateless task breakdown, pay-per-call |

---

## Data Model

### `tasks`

```sql
id              uuid PRIMARY KEY DEFAULT gen_random_uuid()
title           text NOT NULL
notes           text
status          text NOT NULL DEFAULT 'active'  -- active | done | expired
start_date      date                             -- window start (optional)
due_date        date NOT NULL                    -- window end / deadline
created_at      timestamptz DEFAULT now()
updated_at      timestamptz DEFAULT now()
sort_order      integer DEFAULT 0               -- manual ordering within same due_date
```

### `subtasks`

```sql
id              uuid PRIMARY KEY DEFAULT gen_random_uuid()
task_id         uuid REFERENCES tasks(id) ON DELETE CASCADE
title           text NOT NULL
status          text NOT NULL DEFAULT 'todo'    -- todo | done
sort_order      integer NOT NULL DEFAULT 0      -- defines suggested sequence
created_at      timestamptz DEFAULT now()
```

**Notes:**
- No due dates on subtasks — only the parent task has a time window
- Subtask `sort_order` defines suggested sequence (subtask1 → subtask2), not enforced blocking
- No auth for now — single user, no login required
- `status = 'expired'` is set when due_date has passed and task is not done

---

## Core Features

### 1. Fast Capture
- Single input field, always visible at top of screen
- Type task title, hit Enter — task is created immediately with no required fields
- Due date and subtasks can be filled in after capture (review step)
- Keyboard shortcut on browser: `/` or `Cmd+K` to focus capture input

### 2. AI Task Breakdown
- On any task, tap "Break down with AI" button
- Claude receives: task title + notes (no personal context — stateless)
- Claude returns: flat ordered list of subtasks as suggested sequence
- User reviews, edits, reorders, deletes individual subtasks before saving
- AI is optional — never triggered automatically

**AI prompt contract:**
```
Given this task: "{title}"
Notes: "{notes}"

Break it down into a flat, sequenced list of subtasks (max 7).
Return ONLY a JSON array of strings, ordered by suggested sequence.
Each subtask should be concrete and completable in one sitting.
Do not over-break — if the task is already atomic, return an empty array.
```

### 3. Task List View (Main Screen)

**Display:**
- All active tasks sorted by `due_date ASC` (soonest deadline first)
- Each task card shows: title, due_date, subtask progress (e.g. "2/5 done")
- Expired tasks shown at bottom in a collapsed "Overdue" section — expanded by default if any exist
- Completed tasks hidden by default, accessible via "Completed" tab

**Overdue behavior:**
- Tasks past `due_date` and not done → status stays visible, moved to Overdue section
- Daily nudge: if overdue tasks exist, a banner appears at top: "You have {n} overdue tasks — reschedule them"
- No auto-roll — user must explicitly set a new due_date to move it back to active

### 4. Task Detail View
- Tap any task to open detail panel (slide-up on mobile, side panel on desktop)
- Editable fields: title, notes, start_date, due_date
- Subtask list with checkboxes — tap to complete, drag to reorder
- "Break down with AI" button
- Mark task done / delete task

### 5. Subtask Management
- Add subtask manually (text input at bottom of subtask list)
- Reorder via drag-and-drop (suggested sequence, not enforced)
- Check off individually
- When all subtasks done, prompt: "All subtasks complete — mark task as done?"

---

## UI / UX

### Layout
- **Mobile:** Single column, capture bar pinned at top, task list below
- **Browser:** Same layout, max-width 640px centered — intentionally not a wide desktop UI
- Consistent experience across both — no feature gating by platform

### Design Principles
- Minimal chrome — no sidebars, no complex navigation
- Task card is the primary interaction surface
- Overdue section uses a muted red/orange color to signal without inducing panic
- No gamification, no streaks, no points

### Navigation
- **Tab 1:** Today / Active (default)
- **Tab 2:** Completed
- No projects, no tags, no labels — out of scope for v1

---

## Notifications

- Browser/PWA push notifications (via Web Push API)
- Daily nudge at a user-configured time (default: 9am) if overdue tasks exist
- No per-task notification configuration in v1 — reduces capture friction
- Notification message: "You have {n} overdue tasks to reschedule"

---

## Out of Scope (v1)

- User authentication / multi-user
- Calendar integration (Google Calendar sync)
- Tags, labels, projects
- Recurring tasks
- Per-subtask due dates
- Time-of-day scheduling (only day-level granularity)
- Strict task blocking / dependency enforcement
- Offline mode (nice to have, deferred)

---

## Key Design Decisions & Rationale

| Decision | Rationale |
|---|---|
| No required fields at capture | Friction at capture is the #1 reason tools get abandoned |
| AI is opt-in, not automatic | Avoids unwanted breakdown of already-atomic tasks |
| Flat subtask list, not hierarchy | Matches how Yuexiang thinks — sequence, not nesting |
| Day-level time windows, not hour-level | Matches actual planning behavior; avoids over-scheduling |
| Guilt pile (no auto-roll) | Forces conscious rescheduling decision; prevents infinite deferral graveyard |
| Single responsive UI | Consistent experience is more important than platform-optimized UX for solo tool |
| SQLite → Supabase PostgreSQL | Free tier, already registered, dashboard access for debugging |

---

## Calendar Page (added post-v1 spec)

### Navigation
Calendar icon button in the persistent top header toggles list ↔ calendar view.

### Display
- Month grid, week starts Sunday
- Tasks span from `start_date` to `due_date` as horizontal pill bars (Google Calendar style)
- Tasks without `start_date` appear as a pill only on `due_date`
- Up to 3 lanes of bars per week row; overflow shown as `+N` on day cell
- Blue bars = active; red bars = overdue
- Today's date highlighted with a filled circle

### Interaction
- Tap any day or bar → slide-up DayPanel lists active tasks for that day
- Tap a task in DayPanel → TaskDetail opens on top
- No task creation from calendar (capture stays in list view)

### Data
- Only `status === 'active'` tasks shown
- Lane assignment uses greedy interval scheduling (non-overlapping tasks reuse lanes)

---

## Build Order (Recommended)

1. ✅ **Supabase schema** — create tables, test queries in dashboard
2. ✅ **Next.js project setup** — TypeScript, Tailwind, Supabase client
3. ✅ **Task CRUD** — create, list (sorted by due_date), update, delete
4. ✅ **Task detail view** — edit fields, subtask list
5. ✅ **Calendar page** — month view with spanning task bars, day panel
6. **AI breakdown** — Claude API integration, review UI
7. **Overdue section + daily nudge banner**
8. **PWA setup** — manifest, service worker, install prompt
9. **Push notifications** — Web Push API, user-configured time
10. **Deploy to Vercel**

---

## Success Criteria

The tool is working if:
- Capturing a new task takes under 10 seconds on mobile
- AI breakdown is reviewed and saved in under 2 minutes
- You open it daily without being forced to by a notification
- No tasks live in your head or in Slack messages to yourself
