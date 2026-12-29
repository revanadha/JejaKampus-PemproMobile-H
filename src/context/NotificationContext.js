import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform } from 'react-native';
import { useAuth } from './AuthContext';
import * as Notifications from 'expo-notifications';
import { navigateToReport } from '../navigation/navigationRef';
import {
  ensureLocalNotificationPermissionAsync,
  getReportIdFromNotification,
  presentLocalNotificationAsync,
  registerForPushNotificationsAsync,
} from '../services/pushNotificationService';
import {
  getNotifications,
  getUnreadCount,
  markAllNotificationsRead,
  markNotificationRead,
  subscribeToNewLostReports,
  subscribeToNotifications,
  unsubscribeFromNotifications,
} from '../services/notificationService';
import { loadNotificationPrefs } from '../utils/notificationPrefs';

const NotificationContext = createContext({});

export const useNotifications = () => useContext(NotificationContext);

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const isRealUserId = (userId) => typeof userId === 'string' && UUID_PATTERN.test(userId);

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id;
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const channelRef = useRef(null);
  const reportChannelRef = useRef(null);
  const handledResponseRef = useRef(null);
  const hasRemotePushTokenRef = useRef(false);
  const shownLocalKeysRef = useRef(new Set());

  const showLocalBannerIfAllowed = useCallback(async ({ key, title, body, reportId }) => {
    if (hasRemotePushTokenRef.current) return;
    if (key && shownLocalKeysRef.current.has(key)) return;

    const prefs = await loadNotificationPrefs();
    if (!prefs.pushAll || !prefs.newLostReport) return;

    if (key) {
      if (shownLocalKeysRef.current.size >= 100) {
        shownLocalKeysRef.current.clear();
      }
      shownLocalKeysRef.current.add(key);
    }

    await presentLocalNotificationAsync({
      title,
      body,
      reportId,
      sound: prefs.soundAlert,
    });
  }, []);

  const refresh = useCallback(async () => {
    if (!isRealUserId(userId)) {
      setNotifications([]);
      setUnreadCount(0);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);

    const [
      { data, error: listError },
      { count, error: countError },
    ] = await Promise.all([
      getNotifications(userId),
      getUnreadCount(userId),
    ]);

    if (listError || countError) {
      setError((listError || countError)?.message || 'Gagal memuat notifikasi.');
    } else {
      setError(null);
      setNotifications(data);
      setUnreadCount(count);
    }

    setLoading(false);
  }, [userId]);

  useEffect(() => {
    refresh();

    if (!isRealUserId(userId)) return undefined;

    channelRef.current = subscribeToNotifications(userId, (payload) => {
      refresh();

      if (payload?.eventType === 'INSERT' && payload?.new) {
        const row = payload.new;
        const reportId = row.report_id || row.data?.reportId || null;
        const key = reportId ? `report:${reportId}` : `notif:${row.id}`;
        showLocalBannerIfAllowed({
          key,
          title: row.title || 'Laporan barang hilang baru',
          body: row.body || '',
          reportId,
        });
      }
    });

    return () => {
      unsubscribeFromNotifications(channelRef.current);
      channelRef.current = null;
    };
  }, [userId, refresh, showLocalBannerIfAllowed]);

  useEffect(() => {
    if (!userId) return undefined;

    reportChannelRef.current = subscribeToNewLostReports((payload) => {
      const record = payload?.new;
      if (!record || record.type !== 'lost' || (userId && record.author_id === userId)) {
        return;
      }

      const body = `${record.title || 'Barang'} dilaporkan hilang di ${
        record.location_name || 'area kampus'
      }. Buka laporan untuk melihat detail dan ciri barangnya.`;

      showLocalBannerIfAllowed({
        key: `report:${record.id}`,
        title: 'Laporan barang hilang baru',
        body,
        reportId: record.id,
      });
    });

    return () => {
      unsubscribeFromNotifications(reportChannelRef.current);
      reportChannelRef.current = null;
    };
  }, [userId, showLocalBannerIfAllowed]);

  useEffect(() => {
    if (!userId || Platform.OS === 'web') {
      hasRemotePushTokenRef.current = false;
      return undefined;
    }

    let active = true;

    const handleResponse = (response) => {
      const identifier = response?.notification?.request?.identifier;
      if (!identifier || handledResponseRef.current === identifier) return;
      handledResponseRef.current = identifier;

      const reportId = getReportIdFromNotification(response);
      if (reportId) navigateToReport(reportId);

      Notifications.clearLastNotificationResponseAsync?.();
    };

    if (isRealUserId(userId)) {
      registerForPushNotificationsAsync(userId)
        .then((token) => {
          if (active) hasRemotePushTokenRef.current = Boolean(token);
        })
        .catch(() => {});
    } else {
      hasRemotePushTokenRef.current = false;
      ensureLocalNotificationPermissionAsync().catch(() => {});
    }

    let receivedSubscription = null;
    let responseSubscription = null;

    try {
      receivedSubscription = Notifications.addNotificationReceivedListener(() => {
        if (active) refresh();
      });
    } catch (error) {
      console.warn('Gagal memasang listener notifikasi masuk:', error?.message || error);
    }

    try {
      responseSubscription =
        Notifications.addNotificationResponseReceivedListener(handleResponse);
    } catch (error) {
      console.warn('Gagal memasang listener respons notifikasi:', error?.message || error);
    }

    try {
      Notifications.getLastNotificationResponseAsync?.()
        .then((response) => {
          if (active && response) handleResponse(response);
        })
        .catch(() => {});
    } catch (error) {
      console.warn('Gagal membaca respons notifikasi terakhir:', error?.message || error);
    }

    return () => {
      active = false;
      hasRemotePushTokenRef.current = false;
      receivedSubscription?.remove?.();
      responseSubscription?.remove?.();
    };
  }, [userId, refresh]);

  const markRead = useCallback(
    async (notificationId) => {
      const target = notifications.find((item) => item.id === notificationId);
      if (!isRealUserId(userId) || !target || target.is_read) return;

      setNotifications((prev) =>
        prev.map((item) =>
          item.id === notificationId ? { ...item, is_read: true } : item
        )
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));

      const { error: markError } = await markNotificationRead(notificationId, userId);
      if (markError) refresh();
    },
    [notifications, userId, refresh]
  );

  const markAllRead = useCallback(async () => {
    if (!isRealUserId(userId)) return;

    setNotifications((prev) => prev.map((item) => ({ ...item, is_read: true })));
    setUnreadCount(0);

    const { error: markError } = await markAllNotificationsRead(userId);
    if (markError) refresh();
  }, [userId, refresh]);

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      loading,
      error,
      refresh,
      markRead,
      markAllRead,
    }),
    [notifications, unreadCount, loading, error, refresh, markRead, markAllRead]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}
