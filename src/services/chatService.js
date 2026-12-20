import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, USE_MOCK } from '../config/supabase';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEMO_CHATS_KEY = '@jejakampus:demo_chats_v1';
const DEMO_MESSAGES_KEY = '@jejakampus:demo_messages_v1';
const LOCAL_CHAT_PREFIX = 'local_chat_';
const DEFAULT_MESSAGE_LIMIT = 100;

export const isValidUuid = (value) => UUID_REGEX.test(String(value || ''));

export const isLocalChatMode = (userId) => Boolean(USE_MOCK) || !isValidUuid(userId);

const isLocalChatId = (chatId) => String(chatId || '').startsWith(LOCAL_CHAT_PREFIX);

const getInitials = (name) => {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  return parts
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

const toDateSafe = (value) => {
  if (!value) return new Date();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
};

export const formatChatRow = (row, currentUserId) => {
  const participants = Array.isArray(row?.participants) ? row.participants : [];
  const participantNames = row?.participant_names || {};
  const otherUserId = participants.find((p) => p !== currentUserId) || null;
  const otherUserName = (otherUserId && participantNames[otherUserId]) || 'Pengguna';

  return {
    id: row?.id,
    reportId: row?.report_id || null,
    reportTitle: row?.report_title || 'Laporan',
    reportType: row?.reports?.type || row?.report_type || 'lost',
    reportStatus: row?.reports?.status || null,
    participants,
    participantNames,
    otherUserId,
    otherUserName,
    otherUserInitial: getInitials(otherUserName),
    lastMessage: row?.last_message || 'Belum ada pesan',
    lastMessageTime: row?.last_message_time
      ? toDateSafe(row.last_message_time)
      : toDateSafe(row?.created_at),
    createdAt: toDateSafe(row?.created_at),
    unreadCount: 0,
    isOnline: false,
  };
};

export const mapMessageRow = (row) => ({
  id: row?.id,
  chatId: row?.chat_id,
  text: row?.text || '',
  senderId: row?.sender_id,
  senderName: row?.sender_name || 'Pengguna',
  isAnonymous: Boolean(row?.is_anonymous),
  type: row?.type || 'text',
  createdAt: toDateSafe(row?.created_at),
});

const readJson = async (key, fallback) => {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
};

const writeJson = async (key, value) => {
  await AsyncStorage.setItem(key, JSON.stringify(value));
};

const readLocalChats = async () => {
  const data = await readJson(DEMO_CHATS_KEY, []);
  return Array.isArray(data) ? data : [];
};

const readLocalMessagesMap = async () => {
  const data = await readJson(DEMO_MESSAGES_KEY, {});
  return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
};

const sortChatRowsDesc = (rows) =>
  [...rows].sort((a, b) => {
    const timeA = toDateSafe(a?.last_message_time || a?.created_at).getTime();
    const timeB = toDateSafe(b?.last_message_time || b?.created_at).getTime();
    return timeB - timeA;
  });

const buildLocalId = (prefix) =>
  `${prefix}${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

export const getChatsForUser = async (userId) => {
  if (!userId) return { data: [], error: null };

  if (isLocalChatMode(userId)) {
    const localRows = await readLocalChats();
    const filtered = sortChatRowsDesc(
      localRows.filter((row) => Array.isArray(row?.participants) && row.participants.includes(userId))
    );
    return {
      data: filtered.map((row) => formatChatRow(row, userId)),
      error: null,
    };
  }

  let { data, error } = await supabase
    .from('chats')
    .select('*, reports(type, status)')
    .contains('participants', [userId])
    .order('last_message_time', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false });

  if (error) {
    const fallback = await supabase
      .from('chats')
      .select('*')
      .contains('participants', [userId])
      .order('last_message_time', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });
    data = fallback.data;
    error = fallback.error;
  }

  if (error) return { data: [], error };

  return {
    data: (data || []).map((row) => formatChatRow(row, userId)),
    error: null,
  };
};

export const getChatsForReport = async (reportId, currentUserId) => {
  if (!reportId || !currentUserId) return { data: [], error: null };

  if (isLocalChatMode(currentUserId)) {
    const localRows = await readLocalChats();
    const filtered = sortChatRowsDesc(
      localRows.filter(
        (row) =>
          row?.report_id === reportId &&
          Array.isArray(row?.participants) &&
          row.participants.includes(currentUserId)
      )
    );
    return {
      data: filtered.map((row) => formatChatRow(row, currentUserId)),
      error: null,
    };
  }

  let { data, error } = await supabase
    .from('chats')
    .select('*, reports(type, status)')
    .eq('report_id', reportId)
    .contains('participants', [currentUserId])
    .order('last_message_time', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false });

  if (error) {
    const fallback = await supabase
      .from('chats')
      .select('*')
      .eq('report_id', reportId)
      .contains('participants', [currentUserId])
      .order('last_message_time', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });
    data = fallback.data;
    error = fallback.error;
  }

  if (error) return { data: [], error };

  return {
    data: (data || []).map((row) => formatChatRow(row, currentUserId)),
    error: null,
  };
};

export const getOrCreateChat = async ({ report, currentUser, currentUserProfile }) => {
  if (!report?.id) {
    return { data: null, error: new Error('Laporan tidak valid.'), created: false };
  }
  if (!currentUser?.id) {
    return { data: null, error: new Error('Silakan masuk terlebih dahulu.'), created: false };
  }

  const otherUserId = report.authorId || report.author_id || null;
  if (!otherUserId) {
    return {
      data: null,
      error: new Error('Data pelapor tidak tersedia untuk laporan ini.'),
      created: false,
    };
  }
  if (otherUserId === currentUser.id) {
    return {
      data: null,
      error: new Error('Anda tidak dapat mengirim pesan ke laporan Anda sendiri.'),
      created: false,
    };
  }

  const { data: existingChats, error: fetchError } = await getChatsForReport(
    report.id,
    currentUser.id
  );
  if (!fetchError && Array.isArray(existingChats)) {
    const existing = existingChats.find((chat) => chat.participants.includes(otherUserId));
    if (existing) {
      return { data: existing, error: null, created: false };
    }
  }

  const myName =
    currentUserProfile?.display_name?.trim() ||
    currentUser.email?.split('@')[0] ||
    'Pengguna';
  const otherName = (report.authorName || report.author_name || '').trim() || 'Pelapor';
  const nowIso = new Date().toISOString();

  if (isLocalChatMode(currentUser.id) || !isValidUuid(otherUserId)) {
    const newRow = {
      id: buildLocalId(LOCAL_CHAT_PREFIX),
      report_id: report.id,
      report_title: report.title || 'Laporan',
      report_type: report.type || 'lost',
      participants: [currentUser.id, otherUserId],
      participant_names: {
        [currentUser.id]: myName,
        [otherUserId]: otherName,
      },
      last_message: '',
      last_message_time: nowIso,
      created_at: nowIso,
      reports: {
        type: report.type || 'lost',
        status: report.status || 'active',
      },
    };
    const localRows = await readLocalChats();
    await writeJson(DEMO_CHATS_KEY, [newRow, ...localRows]);
    return { data: formatChatRow(newRow, currentUser.id), error: null, created: true };
  }

  const payload = {
    report_id: report.id,
    report_title: report.title || 'Laporan',
    participants: [currentUser.id, otherUserId],
    participant_names: {
      [currentUser.id]: myName,
      [otherUserId]: otherName,
    },
    last_message: '',
    last_message_time: nowIso,
  };

  let { data: inserted, error: insertError } = await supabase
    .from('chats')
    .insert([payload])
    .select('*, reports(type, status)')
    .single();

  if (insertError && !inserted) {
    const retry = await supabase
      .from('chats')
      .insert([payload])
      .select('*')
      .single();
    if (!retry.error && retry.data) {
      inserted = retry.data;
      insertError = null;
    }
  }

  if (insertError || !inserted) {
    return {
      data: null,
      error: insertError || new Error('Gagal membuat percakapan baru.'),
      created: false,
    };
  }

  const formatted = formatChatRow(
    inserted.reports ? inserted : { ...inserted, reports: { type: report.type || 'lost', status: report.status || 'active' } },
    currentUser.id
  );
  return { data: formatted, error: null, created: true };
};

export const getMessagesForChat = async (chatId, { limit = DEFAULT_MESSAGE_LIMIT } = {}) => {
  if (!chatId) return { data: [], error: null };

  if (isLocalChatId(chatId)) {
    const map = await readLocalMessagesMap();
    const list = Array.isArray(map[chatId]) ? map[chatId] : [];
    const sorted = [...list].sort(
      (a, b) => toDateSafe(a?.created_at).getTime() - toDateSafe(b?.created_at).getTime()
    );
    const sliced = sorted.slice(-limit);
    return { data: sliced.map(mapMessageRow), error: null };
  }

  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('chat_id', chatId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) return { data: [], error };

  return {
    data: [...(data || [])].reverse().map(mapMessageRow),
    error: null,
  };
};

export const sendChatMessage = async ({
  chatId,
  text,
  senderId,
  senderName,
  isAnonymous = false,
}) => {
  const trimmed = String(text || '').trim();
  if (!trimmed) {
    return { data: null, error: new Error('Pesan tidak boleh kosong.') };
  }
  if (!chatId) {
    return { data: null, error: new Error('Percakapan tidak ditemukan.') };
  }
  if (!senderId) {
    return { data: null, error: new Error('Silakan masuk terlebih dahulu.') };
  }

  const resolvedSenderName = isAnonymous
    ? 'Anonim'
    : String(senderName || '').trim() || 'Pengguna';

  if (isLocalChatId(chatId) || isLocalChatMode(senderId)) {
    const nowIso = new Date().toISOString();
    const msgRow = {
      id: buildLocalId('local_msg_'),
      chat_id: chatId,
      text: trimmed,
      sender_id: senderId,
      sender_name: resolvedSenderName,
      is_anonymous: Boolean(isAnonymous),
      type: 'text',
      created_at: nowIso,
    };

    const map = await readLocalMessagesMap();
    const existing = Array.isArray(map[chatId]) ? map[chatId] : [];
    map[chatId] = [...existing, msgRow];
    await writeJson(DEMO_MESSAGES_KEY, map);

    const localChats = await readLocalChats();
    const updatedChats = localChats.map((row) =>
      row.id === chatId
        ? { ...row, last_message: trimmed, last_message_time: nowIso }
        : row
    );
    await writeJson(DEMO_CHATS_KEY, updatedChats);

    return { data: mapMessageRow(msgRow), error: null };
  }

  const { data: inserted, error: insertError } = await supabase
    .from('messages')
    .insert([
      {
        chat_id: chatId,
        text: trimmed,
        sender_id: senderId,
        sender_name: resolvedSenderName,
        is_anonymous: Boolean(isAnonymous),
        type: 'text',
      },
    ])
    .select()
    .single();

  if (insertError || !inserted) {
    return {
      data: null,
      error: insertError || new Error('Gagal mengirim pesan.'),
    };
  }

  try {
    const { error: updateError } = await supabase
      .from('chats')
      .update({
        last_message: trimmed,
        last_message_time: inserted.created_at || new Date().toISOString(),
      })
      .eq('id', chatId);
    if (updateError) {
      console.warn('[chatService] Gagal memperbarui ringkasan chat:', updateError.message);
    }
  } catch (e) {
    console.warn('[chatService] Gagal memperbarui ringkasan chat:', e?.message);
  }

  return { data: mapMessageRow(inserted), error: null };
};

export const subscribeToUserChats = (userId, onChange, onStatus) => {
  if (!userId || isLocalChatMode(userId)) return null;

  return supabase
    .channel(`public:chats:${userId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'chats' },
      (payload) => {
        const row = payload?.new || payload?.old;
        if (!row?.participants || row.participants.includes(userId)) {
          onChange?.(payload);
        }
      }
    )
    .subscribe((status) => {
      onStatus?.(status);
    });
};

export const subscribeToChatMessages = (chatId, onInsert, onStatus) => {
  if (!chatId || isLocalChatId(chatId)) return null;

  return supabase
    .channel(`public:messages:${chatId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `chat_id=eq.${chatId}`,
      },
      (payload) => {
        if (payload?.new?.id) {
          onInsert?.(mapMessageRow(payload.new));
        }
      }
    )
    .subscribe((status) => {
      onStatus?.(status);
    });
};

export const unsubscribeChatChannel = (channel) => {
  if (channel) {
    supabase.removeChannel(channel);
  }
};
