jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn().mockResolvedValue(),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getExpoPushTokenAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn().mockResolvedValue('local-id-1'),
  AndroidImportance: { HIGH: 6, MAX: 7 },
  AndroidNotificationVisibility: { PUBLIC: 1 },
}));

let mockDeviceIsDevice = true;

jest.mock('expo-device', () => ({
  get isDevice() {
    return mockDeviceIsDevice;
  },
  modelName: 'Pixel 7',
}));

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    appOwnership: null,
    expoConfig: {
      extra: {
        eas: {
          projectId: '11111111-1111-4111-8111-111111111111',
        },
      },
    },
  },
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

jest.mock('../src/config/supabase', () => ({
  supabase: {
    rpc: jest.fn(),
  },
}));

const Notifications = require('expo-notifications');
const Constants = require('expo-constants').default;
const AsyncStorage = require('@react-native-async-storage/async-storage');
const { supabase } = require('../src/config/supabase');
const {
  registerForPushNotificationsAsync,
  unregisterPushTokenAsync,
  getReportIdFromNotification,
  presentLocalNotificationAsync,
  PUSH_CHANNEL_ID,
} = require('../src/services/pushNotificationService');

const USER_ID = '11111111-1111-4111-8111-111111111111';

beforeEach(() => {
  jest.clearAllMocks();
  mockDeviceIsDevice = true;
  Constants.appOwnership = null;
  Constants.expoConfig.extra.eas.projectId = USER_ID;
  Notifications.getPermissionsAsync.mockResolvedValue({ status: 'granted' });
  Notifications.requestPermissionsAsync.mockResolvedValue({ status: 'granted' });
  Notifications.getExpoPushTokenAsync.mockResolvedValue({ data: 'ExponentPushToken[abc]' });
  Notifications.scheduleNotificationAsync.mockResolvedValue('local-id-1');
  supabase.rpc.mockResolvedValue({ error: null });
  AsyncStorage.setItem.mockResolvedValue();
  AsyncStorage.removeItem.mockResolvedValue();
});

describe('pushNotificationService', () => {
  test('mendaftarkan token dan menyimpannya ke database', async () => {
    const token = await registerForPushNotificationsAsync(USER_ID);

    expect(Notifications.getExpoPushTokenAsync).toHaveBeenCalledWith({ projectId: USER_ID });
    expect(supabase.rpc).toHaveBeenCalledWith('register_push_token', {
      p_token: 'ExponentPushToken[abc]',
      p_platform: expect.any(String),
      p_device_id: 'Pixel 7',
    });
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      '@jejakampus/expo_push_token',
      'ExponentPushToken[abc]'
    );
    expect(token).toBe('ExponentPushToken[abc]');
  });

  test('melewati pendaftaran saat projectId EAS masih placeholder', async () => {
    Constants.expoConfig.extra.eas.projectId = 'your-eas-project-id';

    const token = await registerForPushNotificationsAsync(USER_ID);

    expect(token).toBeNull();
    expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  test('tidak mendaftar saat izin notifikasi ditolak', async () => {
    Notifications.getPermissionsAsync.mockResolvedValue({ status: 'undetermined' });
    Notifications.requestPermissionsAsync.mockResolvedValue({ status: 'denied' });

    const token = await registerForPushNotificationsAsync(USER_ID);

    expect(token).toBeNull();
    expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
  });

  test('tidak mendaftar di emulator', async () => {
    mockDeviceIsDevice = false;

    const token = await registerForPushNotificationsAsync(USER_ID);

    expect(token).toBeNull();
    expect(Notifications.getPermissionsAsync).not.toHaveBeenCalled();
  });

  test('menghapus token saat logout', async () => {
    AsyncStorage.getItem.mockResolvedValue('ExponentPushToken[abc]');

    await unregisterPushTokenAsync();

    expect(supabase.rpc).toHaveBeenCalledWith('unregister_push_token', {
      p_token: 'ExponentPushToken[abc]',
    });
    expect(AsyncStorage.removeItem).toHaveBeenCalledWith('@jejakampus/expo_push_token');
  });

  test('getReportIdFromNotification mengambil reportId dari data', () => {
    const response = {
      notification: { request: { content: { data: { reportId: 'report-1' } } } },
    };

    expect(getReportIdFromNotification(response)).toBe('report-1');
    expect(getReportIdFromNotification(null)).toBeNull();
    expect(getReportIdFromNotification({ notification: { request: { content: {} } } })).toBeNull();
  });

  test('di Expo Go meminta izin dan menyiapkan channel tanpa getExpoPushTokenAsync', async () => {
    Constants.appOwnership = 'expo';

    const token = await registerForPushNotificationsAsync(USER_ID);

    expect(token).toBeNull();
    expect(Notifications.getPermissionsAsync).toHaveBeenCalled();
    expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  test('presentLocalNotificationAsync menjadwalkan banner lokal saat izin diberikan', async () => {
    const { Platform } = require('react-native');
    const id = await presentLocalNotificationAsync({
      title: 'Laporan barang hilang baru',
      body: 'Dompet hilang di Kantin',
      reportId: 'report-123',
      sound: true,
    });

    expect(id).toBe('local-id-1');
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith({
      content: {
        title: 'Laporan barang hilang baru',
        body: 'Dompet hilang di Kantin',
        data: { reportId: 'report-123' },
        sound: 'default',
      },
      trigger: Platform.OS === 'android' ? { channelId: PUSH_CHANNEL_ID } : null,
    });
  });

  test('presentLocalNotificationAsync tidak menjadwalkan notifikasi jika izin ditolak', async () => {
    Notifications.getPermissionsAsync.mockResolvedValue({ status: 'denied' });
    Notifications.requestPermissionsAsync.mockResolvedValue({ status: 'denied' });

    const id = await presentLocalNotificationAsync({
      title: 'Laporan barang hilang baru',
      body: 'Dompet hilang di Kantin',
    });

    expect(id).toBeNull();
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });
});
