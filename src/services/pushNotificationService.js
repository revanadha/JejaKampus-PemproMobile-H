import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { supabase } from '../config/supabase';

export const PUSH_CHANNEL_ID = 'lost-reports';
const TOKEN_STORAGE_KEY = '@jejakampus/expo_push_token';

if (Platform.OS !== 'web') {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
  } catch (error) {
    console.warn('Gagal mengatur notification handler:', error?.message || error);
  }
}

export const isExpoGo = () => Constants?.appOwnership === 'expo';

const getProjectId = () =>
  Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;

const isPlaceholderProjectId = (projectId) =>
  !projectId || projectId === 'your-eas-project-id';

export const setupNotificationChannel = async () => {
  if (Platform.OS !== 'android') return;

  await Notifications.setNotificationChannelAsync(PUSH_CHANNEL_ID, {
    name: 'Laporan barang hilang',
    importance: Notifications.AndroidImportance.MAX ?? Notifications.AndroidImportance.HIGH,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility?.PUBLIC,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#EF4444',
    sound: 'default',
  });
};

export const ensureLocalNotificationPermissionAsync = async () => {
  if (Platform.OS === 'web') return false;

  await setupNotificationChannel();

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  return finalStatus === 'granted';
};

export const presentLocalNotificationAsync = async ({
  title,
  body,
  reportId = null,
  sound = true,
} = {}) => {
  if (Platform.OS === 'web') return null;

  try {
    const granted = await ensureLocalNotificationPermissionAsync();
    if (!granted) return null;

    return await Notifications.scheduleNotificationAsync({
      content: {
        title: title || 'Laporan barang hilang baru',
        body: body || '',
        data: reportId ? { reportId } : {},
        sound: sound ? 'default' : false,
      },
      trigger: Platform.OS === 'android' ? { channelId: PUSH_CHANNEL_ID } : null,
    });
  } catch (error) {
    console.warn('Gagal menampilkan notifikasi lokal:', error?.message || error);
    return null;
  }
};

export const registerForPushNotificationsAsync = async (userId) => {
  if (!userId || Platform.OS === 'web') return null;
  if (!Device.isDevice) return null;

  if (isExpoGo()) {
    await ensureLocalNotificationPermissionAsync();
    return null;
  }

  const projectId = getProjectId();
  if (isPlaceholderProjectId(projectId)) {
    console.warn('Push token dilewati: projectId EAS belum diisi. Jalankan eas init.');
    return null;
  }

  const granted = await ensureLocalNotificationPermissionAsync();
  if (!granted) return null;

  try {
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;

    const { error } = await supabase.rpc('register_push_token', {
      p_token: token,
      p_platform: Platform.OS,
      p_device_id: Device.modelName || null,
    });
    if (error) throw error;

    await AsyncStorage.setItem(TOKEN_STORAGE_KEY, token);
    return token;
  } catch (error) {
    console.warn('Gagal mendaftarkan push token:', error?.message || error);
    return null;
  }
};

export const unregisterPushTokenAsync = async () => {
  try {
    const token = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) return;

    await supabase.rpc('unregister_push_token', { p_token: token });
    await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch (error) {
    console.warn('Gagal menghapus push token:', error?.message || error);
  }
};

export const getReportIdFromNotification = (response) => {
  const data = response?.notification?.request?.content?.data;
  const reportId = data?.reportId;
  return typeof reportId === 'string' ? reportId : null;
};
