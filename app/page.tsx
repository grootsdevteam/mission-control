'use client'

import { useEffect, useState, useCallback } from 'react'
import { DndContext, DragEndEvent, closestCenter } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { supabase, Task, TaskStatus, getTasks, updateTaskStatus, logActivity, subscribeToTasks } from '@/lib/supabase'
import { TaskCard } from '@/components/task-card'
import { Column } from '@/components/column'
import { ActivityFeed } from '@/components/activity-feed'
import { Plus, Activity, Sun, Moon } from 'lucide-react'

const COLUMNS: { id: TaskStatus; title: string }[] = [
  { id: 'inbox', title: 'Inbox' },
  { id: 'assigned', title: 'Assigned' },
  { id: 'in_progress', title: 'In Progress' },
  { id: 'review', title: 'Review' },
  { id: 'done', title: 'Done' },
]

export default function MissionControl() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [showActivity, setShowActivity] = useState(true)
  const [darkMode, setDarkMode] = useState(false)

  const fetchTasks = useCallback(async () => {
    try {
      const data = await getTasks()
      setTasks(data)
    } catch (error) {
      console.error('Error fetching tasks:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchTasks()
    
    const subscription = subscribeToTasks(() => {
      fetchTasks()
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [fetchTasks])

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    
    if (!over) return
    
    const taskId = active.id as string
    const newStatus = over.id as TaskStatus
    
    const task = tasks.find(t => t.id === taskId)
    if (!task || task.status === newStatus) return

    // Optimistic update
    setTasks(prev => prev.map(t => 
      t.id === taskId ? { ...t, status: newStatus } : t
    ))

    try {
      await updateTaskStatus(taskId, newStatus)
      await logActivity(taskId, 'status_changed', `Moved to ${newStatus}`)
    } catch (error) {
      console.error('Error updating task:', error)
      fetchTasks() // Revert on error
    }
  }

  const getTasksByStatus = (status: TaskStatus) => 
    tasks.filter(task => task.status === status)

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className={`min-h-screen ${darkMode ? 'dark bg-gray-900' : 'bg-gray-50'}`}>
      <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">🌱</span>
            </div>
            <h1 className="text-xl font-semibold text-gray-900 dark:text-white">Mission Control</h1>
          </div>
          <div className="flex items-center gap-2">
            <button className="px-3 py-2 bg-blue-600 text-white rounded-lg flex items-center gap-2 hover:bg-blue-700 transition-colors">
              <Plus size={18} />
              New Task
            </button>
            <button 
              onClick={() => setShowActivity(!showActivity)}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <Activity size={20} className="text-gray-600 dark:text-gray-300" />
            </button>
            <button 
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              {darkMode ? (
                <Sun size={20} className="text-gray-300" />
              ) : (
                <Moon size={20} className="text-gray-600" />
              )}
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="mb-6 flex items-center gap-6 text-sm">
          <div className="bg-white dark:bg-gray-800 rounded-lg px-4 py-2 shadow-sm">
            <span className="text-2xl font-bold text-gray-900 dark:text-white">{tasks.length}</span>
            <span className="text-gray-500 dark:text-gray-400 ml-2">Total Tasks</span>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg px-4 py-2 shadow-sm">
            <span className="text-2xl font-bold text-green-600">{getTasksByStatus('done').length}</span>
            <span className="text-gray-500 dark:text-gray-400 ml-2">Completed</span>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg px-4 py-2 shadow-sm">
            <span className="text-2xl font-bold text-red-600">
              {tasks.filter(t => t.priority === 'urgent').length}
            </span>
            <span className="text-gray-500 dark:text-gray-400 ml-2">Urgent</span>
          </div>
        </div>

        <div className="flex gap-4">
          <div className={`flex-1 flex gap-4 overflow-x-auto pb-4 ${showActivity ? '' : 'w-full'}`}>
            <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              {COLUMNS.map(column => (
                <Column 
                  key={column.id} 
                  id={column.id} 
                  title={column.title}
                  count={getTasksByStatus(column.id).length}
                >
                  <SortableContext 
                    items={getTasksByStatus(column.id).map(t => t.id)} 
                    strategy={verticalListSortingStrategy}
                  >
                    {getTasksByStatus(column.id).map(task => (
                      <TaskCard key={task.id} task={task} />
                    ))}
                  </SortableContext>
                </Column>
              ))}
            </DndContext>
          </div>
          
          {showActivity && <ActivityFeed />}
        </div>
      </div>
    </div>
  )
}
