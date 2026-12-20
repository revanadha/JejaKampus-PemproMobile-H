import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, TextInput, FlatList, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../context/AuthContext';
import { useAppState } from '../../context/AppStateContext';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../constants/theme';
import dayjs from 'dayjs';

const INITIAL_MESSAGE_LIMIT = 100;

const mapMessage = (d) => ({
  id: d.id,
  text: d.text,
  senderId: d.sender_id,
  senderName: d.sender_name,
  isAnonymous: d.is_anonymous,
  createdAt: d.created_at ? new Date(d.created_at) : new Date(),
});

export default function ChatScreen({ route, navigation }) {
  const { chatId, reportTitle, otherUserName } = route.params;
  const { user, userProfile } = useAuth();
  const { colors } = useAppState();
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const flatListRef = useRef(null);
  const scrollTimerRef = useRef(null);

  const scheduleScrollToEnd = useCallback(() => {
    if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    scrollTimerRef.current = setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
      scrollTimerRef.current = null;
    }, 100);
  }, []);

  const fetchMessages = useCallback(async () => {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('chat_id', chatId)
      .order('created_at', { ascending: false })
      .limit(INITIAL_MESSAGE_LIMIT);

    if (!error && data) {
      setMessages(data.reverse().map(mapMessage));
    }
    setLoading(false);
    scheduleScrollToEnd();
  }, [chatId, scheduleScrollToEnd]);

  useEffect(() => {
    fetchMessages();

    const channel = supabase.channel(`public:messages:${chatId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `chat_id=eq.${chatId}` },
        (payload) => {
          const incoming = payload?.new;
          if (!incoming?.id) return;
          setMessages((prev) => {
            if (prev.some((m) => m.id === incoming.id)) return prev;
            return [...prev, mapMessage(incoming)];
          });
          scheduleScrollToEnd();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      if (scrollTimerRef.current) {
        clearTimeout(scrollTimerRef.current);
        scrollTimerRef.current = null;
      }
    };
  }, [chatId, fetchMessages, scheduleScrollToEnd]);

  const sendMessage = useCallback(async () => {
    const text = inputText.trim();
    if (!text) return;
    setInputText('');
    try {
      const msgData = {
        chat_id: chatId,
        text,
        sender_id: user.id,
        sender_name: isAnonymous ? 'Anonim' : userProfile?.display_name,
        is_anonymous: isAnonymous,
        type: 'text',
      };

      const { data: inserted, error: insertError } = await supabase
        .from('messages')
        .insert([msgData])
        .select()
        .single();
      if (insertError) throw insertError;

      if (inserted?.id) {
        setMessages((prev) => (prev.some((m) => m.id === inserted.id) ? prev : [...prev, mapMessage(inserted)]));
        scheduleScrollToEnd();
      }

      await supabase.from('chats').update({
        last_message: text,
        last_message_time: new Date().toISOString(),
      }).eq('id', chatId);
    } catch (e) {
      console.error('Send message error:', e);
    }
  }, [inputText, chatId, user?.id, userProfile?.display_name, isAnonymous, scheduleScrollToEnd]);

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
        <View style={styles.headerInfo}>
          <View style={[styles.avatar, { backgroundColor: colors.surfaceElevated }]}>
            <Ionicons name="person" size={18} color={colors.textSecondary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerName, { color: colors.textPrimary }]} numberOfLines={1}>
              {otherUserName}
            </Text>
            <Text style={[styles.headerSub, { color: colors.textSecondary }]} numberOfLines={1}>
              Re: {reportTitle}
            </Text>
          </View>
        </View>
      </LinearGradient>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {loading ? (
          <View style={styles.center}><ActivityIndicator color={colors.primary} /></View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={item => item.id}
            renderItem={renderMessage}
            contentContainerStyle={styles.messageList}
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
            onPress={() => setIsAnonymous(prev => !prev)}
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
          />
          <TouchableOpacity
            style={[styles.sendBtn, !inputText.trim() && styles.sendBtnDisabled]}
            onPress={sendMessage}
            disabled={!inputText.trim()}
            accessibilityRole="button"
            accessibilityLabel="Kirim pesan"
          >
            <LinearGradient
              colors={inputText.trim() ? [COLORS.gradientStart, COLORS.gradientEnd] : [colors.surfaceElevated, colors.surfaceElevated]}
              style={styles.sendGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Ionicons name="send" size={18} color={inputText.trim() ? '#FFFFFF' : colors.textMuted} />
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
  headerInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.surfaceElevated, alignItems: 'center', justifyContent: 'center' },
  headerName: { fontFamily: TYPOGRAPHY.fontFamily.semiBold, fontSize: TYPOGRAPHY.sizes.base, color: COLORS.textPrimary },
  headerSub: { fontFamily: TYPOGRAPHY.fontFamily.regular, fontSize: TYPOGRAPHY.sizes.sm, color: COLORS.textSecondary },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  messageList: { padding: SPACING.base, paddingBottom: 10 },
  messageBubble: { maxWidth: '80%', marginBottom: SPACING.sm, padding: SPACING.md, borderRadius: 18 },
  myBubble: { alignSelf: 'flex-end', backgroundColor: COLORS.primary, borderBottomRightRadius: 4 },
  theirBubble: { alignSelf: 'flex-start', backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, borderBottomLeftRadius: 4 },
  senderName: { fontFamily: TYPOGRAPHY.fontFamily.semiBold, fontSize: 11, color: COLORS.primary, marginBottom: 4 },
  messageText: { fontFamily: TYPOGRAPHY.fontFamily.regular, fontSize: TYPOGRAPHY.sizes.base, color: COLORS.textPrimary },
  myMessageText: { color: '#FFFFFF' },
  messageTime: { fontFamily: TYPOGRAPHY.fontFamily.regular, fontSize: 10, color: COLORS.textMuted, marginTop: 4, alignSelf: 'flex-end' },
  myMessageTime: { color: 'rgba(255,255,255,0.85)' },
  dateDivider: { textAlign: 'center', fontFamily: TYPOGRAPHY.fontFamily.regular, fontSize: 11, color: COLORS.textMuted, marginVertical: SPACING.md, backgroundColor: COLORS.surfaceElevated, alignSelf: 'center', paddingHorizontal: SPACING.md, paddingVertical: 4, borderRadius: RADIUS.full },
  emptyChat: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
  emptyChatText: { fontFamily: TYPOGRAPHY.fontFamily.semiBold, fontSize: TYPOGRAPHY.sizes.lg, color: COLORS.textSecondary, marginTop: SPACING.md },
  emptyChatSubtext: { fontFamily: TYPOGRAPHY.fontFamily.regular, fontSize: TYPOGRAPHY.sizes.sm, color: COLORS.textMuted, textAlign: 'center', marginTop: SPACING.xs, paddingHorizontal: SPACING['2xl'] },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', padding: SPACING.md, backgroundColor: COLORS.surface, borderTopWidth: 1, borderTopColor: COLORS.border, gap: SPACING.sm },
  anonBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: COLORS.surfaceElevated, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.border },
  anonBtnActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primary + '20' },
  input: { flex: 1, backgroundColor: COLORS.surfaceElevated, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, color: COLORS.textPrimary, fontFamily: TYPOGRAPHY.fontFamily.regular, fontSize: TYPOGRAPHY.sizes.base, maxHeight: 100, minHeight: 44 },
  sendBtn: { width: 44, height: 44, borderRadius: 12, overflow: 'hidden' },
  sendBtnDisabled: { opacity: 0.5 },
  sendGradient: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
