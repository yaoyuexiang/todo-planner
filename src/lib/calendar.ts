import type { Task } from './types'

function parseLocalDate(dateStr: string): Date {
  return new Date(dateStr + 'T00:00:00')
}

export function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

export function getCalendarWeeks(year: number, month: number): Date[][] {
  const firstOfMonth = new Date(year, month, 1)
  const lastOfMonth = new Date(year, month + 1, 0)

  // Step back to the nearest Sunday on or before the 1st
  const startSunday = new Date(firstOfMonth)
  startSunday.setDate(1 - firstOfMonth.getDay())

  const weeks: Date[][] = []
  const cursor = new Date(startSunday)

  do {
    const week: Date[] = []
    for (let i = 0; i < 7; i++) {
      week.push(new Date(cursor))
      cursor.setDate(cursor.getDate() + 1)
    }
    weeks.push(week)
  } while (cursor <= lastOfMonth)

  return weeks
}

export function taskActiveOnDay(task: Task, day: Date): boolean {
  const due = parseLocalDate(task.due_date)
  if (task.start_date) {
    const start = parseLocalDate(task.start_date)
    return day >= start && day <= due
  }
  return sameDay(day, due)
}

export type TaskBar = {
  task: Task
  startCol: number  // 0–6 within the week
  endCol: number    // 0–6 within the week
  lane: number      // vertical slot (0 = topmost)
  isStart: boolean  // task's start_date (or due_date if none) falls in this week
  isEnd: boolean    // task's due_date falls in this week
}

export function getWeekBars(tasks: Task[], weekDays: Date[]): TaskBar[] {
  const weekStart = weekDays[0]
  const weekEnd = weekDays[6]

  // Filter tasks that have any presence in this week
  const relevant = tasks.filter(task => {
    const due = parseLocalDate(task.due_date)
    const start = task.start_date ? parseLocalDate(task.start_date) : due
    return start <= weekEnd && due >= weekStart
  })

  // Sort by effective start column so the greedy algorithm packs left-to-right
  const sorted = [...relevant].sort((a, b) => {
    const aStart = a.start_date ? parseLocalDate(a.start_date) : parseLocalDate(a.due_date)
    const bStart = b.start_date ? parseLocalDate(b.start_date) : parseLocalDate(b.due_date)
    const aCol = aStart < weekStart ? 0 : aStart.getDay()
    const bCol = bStart < weekStart ? 0 : bStart.getDay()
    return aCol - bCol
  })

  const bars: TaskBar[] = []
  const laneLastEnd: number[] = []  // last endCol used in each lane

  for (const task of sorted) {
    const due = parseLocalDate(task.due_date)
    const start = task.start_date ? parseLocalDate(task.start_date) : due

    const startCol = start < weekStart ? 0 : start.getDay()
    const endCol = due > weekEnd ? 6 : due.getDay()
    const isStart = start >= weekStart
    const isEnd = due <= weekEnd

    // Greedy: reuse the first lane whose last task ended before this one starts
    let lane = laneLastEnd.findIndex(lastEnd => lastEnd < startCol)
    if (lane === -1) {
      lane = laneLastEnd.length
      laneLastEnd.push(endCol)
    } else {
      laneLastEnd[lane] = endCol
    }

    bars.push({ task, startCol, endCol, lane, isStart, isEnd })
  }

  return bars
}
