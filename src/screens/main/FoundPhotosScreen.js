import React, { useCallback, useEffect, useState, useRef } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity, Image,
  ActivityIndicator, RefreshControl, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/id';
import { getReports } from '../../services/reportService';
import { useNetwork } from '../../context/NetworkContext';
import { useAppState } from '../../context/AppStateContext';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../constants/theme';

dayjs.extend(relativeTime);
dayjs.locale('id');

export default function FoundPhotosScreen({ navigation }) {
  const { isOnline } = useNetwork();
  const { colors, reportsVersion } = useAppState();
  const insets = useSafeAreaInsets();
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const hasMountedRef = useRef(false);

  const fetchPhotos = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setError(null);
    const { data, error: fetchError } = await getReports({ type: 'found', limit: 100 });

    if (fetchError) {
      if (!silent) setError(fetchError.message || 'Gagal memuat foto temuan.');
    } else {
      const withPhotos = (data || [])
        .filter(report => report.images?.length > 0)
        .map(report => ({
          ...report,
          locationName: report.location_name,
          createdAt: report.created_at,
          photoCount: report.images.length,
        }));
      setPhotos(withPhotos);
      setError(null);
    }

    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    fetchPhotos();
    hasMountedRef.current = true;
  }, [fetchPhotos]);

  useFocusEffect(
    useCallback(() => {
      if (hasMountedRef.current) {
        fetchPhotos({ silent: true });
      }
    }, [fetchPhotos])
  );

  useEffect(() => {
    if (reportsVersion > 0) {
      fetchPhotos({ silent: true });
    }
  }, [reportsVersion, fetchPhotos]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchPhotos();
  }, [fetchPhotos]);

  const renderPhoto = useCallback(
    ({ item }) => (
      <TouchableOpacity
        style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
        onPress={() => navigation.navigate('ReportDetail', { reportId: item.id })}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={`Buka laporan ${item.title}`}
      >
        <Image source={{ uri: item.images[0] }} style={[styles.image, { backgroundColor: colors.surfaceElevated }]} resizeMode="cover" />
        {item.photoCount > 1 && (
          <View style={styles.countBadge}>
            <Ionicons name="images-outline" size={12} color="white" />
            <Text style={styles.countText}>{item.photoCount}</Text>
          </View>
        )}
        <View style={styles.cardInfo}>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]} numberOfLines={1}>{item.title}</Text>
          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={12} color={colors.textMuted} />
            <Text style={[styles.locationText, { color: colors.textMuted }]} numberOfLines={1}>
              {item.locationName || 'Lokasi tidak diketahui'}
            </Text>
          </View>
          <Text style={[styles.timeText, { color: colors.textMuted }]}>
            {item.createdAt ? dayjs(item.createdAt).fromNow() : ''}
          </Text>
        </View>
      </TouchableOpacity>
    ),
    [colors, navigation]
  );

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Memuat foto temuan...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 10, 44) }]}>
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Kembali"
        >
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Foto Temuan</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{photos.length} foto dari laporan temuan</Text>
        </View>
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
          onPress={() => navigation.navigate('CreateReport', { type: 'found' })}
          accessibilityRole="button"
          accessibilityLabel="Buat laporan temuan"
        >
          <Ionicons name="add" size={22} color="#1A1916" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={photos}
        keyExtractor={item => item.id}
        renderItem={renderPhoto}
        numColumns={2}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={[styles.gridContent, { paddingBottom: 120 + insets.bottom }]}
        showsVerticalScrollIndicator={false}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
        removeClippedSubviews={Platform.OS === 'android'}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        ListEmptyComponent={
          error ? (
            <View style={styles.empty}>
              <Ionicons
                name={isOnline ? 'cloud-offline-outline' : 'wifi-outline'}
                size={48}
                color={colors.textMuted}
              />
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                {isOnline ? 'Gagal memuat foto temuan' : 'Tidak ada koneksi'}
              </Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>{error}</Text>
              <TouchableOpacity
                style={[styles.retryBtn, { backgroundColor: colors.primary }]}
                onPress={() => { setLoading(true); fetchPhotos(); }}
                disabled={!isOnline}
                accessibilityRole="button"
              >
                <Text style={[styles.retryText, { color: '#1A1916' }]}>Coba Lagi</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.empty}>
              <Ionicons name="images-outline" size={48} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>Belum ada foto temuan</Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                Foto barang temuan akan muncul di sini setelah ada laporan dengan foto.
              </Text>
              <TouchableOpacity
                style={[styles.createBtn, { backgroundColor: colors.primary }]}
                onPress={() => navigation.navigate('CreateReport', { type: 'found' })}
                accessibilityRole="button"
              >
                <Ionicons name="add" size={18} color="#1A1916" />
                <Text style={[styles.createText, { color: '#1A1916' }]}>Buat Laporan Temuan</Text>
              </TouchableOpacity>
            </View>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    backgroundColor: COLORS.background, gap: SPACING.sm,
  },
  loadingText: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textSecondary,
  },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.md,
    paddingTop: 55, paddingBottom: SPACING.md, paddingHorizontal: SPACING.base,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: COLORS.border,
  },
  headerText: { flex: 1 },
  title: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
    fontSize: TYPOGRAPHY.sizes.xl,
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  addBtn: {
    width: 40, height: 40, borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primary + '20',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: COLORS.primary + '40',
  },
  gridContent: { flexGrow: 1, paddingHorizontal: SPACING.base, paddingBottom: 120 },
  gridRow: { gap: SPACING.sm },
  card: {
    flex: 1, maxWidth: '48.5%', marginBottom: SPACING.sm,
    backgroundColor: COLORS.surface, borderRadius: RADIUS.lg,
    borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden',
  },
  image: { width: '100%', aspectRatio: 1, backgroundColor: COLORS.surfaceElevated },
  countBadge: {
    position: 'absolute', top: SPACING.sm, right: SPACING.sm,
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: 'rgba(17,24,39,0.75)',
    paddingHorizontal: 7, paddingVertical: 3, borderRadius: RADIUS.full,
  },
  countText: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: 10, color: 'white',
  },
  cardInfo: { padding: SPACING.sm },
  cardTitle: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.sm, color: COLORS.textPrimary,
  },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 4 },
  locationText: {
    flex: 1, fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: 10, color: COLORS.textMuted,
  },
  timeText: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: 10, color: COLORS.textMuted, marginTop: 3,
  },
  empty: {
    alignItems: 'center', justifyContent: 'center',
    paddingTop: 80, paddingHorizontal: SPACING['2xl'], gap: SPACING.sm,
  },
  emptyTitle: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.lg, color: COLORS.textSecondary,
    marginTop: SPACING.sm,
  },
  emptySubtitle: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.sm, color: COLORS.textMuted,
    textAlign: 'center', lineHeight: 20,
  },
  retryBtn: {
    marginTop: SPACING.sm, paddingHorizontal: SPACING.xl,
    paddingVertical: 10, borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
  },
  retryText: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.sm, color: COLORS.textPrimary,
  },
  createBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    marginTop: SPACING.sm, paddingHorizontal: SPACING.lg,
    paddingVertical: 10, borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
  },
  createText: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.sm, color: COLORS.textPrimary,
  },
});
