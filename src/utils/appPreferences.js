import AsyncStorage from '@react-native-async-storage/async-storage';

export const APP_PREFS_KEY = '@jejakampus/app_preferences_v1';
export const PROFILE_CACHE_PREFIX = '@jejakampus/user_profile_v1:';
export const LIFECYCLE_META_KEY = '@jejakampus/lifecycle_meta_v1';
export const DEMO_SESSION_KEY = '@jejakampus/demo_session_v1';

export const DEFAULT_APP_PREFS = {
  appearanceMode: 'light',
  language: 'Indonesia',
  securityActive: true,
  privacyActive: false,
};

export const DEFAULT_LIFECYCLE_META = {
  backgroundCount: 0,
  lastBackgroundAt: null,
  lastResumeAt: null,
  lastBackgroundDurationSec: 0,
};

export const loadAppPreferences = async () => {
  try {
    const raw = await AsyncStorage.getItem(APP_PREFS_KEY);
    if (!raw) return { ...DEFAULT_APP_PREFS };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_APP_PREFS };
    }
    return { ...DEFAULT_APP_PREFS, ...parsed };
  } catch {
    return { ...DEFAULT_APP_PREFS };
  }
};

export const saveAppPreferences = async (prefs) => {
  try {
    const payload = { ...DEFAULT_APP_PREFS, ...(prefs || {}) };
    await AsyncStorage.setItem(APP_PREFS_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
};

export const getProfileCacheKey = (userId) => `${PROFILE_CACHE_PREFIX}${userId}`;

export const loadCachedProfile = async (userId) => {
  if (!userId) return null;
  try {
    const raw = await AsyncStorage.getItem(getProfileCacheKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
};

export const saveCachedProfile = async (userId, profile) => {
  if (!userId || !profile || typeof profile !== 'object') return false;
  try {
    await AsyncStorage.setItem(getProfileCacheKey(userId), JSON.stringify(profile));
    return true;
  } catch {
    return false;
  }
};

export const clearCachedProfile = async (userId) => {
  if (!userId) return false;
  try {
    await AsyncStorage.removeItem(getProfileCacheKey(userId));
    return true;
  } catch {
    return false;
  }
};

export const loadLifecycleMeta = async () => {
  try {
    const raw = await AsyncStorage.getItem(LIFECYCLE_META_KEY);
    if (!raw) return { ...DEFAULT_LIFECYCLE_META };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_LIFECYCLE_META };
    }
    return { ...DEFAULT_LIFECYCLE_META, ...parsed };
  } catch {
    return { ...DEFAULT_LIFECYCLE_META };
  }
};

export const saveLifecycleMeta = async (meta) => {
  try {
    const payload = { ...DEFAULT_LIFECYCLE_META, ...(meta || {}) };
    await AsyncStorage.setItem(LIFECYCLE_META_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
};

export const loadDemoSession = async () => {
  try {
    const raw = await AsyncStorage.getItem(DEMO_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.user?.id) return null;
    return parsed;
  } catch {
    return null;
  }
};

export const saveDemoSession = async (session) => {
  if (!session || !session.user?.id) return false;
  try {
    await AsyncStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session));
    return true;
  } catch {
    return false;
  }
};

export const clearDemoSession = async () => {
  try {
    await AsyncStorage.removeItem(DEMO_SESSION_KEY);
    return true;
  } catch {
    return false;
  }
};
