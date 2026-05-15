import type { Task } from './types'

function getToday(override?: Date): Date {
  const d = override ?? new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

export function formatDueDate(
  dateStr: string,
  today?: Date
): { label: string; overdue: boolean } {
  const todayDate = getToday(today)
  const due = new Date(dateStr + 'T00:00:00')
  const diffDays = Math.round((due.getTime() - todayDate.getTime()) / 86_400_000)

  if (diffDays === 0) return { label: 'Today', overdue: false }
  if (diffDays === 1) return { label: 'Tomorrow', overdue: false }
  if (diffDays > 1) return { label: due.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), overdue: false }
  if (diffDays === -1) return { label: 'Yesterday', overdue: true }
  return { label: `${Math.abs(diffDays)}d overdue`, overdue: true }
}

export function isOverdue(task: Pick<Task, 'due_date'>, today?: Date): boolean {
  const todayDate = getToday(today)
  return new Date(task.due_date + 'T00:00:00') < todayDate
}
