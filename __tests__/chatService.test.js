const mockStorage = new Map();

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (key) => (mockStorage.has(key) ? mockStorage.get(key) : null)),
  setItem: jest.fn(async (key, val) => {
    mockStorage.set(key, val);
  }),
  removeItem: jest.fn(async (key) => {
    mockStorage.delete(key);
  }),
  clear: jest.fn(async () => {
    mockStorage.clear();
  }),
}));

const mockFromHandlers = [];

jest.mock('../src/config/supabase', () => ({
  USE_MOCK: false,
  supabase: {
    from: jest.fn((table) => {
      const handler = mockFromHandlers.shift();
      if (!handler) {
        throw new Error(`Unexpected supabase.from('${table}') call`);
      }
      return handler(table);
    }),
    channel: jest.fn(() => {
      const ch = {
        on: jest.fn(() => ch),
        subscribe: jest.fn(() => ch),
      };
      return ch;
    }),
    removeChannel: jest.fn(),
  },
}));

const { supabase } = require('../src/config/supabase');
const {
  isValidUuid,
  isLocalChatMode,
  formatChatRow,
  getChatsForUser,
  getOrCreateChat,
  getMessagesForChat,
  sendChatMessage,
} = require('../src/services/chatService');

const USER_A = '11111111-1111-4111-8111-111111111111';
const USER_B = '22222222-2222-4222-8222-222222222222';
const REPORT_ID = '33333333-3333-4333-8333-333333333333';
const CHAT_ID = '44444444-4444-4444-8444-444444444444';

const makeQuery = (result) => {
  const q = {
    select: jest.fn(() => q),
    insert: jest.fn(() => q),
    update: jest.fn(() => q),
    eq: jest.fn(() => q),
    contains: jest.fn(() => q),
    order: jest.fn(() => q),
    limit: jest.fn(() => Promise.resolve(result)),
    single: jest.fn(() => Promise.resolve(result)),
    then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
  };
  return q;
};

beforeEach(() => {
  mockStorage.clear();
  mockFromHandlers.length = 0;
  jest.clearAllMocks();
});

describe('chatService helpers', () => {
  test('isValidUuid and isLocalChatMode distinguish UUIDs and demo IDs', () => {
    expect(isValidUuid(USER_A)).toBe(true);
    expect(isValidUuid('demo_test@umm.ac.id')).toBe(false);
    expect(isValidUuid('mock123')).toBe(false);
    expect(isValidUuid('')).toBe(false);

    expect(isLocalChatMode(USER_A)).toBe(false);
    expect(isLocalChatMode('demo_test@umm.ac.id')).toBe(true);
    expect(isLocalChatMode('mock123')).toBe(true);
  });

  test('formatChatRow resolves other participant, initials, reportType, and fallbacks', () => {
    const formatted = formatChatRow(
      {
        id: CHAT_ID,
        report_id: REPORT_ID,
        report_title: 'Dompet Kulit Hitam',
        participants: [USER_A, USER_B],
        participant_names: { [USER_A]: 'Andi Saputra', [USER_B]: 'Budi Santoso' },
        last_message: '',
        created_at: '2026-12-01T10:00:00.000Z',
        reports: { type: 'found', status: 'active' },
      },
      USER_A
    );

    expect(formatted.otherUserId).toBe(USER_B);
    expect(formatted.otherUserName).toBe('Budi Santoso');
    expect(formatted.otherUserInitial).toBe('BS');
    expect(formatted.reportType).toBe('found');
    expect(formatted.reportStatus).toBe('active');
    expect(formatted.lastMessage).toBe('Belum ada pesan');
  });

  test('formatChatRow handles missing participant names gracefully', () => {
    const formatted = formatChatRow({ id: CHAT_ID, participants: [USER_A] }, USER_A);
    expect(formatted.otherUserId).toBeNull();
    expect(formatted.otherUserName).toBe('Pengguna');
    expect(formatted.otherUserInitial).toBe('P');
    expect(formatted.reportType).toBe('lost');
    expect(formatted.reportTitle).toBe('Laporan');
  });
});

describe('chatService local/demo mode', () => {
  const demoUser = { id: 'demo_student@umm.ac.id', email: 'student@umm.ac.id' };
  const demoProfile = { display_name: 'Student Demo' };
  const sampleReport = {
    id: REPORT_ID,
    title: 'Kunci Motor Honda',
    type: 'lost',
    status: 'active',
    authorId: USER_B,
    authorName: 'Raka Pratama',
  };

  test('getOrCreateChat creates chat once and reuses it on subsequent calls', async () => {
    const first = await getOrCreateChat({
      report: sampleReport,
      currentUser: demoUser,
      currentUserProfile: demoProfile,
    });
    expect(first.error).toBeNull();
    expect(first.created).toBe(true);
    expect(first.data.id).toMatch(/^local_chat_/);
    expect(first.data.otherUserName).toBe('Raka Pratama');
    expect(supabase.from).not.toHaveBeenCalled();

    const second = await getOrCreateChat({
      report: sampleReport,
      currentUser: demoUser,
      currentUserProfile: demoProfile,
    });
    expect(second.error).toBeNull();
    expect(second.created).toBe(false);
    expect(second.data.id).toBe(first.data.id);

    const list = await getChatsForUser(demoUser.id);
    expect(list.data).toHaveLength(1);
    expect(list.data[0].id).toBe(first.data.id);
  });

  test('getOrCreateChat rejects self-chat and missing author', async () => {
    const selfResult = await getOrCreateChat({
      report: { ...sampleReport, authorId: demoUser.id },
      currentUser: demoUser,
      currentUserProfile: demoProfile,
    });
    expect(selfResult.data).toBeNull();
    expect(selfResult.error.message).toMatch(/laporan Anda sendiri/i);

    const missingAuthor = await getOrCreateChat({
      report: { id: REPORT_ID, title: 'Barang', authorId: null, author_id: null },
      currentUser: demoUser,
      currentUserProfile: demoProfile,
    });
    expect(missingAuthor.data).toBeNull();
    expect(missingAuthor.error.message).toMatch(/Data pelapor/i);
  });

  test('sendChatMessage and getMessagesForChat persist messages, anonymous sender, and last_message', async () => {
    const { data: chat } = await getOrCreateChat({
      report: sampleReport,
      currentUser: demoUser,
      currentUserProfile: demoProfile,
    });

    const emptyRes = await sendChatMessage({
      chatId: chat.id,
      text: '   ',
      senderId: demoUser.id,
      senderName: 'Student Demo',
    });
    expect(emptyRes.data).toBeNull();
    expect(emptyRes.error).toBeTruthy();

    const msg1 = await sendChatMessage({
      chatId: chat.id,
      text: 'Halo, saya menemukan kuncinya',
      senderId: demoUser.id,
      senderName: 'Student Demo',
      isAnonymous: false,
    });
    expect(msg1.error).toBeNull();
    expect(msg1.data.senderName).toBe('Student Demo');
    expect(msg1.data.isAnonymous).toBe(false);

    const msg2 = await sendChatMessage({
      chatId: chat.id,
      text: 'Saya titipkan di pos satpam ya',
      senderId: demoUser.id,
      senderName: 'Student Demo',
      isAnonymous: true,
    });
    expect(msg2.error).toBeNull();
    expect(msg2.data.senderName).toBe('Anonim');
    expect(msg2.data.isAnonymous).toBe(true);

    const messagesRes = await getMessagesForChat(chat.id);
    expect(messagesRes.error).toBeNull();
    expect(messagesRes.data).toHaveLength(2);
    expect(messagesRes.data[0].text).toBe('Halo, saya menemukan kuncinya');
    expect(messagesRes.data[1].text).toBe('Saya titipkan di pos satpam ya');

    const chatsRes = await getChatsForUser(demoUser.id);
    expect(chatsRes.data[0].lastMessage).toBe('Saya titipkan di pos satpam ya');
  });
});

describe('chatService Supabase mode', () => {
  const realUser = { id: USER_A, email: 'andi@umm.ac.id' };
  const realProfile = { display_name: 'Andi Saputra' };
  const report = {
    id: REPORT_ID,
    title: 'KTM Hilang',
    type: 'lost',
    status: 'active',
    authorId: USER_B,
    authorName: 'Citra Dewi',
  };

  test('getChatsForUser queries joined reports(type, status) and participants filter', async () => {
    const q = makeQuery({
      data: [
        {
          id: CHAT_ID,
          report_id: REPORT_ID,
          report_title: 'KTM Hilang',
          participants: [USER_A, USER_B],
          participant_names: { [USER_A]: 'Andi Saputra', [USER_B]: 'Citra Dewi' },
          last_message: 'Ada di perpus',
          last_message_time: '2026-12-01T12:00:00.000Z',
          reports: { type: 'lost', status: 'active' },
        },
      ],
      error: null,
    });
    mockFromHandlers.push((table) => {
      expect(table).toBe('chats');
      return q;
    });

    const result = await getChatsForUser(USER_A);

    expect(q.select).toHaveBeenCalledWith('*, reports(type, status)');
    expect(q.contains).toHaveBeenCalledWith('participants', [USER_A]);
    expect(result.error).toBeNull();
    expect(result.data[0].otherUserName).toBe('Citra Dewi');
    expect(result.data[0].reportType).toBe('lost');
  });

  test('getOrCreateChat omits nonexistent report_type column and includes last_message_time', async () => {
    const findQuery = makeQuery({ data: [], error: null });
    const insertQuery = makeQuery({
      data: {
        id: CHAT_ID,
        report_id: REPORT_ID,
        report_title: 'KTM Hilang',
        participants: [USER_A, USER_B],
        participant_names: { [USER_A]: 'Andi Saputra', [USER_B]: 'Citra Dewi' },
        last_message: '',
        last_message_time: '2026-12-01T12:00:00.000Z',
        reports: { type: 'lost', status: 'active' },
      },
      error: null,
    });

    mockFromHandlers.push(() => findQuery, () => insertQuery);

    const result = await getOrCreateChat({
      report,
      currentUser: realUser,
      currentUserProfile: realProfile,
    });

    expect(result.error).toBeNull();
    expect(result.created).toBe(true);
    const insertedPayload = insertQuery.insert.mock.calls[0][0][0];
    expect(insertedPayload).not.toHaveProperty('report_type');
    expect(insertedPayload.last_message_time).toBeTruthy();
    expect(insertedPayload.participants).toEqual([USER_A, USER_B]);
  });

  test('getOrCreateChat reuses existing Supabase chat without inserting duplicate', async () => {
    const findQuery = makeQuery({
      data: [
        {
          id: CHAT_ID,
          report_id: REPORT_ID,
          report_title: 'KTM Hilang',
          participants: [USER_A, USER_B],
          participant_names: { [USER_A]: 'Andi Saputra', [USER_B]: 'Citra Dewi' },
          reports: { type: 'lost', status: 'active' },
        },
      ],
      error: null,
    });
    mockFromHandlers.push(() => findQuery);

    const result = await getOrCreateChat({
      report,
      currentUser: realUser,
      currentUserProfile: realProfile,
    });

    expect(result.error).toBeNull();
    expect(result.created).toBe(false);
    expect(result.data.id).toBe(CHAT_ID);
    expect(supabase.from).toHaveBeenCalledTimes(1);
  });

  test('sendChatMessage inserts message and updates chat summary', async () => {
    const insertMsgQuery = makeQuery({
      data: {
        id: '55555555-5555-4555-8555-555555555555',
        chat_id: CHAT_ID,
        text: 'KTM kamu aman di saya',
        sender_id: USER_A,
        sender_name: 'Andi Saputra',
        is_anonymous: false,
        type: 'text',
        created_at: '2026-12-01T12:05:00.000Z',
      },
      error: null,
    });
    const updateChatQuery = makeQuery({ data: null, error: null });

    mockFromHandlers.push(
      (table) => {
        expect(table).toBe('messages');
        return insertMsgQuery;
      },
      (table) => {
        expect(table).toBe('chats');
        return updateChatQuery;
      }
    );

    const res = await sendChatMessage({
      chatId: CHAT_ID,
      text: 'KTM kamu aman di saya',
      senderId: USER_A,
      senderName: 'Andi Saputra',
    });

    expect(res.error).toBeNull();
    expect(res.data.text).toBe('KTM kamu aman di saya');
    expect(updateChatQuery.update).toHaveBeenCalledWith({
      last_message: 'KTM kamu aman di saya',
      last_message_time: '2026-12-01T12:05:00.000Z',
    });
    expect(updateChatQuery.eq).toHaveBeenCalledWith('id', CHAT_ID);
  });

  test('sendChatMessage propagates insert error cleanly', async () => {
    const insertMsgQuery = makeQuery({
      data: null,
      error: new Error('RLS denied'),
    });
    mockFromHandlers.push(() => insertMsgQuery);

    const res = await sendChatMessage({
      chatId: CHAT_ID,
      text: 'Tes gagal',
      senderId: USER_A,
      senderName: 'Andi Saputra',
    });

    expect(res.data).toBeNull();
    expect(res.error.message).toBe('RLS denied');
    expect(supabase.from).toHaveBeenCalledTimes(1);
  });
});
