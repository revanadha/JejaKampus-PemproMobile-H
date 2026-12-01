import { supabase } from '../config/supabase';

const TABLE = 'notifications';

export const getNotifications = async (userId, { limit = 50 } = {}) => {
  if (!userId) return { data: [], error: null };

  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);

  return { data: data || [], error };
};

export const getUnreadCount = async (userId) => {
  if (!userId) return { count: 0, error: null };

  const { count, error } = await supabase
    .from(TABLE)
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_read', false);

  return { count: count || 0, error };
};

export const markNotificationRead = async (notificationId, userId) => {
  if (!notificationId || !userId) return { error: null };

  const { error } = await supabase
    .from(TABLE)
    .update({ is_read: true })
    .eq('id', notificationId)
    .eq('user_id', userId);

  return { error };
};

export const markAllNotificationsRead = async (userId) => {
  if (!userId) return { error: null };

  const { error } = await supabase
    .from(TABLE)
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false);

  return { error };
};

export const subscribeToNotifications = (userId, onChange) => {
  if (!userId) return null;

  return supabase
    .channel(`notifications:${userId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: TABLE,
        filter: `user_id=eq.${userId}`,
      },
      onChange
    )
    .subscribe();
};

export const subscribeToNewLostReports = (onInsert) =>
  supabase
    .channel('reports:lost-broadcast')
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'reports',
        filter: 'type=eq.lost',
      },
      onInsert
    )
    .subscribe();

export const unsubscribeFromNotifications = (channel) => {
  if (channel) supabase.removeChannel(channel);
};
