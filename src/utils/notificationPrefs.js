import AsyncStorage from '@react-native-async-storage/async-storage';

export const NOTIFICATION_PREFS_KEY = '@jejakampus/notification_prefs_v1';

export const DEFAULT_NOTIFICATION_PREFS = {
  pushAll: true,
  newLostReport: true,
  matchFound: true,
  claimRequest: true,
  statusUpdate: true,
  newMessage: true,
  emailDigest: true,
  systemInfo: false,
  soundAlert: true,
  vibrate: true,
  quietHours: false,
  rewardUpdates: false,
};

export const loadNotificationPrefs = async () => {
  try {
    const raw = await AsyncStorage.getItem(NOTIFICATION_PREFS_KEY);
    if (!raw) return { ...DEFAULT_NOTIFICATION_PREFS };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_NOTIFICATION_PREFS };
    }
    return { ...DEFAULT_NOTIFICATION_PREFS, ...parsed };
  } catch {
    return { ...DEFAULT_NOTIFICATION_PREFS };
  }
};

export const saveNotificationPrefs = async (prefs) => {
  try {
    await AsyncStorage.setItem(NOTIFICATION_PREFS_KEY, JSON.stringify(prefs));
    return true;
  } catch {
    return false;
  }
};
