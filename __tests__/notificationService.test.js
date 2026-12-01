let mockQuery;

jest.mock('../src/config/supabase', () => ({
  supabase: {
    from: jest.fn(() => mockQuery),
    channel: jest.fn(),
    removeChannel: jest.fn(),
  },
}));

const { supabase } = require('../src/config/supabase');
const {
  getNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
  subscribeToNewLostReports,
  subscribeToNotifications,
} = require('../src/services/notificationService');

const USER_ID = '11111111-1111-4111-8111-111111111111';

const makeQuery = (result) => {
  const query = {
    select: jest.fn(() => query),
    eq: jest.fn(() => query),
    update: jest.fn(() => query),
    order: jest.fn(() => query),
    limit: jest.fn(() => Promise.resolve(result)),
    then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
  };
  return query;
};

beforeEach(() => {
  jest.clearAllMocks();
  mockQuery = makeQuery({ data: [], error: null, count: 0 });
});

describe('notificationService', () => {
  test('getNotifications tanpa userId tidak memanggil supabase', async () => {
    const result = await getNotifications(null);
    expect(result).toEqual({ data: [], error: null });
    expect(supabase.from).not.toHaveBeenCalled();
  });

  test('getNotifications memfilter berdasarkan user dan mengurutkan terbaru', async () => {
    const rows = [{ id: 'n1', user_id: USER_ID, is_read: false }];
    mockQuery = makeQuery({ data: rows, error: null });

    const result = await getNotifications(USER_ID, { limit: 10 });

    expect(supabase.from).toHaveBeenCalledWith('notifications');
    expect(mockQuery.eq).toHaveBeenCalledWith('user_id', USER_ID);
    expect(mockQuery.order).toHaveBeenCalledWith('created_at', { ascending: false });
    expect(mockQuery.limit).toHaveBeenCalledWith(10);
    expect(result.data).toEqual(rows);
  });

  test('getUnreadCount mengembalikan jumlah notifikasi belum dibaca', async () => {
    mockQuery = makeQuery({ count: 3, error: null });

    const result = await getUnreadCount(USER_ID);

    expect(mockQuery.select).toHaveBeenCalledWith('id', { count: 'exact', head: true });
    expect(mockQuery.eq).toHaveBeenCalledWith('is_read', false);
    expect(result).toEqual({ count: 3, error: null });
  });

  test('markNotificationRead hanya mengubah notifikasi milik user', async () => {
    mockQuery = makeQuery({ error: null });

    await markNotificationRead('n1', USER_ID);

    expect(mockQuery.update).toHaveBeenCalledWith({ is_read: true });
    expect(mockQuery.eq).toHaveBeenCalledWith('id', 'n1');
    expect(mockQuery.eq).toHaveBeenCalledWith('user_id', USER_ID);
  });

  test('markAllNotificationsRead mengubah semua yang belum dibaca', async () => {
    mockQuery = makeQuery({ error: null });

    await markAllNotificationsRead(USER_ID);

    expect(mockQuery.update).toHaveBeenCalledWith({ is_read: true });
    expect(mockQuery.eq).toHaveBeenCalledWith('is_read', false);
  });

  test('subscribeToNotifications memakai filter realtime per user', () => {
    const channel = { on: jest.fn(() => channel), subscribe: jest.fn(() => channel) };
    supabase.channel.mockReturnValue(channel);

    subscribeToNotifications(USER_ID, () => {});

    expect(supabase.channel).toHaveBeenCalledWith(`notifications:${USER_ID}`);
    expect(channel.on).toHaveBeenCalledWith(
      'postgres_changes',
      expect.objectContaining({
        table: 'notifications',
        filter: `user_id=eq.${USER_ID}`,
      }),
      expect.any(Function)
    );
  });

  test('subscribeToNotifications tanpa userId mengembalikan null', () => {
    expect(subscribeToNotifications(null, () => {})).toBeNull();
    expect(supabase.channel).not.toHaveBeenCalled();
  });

  test('subscribeToNewLostReports mendengarkan INSERT laporan hilang di tabel reports', () => {
    const channel = { on: jest.fn(() => channel), subscribe: jest.fn(() => channel) };
    supabase.channel.mockReturnValue(channel);

    subscribeToNewLostReports(() => {});

    expect(supabase.channel).toHaveBeenCalledWith('reports:lost-broadcast');
    expect(channel.on).toHaveBeenCalledWith(
      'postgres_changes',
      expect.objectContaining({
        event: 'INSERT',
        schema: 'public',
        table: 'reports',
        filter: 'type=eq.lost',
      }),
      expect.any(Function)
    );
  });
});
