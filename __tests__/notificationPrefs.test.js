jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

const AsyncStorage = require('@react-native-async-storage/async-storage');
const {
  DEFAULT_NOTIFICATION_PREFS,
  NOTIFICATION_PREFS_KEY,
  loadNotificationPrefs,
  saveNotificationPrefs,
} = require('../src/utils/notificationPrefs');

beforeEach(() => {
  jest.clearAllMocks();
});

describe('notificationPrefs', () => {
  test('loadNotificationPrefs memakai default saat storage kosong', async () => {
    AsyncStorage.getItem.mockResolvedValue(null);

    const prefs = await loadNotificationPrefs();

    expect(AsyncStorage.getItem).toHaveBeenCalledWith(NOTIFICATION_PREFS_KEY);
    expect(prefs).toEqual(DEFAULT_NOTIFICATION_PREFS);
  });

  test('loadNotificationPrefs menggabungkan nilai tersimpan dengan default', async () => {
    AsyncStorage.getItem.mockResolvedValue(JSON.stringify({ newLostReport: false }));

    const prefs = await loadNotificationPrefs();

    expect(prefs.newLostReport).toBe(false);
    expect(prefs.pushAll).toBe(DEFAULT_NOTIFICATION_PREFS.pushAll);
  });

  test('loadNotificationPrefs tetap aman saat data rusak', async () => {
    AsyncStorage.getItem.mockResolvedValue('{bukan json');

    const prefs = await loadNotificationPrefs();

    expect(prefs).toEqual(DEFAULT_NOTIFICATION_PREFS);
  });

  test('saveNotificationPrefs menyimpan objek sebagai JSON', async () => {
    AsyncStorage.setItem.mockResolvedValue();

    const result = await saveNotificationPrefs({ ...DEFAULT_NOTIFICATION_PREFS, newLostReport: false });

    expect(result).toBe(true);
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      NOTIFICATION_PREFS_KEY,
      JSON.stringify({ ...DEFAULT_NOTIFICATION_PREFS, newLostReport: false })
    );
  });

  test('saveNotificationPrefs mengembalikan false saat penyimpanan gagal', async () => {
    AsyncStorage.setItem.mockRejectedValue(new Error('disk penuh'));

    const result = await saveNotificationPrefs(DEFAULT_NOTIFICATION_PREFS);

    expect(result).toBe(false);
  });
});
