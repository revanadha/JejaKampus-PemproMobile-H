/**
 * useNetworkStatus.js
 * Hook untuk memantau status koneksi jaringan secara real-time.
 */

import { useState, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { supabaseUrl, supabaseAnonKey } from '../config/supabase';

const TIMEOUT_MS = 6000;
const CHECK_INTERVAL_MS = 12000;

export const checkConnectivity = async () => {
  // 1. Cek langsung ke backend Supabase aplikasi
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);
    const res = await fetch(`${supabaseUrl}/rest/v1/`, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
      },
    });
    clearTimeout(timeoutId);
    if (res.ok || res.status < 500) return true;
  } catch {}

  // 2. Cek Cloudflare 1.1.1.1 (Direct IP tanpa butuh resolusi DNS)
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);
    const res = await fetch('https://1.1.1.1/cdn-cgi/trace', {
      method: 'GET',
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (res.ok) return true;
  } catch {}

  // 3. Cek Google generate_204
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);
    const res = await fetch('https://clients3.google.com/generate_204', {
      method: 'GET',
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return res.status === 204 || res.ok;
  } catch {
    return false;
  }
};

const useNetworkStatus = () => {
  const [isOnline, setIsOnline] = useState(true);
  const [isChecking, setIsChecking] = useState(false);
  const intervalRef = useRef(null);
  const appStateRef = useRef(AppState.currentState);
  const isMountedRef = useRef(true);

  const checkNow = async () => {
    if (isMountedRef.current) setIsChecking(true);
    const online = await checkConnectivity();
    if (!isMountedRef.current) return online;
    setIsOnline(online);
    setIsChecking(false);
    return online;
  };

  const startPolling = () => {
    if (intervalRef.current) return;
    intervalRef.current = setInterval(async () => {
      const online = await checkConnectivity();
      if (!isMountedRef.current) return;
      if (online) {
        setIsOnline(true);
        stopPolling();
      }
    }, CHECK_INTERVAL_MS);
  };

  const stopPolling = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => {
    checkNow().then((online) => {
      if (!online) startPolling();
    });

    const handleAppStateChange = (nextState) => {
      if (
        appStateRef.current.match(/inactive|background/) &&
        nextState === 'active'
      ) {
        checkNow().then((online) => {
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
  }, []);

  return { isOnline, isChecking, checkNow };
};

export default useNetworkStatus;
