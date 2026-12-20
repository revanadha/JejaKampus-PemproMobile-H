import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  ActivityIndicator, TextInput, Animated, Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../context/AuthContext';
import { useAppState } from '../../context/AppStateContext';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../constants/theme';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/id';
dayjs.extend(relativeTime);
dayjs.locale('id');

const Avatar = React.memo(function Avatar({ initial, color, isOnline, size = 48, borderColor }) {
  return (
    <View style={{ width: size, height: size }}>
      <LinearGradient
        colors={[color, color + 'AA']}
        style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}
      >
        <Text style={[styles.avatarText, { fontSize: size * 0.35 }]}>{initial}</Text>
      </LinearGradient>
      {isOnline && <View style={[styles.onlineDot, { borderColor }]} />}
    </View>
  );
});

const ChatItem = React.memo(function ChatItem({ item, onPress, colors }) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => Animated.spring(scale, { toValue: 0.97, useNativeDriver: true }).start();
  const handlePressOut = () => Animated.spring(scale, { toValue: 1, useNativeDriver: true }).start();

  const lastTime = item.lastMessageTime
    ? dayjs(item.lastMessageTime).fromNow()
    : '';

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        style={[styles.chatItem, item.unreadCount > 0 && styles.chatItemUnread]}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
      >
        <Avatar
          initial={item.otherUserInitial}
          color={item.avatarColor}
          isOnline={item.isOnline}
          borderColor={colors.background}
        />

        <View style={styles.chatInfo}>
          <View style={styles.chatTop}>
            <Text style={[styles.chatName, { color: colors.textPrimary }, item.unreadCount > 0 && styles.chatNameBold]}>
              {item.otherUserName}
            </Text>
            <Text style={[styles.chatTime, { color: colors.textMuted }]}>{lastTime}</Text>
          </View>

          <View style={styles.chatTagRow}>
            <View style={[
              styles.typeTag,
              { backgroundColor: item.type === 'found' ? colors.found + '20' : colors.lost + '20' },
            ]}>
              <Ionicons
                name={item.type === 'found' ? 'search-circle' : 'alert-circle'}
                size={10}
                color={item.type === 'found' ? colors.found : colors.lost}
              />
              <Text style={[
                styles.typeTagText,
                { color: item.type === 'found' ? colors.found : colors.lost },
              ]}>
                {item.reportTitle}
              </Text>
            </View>
          </View>

          <Text
            style={[styles.lastMessage, { color: colors.textSecondary }, item.unreadCount > 0 && [styles.lastMessageBold, { color: colors.textPrimary }]]}
            numberOfLines={1}
          >
            {item.lastMessage}
          </Text>
        </View>

        {item.unreadCount > 0 ? (
          <LinearGradient
            colors={[COLORS.gradientStart, COLORS.gradientEnd]}
            style={styles.badge}
          >
            <Text style={styles.badgeText}>{item.unreadCount}</Text>
          </LinearGradient>
        ) : (
          <Ionicons name="chevron-forward" size={14} color={colors.textMuted} />
        )}
      </TouchableOpacity>
    </Animated.View>
  );
});

export default function ChatsListScreen({ navigation }) {
  const { user } = useAuth();
  const { colors } = useAppState();
  const insets = useSafeAreaInsets();
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchChats = useCallback(async () => {
    if (!user?.id) {
      setChats([]);
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('chats')
      .select('*')
      .contains('participants', [user.id])
      .order('last_message_time', { ascending: false });

    if (!error && data) {
      const mappedChats = data.map(d => {
        const otherUserId = d.participants?.find(p => p !== user.id) || null;
        const otherUserName = d.participant_names?.[otherUserId] || 'Pengguna';
        const initial = otherUserName
          .split(' ')
          .filter(Boolean)
          .map(n => n[0])
          .join('')
          .toUpperCase()
          .slice(0, 2) || '?';

        return {
          id: d.id,
          otherUserId,
          otherUserName,
          otherUserInitial: initial,
          avatarColor: COLORS.primary,
          reportTitle: d.report_title || 'Laporan',
          lastMessage: d.last_message || 'Belum ada pesan',
          lastMessageTime: d.last_message_time ? new Date(d.last_message_time) : new Date(d.created_at),
          unreadCount: 0,
          isOnline: false,
          type: d.report_type || 'found',
        };
      });
      setChats(mappedChats);
    }
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    fetchChats();

    if (!user?.id) return undefined;

    const channel = supabase.channel(`public:chats:${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chats' }, (payload) => {
        const row = payload?.new || payload?.old;
        if (!row?.participants || row.participants.includes(user.id)) {
          fetchChats();
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, fetchChats]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return chats;
    return chats.filter(c =>
      c.otherUserName.toLowerCase().includes(q) ||
      c.reportTitle.toLowerCase().includes(q)
    );
  }, [chats, search]);

  const totalUnread = useMemo(
    () => chats.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    [chats]
  );

  const renderChatItem = useCallback(
    ({ item }) => (
      <ChatItem
        item={item}
        colors={colors}
        onPress={() => navigation.navigate('Chat', {
          chatId: item.id,
          reportTitle: item.reportTitle,
          otherUserId: item.otherUserId,
          otherUserName: item.otherUserName,
        })}
      />
    ),
    [navigation, colors]
  );

  const renderSeparator = useCallback(
    () => <View style={[styles.separator, { backgroundColor: colors.border }]} />,
    [colors.border]
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={[colors.headerBackground, colors.background]}
        style={[styles.header, { paddingTop: Math.max(insets.top + 10, 44) }]}
      >
        <View style={styles.headerTop}>
          <View>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Pesan</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {totalUnread > 0 ? `${totalUnread} pesan belum dibaca` : 'Semua pesan terbaca'}
            </Text>
          </View>
        </View>

        <View style={[styles.searchBar, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
          <Ionicons name="search-outline" size={18} color={colors.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: colors.textPrimary }]}
            placeholder="Cari percakapan..."
            placeholderTextColor={colors.textMuted}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')} style={styles.clearBtn} accessibilityRole="button" accessibilityLabel="Hapus pencarian">
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </LinearGradient>

      {loading ? (
        <View style={styles.center}><ActivityIndicator color={colors.primary} size="large" /></View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={renderChatItem}
          contentContainerStyle={{ paddingBottom: 120 + insets.bottom }}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={renderSeparator}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={7}
          removeClippedSubviews={Platform.OS === 'android'}
          ListEmptyComponent={
            <View style={styles.empty}>
              <LinearGradient
                colors={[COLORS.primary + '20', COLORS.primaryDark + '10']}
                style={styles.emptyIcon}
              >
                <Ionicons name="chatbubbles-outline" size={44} color={colors.primary} />
              </LinearGradient>
              <Text style={[styles.emptyTitle, { color: colors.textSecondary }]}>Belum ada percakapan</Text>
              <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>
                Percakapan muncul saat ada yang mengklaim atau merespons laporanmu
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    paddingHorizontal: SPACING.base,
    paddingBottom: SPACING.base,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.md,
  },
  title: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
    fontSize: TYPOGRAPHY.sizes['2xl'],
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    height: 44,
    gap: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    color: COLORS.textPrimary,
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.base,
  },
  clearBtn: {
    minWidth: 32,
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  separator: { height: 1, backgroundColor: COLORS.border, marginLeft: 76 },
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.md,
    gap: SPACING.md,
  },
  chatItemUnread: {
    backgroundColor: COLORS.primary + '08',
  },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: 'white',
    fontFamily: TYPOGRAPHY.fontFamily.bold,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 1, right: 1,
    width: 12, height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.found,
    borderWidth: 2,
    borderColor: COLORS.background,
  },
  chatInfo: { flex: 1 },
  chatTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  chatName: {
    fontFamily: TYPOGRAPHY.fontFamily.medium,
    fontSize: TYPOGRAPHY.sizes.base,
    color: COLORS.textPrimary,
  },
  chatNameBold: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
  },
  chatTime: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.xs,
    color: COLORS.textMuted,
  },
  chatTagRow: { marginBottom: 3 },
  typeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
  },
  typeTagText: {
    fontFamily: TYPOGRAPHY.fontFamily.medium,
    fontSize: 10,
    maxWidth: 200,
  },
  lastMessage: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textSecondary,
  },
  lastMessageBold: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    color: COLORS.textPrimary,
  },
  badge: {
    minWidth: 22, height: 22,
    borderRadius: 11,
    alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 6,
  },
  badgeText: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
    fontSize: 11,
    color: 'white',
  },
  empty: {
    alignItems: 'center',
    paddingTop: 80,
    paddingHorizontal: SPACING['2xl'],
  },
  emptyIcon: {
    width: 88, height: 88,
    borderRadius: 44,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  emptyTitle: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.lg,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  emptySubtitle: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
});
