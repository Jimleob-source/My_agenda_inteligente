import { requireSupabaseClient } from '@/lib/supabase'
import type { Database } from '@/lib/supabase/types'

export type NotificationItem = Database['public']['Tables']['notifications']['Row']
export type NotificationInsert = Database['public']['Tables']['notifications']['Insert']

export async function getUserNotifications(userId: string): Promise<NotificationItem[]> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('scheduled_at', { ascending: false })

  if (error) throw new Error(error.message)
  return data || []
}

export async function markNotificationAsRead(id: string): Promise<void> {
  const supabase = requireSupabaseClient()
  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw new Error(error.message)
}

export async function markAllNotificationsAsRead(userId: string): Promise<void> {
  const supabase = requireSupabaseClient()
  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('user_id', userId)
    .is('read_at', null)

  if (error) throw new Error(error.message)
}

export async function deleteNotification(id: string): Promise<void> {
  const supabase = requireSupabaseClient()
  const { error } = await supabase.from('notifications').delete().eq('id', id)
  if (error) throw new Error(error.message)
}
