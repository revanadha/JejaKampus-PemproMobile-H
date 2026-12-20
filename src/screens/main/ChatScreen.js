import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, TextInput, FlatList, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { useAppState } from '../../context/AppStateContext';
import {
  getMessagesForChat,
  sendChatMessage,
  subscribeToChatMessages,
  unsubscribeChatChannel,
} from '../../services/chatService';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../constants/theme';
import dayjs from 'dayjs';

const INITIAL_MESSAGE_LIMIT = 100;
const POLL_INTERVAL_MS = 5000;

export default function ChatScreen({ route, navigation }) {
  const { chatId, reportId, reportTitle, otherUserName } = route.params || {};
  const { user, userProfile } = useAuth();
  const { colors } = useAppState();
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const flatListRef = useRef(null);
  const scrollTimerRef = useRef(null);
  const realtimeSubscribedRef = useRef(false);

  const scheduleScrollToEnd = useCallback(() => {
    if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    scrollTimerRef.current = setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
      scrollTimerRef.current = null;
    }, 100);
  }, []);

  const mergeMessages = useCallback((incomingList) => {
    let added = false;
    setMessages((prev) => {
      const existingIds = new Set(prev.map((m) => m.id));
      const newOnes = incomingList.filter((m) => m?.id && !existingIds.has(m.id));
      if (newOnes.length === 0) return prev;
      added = true;
      return [...prev, ...newOnes].sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
    });
    return added;
  }, []);

  const fetchMessages = useCallback(async ({ silent = false } = {}) => {
    if (!chatId) {
      setErrorMsg('Percakapan tidak ditemukan.');
      setLoading(false);
      return;
    }

    if (!silent) {
      setErrorMsg(null);
    }

    try {
      const { data, error } = await getMessagesForChat(chatId, { limit: INITIAL_MESSAGE_LIMIT });
      if (error) {
        if (!silent) {
          setErrorMsg(error.message || 'Gagal memuat pesan.');
        }
        return;
      }

      if (silent) {
        const added = mergeMessages(data || []);
        if (added) scheduleScrollToEnd();
      } else {
        setMessages(data || []);
        setErrorMsg(null);
        scheduleScrollToEnd();
      }
    } catch (e) {
      if (!silent) {
        setErrorMsg(e?.message || 'Periksa koneksi internet Anda lalu coba lagi.');
      }
    } finally {
      setLoading(false);
    }
  }, [chatId, mergeMessages, scheduleScrollToEnd]);

  useEffect(() => {
    fetchMessages();

    if (!chatId) return undefined;

    const isLocal = String(chatId).startsWith('local_chat_');
    realtimeSubscribedRef.current = false;

    const channel = subscribeToChatMessages(
      chatId,
      (incoming) => {
        if (!incoming?.id) return;
        const added = mergeMessages([incoming]);
        if (added) scheduleScrollToEnd();
      },
      (status) => {
        realtimeSubscribedRef.current = status === 'SUBSCRIBED';
      }
    );

    let pollTimer = null;
    if (!isLocal) {
      pollTimer = setInterval(() => {
        if (!realtimeSubscribedRef.current) {
          fetchMessages({ silent: true });
        }
      }, POLL_INTERVAL_MS);
    }

    return () => {
      if (pollTimer) clearInterval(pollTimer);
      unsubscribeChatChannel(channel);
      realtimeSubscribedRef.current = false;
      if (scrollTimerRef.current) {
        clearTimeout(scrollTimerRef.current);
        scrollTimerRef.current = null;
      }
    };
  }, [chatId, fetchMessages, mergeMessages, scheduleScrollToEnd]);

  const sendMessage = useCallback(async () => {
    const text = inputText.trim();
    if (!text || sending || !user?.id || !chatId) return;

    setSending(true);
    setInputText('');

    try {
      const { data: inserted, error } = await sendChatMessage({
        chatId,
        text,
        senderId: user.id,
        senderName: userProfile?.display_name || user?.email?.split('@')[0],
        isAnonymous,
      });

      if (error || !inserted) {
        setInputText(text);
        Alert.alert(
          'Gagal Mengirim Pesan',
          error?.message || 'Periksa koneksi internet Anda lalu coba lagi.'
        );
        return;
      }

      mergeMessages([inserted]);
      scheduleScrollToEnd();
    } catch (e) {
      setInputText(text);
      Alert.alert(
        'Gagal Mengirim Pesan',
        e?.message || 'Periksa koneksi internet Anda lalu coba lagi.'
      );
    } finally {
      setSending(false);
    }
  }, [
    inputText,
    sending,
    user?.id,
    user?.email,
    userProfile?.display_name,
    chatId,
    isAnonymous,
    mergeMessages,
    scheduleScrollToEnd,
  ]);

  const handleOpenReport = useCallback(() => {
    if (!reportId) return;
    navigation.navigate('Main', {
      screen: 'Home',
      params: {
        screen: 'ReportDetail',
        params: { reportId },
      },
    });
  }, [navigation, reportId]);

  const renderMessage = useCallback(
    ({ item, index }) => {
      const isMe = item.senderId === user?.id;
      const showDate =
        index === 0 || !dayjs(messages[index - 1]?.createdAt).isSame(dayjs(item.createdAt), 'day');

      return (
        <View>
          {showDate && (
            <Text style={[styles.dateDivider, { backgroundColor: colors.surfaceElevated, color: colors.textMuted }]}>
              {dayjs(item.createdAt).format('D MMMM YYYY')}
            </Text>
          )}
          <View
            style={[
              styles.messageBubble,
              isMe
                ? styles.myBubble
                : [styles.theirBubble, { backgroundColor: colors.surface, borderColor: colors.border }],
            ]}
          >
            {!isMe && (
              <Text style={[styles.senderName, { color: colors.primary }]}>{item.senderName}</Text>
            )}
            <Text style={[styles.messageText, { color: colors.textPrimary }, isMe && styles.myMessageText]}>
              {item.text}
            </Text>
            <Text style={[styles.messageTime, { color: colors.textMuted }, isMe && styles.myMessageTime]}>
              {item.createdAt ? dayjs(item.createdAt).format('HH:mm') : '...'}
            </Text>
          </View>
        </View>
      );
    },
    [messages, user?.id, colors]
  );

  if (!chatId) {
    return (
      <View style={[styles.container, styles.errorContainer, { backgroundColor: colors.background }]}>
        <Ionicons name="chatbubble-ellipses-outline" size={44} color={colors.textMuted} />
        <Text style={[styles.emptyChatText, { color: colors.textPrimary }]}>Percakapan tidak ditemukan</Text>
        <Text style={[styles.emptyChatSubtext, { color: colors.textSecondary }]}>
          Kembali ke daftar pesan atau buka ulang laporan terkait.
        </Text>
        <TouchableOpacity
          style={[styles.retryBtn, { backgroundColor: colors.primary }]}
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Kembali"
        >
          <Text style={[styles.retryBtnText, { color: '#1A1916' }]}>Kembali</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const headerContent = (
    <>
      <View style={[styles.avatar, { backgroundColor: colors.surfaceElevated }]}>
        <Ionicons name="person" size={18} color={colors.textSecondary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.headerName, { color: colors.textPrimary }]} numberOfLines={1}>
          {otherUserName || 'Pengguna'}
        </Text>
        <View style={styles.headerSubRow}>
          <Text style={[styles.headerSub, { color: colors.textSecondary }]} numberOfLines={1}>
            Re: {reportTitle || 'Laporan'}
          </Text>
          {reportId ? (
            <Ionicons name="open-outline" size={12} color={colors.textMuted} />
          ) : null}
        </View>
      </View>
    </>
  );

  const canSend = Boolean(inputText.trim()) && !sending;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={[colors.headerBackground, colors.background]}
        style={[styles.header, { paddingTop: Math.max(insets.top + 10, 44) }]}
      >
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Kembali"
        >
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        {reportId ? (
          <TouchableOpacity
            style={styles.headerInfo}
            onPress={handleOpenReport}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`Lihat detail laporan ${reportTitle || ''}`}
          >
            {headerContent}
          </TouchableOpacity>
        ) : (
          <View style={styles.headerInfo}>{headerContent}</View>
        )}
      </LinearGradient>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : errorMsg ? (
          <View style={styles.errorContainer}>
            <Ionicons name="cloud-offline-outline" size={44} color={colors.lost} />
            <Text style={[styles.emptyChatText, { color: colors.textPrimary }]}>Gagal Memuat Pesan</Text>
            <Text style={[styles.emptyChatSubtext, { color: colors.textSecondary }]}>{errorMsg}</Text>
            <TouchableOpacity
              style={[styles.retryBtn, { backgroundColor: colors.primary }]}
              onPress={() => {
                setLoading(true);
                fetchMessages();
              }}
              accessibilityRole="button"
              accessibilityLabel="Coba Lagi"
            >
              <Ionicons name="refresh" size={16} color="#1A1916" />
              <Text style={[styles.retryBtnText, { color: '#1A1916' }]}>Coba Lagi</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={renderMessage}
            contentContainerStyle={[styles.messageList, messages.length === 0 && { flexGrow: 1 }]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            initialNumToRender={20}
            maxToRenderPerBatch={15}
            windowSize={9}
            ListEmptyComponent={
              <View style={styles.emptyChat}>
                <Ionicons name="chatbubbles-outline" size={50} color={colors.textMuted} />
                <Text style={[styles.emptyChatText, { color: colors.textSecondary }]}>Belum ada pesan</Text>
                <Text style={[styles.emptyChatSubtext, { color: colors.textMuted }]}>
                  Mulai percakapan untuk koordinasi pengembalian barang
                </Text>
              </View>
            }
          />
        )}

        <View
          style={[
            styles.inputBar,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              paddingBottom: Math.max(insets.bottom + 8, 16),
            },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.anonBtn,
              { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
              isAnonymous && styles.anonBtnActive,
            ]}
            onPress={() => setIsAnonymous((prev) => !prev)}
            accessibilityRole="button"
            accessibilityLabel={isAnonymous ? 'Matikan mode anonim' : 'Aktifkan mode anonim'}
          >
            <Ionicons
              name={isAnonymous ? 'eye-off' : 'eye'}
              size={18}
              color={isAnonymous ? colors.primary : colors.textMuted}
            />
          </TouchableOpacity>
          <TextInput
            style={[
              styles.input,
              { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.textPrimary },
            ]}
            placeholder={isAnonymous ? 'Pesan anonim...' : 'Ketik pesan...'}
            placeholderTextColor={colors.textMuted}
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={500}
            editable={!sending}
          />
          <TouchableOpacity
            style={[styles.sendBtn, !canSend && styles.sendBtnDisabled]}
            onPress={sendMessage}
            disabled={!canSend}
            accessibilityRole="button"
            accessibilityLabel="Kirim pesan"
          >
            <LinearGradient
              colors={
                canSend
                  ? [COLORS.gradientStart, COLORS.gradientEnd]
                  : [colors.surfaceElevated, colors.surfaceElevated]
              }
              style={styles.sendGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              {sending ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Ionicons name="send" size={18} color={canSend ? '#1A1916' : colors.textMuted} />
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.base, paddingBottom: SPACING.md, gap: SPACING.md },
  backBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: COLORS.surface, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  headerInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, minHeight: 44 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.surfaceElevated, alignItems: 'center', justifyContent: 'center' },
  headerName: { fontFamily: TYPOGRAPHY.fontFamily.semiBold, fontSize: TYPOGRAPHY.sizes.base, color: COLORS.textPrimary },
  headerSubRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  headerSub: { fontFamily: TYPOGRAPHY.fontFamily.regular, fontSize: TYPOGRAPHY.sizes.sm, color: COLORS.textSecondary, flexShrink: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: SPACING['2xl'], gap: SPACING.sm },
  retryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 44, paddingHorizontal: SPACING.xl, borderRadius: RADIUS.lg, marginTop: SPACING.sm },
  retryBtnText: { fontFamily: TYPOGRAPHY.fontFamily.semiBold, fontSize: TYPOGRAPHY.sizes.base, color: '#FFFFFF' },
  messageList: { padding: SPACING.base, paddingBottom: 10 },
  messageBubble: { maxWidth: '80%', marginBottom: SPACING.sm, padding: SPACING.md, borderRadius: 18 },
  myBubble: { alignSelf: 'flex-end', backgroundColor: COLORS.primary, borderBottomRightRadius: 4 },
  theirBubble: { alignSelf: 'flex-start', backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, borderBottomLeftRadius: 4 },
  senderName: { fontFamily: TYPOGRAPHY.fontFamily.semiBold, fontSize: 11, color: COLORS.primary, marginBottom: 4 },
  messageText: { fontFamily: TYPOGRAPHY.fontFamily.regular, fontSize: TYPOGRAPHY.sizes.base, color: COLORS.textPrimary },
  myMessageText: { color: '#1A1916' },
  messageTime: { fontFamily: TYPOGRAPHY.fontFamily.regular, fontSize: 10, color: COLORS.textMuted, marginTop: 4, alignSelf: 'flex-end' },
  myMessageTime: { color: '#3F3829' },
  dateDivider: { textAlign: 'center', fontFamily: TYPOGRAPHY.fontFamily.regular, fontSize: 11, color: COLORS.textMuted, marginVertical: SPACING.md, backgroundColor: COLORS.surfaceElevated, alignSelf: 'center', paddingHorizontal: SPACING.md, paddingVertical: 4, borderRadius: RADIUS.full },
  emptyChat: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: SPACING['3xl'] },
  emptyChatText: { fontFamily: TYPOGRAPHY.fontFamily.semiBold, fontSize: TYPOGRAPHY.sizes.lg, color: COLORS.textSecondary, marginTop: SPACING.md, textAlign: 'center' },
  emptyChatSubtext: { fontFamily: TYPOGRAPHY.fontFamily.regular, fontSize: TYPOGRAPHY.sizes.sm, color: COLORS.textMuted, textAlign: 'center', marginTop: SPACING.xs, paddingHorizontal: SPACING['2xl'] },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', padding: SPACING.md, backgroundColor: COLORS.surface, borderTopWidth: 1, borderTopColor: COLORS.border, gap: SPACING.sm },
  anonBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: COLORS.surfaceElevated, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.border },
  anonBtnActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primary + '20' },
  input: { flex: 1, backgroundColor: COLORS.surfaceElevated, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, color: COLORS.textPrimary, fontFamily: TYPOGRAPHY.fontFamily.regular, fontSize: TYPOGRAPHY.sizes.base, maxHeight: 100, minHeight: 44 },
  sendBtn: { width: 44, height: 44, borderRadius: 12, overflow: 'hidden' },
  sendBtnDisabled: { opacity: 0.5 },
  sendGradient: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
