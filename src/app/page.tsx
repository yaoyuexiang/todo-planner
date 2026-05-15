'use client'

import { useCallback, useEffect, useState } from 'react'
import type { Task } from '@/lib/types'
import { CaptureBar } from '@/components/CaptureBar'
import { TaskList } from '@/components/TaskList'
import { TaskDetail } from '@/components/TaskDetail'
import { CalendarView } from '@/components/CalendarView'
import { DayPanel } from '@/components/DayPanel'

type Tab = 'active' | 'completed'
type View = 'list' | 'calendar'

function CalendarIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  )
}

function ListIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="8" y1="6" x2="21" y2="6" />
      <line x1="8" y1="12" x2="21" y2="12" />
      <line x1="8" y1="18" x2="21" y2="18" />
      <circle cx="3" cy="6" r="0.5" fill="currentColor" />
      <circle cx="3" cy="12" r="0.5" fill="currentColor" />
      <circle cx="3" cy="18" r="0.5" fill="currentColor" />
    </svg>
  )
}

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [tab, setTab] = useState<Tab>('active')
  const [view, setView] = useState<View>('list')
  const [loading, setLoading] = useState(true)
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [selectedDay, setSelectedDay] = useState<Date | null>(null)

  const fetchTasks = useCallback(async () => {
    const res = await fetch('/api/tasks')
    const data = await res.json()
    setTasks(data)
    setLoading(false)
  }, [])

  useEffect(() => { fetchTasks() }, [fetchTasks])

  function toggleView() {
    setView(v => v === 'list' ? 'calendar' : 'list')
    setSelectedDay(null)
  }

  const activeTasks = tasks.filter(t => t.status === 'active')
  const completedTasks = tasks.filter(t => t.status === 'done')
  const visibleTasks = tab === 'active' ? activeTasks : completedTasks

  return (
    <main className="flex flex-1 flex-col overflow-hidden">
      {/* Persistent header with view toggle */}
      <header className="flex shrink-0 items-center justify-between border-b border-gray-100 bg-white px-4 py-2">
        <span className="text-sm font-semibold text-gray-700">Todo</span>
        <button
          onClick={toggleView}
          className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 active:bg-gray-200"
          aria-label={view === 'list' ? 'Switch to calendar view' : 'Switch to list view'}
        >
          {view === 'list' ? <CalendarIcon /> : <ListIcon />}
        </button>
      </header>

      {view === 'list' ? (
        <>
          <CaptureBar onCreated={fetchTasks} />

          {/* Tab bar */}
          <div className="flex border-b border-gray-200 bg-white">
            {(['active', 'completed'] as Tab[]).map(t => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`flex-1 py-2.5 text-sm font-medium capitalize transition-colors ${
                  tab === t
                    ? 'border-b-2 border-blue-600 text-blue-600'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {t === 'active'
                  ? `Active${activeTasks.length ? ` (${activeTasks.length})` : ''}`
                  : 'Completed'}
              </button>
            ))}
          </div>

          {/* Task list */}
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <p className="pt-12 text-center text-sm text-gray-400">Loading…</p>
            ) : (
              <TaskList tasks={visibleTasks} onTaskClick={setSelectedTask} variant={tab} />
            )}
          </div>
        </>
      ) : (
        <div className="flex-1 overflow-y-auto">
          <CalendarView tasks={activeTasks} onDayClick={setSelectedDay} />
        </div>
      )}

      {/* Day panel — z-40, below TaskDetail */}
      {selectedDay && (
        <DayPanel
          date={selectedDay}
          tasks={activeTasks}
          onClose={() => setSelectedDay(null)}
          onTaskClick={setSelectedTask}
        />
      )}

      {/* Task detail — z-50, on top of everything */}
      {selectedTask && (
        <TaskDetail
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          onUpdate={fetchTasks}
        />
      )}
    </main>
  )
}
