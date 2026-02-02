'use client'

import { useDroppable } from '@dnd-kit/core'
import { TaskStatus } from '@/lib/supabase'

interface ColumnProps {
  id: TaskStatus
  title: string
  count: number
  children: React.ReactNode
}

export function Column({ id, title, count, children }: ColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id })

  return (
    <div 
      ref={setNodeRef}
      className={`flex-shrink-0 w-72 bg-gray-100 dark:bg-gray-800/50 rounded-xl p-3
        ${isOver ? 'ring-2 ring-blue-500 ring-opacity-50' : ''}`}
    >
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-gray-700 dark:text-gray-200">{title}</h3>
        <span className="bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs font-medium px-2 py-1 rounded-full">
          {count}
        </span>
      </div>
      <div className="space-y-2 min-h-[200px]">
        {children}
      </div>
    </div>
  )
}
