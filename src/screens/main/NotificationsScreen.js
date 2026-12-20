import React, { useRef, useState, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity, Animated, Platform,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, TYPOGRAPHY, RADIUS } from '../../constants/theme';
import { getNotificationMeta } from '../../constants/notificationTypes';
import { useNotifications } from '../../context/NotificationContext';
import { useAppState } from '../../context/AppStateContext';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/id';

dayjs.extend(relativeTime);
dayjs.locale('id');

const NotifCard = React.memo(function NotifCard({ item, onPress, colors }) {
  const scale = useRef(new Animated.Value(1)).current;
  const meta = getNotificationMeta(item.type, colors);
  const isUnread = !item.is_read;

  const pressIn = () => Animated.spring(scale, { toValue: 0.98, useNativeDriver: true }).start();
  const pressOut = () => Animated.spring(scale, { toValue: 1, useNativeDriver: true }).start();

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        style={[
          styles.notifCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
          isUnread && styles.notifCardUnread,
        ]}
        onPress={() => onPress(item)}
        onPressIn={pressIn}
        onPressOut={pressOut}
        activeOpacity={0.9}
        accessibilityRole="button"
        accessibilityLabel={`${meta.label}: ${item.title}`}
      >
        <View style={[styles.iconChip, { backgroundColor: meta.bgColor }]}>
          <Ionicons name={meta.icon} size={22} color={meta.iconColor} />
        </View>

        <View style={styles.contentWrap}>
          <View style={styles.topRow}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }, isUnread && styles.cardTitleBold]} numberOfLines={1}>
              {item.title}
            </Text>
            <Text style={[styles.cardTime, { color: colors.textSecondary }]}>
              {item.created_at ? dayjs(item.created_at).fromNow() : ''}
            </Text>
          </View>
          <Text style={[styles.cardBody, { color: colors.textSecondary }]} numberOfLines={3}>
            {item.body}
          </Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
});

export default function NotificationsScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { colors } = useAppState();
  const {
    notifications, unreadCount, loading, error, refresh, markRead, markAllRead,
  } = useNotifications();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }, [refresh]);

  const handlePress = useCallback(async (item) => {
    await markRead(item.id);

    if (item.type === 'new_lost_report' && item.report_id) {
      navigation.navigate('Home', {
        screen: 'ReportDetail',
        params: { reportId: item.report_id },
      });
    }
  }, [markRead, navigation]);

  const renderItem = useCallback(
    ({ item }) => <NotifCard item={item} onPress={handlePress} colors={colors} />,
    [handlePress, colors]
  );

  const showInitialLoading = loading && notifications.length === 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 10, 44) }]}>
        <TouchableOpacity
          style={[styles.circleBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Kembali"
        >
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>

        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Notifikasi</Text>

        <TouchableOpacity
          style={[styles.circleBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={handleRefresh}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Muat ulang notifikasi"
        >
          <Ionicons name="refresh" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      {unreadCount > 0 && (
        <View style={styles.unreadActionRow}>
          <Text style={[styles.unreadCountBadge, { backgroundColor: colors.primaryLight, color: colors.accent }]}>{unreadCount} belum dibaca</Text>
          <TouchableOpacity
            onPress={markAllRead}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Tandai semua notifikasi dibaca"
          >
            <Text style={[styles.markReadText, { color: colors.textSecondary }]}>Tandai semua dibaca</Text>
          </TouchableOpacity>
        </View>
      )}

      {showInitialLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.centerText, { color: colors.textSecondary }]}>Memuat notifikasi...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <View style={[styles.emptyIconWrap, { backgroundColor: colors.surfaceElevated }]}>
            <Ionicons name="cloud-offline-outline" size={40} color={colors.textSecondary} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>Notifikasi gagal dimuat</Text>
          <Text style={[styles.emptySub, { color: colors.textSecondary }]}>{error}</Text>
          <TouchableOpacity
            style={[styles.retryBtn, { backgroundColor: colors.primary }]}
            onPress={handleRefresh}
            activeOpacity={0.8}
            accessibilityRole="button"
          >
            <Text style={styles.retryText}>Coba lagi</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={[styles.listContent, { paddingBottom: 120 + insets.bottom }]}
          showsVerticalScrollIndicator={false}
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
            <View style={styles.emptyWrap}>
              <View style={[styles.emptyIconWrap, { backgroundColor: colors.surfaceElevated }]}>
                <Ionicons name="notifications-off-outline" size={40} color={colors.textSecondary} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>Belum ada notifikasi</Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                Laporan barang hilang baru akan muncul di sini.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  circleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#ECEEF2',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 2,
  },
  headerTitle: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: 18,
    color: COLORS.textPrimary,
  },
  unreadActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  unreadCountBadge: {
    fontFamily: TYPOGRAPHY.fontFamily.medium,
    fontSize: 12,
    color: COLORS.accent,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  markReadText: {
    fontFamily: TYPOGRAPHY.fontFamily.medium,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 120,
    paddingTop: 4,
  },
  notifCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#EDEFF3',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  notifCardUnread: {
    borderColor: COLORS.primary,
  },
  iconChip: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  contentWrap: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  cardTitle: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: 15,
    color: COLORS.textPrimary,
    flex: 1,
    marginRight: 8,
  },
  cardTitleBold: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
  },
  cardTime: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: 11,
    color: COLORS.textSecondary,
    flexShrink: 0,
  },
  cardBody: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: 13,
    color: '#71717A',
    lineHeight: 18,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingBottom: 80,
  },
  centerText: {
    marginTop: 12,
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
  },
  emptyIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: 16,
    color: COLORS.textPrimary,
    marginBottom: 4,
    textAlign: 'center',
  },
  emptySub: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  retryBtn: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primary,
  },
  retryText: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: 13,
    color: '#1A1916',
  },
});
