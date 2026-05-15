export type TaskStatus = 'active' | 'done' | 'expired'
export type SubtaskStatus = 'todo' | 'done'

export interface Task {
  id: string
  title: string
  notes: string | null
  status: TaskStatus
  start_date: string | null
  due_date: string
  created_at: string
  updated_at: string
  sort_order: number
  subtasks?: Subtask[]
}

export interface Subtask {
  id: string
  task_id: string
  title: string
  status: SubtaskStatus
  sort_order: number
  created_at: string
}
