# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # start dev server on localhost:3000
npm run build    # production build (type-checks + compiles)
npm run lint     # ESLint
npm test         # Jest unit tests
```

## Stack

- **Next.js 16** (App Router, TypeScript, Tailwind) — all UI and API routes
- **Supabase** (PostgreSQL) — database; single anon client, no auth
- **Anthropic Claude API** — stateless task breakdown via `/api/ai/breakdown` (Step 5, not yet built)
- **@hello-pangea/dnd** — drag-and-drop for subtask reordering

## Data Model

Two tables: `tasks` and `subtasks`. See `SPEC.md` for the full SQL schema.

- `tasks.status`: `active | done | expired`
- `subtasks.status`: `todo | done`
- No auth — single-user, anon key only
- RLS enabled with open `"allow all"` policies on both tables

## Architecture

```
src/
  app/
    page.tsx                  # root: list/calendar view toggle, overlay stack
    layout.tsx                # max-w-[640px] centered shell, mobile-first
    api/
      tasks/route.ts          # GET (list with subtasks) + POST (create)
      tasks/[id]/route.ts     # PATCH (update) + DELETE
      subtasks/route.ts       # POST (create)
      subtasks/[id]/route.ts  # PATCH (toggle/reorder) + DELETE
  components/
    CaptureBar.tsx            # input bar; / or Cmd+K to focus; Enter to create
    TaskCard.tsx              # task row used in TaskList and DayPanel
    TaskList.tsx              # active/overdue split (variant='active') or flat (variant='completed')
    TaskDetail.tsx            # slide-up panel: edit title/notes/dates, subtask CRUD + DnD
    CalendarView.tsx          # month grid with spanning task bars (Google Calendar style)
    DayPanel.tsx              # slide-up panel listing tasks for a tapped calendar day
  lib/
    supabase.ts               # singleton createClient — import `supabase` directly
    types.ts                  # Task, Subtask, TaskStatus, SubtaskStatus
    utils.ts                  # formatDueDate(dateStr, today?), isOverdue(task, today?)
    calendar.ts               # getCalendarWeeks, taskActiveOnDay, getWeekBars, sameDay
    __tests__/
      utils.test.ts           # 12 tests for formatDueDate + isOverdue
      calendar.test.ts        # 25 tests for calendar utilities
```

## Key conventions

- **Supabase client** (`src/lib/supabase.ts`) — module-level singleton; never call `createClient` elsewhere.
- **Tasks query** — always `select('*, subtasks(*)')` to include subtasks in one round-trip.
- **Date fields** — stored as `YYYY-MM-DD` strings. Parse with `new Date(dateStr + 'T00:00:00')` to avoid timezone shifting.
- **Testable pure functions** — `formatDueDate` and `isOverdue` accept an optional `today?: Date` param for deterministic tests; calendar utilities are pure and tested the same way.
- **Overlay z-index stack** — DayPanel is z-40, TaskDetail is z-50; TaskDetail always renders on top.
- **`isOverdue` vs calendar** — `isOverdue` in `utils.ts` is for the list view; `taskActiveOnDay` in `calendar.ts` is for calendar span logic.
- **Max-width 640px** enforced at layout level — don't add per-page `max-w` constraints.

## Environment

Fill in `.env.local` (gitignored):
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
ANTHROPIC_API_KEY=        # needed for Step 5 (AI breakdown)
```
