jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

const AsyncStorage = require('@react-native-async-storage/async-storage');
const {
  APP_PREFS_KEY,
  LIFECYCLE_META_KEY,
  DEMO_SESSION_KEY,
  DEFAULT_APP_PREFS,
  DEFAULT_LIFECYCLE_META,
  getProfileCacheKey,
  loadAppPreferences,
  saveAppPreferences,
  loadCachedProfile,
  saveCachedProfile,
  clearCachedProfile,
  loadLifecycleMeta,
  saveLifecycleMeta,
  loadDemoSession,
  saveDemoSession,
  clearDemoSession,
} = require('../src/utils/appPreferences');

beforeEach(() => {
  jest.clearAllMocks();
});

describe('appPreferences persistence', () => {
  test('loadAppPreferences mengembalikan default saat storage kosong', async () => {
    AsyncStorage.getItem.mockResolvedValue(null);

    const prefs = await loadAppPreferences();

    expect(AsyncStorage.getItem).toHaveBeenCalledWith(APP_PREFS_KEY);
    expect(prefs).toEqual(DEFAULT_APP_PREFS);
  });

  test('loadAppPreferences menggabungkan preferensi tersimpan dengan default', async () => {
    AsyncStorage.getItem.mockResolvedValue(
      JSON.stringify({ appearanceMode: 'dark', language: 'English' })
    );

    const prefs = await loadAppPreferences();

    expect(prefs.appearanceMode).toBe('dark');
    expect(prefs.language).toBe('English');
    expect(prefs.securityActive).toBe(DEFAULT_APP_PREFS.securityActive);
  });

  test('loadAppPreferences aman saat JSON rusak', async () => {
    AsyncStorage.getItem.mockResolvedValue('{invalid json');

    const prefs = await loadAppPreferences();

    expect(prefs).toEqual(DEFAULT_APP_PREFS);
  });

  test('saveAppPreferences menyimpan objek lengkap sebagai JSON', async () => {
    AsyncStorage.setItem.mockResolvedValue();

    const ok = await saveAppPreferences({ language: 'English', privacyActive: true });

    expect(ok).toBe(true);
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      APP_PREFS_KEY,
      JSON.stringify({ ...DEFAULT_APP_PREFS, language: 'English', privacyActive: true })
    );
  });

  test('saveAppPreferences mengembalikan false saat storage error', async () => {
    AsyncStorage.setItem.mockRejectedValue(new Error('storage full'));

    const ok = await saveAppPreferences({ language: 'English' });

    expect(ok).toBe(false);
  });

  test('saveCachedProfile dan loadCachedProfile memakai key per user', async () => {
    const profile = { id: 'u1', display_name: 'Raka Pratama', nim: '202410370311099' };
    AsyncStorage.setItem.mockResolvedValue();
    AsyncStorage.getItem.mockResolvedValue(JSON.stringify(profile));

    const saved = await saveCachedProfile('u1', profile);
    const loaded = await loadCachedProfile('u1');

    expect(saved).toBe(true);
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      getProfileCacheKey('u1'),
      JSON.stringify(profile)
    );
    expect(loaded).toEqual(profile);
  });

  test('loadCachedProfile dan clearCachedProfile mengabaikan userId kosong', async () => {
    expect(await loadCachedProfile(null)).toBeNull();
    expect(await clearCachedProfile(null)).toBe(false);
    expect(AsyncStorage.getItem).not.toHaveBeenCalled();
    expect(AsyncStorage.removeItem).not.toHaveBeenCalled();
  });

  test('loadLifecycleMeta dan saveLifecycleMeta menyimpan statistik perpindahan background', async () => {
    const meta = {
      backgroundCount: 2,
      lastBackgroundAt: '2026-12-01T07:00:00.000Z',
      lastResumeAt: '2026-12-01T07:00:05.000Z',
      lastBackgroundDurationSec: 5,
    };
    AsyncStorage.setItem.mockResolvedValue();
    AsyncStorage.getItem.mockResolvedValue(JSON.stringify(meta));

    expect(await saveLifecycleMeta(meta)).toBe(true);
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(LIFECYCLE_META_KEY, JSON.stringify(meta));
    expect(await loadLifecycleMeta()).toEqual(meta);
  });

  test('loadLifecycleMeta mengembalikan default saat storage gagal dibaca', async () => {
    AsyncStorage.getItem.mockRejectedValue(new Error('read error'));

    expect(await loadLifecycleMeta()).toEqual(DEFAULT_LIFECYCLE_META);
  });

  test('saveDemoSession, loadDemoSession, dan clearDemoSession memulihkan sesi demo', async () => {
    const session = {
      user: { id: 'demo_test@umm.ac.id', email: 'test@umm.ac.id' },
      profile: { id: 'demo_test@umm.ac.id', display_name: 'Test Demo' },
    };
    AsyncStorage.setItem.mockResolvedValue();
    AsyncStorage.getItem.mockResolvedValue(JSON.stringify(session));
    AsyncStorage.removeItem.mockResolvedValue();

    expect(await saveDemoSession(session)).toBe(true);
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(DEMO_SESSION_KEY, JSON.stringify(session));
    expect(await loadDemoSession()).toEqual(session);
    expect(await clearDemoSession()).toBe(true);
    expect(AsyncStorage.removeItem).toHaveBeenCalledWith(DEMO_SESSION_KEY);
  });
});
