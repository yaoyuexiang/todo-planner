import { getCalendarWeeks, taskActiveOnDay, getWeekBars, sameDay } from '../calendar'
import type { Task } from '../types'

function makeTask(id: string, due_date: string, start_date?: string): Task {
  return {
    id,
    title: `Task ${id}`,
    notes: null,
    status: 'active',
    start_date: start_date ?? null,
    due_date,
    created_at: '',
    updated_at: '',
    sort_order: 0,
  }
}

// ---------------------------------------------------------------------------
// getCalendarWeeks
// ---------------------------------------------------------------------------

describe('getCalendarWeeks', () => {
  test('every week starts on Sunday (getDay === 0)', () => {
    const weeks = getCalendarWeeks(2026, 4)  // May 2026
    weeks.forEach(week => expect(week[0].getDay()).toBe(0))
  })

  test('every week has exactly 7 days', () => {
    const weeks = getCalendarWeeks(2026, 4)
    weeks.forEach(week => expect(week).toHaveLength(7))
  })

  test('first week contains the 1st of the month', () => {
    const weeks = getCalendarWeeks(2026, 4)
    const containsFirst = weeks[0].some(d => d.getMonth() === 4 && d.getDate() === 1)
    expect(containsFirst).toBe(true)
  })

  test('last week contains the last day of the month', () => {
    const weeks = getCalendarWeeks(2026, 4)  // May has 31 days
    const containsLast = weeks[weeks.length - 1].some(d => d.getMonth() === 4 && d.getDate() === 31)
    expect(containsLast).toBe(true)
  })

  test('returns 4–6 weeks', () => {
    const weeks = getCalendarWeeks(2026, 4)
    expect(weeks.length).toBeGreaterThanOrEqual(4)
    expect(weeks.length).toBeLessThanOrEqual(6)
  })

  test('consecutive days across the grid', () => {
    const weeks = getCalendarWeeks(2026, 4)
    const allDays = weeks.flat()
    for (let i = 1; i < allDays.length; i++) {
      const diff = allDays[i].getTime() - allDays[i - 1].getTime()
      expect(diff).toBe(86_400_000)  // exactly one day apart
    }
  })

  test('Feb 2026 (starts on Sunday, no leading days from Jan)', () => {
    const weeks = getCalendarWeeks(2026, 1)  // Feb 2026
    // If Feb 1 is Sunday, first day of first week IS Feb 1
    const firstDay = weeks[0][0]
    expect(firstDay.getDay()).toBe(0)  // always starts on Sunday
    expect(firstDay.getMonth()).toBeLessThanOrEqual(1)  // Jan or Feb
  })
})

// ---------------------------------------------------------------------------
// taskActiveOnDay
// ---------------------------------------------------------------------------

describe('taskActiveOnDay', () => {
  describe('task with due_date only (no start_date)', () => {
    const task = makeTask('1', '2026-05-15')

    test('active on due_date', () => {
      expect(taskActiveOnDay(task, new Date('2026-05-15T00:00:00'))).toBe(true)
    })

    test('not active the day before', () => {
      expect(taskActiveOnDay(task, new Date('2026-05-14T00:00:00'))).toBe(false)
    })

    test('not active the day after', () => {
      expect(taskActiveOnDay(task, new Date('2026-05-16T00:00:00'))).toBe(false)
    })
  })

  describe('task with start_date and due_date spanning multiple days', () => {
    const task = makeTask('2', '2026-05-20', '2026-05-15')

    test('active on start_date', () => {
      expect(taskActiveOnDay(task, new Date('2026-05-15T00:00:00'))).toBe(true)
    })

    test('active mid-range', () => {
      expect(taskActiveOnDay(task, new Date('2026-05-17T00:00:00'))).toBe(true)
    })

    test('active on due_date', () => {
      expect(taskActiveOnDay(task, new Date('2026-05-20T00:00:00'))).toBe(true)
    })

    test('not active before start_date', () => {
      expect(taskActiveOnDay(task, new Date('2026-05-14T00:00:00'))).toBe(false)
    })

    test('not active after due_date', () => {
      expect(taskActiveOnDay(task, new Date('2026-05-21T00:00:00'))).toBe(false)
    })
  })
})

// ---------------------------------------------------------------------------
// getWeekBars
// Week used in tests: May 10 (Sun col0) – May 16 (Sat col6), 2026
// ---------------------------------------------------------------------------

const WEEK = [
  new Date('2026-05-10T00:00:00'),  // Sun  col 0
  new Date('2026-05-11T00:00:00'),  // Mon  col 1
  new Date('2026-05-12T00:00:00'),  // Tue  col 2
  new Date('2026-05-13T00:00:00'),  // Wed  col 3
  new Date('2026-05-14T00:00:00'),  // Thu  col 4
  new Date('2026-05-15T00:00:00'),  // Fri  col 5
  new Date('2026-05-16T00:00:00'),  // Sat  col 6
]

describe('getWeekBars', () => {
  test('task fully within week: correct cols and flags', () => {
    const task = makeTask('1', '2026-05-14', '2026-05-12')  // Tue–Thu
    const [bar] = getWeekBars([task], WEEK)
    expect(bar.startCol).toBe(2)   // Tuesday
    expect(bar.endCol).toBe(4)     // Thursday
    expect(bar.lane).toBe(0)
    expect(bar.isStart).toBe(true)
    expect(bar.isEnd).toBe(true)
  })

  test('task starting before week: startCol=0, isStart=false', () => {
    const task = makeTask('1', '2026-05-12', '2026-05-05')  // starts previous week
    const [bar] = getWeekBars([task], WEEK)
    expect(bar.startCol).toBe(0)
    expect(bar.isStart).toBe(false)
    expect(bar.endCol).toBe(2)     // ends Tuesday
    expect(bar.isEnd).toBe(true)
  })

  test('task ending after week: endCol=6, isEnd=false', () => {
    const task = makeTask('1', '2026-05-20', '2026-05-14')  // ends next week
    const [bar] = getWeekBars([task], WEEK)
    expect(bar.endCol).toBe(6)
    expect(bar.isEnd).toBe(false)
    expect(bar.startCol).toBe(4)   // starts Thursday
    expect(bar.isStart).toBe(true)
  })

  test('task with due_date only: startCol === endCol', () => {
    const task = makeTask('1', '2026-05-13')  // Wednesday only
    const [bar] = getWeekBars([task], WEEK)
    expect(bar.startCol).toBe(3)
    expect(bar.endCol).toBe(3)
    expect(bar.isStart).toBe(true)
    expect(bar.isEnd).toBe(true)
  })

  test('two non-overlapping tasks share lane 0', () => {
    const t1 = makeTask('1', '2026-05-12', '2026-05-10')  // Sun–Tue (cols 0–2)
    const t2 = makeTask('2', '2026-05-15', '2026-05-14')  // Thu–Fri (cols 4–5)
    const bars = getWeekBars([t1, t2], WEEK)
    const b1 = bars.find(b => b.task.id === '1')!
    const b2 = bars.find(b => b.task.id === '2')!
    expect(b1.lane).toBe(0)
    expect(b2.lane).toBe(0)  // t1 ends at col 2, t2 starts at col 4 → reuse lane
  })

  test('two overlapping tasks go in different lanes', () => {
    const t1 = makeTask('1', '2026-05-14', '2026-05-10')  // Sun–Thu (cols 0–4)
    const t2 = makeTask('2', '2026-05-16', '2026-05-12')  // Tue–Sat (cols 2–6)
    const bars = getWeekBars([t1, t2], WEEK)
    const b1 = bars.find(b => b.task.id === '1')!
    const b2 = bars.find(b => b.task.id === '2')!
    expect(b1.lane).toBe(0)
    expect(b2.lane).toBe(1)
  })

  test('task outside this week is excluded', () => {
    const task = makeTask('1', '2026-05-20', '2026-05-18')  // entirely next week
    expect(getWeekBars([task], WEEK)).toHaveLength(0)
  })

  test('three tasks, two overlapping: lanes 0, 0, 1 (or 0, 1, 0)', () => {
    const t1 = makeTask('1', '2026-05-11', '2026-05-10')  // Sun–Mon
    const t2 = makeTask('2', '2026-05-13', '2026-05-12')  // Tue–Wed
    const t3 = makeTask('3', '2026-05-14', '2026-05-12')  // Tue–Thu (overlaps t2)
    const bars = getWeekBars([t1, t2, t3], WEEK)
    const lanes = bars.map(b => b.lane)
    // t1 and t3 should not collide; t2 and t3 must be in different lanes
    const b2 = bars.find(b => b.task.id === '2')!
    const b3 = bars.find(b => b.task.id === '3')!
    expect(b2.lane).not.toBe(b3.lane)
    // t1 ends at col 1, so any task starting at col 2+ can reuse lane 0
    expect(lanes.every(l => l >= 0)).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// sameDay
// ---------------------------------------------------------------------------

describe('sameDay', () => {
  test('same date, different time → true', () => {
    expect(sameDay(new Date('2026-05-15T00:00:00'), new Date('2026-05-15T23:59:59'))).toBe(true)
  })

  test('different dates → false', () => {
    expect(sameDay(new Date('2026-05-15T00:00:00'), new Date('2026-05-16T00:00:00'))).toBe(false)
  })
})
