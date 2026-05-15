import type { Task } from '@/lib/types'
import { isOverdue } from '@/lib/utils'
import { TaskCard } from './TaskCard'

interface Props {
  tasks: Task[]
  onTaskClick: (task: Task) => void
  variant?: 'active' | 'completed'
}

export function TaskList({ tasks, onTaskClick, variant = 'active' }: Props) {
  if (variant === 'completed') {
    return (
      <div className="flex flex-col gap-2 px-4 py-4">
        {tasks.length === 0 ? (
          <p className="pt-12 text-center text-sm text-gray-400">No completed tasks.</p>
        ) : (
          tasks.map(task => (
            <TaskCard key={task.id} task={task} onClick={() => onTaskClick(task)} />
          ))
        )}
      </div>
    )
  }

  const overdue = tasks.filter(t => isOverdue(t))
  const active = tasks.filter(t => !isOverdue(t))

  return (
    <div className="flex flex-col gap-4 px-4 py-4">
      {overdue.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-red-400">
            Overdue · {overdue.length}
          </p>
          <div className="flex flex-col gap-2">
            {overdue.map(task => (
              <TaskCard key={task.id} task={task} onClick={() => onTaskClick(task)} />
            ))}
          </div>
        </div>
      )}

      {active.length > 0 && (
        <div className="flex flex-col gap-2">
          {active.map(task => (
            <TaskCard key={task.id} task={task} onClick={() => onTaskClick(task)} />
          ))}
        </div>
      )}

      {active.length === 0 && overdue.length === 0 && (
        <p className="pt-12 text-center text-sm text-gray-400">No active tasks.</p>
      )}
    </div>
  )
}
