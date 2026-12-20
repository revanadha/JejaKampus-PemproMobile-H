import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, useColorScheme } from 'react-native';
import { DARK_COLORS, LIGHT_COLORS } from '../constants/theme';
import {
  DEFAULT_APP_PREFS,
  DEFAULT_LIFECYCLE_META,
  loadAppPreferences,
  loadLifecycleMeta,
  saveAppPreferences,
  saveLifecycleMeta,
} from '../utils/appPreferences';

const BANNER_AUTO_HIDE_MS = 5000;

const AppStateContext = createContext({
  preferences: DEFAULT_APP_PREFS,
  prefsLoaded: false,
  setPreference: () => {},
  updatePreferences: () => {},
  isDarkMode: false,
  resolvedThemeMode: 'light',
  colors: LIGHT_COLORS,
  appState: 'active',
  lifecycleMeta: DEFAULT_LIFECYCLE_META,
  resumeEventId: 0,
  showResumeBanner: false,
  dismissResumeBanner: () => {},
  reportsVersion: 0,
  notifyReportsChanged: () => {},
});

export const useAppState = () => useContext(AppStateContext);

export function AppStateProvider({ children }) {
  const systemColorScheme = useColorScheme();
  const [preferences, setPreferences] = useState(DEFAULT_APP_PREFS);
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const [appState, setAppState] = useState(AppState.currentState || 'active');
  const [lifecycleMeta, setLifecycleMeta] = useState(DEFAULT_LIFECYCLE_META);
  const [resumeEventId, setResumeEventId] = useState(0);
  const [showResumeBanner, setShowResumeBanner] = useState(false);
  const [reportsVersion, setReportsVersion] = useState(0);

  const notifyReportsChanged = useCallback(() => {
    setReportsVersion((prev) => prev + 1);
  }, []);

  const preferencesRef = useRef(DEFAULT_APP_PREFS);
  const lifecycleMetaRef = useRef(DEFAULT_LIFECYCLE_META);
  const currentAppStateRef = useRef(AppState.currentState || 'active');
  const backgroundTimestampRef = useRef(null);
  const wentToBackgroundRef = useRef(false);
  const bannerTimerRef = useRef(null);
  const hasHydratedRef = useRef(false);
  const pendingMutationsRef = useRef({});

  useEffect(() => {
    let active = true;

    Promise.all([loadAppPreferences(), loadLifecycleMeta()]).then(([loadedPrefs, loadedMeta]) => {
      if (!active) return;
      const mergedPrefs = { ...loadedPrefs, ...pendingMutationsRef.current };
      pendingMutationsRef.current = {};
      hasHydratedRef.current = true;
      preferencesRef.current = mergedPrefs;
      lifecycleMetaRef.current = loadedMeta;
      setPreferences(mergedPrefs);
      setLifecycleMeta(loadedMeta);
      setPrefsLoaded(true);
    });

    return () => {
      active = false;
    };
  }, []);

  const updatePreferences = useCallback((patch) => {
    if (!patch || typeof patch !== 'object') return;
    if (!hasHydratedRef.current) {
      pendingMutationsRef.current = { ...pendingMutationsRef.current, ...patch };
    }
    const next = { ...preferencesRef.current, ...patch };
    preferencesRef.current = next;
    setPreferences(next);
    saveAppPreferences(next);
  }, []);

  const setPreference = useCallback(
    (key, value) => {
      updatePreferences({ [key]: value });
    },
    [updatePreferences]
  );

  const dismissResumeBanner = useCallback(() => {
    if (bannerTimerRef.current) {
      clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = null;
    }
    setShowResumeBanner(false);
  }, []);

  useEffect(() => {
    const handleAppStateChange = (nextState) => {
      const prevState = currentAppStateRef.current;
      currentAppStateRef.current = nextState;
      setAppState(nextState);

      if (nextState === 'inactive' && prevState === 'active') {
        if (!backgroundTimestampRef.current) {
          backgroundTimestampRef.current = Date.now();
        }
        if (hasHydratedRef.current) {
          saveAppPreferences(preferencesRef.current);
        }
        return;
      }

      if (nextState === 'background') {
        const now = Date.now();
        wentToBackgroundRef.current = true;
        if (!backgroundTimestampRef.current) {
          backgroundTimestampRef.current = now;
        }
        // Hanya flush ke AsyncStorage setelah hydration selesai agar tidak menimpa data tersimpan dengan default
        if (hasHydratedRef.current) {
          const nextMeta = {
            ...lifecycleMetaRef.current,
            lastBackgroundAt: new Date(now).toISOString(),
          };
          lifecycleMetaRef.current = nextMeta;
          setLifecycleMeta(nextMeta);
          saveAppPreferences(preferencesRef.current);
          saveLifecycleMeta(nextMeta);
        }
        return;
      }

      if (nextState === 'active') {
        if (!wentToBackgroundRef.current) {
          backgroundTimestampRef.current = null;
          return;
        }

        const now = Date.now();
        const durationSec = backgroundTimestampRef.current
          ? Math.max(1, Math.round((now - backgroundTimestampRef.current) / 1000))
          : 1;
        wentToBackgroundRef.current = false;
        backgroundTimestampRef.current = null;

        const nextMeta = {
          ...lifecycleMetaRef.current,
          backgroundCount: (lifecycleMetaRef.current.backgroundCount || 0) + 1,
          lastResumeAt: new Date(now).toISOString(),
          lastBackgroundDurationSec: durationSec,
        };
        lifecycleMetaRef.current = nextMeta;
        setLifecycleMeta(nextMeta);
        if (hasHydratedRef.current) {
          saveLifecycleMeta(nextMeta);
        }
        setResumeEventId((prev) => prev + 1);
        setShowResumeBanner(true);

        if (bannerTimerRef.current) {
          clearTimeout(bannerTimerRef.current);
        }
        bannerTimerRef.current = setTimeout(() => {
          setShowResumeBanner(false);
          bannerTimerRef.current = null;
        }, BANNER_AUTO_HIDE_MS);
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription.remove();
      if (bannerTimerRef.current) {
        clearTimeout(bannerTimerRef.current);
        bannerTimerRef.current = null;
      }
    };
  }, []);

  const resolvedThemeMode =
    preferences.appearanceMode === 'system'
      ? systemColorScheme === 'dark'
        ? 'dark'
        : 'light'
      : preferences.appearanceMode === 'dark'
        ? 'dark'
        : 'light';

  const isDarkMode = resolvedThemeMode === 'dark';
  const colors = useMemo(() => (isDarkMode ? DARK_COLORS : LIGHT_COLORS), [isDarkMode]);

  const value = useMemo(
    () => ({
      preferences,
      prefsLoaded,
      setPreference,
      updatePreferences,
      isDarkMode,
      resolvedThemeMode,
      colors,
      appState,
      lifecycleMeta,
      resumeEventId,
      showResumeBanner,
      dismissResumeBanner,
      reportsVersion,
      notifyReportsChanged,
    }),
    [
      preferences,
      prefsLoaded,
      setPreference,
      updatePreferences,
      isDarkMode,
      resolvedThemeMode,
      colors,
      appState,
      lifecycleMeta,
      resumeEventId,
      showResumeBanner,
      dismissResumeBanner,
      reportsVersion,
      notifyReportsChanged,
    ]
  );

  return (
    <AppStateContext.Provider value={value}>
      {children}
    </AppStateContext.Provider>
  );
}
