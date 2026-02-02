'use client'

import { useEffect, useState } from 'react'
import { ActivityLog, getActivityLog, supabase } from '@/lib/supabase'
import { Activity, ArrowRight, CheckCircle, Plus } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

export function ActivityFeed() {
  const [activities, setActivities] = useState<ActivityLog[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchActivities = async () => {
      try {
        const data = await getActivityLog(20)
        setActivities(data)
      } catch (error) {
        console.error('Error fetching activities:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchActivities()

    const subscription = supabase
      .channel('activity_changes')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'activity_log' }, () => {
        fetchActivities()
      })
      .subscribe()

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  const getActivityIcon = (action: string) => {
    if (action.includes('status_changed')) return <ArrowRight size={14} />
    if (action.includes('completed')) return <CheckCircle size={14} />
    if (action.includes('created')) return <Plus size={14} />
    return <Activity size={14} />
  }

  if (loading) {
    return (
      <div className="w-80 bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
          {[1, 2, 3].map(i => (
            <div key={i} className="space-y-2">
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
              <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="w-80 bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700 h-fit">
      <div className="flex items-center gap-2 mb-4">
        <Activity size={18} className="text-gray-600 dark:text-gray-300" />
        <h3 className="font-semibold text-gray-700 dark:text-gray-200">Activity Feed</h3>
      </div>
      
      {activities.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-8">
          No activity yet
        </p>
      ) : (
        <div className="space-y-3 max-h-[500px] overflow-y-auto">
          {activities.map(activity => (
            <div 
              key={activity.id} 
              className="flex items-start gap-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
            >
              <div className="mt-0.5 p-1.5 bg-blue-100 dark:bg-blue-900 rounded-full text-blue-600 dark:text-blue-300">
                {getActivityIcon(activity.action)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-900 dark:text-white">
                  {activity.action.replace(/_/g, ' ')}
                </p>
                {activity.details && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    {activity.details}
                  </p>
                )}
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                  {formatDistanceToNow(new Date(activity.created_at), { addSuffix: true })}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
