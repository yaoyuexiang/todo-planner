'use client'

import { useState } from 'react'
import type { Task } from '@/lib/types'
import { getCalendarWeeks, getWeekBars, sameDay } from '@/lib/calendar'
import { isOverdue } from '@/lib/utils'

const DAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const MONTH_LABELS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
const MAX_LANES = 3
const BAR_H = 18      // px — visible bar height
const BAR_GAP = 4     // px — gap between lanes
const LANE_STRIDE = BAR_H + BAR_GAP  // 22px per lane

interface Props {
  tasks: Task[]
  onDayClick: (date: Date) => void
}

export function CalendarView({ tasks, onDayClick }: Props) {
  const today = new Date()
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth())

  function prevMonth() {
    if (month === 0) { setYear(y => y - 1); setMonth(11) }
    else setMonth(m => m - 1)
  }

  function nextMonth() {
    if (month === 11) { setYear(y => y + 1); setMonth(0) }
    else setMonth(m => m + 1)
  }

  const weeks = getCalendarWeeks(year, month)

  return (
    <div className="flex flex-col">
      {/* Month navigation */}
      <div className="flex items-center justify-between px-4 py-3">
        <button
          onClick={prevMonth}
          className="flex h-8 w-8 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100"
          aria-label="Previous month"
        >
          ‹
        </button>
        <span className="text-sm font-semibold text-gray-800">
          {MONTH_LABELS[month]} {year}
        </span>
        <button
          onClick={nextMonth}
          className="flex h-8 w-8 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100"
          aria-label="Next month"
        >
          ›
        </button>
      </div>

      {/* Day-of-week headers */}
      <div className="grid grid-cols-7 border-b border-gray-100 bg-gray-50">
        {DAY_LABELS.map(d => (
          <div key={d} className="py-1 text-center text-xs font-medium text-gray-400">
            {d}
          </div>
        ))}
      </div>

      {/* Week rows */}
      {weeks.map((weekDays, wi) => {
        const bars = getWeekBars(tasks, weekDays)
        const visibleBars = bars.filter(b => b.lane < MAX_LANES)
        const overflowBars = bars.filter(b => b.lane >= MAX_LANES)

        // How many hidden tasks each column has
        const overflowByCol = Array<number>(7).fill(0)
        overflowBars.forEach(b => {
          for (let c = b.startCol; c <= b.endCol; c++) overflowByCol[c]++
        })

        const numLanes = visibleBars.length > 0
          ? Math.min(MAX_LANES, Math.max(...visibleBars.map(b => b.lane)) + 1)
          : 0
        const barsHeight = numLanes * LANE_STRIDE + (numLanes > 0 ? 4 : 0)

        return (
          <div key={wi} className="border-b border-gray-100">
            {/* Task bars layer */}
            <div className="relative" style={{ height: barsHeight }}>
              {visibleBars.map(bar => {
                const overdue = isOverdue({ due_date: bar.task.due_date })
                const bg = overdue ? 'bg-red-400' : 'bg-blue-500'
                const radius = bar.isStart && bar.isEnd ? '4px'
                  : bar.isStart ? '4px 0 0 4px'
                  : bar.isEnd ? '0 4px 4px 0'
                  : '0'

                return (
                  <button
                    key={`${bar.task.id}-${wi}`}
                    onClick={() => onDayClick(weekDays[bar.startCol])}
                    title={bar.task.title}
                    className={`absolute flex items-center overflow-hidden px-1 text-left text-xs text-white ${bg}`}
                    style={{
                      top: bar.lane * LANE_STRIDE + 2,
                      height: BAR_H,
                      left: `${(bar.startCol / 7) * 100}%`,
                      width: `${((bar.endCol - bar.startCol + 1) / 7) * 100}%`,
                      borderRadius: radius,
                    }}
                  >
                    {bar.isStart && (
                      <span className="truncate leading-none">{bar.task.title}</span>
                    )}
                  </button>
                )
              })}
            </div>

            {/* Day number cells */}
            <div className="grid grid-cols-7">
              {weekDays.map((day, col) => {
                const isToday = sameDay(day, today)
                const isCurrentMonth = day.getMonth() === month
                const overflow = overflowByCol[col]

                return (
                  <button
                    key={col}
                    onClick={() => onDayClick(day)}
                    className="flex flex-col items-center gap-0.5 pb-1.5 pt-1 hover:bg-gray-50 active:bg-gray-100"
                  >
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-sm leading-none
                        ${isToday
                          ? 'bg-blue-600 font-bold text-white'
                          : isCurrentMonth
                          ? 'text-gray-900'
                          : 'text-gray-300'
                        }`}
                    >
                      {day.getDate()}
                    </span>
                    {overflow > 0 && (
                      <span className="text-[10px] leading-none text-gray-400">+{overflow}</span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}
