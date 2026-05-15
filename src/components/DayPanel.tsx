'use client'

import type { Task } from '@/lib/types'
import { taskActiveOnDay } from '@/lib/calendar'
import { TaskCard } from './TaskCard'

interface Props {
  date: Date
  tasks: Task[]
  onClose: () => void
  onTaskClick: (task: Task) => void
}

function toDateStr(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function DayPanel({ date, tasks, onClose, onTaskClick }: Props) {
  const dateStr = toDateStr(date)

  const dayTasks = tasks
    .filter(t => taskActiveOnDay(t, date))
    .sort((a, b) => {
      // Due on this exact day first, then spanning tasks
      const aIsDeadline = a.due_date === dateStr ? 0 : 1
      const bIsDeadline = b.due_date === dateStr ? 0 : 1
      return aIsDeadline - bIsDeadline
    })

  const label = date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })

  return (
    <div className="fixed inset-0 z-40 flex flex-col justify-end">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />

      {/* Panel */}
      <div className="relative flex max-h-[70vh] flex-col rounded-t-2xl bg-white">
        {/* Drag handle */}
        <div className="flex shrink-0 justify-center pb-2 pt-3">
          <div className="h-1 w-10 rounded-full bg-gray-300" />
        </div>

        {/* Header */}
        <div className="shrink-0 border-b border-gray-100 px-4 pb-3">
          <h2 className="text-base font-semibold text-gray-900">{label}</h2>
        </div>

        {/* Task list */}
        <div className="overflow-y-auto px-4 py-3">
          {dayTasks.length === 0 ? (
            <p className="pt-6 text-center text-sm text-gray-400">No active tasks for this day.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {dayTasks.map(task => (
                <TaskCard key={task.id} task={task} onClick={() => onTaskClick(task)} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
