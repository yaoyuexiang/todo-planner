'use client'

import { useState } from 'react'
import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd'
import type { Task, Subtask } from '@/lib/types'

interface Props {
  task: Task
  onClose: () => void
  onUpdate: () => void
}

async function patchTask(id: string, updates: Record<string, unknown>) {
  await fetch(`/api/tasks/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  })
}

async function patchSubtask(id: string, updates: Record<string, unknown>) {
  await fetch(`/api/subtasks/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  })
}

export function TaskDetail({ task, onClose, onUpdate }: Props) {
  const [title, setTitle] = useState(task.title)
  const [notes, setNotes] = useState(task.notes ?? '')
  const [startDate, setStartDate] = useState(task.start_date ?? '')
  const [dueDate, setDueDate] = useState(task.due_date)
  const [subtasks, setSubtasks] = useState<Subtask[]>(
    [...(task.subtasks ?? [])].sort((a, b) => a.sort_order - b.sort_order)
  )
  const [newSubtask, setNewSubtask] = useState('')
  const [aiSuggestions, setAiSuggestions] = useState<string[] | null>(null)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)

  async function saveTitle() {
    if (title.trim() === task.title) return
    await patchTask(task.id, { title: title.trim() })
    onUpdate()
  }

  async function saveNotes() {
    if (notes === (task.notes ?? '')) return
    await patchTask(task.id, { notes: notes || null })
    onUpdate()
  }

  async function saveStartDate(value: string) {
    setStartDate(value)
    await patchTask(task.id, { start_date: value || null })
    onUpdate()
  }

  async function saveDueDate(value: string) {
    setDueDate(value)
    await patchTask(task.id, { due_date: value })
    onUpdate()
  }

  async function toggleSubtask(subtask: Subtask) {
    const status = subtask.status === 'done' ? 'todo' : 'done'
    setSubtasks(prev => prev.map(s => s.id === subtask.id ? { ...s, status } : s))
    await patchSubtask(subtask.id, { status })
    onUpdate()
  }

  async function addSubtask() {
    if (!newSubtask.trim()) return
    const res = await fetch('/api/subtasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task_id: task.id, title: newSubtask.trim(), sort_order: subtasks.length }),
    })
    const created: Subtask = await res.json()
    setSubtasks(prev => [...prev, created])
    setNewSubtask('')
    onUpdate()
  }

  async function deleteSubtask(id: string) {
    setSubtasks(prev => prev.filter(s => s.id !== id))
    await fetch(`/api/subtasks/${id}`, { method: 'DELETE' })
    onUpdate()
  }

  async function onDragEnd(result: DropResult) {
    if (!result.destination || result.destination.index === result.source.index) return
    const reordered = Array.from(subtasks)
    const [moved] = reordered.splice(result.source.index, 1)
    reordered.splice(result.destination.index, 0, moved)
    const withOrder = reordered.map((s, i) => ({ ...s, sort_order: i }))
    setSubtasks(withOrder)
    await Promise.all(withOrder.map(s => patchSubtask(s.id, { sort_order: s.sort_order })))
    onUpdate()
  }

  async function runAiBreakdown() {
    setAiLoading(true)
    setAiError(null)
    setAiSuggestions(null)
    try {
      const res = await fetch('/api/ai/breakdown', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, notes }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'AI request failed')
      setAiSuggestions(data.subtasks.length > 0 ? data.subtasks : null)
      if (data.subtasks.length === 0) setAiError('AI thinks this task is already atomic — no breakdown needed.')
    } catch (e) {
      setAiError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setAiLoading(false)
    }
  }

  async function acceptAiSuggestions() {
    if (!aiSuggestions) return
    const startOrder = subtasks.length
    const created = await Promise.all(
      aiSuggestions.map((title, i) =>
        fetch('/api/subtasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ task_id: task.id, title, sort_order: startOrder + i }),
        }).then(r => r.json())
      )
    )
    setSubtasks(prev => [...prev, ...created])
    setAiSuggestions(null)
    onUpdate()
  }

  async function markDone() {
    await patchTask(task.id, { status: 'done' })
    onUpdate()
    onClose()
  }

  async function deleteTask() {
    await fetch(`/api/tasks/${task.id}`, { method: 'DELETE' })
    onUpdate()
    onClose()
  }

  const doneCount = subtasks.filter(s => s.status === 'done').length
  const allDone = subtasks.length > 0 && doneCount === subtasks.length

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />

      {/* Panel */}
      <div className="relative flex max-h-[90vh] flex-col rounded-t-2xl bg-white">
        {/* Drag handle */}
        <div className="flex shrink-0 justify-center pb-2 pt-3">
          <div className="h-1 w-10 rounded-full bg-gray-300" />
        </div>

        <div className="overflow-y-auto px-4 pb-10">
          {/* Title */}
          <input
            value={title}
            onChange={e => setTitle(e.target.value)}
            onBlur={saveTitle}
            className="mb-4 w-full border-b border-transparent pb-1 text-xl font-semibold text-gray-900 outline-none focus:border-gray-200"
          />

          {/* Dates */}
          <div className="mb-4 grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-500">Start date</label>
              <input
                type="date"
                value={startDate}
                onChange={e => saveStartDate(e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-500">Due date</label>
              <input
                type="date"
                value={dueDate}
                onChange={e => saveDueDate(e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Notes */}
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            onBlur={saveNotes}
            placeholder="Add notes…"
            rows={3}
            className="mb-4 w-full resize-none rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700 outline-none focus:border-blue-500 placeholder:text-gray-400"
          />

          {/* Subtasks */}
          <div className="mb-4">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-medium text-gray-700">Subtasks</h3>
              {subtasks.length > 0 && (
                <span className="text-xs text-gray-400">{doneCount}/{subtasks.length} done</span>
              )}
            </div>

            {allDone && (
              <div className="mb-3 flex items-center justify-between rounded-lg border border-green-200 bg-green-50 px-3 py-2">
                <span className="text-sm text-green-700">All subtasks done!</span>
                <button onClick={markDone} className="text-sm font-medium text-green-700 underline">
                  Mark task done
                </button>
              </div>
            )}

            <DragDropContext onDragEnd={onDragEnd}>
              <Droppable droppableId="subtasks">
                {provided => (
                  <div ref={provided.innerRef} {...provided.droppableProps} className="flex flex-col gap-1">
                    {subtasks.map((subtask, index) => (
                      <Draggable key={subtask.id} draggableId={subtask.id} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${
                              snapshot.isDragging ? 'bg-blue-50 shadow-sm' : 'hover:bg-gray-50'
                            }`}
                          >
                            <span
                              {...provided.dragHandleProps}
                              className="cursor-grab text-base text-gray-300 select-none"
                            >
                              ⠿
                            </span>
                            <input
                              type="checkbox"
                              checked={subtask.status === 'done'}
                              onChange={() => toggleSubtask(subtask)}
                              className="h-4 w-4 accent-blue-600"
                            />
                            <span
                              className={`flex-1 text-sm ${
                                subtask.status === 'done' ? 'text-gray-400 line-through' : 'text-gray-700'
                              }`}
                            >
                              {subtask.title}
                            </span>
                            <button
                              onClick={() => deleteSubtask(subtask.id)}
                              className="text-lg leading-none text-gray-300 hover:text-red-400"
                            >
                              ×
                            </button>
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </DragDropContext>

            {/* Add subtask input */}
            <div className="mt-2 flex gap-2">
              <input
                value={newSubtask}
                onChange={e => setNewSubtask(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addSubtask()}
                placeholder="Add a subtask…"
                className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-blue-500 placeholder:text-gray-400"
              />
              <button
                onClick={addSubtask}
                className="rounded-lg bg-gray-100 px-3 text-sm text-gray-600 hover:bg-gray-200"
              >
                Add
              </button>
            </div>
          </div>

          {/* AI breakdown */}
          <div className="mb-4">
            <button
              onClick={runAiBreakdown}
              disabled={aiLoading}
              className="w-full rounded-lg border border-dashed border-blue-300 py-2.5 text-sm font-medium text-blue-500 hover:border-blue-400 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {aiLoading ? 'Thinking…' : '✦ Break down with AI'}
            </button>

            {aiError && (
              <p className="mt-2 text-center text-xs text-gray-400">{aiError}</p>
            )}

            {aiSuggestions && (
              <div className="mt-3 rounded-lg border border-blue-100 bg-blue-50 p-3">
                <p className="mb-2 text-xs font-medium text-blue-600">Suggested subtasks — remove any you don't want:</p>
                <div className="flex flex-col gap-1">
                  {aiSuggestions.map((s, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <span className="mt-0.5 text-xs text-blue-400">›</span>
                      <span className="flex-1 text-sm text-gray-700">{s}</span>
                      <button
                        onClick={() => setAiSuggestions(prev => prev!.filter((_, j) => j !== i))}
                        className="text-base leading-none text-gray-300 hover:text-red-400"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={acceptAiSuggestions}
                    className="flex-1 rounded-lg bg-blue-600 py-2 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    Add {aiSuggestions.length} subtask{aiSuggestions.length !== 1 ? 's' : ''}
                  </button>
                  <button
                    onClick={() => setAiSuggestions(null)}
                    className="rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-500 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={markDone}
              className="flex-1 rounded-lg bg-blue-600 py-2.5 text-sm font-medium text-white hover:bg-blue-700 active:bg-blue-800"
            >
              Mark done
            </button>
            <button
              onClick={deleteTask}
              className="rounded-lg border border-red-200 px-4 py-2.5 text-sm font-medium text-red-500 hover:bg-red-50"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
