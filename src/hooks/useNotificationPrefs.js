import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_NOTIFICATION_PREFS,
  loadNotificationPrefs,
  saveNotificationPrefs,
} from '../utils/notificationPrefs';
import { updateUserProfile } from '../services/userService';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const isRealUserId = (userId) => typeof userId === 'string' && UUID_PATTERN.test(userId);

export default function useNotificationPrefs(userId) {
  const [prefs, setPrefs] = useState(DEFAULT_NOTIFICATION_PREFS);
  const [loading, setLoading] = useState(true);
  const prefsRef = useRef(prefs);

  useEffect(() => {
    let active = true;

    loadNotificationPrefs().then((loaded) => {
      if (!active) return;
      prefsRef.current = loaded;
      setPrefs(loaded);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const setPref = useCallback(
    (key, value) => {
      const next = { ...prefsRef.current, [key]: value };
      prefsRef.current = next;
      setPrefs(next);
      saveNotificationPrefs(next);

      if (isRealUserId(userId)) {
        const updates = {};
        if (key === 'newLostReport') updates.new_lost_report_enabled = value;
        if (key === 'pushAll') updates.push_enabled = value;
        if (Object.keys(updates).length > 0) {
          updateUserProfile(userId, updates).catch(() => {});
        }
      }
    },
    [userId]
  );

  const togglePref = useCallback(
    (key) => {
      setPref(key, !prefsRef.current[key]);
    },
    [setPref]
  );

  return { prefs, loading, setPref, togglePref };
}
