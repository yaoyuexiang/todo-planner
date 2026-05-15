import type { Task } from '@/lib/types'
import { formatDueDate } from '@/lib/utils'

interface Props {
  task: Task
  onClick: () => void
}

export function TaskCard({ task, onClick }: Props) {
  const { label, overdue } = formatDueDate(task.due_date)
  const subtasks = task.subtasks ?? []
  const doneCount = subtasks.filter(s => s.status === 'done').length

  return (
    <button
      onClick={onClick}
      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-left shadow-sm transition-shadow hover:shadow-md active:scale-[0.99]"
    >
      <p className="text-sm font-medium text-gray-900 leading-snug">{task.title}</p>
      <div className="mt-1.5 flex items-center gap-3">
        <span className={`text-xs font-medium ${overdue ? 'text-red-500' : 'text-gray-400'}`}>
          {label}
        </span>
        {subtasks.length > 0 && (
          <span className="text-xs text-gray-400">
            {doneCount}/{subtasks.length} done
          </span>
        )}
      </div>
    </button>
  )
}
