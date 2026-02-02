import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type TaskStatus = 'inbox' | 'assigned' | 'in_progress' | 'review' | 'done'
export type TaskPriority = 'urgent' | 'high' | 'medium' | 'low'

export interface Task {
  id: string
  title: string
  description?: string
  status: TaskStatus
  priority: TaskPriority
  assignee?: string
  due_date?: string
  created_at: string
  updated_at: string
}

export interface ActivityLog {
  id: string
  task_id: string
  action: string
  details?: string
  created_at: string
}

export async function getTasks(): Promise<Task[]> {
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .order('created_at', { ascending: false })
  
  if (error) throw error
  return data || []
}

export async function updateTaskStatus(taskId: string, newStatus: TaskStatus): Promise<Task> {
  const { data, error } = await supabase
    .from('tasks')
    .update({ status: newStatus, updated_at: new Date().toISOString() })
    .eq('id', taskId)
    .select()
    .single()
  
  if (error) throw error
  return data
}

export async function createTask(task: Partial<Task>): Promise<Task> {
  const { data, error } = await supabase
    .from('tasks')
    .insert([task])
    .select()
    .single()
  
  if (error) throw error
  return data
}

export async function logActivity(taskId: string, action: string, details?: string): Promise<ActivityLog> {
  const { data, error } = await supabase
    .from('activity_log')
    .insert([{ task_id: taskId, action, details }])
    .select()
    .single()
  
  if (error) throw error
  return data
}

export async function getActivityLog(limit = 10): Promise<ActivityLog[]> {
  const { data, error } = await supabase
    .from('activity_log')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit)
  
  if (error) throw error
  return data || []
}

export function subscribeToTasks(callback: (payload: any) => void) {
  return supabase
    .channel('tasks_changes')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, callback)
    .subscribe()
}
