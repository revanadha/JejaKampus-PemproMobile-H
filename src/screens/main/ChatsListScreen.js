import React, { useState, useRef, useMemo, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  ActivityIndicator, TextInput, Animated, Platform,
  RefreshControl, Modal, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { useAppState } from '../../context/AppStateContext';
import {
  getChatsForUser,
  getOrCreateChat,
  isLocalChatMode,
  subscribeToUserChats,
  unsubscribeChatChannel,
} from '../../services/chatService';
import { getReports } from '../../services/reportService';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../constants/theme';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/id';
dayjs.extend(relativeTime);
dayjs.locale('id');

const POLL_INTERVAL_MS = 8000;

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
  const isFound = item.reportType === 'found';

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        style={[styles.chatItem, item.unreadCount > 0 && styles.chatItemUnread]}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
        accessibilityRole="button"
        accessibilityLabel={`Buka chat dengan ${item.otherUserName} tentang ${item.reportTitle}`}
      >
        <Avatar
          initial={item.otherUserInitial}
          color={item.avatarColor || COLORS.primary}
          isOnline={item.isOnline}
          borderColor={colors.background}
        />

        <View style={styles.chatInfo}>
          <View style={styles.chatTop}>
            <Text
              style={[
                styles.chatName,
                { color: colors.textPrimary },
                item.unreadCount > 0 && styles.chatNameBold,
              ]}
              numberOfLines={1}
            >
              {item.otherUserName}
            </Text>
            <Text style={[styles.chatTime, { color: colors.textMuted }]}>{lastTime}</Text>
          </View>

          <View style={styles.chatTagRow}>
            <View
              style={[
                styles.typeTag,
                { backgroundColor: (isFound ? colors.found : colors.lost) + '20' },
              ]}
            >
              <Ionicons
                name={isFound ? 'checkmark-circle' : 'alert-circle'}
                size={11}
                color={isFound ? colors.found : colors.lost}
              />
              <Text
                style={[
                  styles.typeTagText,
                  { color: isFound ? colors.found : colors.lost },
                ]}
                numberOfLines={1}
              >
                {item.reportTitle}
              </Text>
            </View>
          </View>

          <Text
            style={[
              styles.lastMessage,
              { color: colors.textSecondary },
              item.unreadCount > 0 && [styles.lastMessageBold, { color: colors.textPrimary }],
            ]}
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
          <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
        )}
      </TouchableOpacity>
    </Animated.View>
  );
});

export default function ChatsListScreen({ navigation }) {
  const { user, userProfile } = useAuth();
  const { colors } = useAppState();
  const insets = useSafeAreaInsets();
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [search, setSearch] = useState('');

  // New chat picker modal state
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [pickerError, setPickerError] = useState(null);
  const [pickerReports, setPickerReports] = useState([]);
  const [pickerSearch, setPickerSearch] = useState('');
  const [creatingChatId, setCreatingChatId] = useState(null);

  const realtimeSubscribedRef = useRef(false);

  const fetchChats = useCallback(async ({ silent = false } = {}) => {
    if (!user?.id) {
      setChats([]);
      setErrorMsg(null);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    if (!silent) {
      setErrorMsg(null);
    }

    try {
      const { data, error } = await getChatsForUser(user.id);
      if (error) {
        if (!silent) {
          setErrorMsg(error.message || 'Gagal memuat daftar percakapan.');
        }
      } else {
        setChats(
          (data || []).map((chat) => ({
            ...chat,
            avatarColor: chat.reportType === 'found' ? COLORS.foundDark : COLORS.primary,
          }))
        );
        setErrorMsg(null);
      }
    } catch (e) {
      if (!silent) {
        setErrorMsg(e?.message || 'Periksa koneksi internet Anda lalu coba lagi.');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  useFocusEffect(
    useCallback(() => {
      fetchChats();

      if (!user?.id) return undefined;

      realtimeSubscribedRef.current = false;
      const channel = subscribeToUserChats(
        user.id,
        () => {
          fetchChats({ silent: true });
        },
        (status) => {
          realtimeSubscribedRef.current = status === 'SUBSCRIBED';
        }
      );

      let pollTimer = null;
      if (!isLocalChatMode(user.id)) {
        pollTimer = setInterval(() => {
          if (!realtimeSubscribedRef.current) {
            fetchChats({ silent: true });
          }
        }, POLL_INTERVAL_MS);
      }

      return () => {
        if (pollTimer) clearInterval(pollTimer);
        unsubscribeChatChannel(channel);
        realtimeSubscribedRef.current = false;
      };
    }, [user?.id, fetchChats])
  );

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchChats();
  }, [fetchChats]);

  const loadPickerReports = useCallback(async () => {
    setPickerLoading(true);
    setPickerError(null);
    try {
      const { data, error } = await getReports({ limit: 40 });
      if (error) {
        setPickerError(error.message || 'Gagal memuat daftar laporan.');
        setPickerReports([]);
      } else {
        const available = (data || []).filter(
          (r) => r.status !== 'resolved' && r.author_id && r.author_id !== user?.id
        );
        setPickerReports(available);
      }
    } catch (e) {
      setPickerError(e?.message || 'Gagal memuat daftar laporan.');
      setPickerReports([]);
    } finally {
      setPickerLoading(false);
    }
  }, [user?.id]);

  const openNewChatPicker = useCallback(() => {
    setPickerSearch('');
    setPickerVisible(true);
    loadPickerReports();
  }, [loadPickerReports]);

  const handleSelectReportForChat = useCallback(
    async (report) => {
      if (creatingChatId) return;
      setCreatingChatId(report.id);
      try {
        const { data: chat, error } = await getOrCreateChat({
          report,
          currentUser: user,
          currentUserProfile: userProfile,
        });

        if (error || !chat) {
          Alert.alert('Gagal Memulai Chat', error?.message || 'Tidak dapat membuka percakapan saat ini.');
          return;
        }

        setPickerVisible(false);
        fetchChats({ silent: true });
        navigation.navigate('Chat', {
          chatId: chat.id,
          reportId: chat.reportId || report.id,
          reportTitle: chat.reportTitle || report.title,
          otherUserId: chat.otherUserId,
          otherUserName: chat.otherUserName,
        });
      } catch (e) {
        Alert.alert('Gagal Memulai Chat', e?.message || 'Periksa koneksi internet Anda lalu coba lagi.');
      } finally {
        setCreatingChatId(null);
      }
    },
    [creatingChatId, user, userProfile, fetchChats, navigation]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return chats;
    return chats.filter(
      (c) =>
        c.otherUserName.toLowerCase().includes(q) ||
        c.reportTitle.toLowerCase().includes(q) ||
        c.lastMessage.toLowerCase().includes(q)
    );
  }, [chats, search]);

  const filteredPickerReports = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return pickerReports;
    return pickerReports.filter(
      (r) =>
        String(r.title || '').toLowerCase().includes(q) ||
        String(r.location_name || '').toLowerCase().includes(q) ||
        String(r.author_name || '').toLowerCase().includes(q)
    );
  }, [pickerReports, pickerSearch]);

  const totalUnread = useMemo(
    () => chats.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    [chats]
  );

  const renderChatItem = useCallback(
    ({ item }) => (
      <ChatItem
        item={item}
        colors={colors}
        onPress={() =>
          navigation.navigate('Chat', {
            chatId: item.id,
            reportId: item.reportId,
            reportTitle: item.reportTitle,
            otherUserId: item.otherUserId,
            otherUserName: item.otherUserName,
          })
        }
      />
    ),
    [navigation, colors]
  );

  const renderSeparator = useCallback(
    () => <View style={[styles.separator, { backgroundColor: colors.border }]} />,
    [colors.border]
  );

  const subtitleText =
    totalUnread > 0
      ? `${totalUnread} pesan belum dibaca`
      : chats.length > 0
        ? `${chats.length} percakapan aktif`
        : 'Koordinasi barang hilang & temuan';

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={[colors.headerBackground, colors.background]}
        style={[styles.header, { paddingTop: Math.max(insets.top + 10, 44) }]}
      >
        <View style={styles.headerTop}>
          <View style={{ flex: 1, marginRight: SPACING.sm }}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Pesan</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {subtitleText}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.composeBtn, { backgroundColor: colors.primary }]}
            onPress={openNewChatPicker}
            accessibilityRole="button"
            accessibilityLabel="Mulai chat baru"
          >
            <Ionicons name="create-outline" size={22} color="#1A1916" />
          </TouchableOpacity>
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
            <TouchableOpacity
              onPress={() => setSearch('')}
              style={styles.clearBtn}
              accessibilityRole="button"
              accessibilityLabel="Hapus pencarian"
            >
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </LinearGradient>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : errorMsg ? (
        <View style={styles.empty}>
          <View style={[styles.errorIconWrap, { backgroundColor: colors.lost + '1A' }]}>
            <Ionicons name="cloud-offline-outline" size={38} color={colors.lost} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>Gagal Memuat Pesan</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>{errorMsg}</Text>
          <TouchableOpacity
            style={[styles.ctaBtn, { backgroundColor: colors.primary }]}
            onPress={() => {
              setLoading(true);
              fetchChats();
            }}
            accessibilityRole="button"
            accessibilityLabel="Coba Lagi"
          >
            <Ionicons name="refresh" size={18} color="#1A1916" />
            <Text style={[styles.ctaText, { color: '#1A1916' }]}>Coba Lagi</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={renderChatItem}
          contentContainerStyle={{ paddingBottom: 120 + insets.bottom, flexGrow: filtered.length === 0 ? 1 : 0 }}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={renderSeparator}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={7}
          removeClippedSubviews={Platform.OS === 'android'}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <LinearGradient
                colors={[COLORS.primary + '20', COLORS.primaryDark + '10']}
                style={styles.emptyIcon}
              >
                <Ionicons name="chatbubbles-outline" size={44} color={colors.primary} />
              </LinearGradient>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                {search.trim() ? 'Percakapan tidak ditemukan' : 'Belum ada percakapan'}
              </Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                {search.trim()
                  ? 'Coba kata kunci lain atau hapus pencarian.'
                  : 'Pilih laporan aktif untuk langsung menghubungi pelapor atau penemu.'}
              </Text>
              {!search.trim() && (
                <TouchableOpacity
                  style={[styles.ctaBtn, { backgroundColor: colors.primary }]}
                  onPress={openNewChatPicker}
                  accessibilityRole="button"
                  accessibilityLabel="Mulai Percakapan"
                >
                  <Ionicons name="chatbubble-ellipses-outline" size={18} color="#1A1916" />
                  <Text style={[styles.ctaText, { color: '#1A1916' }]}>Mulai Percakapan</Text>
                </TouchableOpacity>
              )}
            </View>
          }
        />
      )}

      {/* Modal Mulai Percakapan Baru */}
      <Modal
        visible={pickerVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPickerVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                paddingBottom: Math.max(insets.bottom + 16, 24),
              },
            ]}
          >
            <View style={[styles.modalHandle, { backgroundColor: colors.border }]} />
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Mulai Percakapan Baru</Text>
              <TouchableOpacity
                style={[styles.modalCloseBtn, { backgroundColor: colors.surfaceElevated }]}
                onPress={() => setPickerVisible(false)}
                accessibilityRole="button"
                accessibilityLabel="Tutup"
              >
                <Ionicons name="close" size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <View
              style={[
                styles.searchBar,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border, marginBottom: SPACING.md },
              ]}
            >
              <Ionicons name="search-outline" size={18} color={colors.textMuted} />
              <TextInput
                style={[styles.searchInput, { color: colors.textPrimary }]}
                placeholder="Cari judul barang, lokasi, atau pelapor..."
                placeholderTextColor={colors.textMuted}
                value={pickerSearch}
                onChangeText={setPickerSearch}
              />
              {pickerSearch.length > 0 && (
                <TouchableOpacity
                  onPress={() => setPickerSearch('')}
                  style={styles.clearBtn}
                  accessibilityRole="button"
                  accessibilityLabel="Hapus pencarian laporan"
                >
                  <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            {pickerLoading ? (
              <View style={styles.pickerStateBox}>
                <ActivityIndicator color={colors.primary} size="large" />
              </View>
            ) : pickerError ? (
              <View style={styles.pickerStateBox}>
                <Ionicons name="cloud-offline-outline" size={34} color={colors.lost} />
                <Text style={[styles.pickerEmptyText, { color: colors.textSecondary }]}>{pickerError}</Text>
                <TouchableOpacity
                  style={[styles.ctaBtn, { backgroundColor: colors.primary }]}
                  onPress={loadPickerReports}
                  accessibilityRole="button"
                  accessibilityLabel="Muat Ulang Laporan"
                >
                  <Text style={[styles.ctaText, { color: '#1A1916' }]}>Coba Lagi</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <FlatList
                data={filteredPickerReports}
                keyExtractor={(item) => String(item.id)}
                showsVerticalScrollIndicator={false}
                style={{ maxHeight: 380 }}
                ListEmptyComponent={
                  <View style={styles.pickerStateBox}>
                    <Ionicons name="document-text-outline" size={36} color={colors.textMuted} />
                    <Text style={[styles.pickerEmptyText, { color: colors.textSecondary }]}>
                      Belum ada laporan aktif dari pengguna lain untuk dihubungi.
                    </Text>
                  </View>
                }
                renderItem={({ item }) => {
                  const isFound = item.type === 'found';
                  const isCreating = creatingChatId === item.id;
                  return (
                    <TouchableOpacity
                      style={[
                        styles.reportRow,
                        { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                      ]}
                      onPress={() => handleSelectReportForChat(item)}
                      disabled={Boolean(creatingChatId)}
                      accessibilityRole="button"
                      accessibilityLabel={`Chat terkait laporan ${item.title}`}
                    >
                      <View
                        style={[
                          styles.reportRowIcon,
                          { backgroundColor: (isFound ? colors.found : colors.lost) + '20' },
                        ]}
                      >
                        <Ionicons
                          name={isFound ? 'checkmark-circle' : 'alert-circle'}
                          size={20}
                          color={isFound ? colors.found : colors.lost}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.reportRowTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                          {item.title}
                        </Text>
                        <Text style={[styles.reportRowMeta, { color: colors.textSecondary }]} numberOfLines={1}>
                          {item.author_name || 'Pelapor'} · {item.location_name || 'Area kampus'}
                        </Text>
                      </View>
                      {isCreating ? (
                        <ActivityIndicator size="small" color={colors.primary} />
                      ) : (
                        <Ionicons name="chatbubble-outline" size={18} color={colors.primary} />
                      )}
                    </TouchableOpacity>
                  );
                }}
              />
            )}
          </View>
        </View>
      </Modal>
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
    alignItems: 'center',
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
  composeBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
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
    minWidth: 44,
    minHeight: 44,
    marginRight: -10,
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
    minHeight: 72,
  },
  chatItemUnread: {
    backgroundColor: COLORS.primary + '08',
  },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontFamily: TYPOGRAPHY.fontFamily.bold,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.found,
    borderWidth: 2,
    borderColor: COLORS.background,
  },
  chatInfo: { flex: 1 },
  chatTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: 3,
  },
  chatName: {
    flex: 1,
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
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
  },
  typeTagText: {
    fontFamily: TYPOGRAPHY.fontFamily.medium,
    fontSize: 11,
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
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  badgeText: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
    fontSize: 11,
    color: '#FFFFFF',
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING['2xl'],
    paddingVertical: SPACING['3xl'],
  },
  emptyIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  errorIconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  emptyTitle: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.lg,
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: SPACING.lg,
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 46,
    paddingHorizontal: SPACING.xl,
    borderRadius: RADIUS.lg,
  },
  ctaText: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.base,
    color: '#FFFFFF',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  modalSheet: {
    borderTopLeftRadius: RADIUS['2xl'],
    borderTopRightRadius: RADIUS['2xl'],
    borderWidth: 1,
    paddingHorizontal: SPACING.base,
    paddingTop: SPACING.md,
    maxHeight: '80%',
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: SPACING.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  modalTitle: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
    fontSize: TYPOGRAPHY.sizes.lg,
  },
  modalCloseBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerStateBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING['2xl'],
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
  },
  pickerEmptyText: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.sm,
    textAlign: 'center',
    lineHeight: 20,
  },
  reportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    marginBottom: SPACING.sm,
    minHeight: 60,
  },
  reportRowIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportRowTitle: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.base,
  },
  reportRowMeta: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.xs,
    marginTop: 2,
  },
});
