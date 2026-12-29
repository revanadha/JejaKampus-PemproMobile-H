/**
 * useNetworkStatus.js
 * Hook untuk memantau status koneksi jaringan secara real-time.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { AppState, Platform } from 'react-native';
import { supabaseUrl, supabaseAnonKey } from '../config/supabase';

const TIMEOUT_MS = 3500;
const CHECK_INTERVAL_MS = 12000;

const fetchWithTimeout = async (url, options = {}) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
  }
};

const raceForTrue = (promises) =>
  new Promise((resolve) => {
    if (promises.length === 0) {
      resolve(false);
      return;
    }
    let settled = false;
    let remaining = promises.length;
    promises.forEach((promise) => {
      promise
        .then((ok) => {
          if (settled) return;
          if (ok) {
            settled = true;
            resolve(true);
            return;
          }
          remaining -= 1;
          if (remaining === 0) resolve(false);
        })
        .catch(() => {
          if (settled) return;
          remaining -= 1;
          if (remaining === 0) resolve(false);
        });
    });
  });

export const checkConnectivity = async () => {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.onLine === false) {
    return false;
  }

  // 1. Cek langsung ke backend Supabase aplikasi
  try {
    const res = await fetchWithTimeout(`${supabaseUrl}/rest/v1/`, {
      method: 'GET',
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
      },
    });
    if (res.ok || res.status < 500) return true;
  } catch {}

  if (Platform.OS === 'web') {
    return typeof navigator !== 'undefined' ? Boolean(navigator.onLine) : true;
  }

  // 2. Fallback paralel: Cloudflare 1.1.1.1 & Google generate_204
  return raceForTrue([
    fetchWithTimeout('https://1.1.1.1/cdn-cgi/trace', { method: 'GET' }).then((r) => r.ok),
    fetchWithTimeout('https://clients3.google.com/generate_204', { method: 'GET' }).then(
      (r) => r.status === 204 || r.ok
    ),
  ]);
};

const useNetworkStatus = () => {
  const [isOnline, setIsOnline] = useState(true);
  const [isChecking, setIsChecking] = useState(false);
  const intervalRef = useRef(null);
  const isMountedRef = useRef(true);
  const appStateRef = useRef(AppState.currentState);

  const stopPolling = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const startPolling = useCallback(() => {
    if (intervalRef.current) return;
    intervalRef.current = setInterval(async () => {
      const online = await checkConnectivity();
      if (!isMountedRef.current) return;
      if (online) {
        setIsOnline(true);
        stopPolling();
      }
    }, CHECK_INTERVAL_MS);
  }, [stopPolling]);

  const checkNow = useCallback(async () => {
    if (isMountedRef.current) setIsChecking(true);
    const online = await checkConnectivity();
    if (isMountedRef.current) {
      setIsOnline(online);
      setIsChecking(false);
    }
    return online;
  }, []);

  useEffect(() => {
    isMountedRef.current = true;

    checkNow().then((online) => {
      if (isMountedRef.current && !online) startPolling();
    });

    const handleAppStateChange = (nextState) => {
      if (
        appStateRef.current.match(/inactive|background/) &&
        nextState === 'active'
      ) {
        checkNow().then((online) => {
          if (!isMountedRef.current) return;
          if (!online) startPolling();
          else stopPolling();
        });
      }
      appStateRef.current = nextState;
    };

    const sub = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      isMountedRef.current = false;
      sub.remove();
      stopPolling();
    };
  }, [checkNow, startPolling, stopPolling]);

  return { isOnline, isChecking, checkNow };
};

export default useNetworkStatus;
