import { formatDueDate, isOverdue } from '../utils'

const TODAY = new Date('2026-05-15T00:00:00')

// ---------------------------------------------------------------------------
// formatDueDate
// ---------------------------------------------------------------------------

describe('formatDueDate', () => {
  test('today', () => {
    expect(formatDueDate('2026-05-15', TODAY)).toEqual({ label: 'Today', overdue: false })
  })

  test('tomorrow', () => {
    expect(formatDueDate('2026-05-16', TODAY)).toEqual({ label: 'Tomorrow', overdue: false })
  })

  test('future date beyond tomorrow', () => {
    expect(formatDueDate('2026-05-20', TODAY)).toEqual({ label: 'May 20', overdue: false })
  })

  test('far future shows month and day', () => {
    expect(formatDueDate('2026-12-25', TODAY)).toEqual({ label: 'Dec 25', overdue: false })
  })

  test('yesterday', () => {
    expect(formatDueDate('2026-05-14', TODAY)).toEqual({ label: 'Yesterday', overdue: true })
  })

  test('2 days overdue', () => {
    expect(formatDueDate('2026-05-13', TODAY)).toEqual({ label: '2d overdue', overdue: true })
  })

  test('30 days overdue', () => {
    expect(formatDueDate('2026-04-15', TODAY)).toEqual({ label: '30d overdue', overdue: true })
  })
})

// ---------------------------------------------------------------------------
// isOverdue
// ---------------------------------------------------------------------------

describe('isOverdue', () => {
  test('due today is not overdue', () => {
    expect(isOverdue({ due_date: '2026-05-15' }, TODAY)).toBe(false)
  })

  test('due tomorrow is not overdue', () => {
    expect(isOverdue({ due_date: '2026-05-16' }, TODAY)).toBe(false)
  })

  test('due yesterday is overdue', () => {
    expect(isOverdue({ due_date: '2026-05-14' }, TODAY)).toBe(true)
  })

  test('due a month ago is overdue', () => {
    expect(isOverdue({ due_date: '2026-04-01' }, TODAY)).toBe(true)
  })

  test('due in future is not overdue', () => {
    expect(isOverdue({ due_date: '2026-06-01' }, TODAY)).toBe(false)
  })
})
