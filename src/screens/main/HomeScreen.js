import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, TextInput, RefreshControl, ScrollView,
  ActivityIndicator, Image, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase, USE_MOCK } from '../../config/supabase';
import { getReports } from '../../services/reportService';
import { useAuth } from '../../context/AuthContext';
import { useAppState } from '../../context/AppStateContext';
import { useNetwork } from '../../context/NetworkContext';
import { useNotifications } from '../../context/NotificationContext';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS, CATEGORIES, SHADOWS } from '../../constants/theme';
import ReportCard from '../../components/ReportCard';
import FilterModal from '../../components/FilterModal';

export default function HomeScreen({ navigation }) {
  const { userProfile } = useAuth();
  const { preferences, resumeEventId, colors, isDarkMode, reportsVersion } = useAppState();
  const { isOnline } = useNetwork();
  const { unreadCount } = useNotifications();
  const insets = useSafeAreaInsets();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState(null);
  const [activeType, setActiveType] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilter, setShowFilter] = useState(false);
  const [filters, setFilters] = useState({ location: null, dateRange: null });
  const hasMountedRef = useRef(false);

  const fetchReports = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setFetchError(null);
    const { data, error } = await getReports({
      type: activeType !== 'all' ? activeType : undefined,
      category: selectedCategory || undefined,
      location_id: filters.location || undefined,
      limit: 50,
    });

    if (error) {
      if (!silent) setFetchError(error.message || 'Gagal memuat laporan.');
    } else if (data) {
      const mappedData = data.map(d => ({
        ...d,
        locationId: d.location_id,
        locationName: d.location_name,
        authorName: d.author_name,
        authorRole: d.author_role,
        createdAt: { toDate: () => new Date(d.created_at) },
        dropOffStatus: d.drop_off_status,
        dropOffLocationName: d.drop_off_location_name,
        hasDropOff: d.has_drop_off,
      }));
      setReports(mappedData);
    }
    setLoading(false);
    setRefreshing(false);
  }, [activeType, selectedCategory, filters.location]);

  useEffect(() => {
    if (USE_MOCK) {
      setReports([
        {
          id: 'demo-1',
          type: 'found',
          title: 'Kunci Motor Honda Beat (Gantungan Biru)',
          description: 'Ditemukan di bangku panjang area parkiran motor barat, sudah dititipkan di Pos Satpam Utama.',
          locationId: 'parkir_barat',
          locationName: 'Area Parkir Barat',
          category: 'kunci',
          createdAt: { toDate: () => new Date() },
          status: 'active',
          authorName: 'Admin JejaKampus',
          authorRole: 'admin',
          hasDropOff: true,
          dropOffStatus: 'received',
          dropOffLocationName: 'Pos Satpam Utama (Gerbang Depan)',
          images: [],
        },
        {
          id: 'demo-2',
          type: 'found',
          title: 'KTM & Kartu ATM a.n. Raka Pratama',
          description: 'Ditemukan terselip di meja baca lantai 2 Perpustakaan Pusat UMM.',
          locationId: 'perpus_pusat',
          locationName: 'Perpustakaan Pusat UMM',
          category: 'dokumen',
          createdAt: { toDate: () => new Date(Date.now() - 3600000) },
          status: 'active',
          authorName: 'Admin JejaKampus',
          authorRole: 'admin',
          hasDropOff: true,
          dropOffStatus: 'received',
          dropOffLocationName: 'Pos Satpam Perpustakaan',
          images: [],
        },
        {
          id: 'demo-3',
          type: 'found',
          title: 'Tumbler Hitam Matte 500ml',
          description: 'Tertinggal di meja pojok Kantin Danau UMM setelah jam makan siang.',
          locationId: 'kantin_a',
          locationName: 'Kantin Danau UMM',
          category: 'lainnya',
          createdAt: { toDate: () => new Date(Date.now() - 7200000) },
          status: 'active',
          authorName: 'Mahasiswa Demo UMM',
          authorRole: 'mahasiswa',
          images: [],
        },
        {
          id: 'demo-4',
          type: 'found',
          title: 'Kacamata Minus Frame Tortoise + Case Abu',
          description: 'Ditemukan di ruang tunggu lantai 1 GKB 2 lengkap beserta lap lensa.',
          locationId: 'gkb2',
          locationName: 'GKB 2',
          category: 'aksesoris',
          createdAt: { toDate: () => new Date(Date.now() - 10800000) },
          status: 'active',
          authorName: 'Admin JejaKampus',
          authorRole: 'admin',
          images: [],
        },
        {
          id: 'demo-5',
          type: 'lost',
          title: 'Dompet Kulit Cokelat & STNK Motor',
          description: 'Diduga terjatuh di sekitar koridor lantai 3 GKB 3 menuju tangga timur.',
          locationId: 'gkb3',
          locationName: 'GKB 3',
          category: 'dompet',
          createdAt: { toDate: () => new Date(Date.now() - 14400000) },
          status: 'active',
          authorName: 'Mahasiswa Demo UMM',
          authorRole: 'mahasiswa',
          images: [],
        },
        {
          id: 'demo-6',
          type: 'lost',
          title: 'Buku Catatan Algoritma & Binder Biru',
          description: 'Tertinggal di laci meja baris tengah ruang kuliah GKB 1 lantai 2.',
          locationId: 'gkb1',
          locationName: 'GKB 1',
          category: 'buku',
          createdAt: { toDate: () => new Date(Date.now() - 18000000) },
          status: 'active',
          authorName: 'Admin JejaKampus',
          authorRole: 'admin',
          images: [],
        },
      ]);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    fetchReports();
    hasMountedRef.current = true;

    const channel = supabase.channel('public:reports')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, (payload) => {
        if (payload?.eventType === 'DELETE' && payload?.old?.id) {
          setReports((prev) => prev.filter((r) => r.id !== payload.old.id));
        }
        fetchReports({ silent: true });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchReports]);

  useFocusEffect(
    useCallback(() => {
      if (!USE_MOCK && hasMountedRef.current) {
        fetchReports({ silent: true });
      }
    }, [fetchReports])
  );

  useEffect(() => {
    if (reportsVersion > 0 && !USE_MOCK) {
      fetchReports({ silent: true });
    }
  }, [reportsVersion, fetchReports]);

  useEffect(() => {
    if (resumeEventId > 0 && !USE_MOCK) {
      const timer = setTimeout(() => {
        fetchReports({ silent: true });
      }, 500);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [resumeEventId, fetchReports]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (preferences?.language === 'English') {
      if (hour < 12) return 'Good Morning';
      if (hour < 18) return 'Good Afternoon';
      return 'Good Evening';
    }
    if (hour < 11) return 'Selamat Pagi';
    if (hour < 15) return 'Selamat Siang';
    if (hour < 18) return 'Selamat Sore';
    return 'Selamat Malam';
  };

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const now = Date.now();
    const maxAgeMs =
      filters.dateRange === 'today'
        ? 24 * 60 * 60 * 1000
        : filters.dateRange === 'week'
          ? 7 * 24 * 60 * 60 * 1000
          : filters.dateRange === 'month'
            ? 30 * 24 * 60 * 60 * 1000
            : null;

    return reports.filter((r) => {
      if (query) {
        const matchTitle = r.title?.toLowerCase().includes(query);
        const matchDesc = r.description?.toLowerCase().includes(query);
        const matchLoc = r.locationName?.toLowerCase().includes(query);
        if (!matchTitle && !matchDesc && !matchLoc) return false;
      }
      if (maxAgeMs) {
        const createdDate = r.createdAt?.toDate ? r.createdAt.toDate() : null;
        if (createdDate && now - createdDate.getTime() > maxAgeMs) return false;
      }
      return true;
    });
  }, [reports, searchQuery, filters.dateRange]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchReports();
  }, [activeType, selectedCategory, filters]);

  const QUICK_ACTIONS = useMemo(
    () => [
      {
        id: 'report_lost',
        label: 'Lapor Hilang',
        icon: 'search',
        isDark: true,
        isActive: false,
        onPress: () => navigation.navigate('CreateReport', { type: 'lost' }),
      },
      {
        id: 'report_found',
        label: 'Lapor Temuan',
        icon: 'camera-outline',
        isDark: false,
        isActive: false,
        onPress: () => navigation.navigate('CreateReport', { type: 'found' }),
      },
      {
        id: 'found_photos',
        label: 'Foto Temuan',
        icon: 'images-outline',
        isDark: false,
        isActive: false,
        onPress: () => navigation.navigate('FoundPhotos'),
      },
      {
        id: 'status_found',
        label: 'Status Temuan',
        icon: 'checkmark-circle-outline',
        isDark: false,
        isActive: activeType === 'found',
        onPress: () => setActiveType((prev) => (prev === 'found' ? 'all' : 'found')),
      },
    ],
    [navigation, activeType]
  );

  const renderReportItem = useCallback(
    ({ item }) => (
      <ReportCard
        report={item}
        onPress={() => navigation.navigate('ReportDetail', { reportId: item.id })}
      />
    ),
    [navigation]
  );

  const renderHeader = () => (
    <View style={[styles.headerContainer, { paddingTop: Math.max(insets.top + 10, 44) }]}>
      {/* Top Editorial Greeting Header */}
      <View style={styles.topBar}>
        <View style={styles.userTexts}>
          <Text style={[styles.greetingSubtext, { color: colors.textSecondary }]}>
            {getGreeting()}
          </Text>
          <Text style={[styles.greetingName, { color: colors.textPrimary }]} numberOfLines={1}>
            Halo, {userProfile?.display_name || 'Mahasiswa UMM'}
          </Text>
        </View>

        <View style={styles.topBarActions}>
          <TouchableOpacity
            style={[styles.notifBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => navigation.navigate('Notifications')}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Buka notifikasi"
          >
            <Ionicons name="notifications-outline" size={21} color={colors.textPrimary} />
            {unreadCount > 0 && (
              <View style={[styles.notifBadge, { borderColor: colors.surface }]}>
                <Text style={styles.notifBadgeText}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.avatar, { backgroundColor: colors.primary }]}
            onPress={() => navigation.navigate('Profile')}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Buka profil"
          >
            {userProfile?.photo_url ? (
              <Image source={{ uri: userProfile.photo_url }} style={styles.avatarImg} />
            ) : (
              <Text style={styles.avatarLetter}>
                {(userProfile?.display_name || 'U')[0].toUpperCase()}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Search Bar with Yellow Filter Button */}
      <View style={styles.searchRow}>
        <View style={[styles.searchInputWrap, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Ionicons name="search-outline" size={19} color={colors.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: colors.textPrimary }]}
            placeholder="Cari barang hilang, kategori, lokasi..."
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>
        <TouchableOpacity
          style={[styles.filterBtn, { backgroundColor: colors.primary }]}
          onPress={() => setShowFilter(true)}
          activeOpacity={0.85}
        >
          <Ionicons name="options-outline" size={20} color="#1A1916" />
        </TouchableOpacity>
      </View>

      {/* Quick Action Grid (4 Horizontal Buttons) */}
      <View style={styles.quickActionsRow}>
        {QUICK_ACTIONS.map(action => (
          <TouchableOpacity
            key={action.id}
            style={styles.actionItem}
            onPress={action.onPress}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            accessibilityState={action.id === 'status_found' ? { selected: action.isActive } : undefined}
          >
            <View
              style={[
                styles.actionIconBox,
                action.isDark
                  ? { backgroundColor: isDarkMode ? colors.primary : '#1A1916' }
                  : [styles.actionIconWhite, { backgroundColor: colors.surface, borderColor: colors.border }],
                action.isActive && {
                  backgroundColor: colors.tintFound,
                  borderColor: colors.foundText,
                  borderWidth: 1.5,
                },
              ]}
            >
              <Ionicons
                name={action.icon}
                size={22}
                color={
                  action.isActive
                    ? colors.foundText
                    : action.isDark
                      ? isDarkMode ? '#1A1916' : colors.primary
                      : colors.textPrimary
                }
              />
            </View>
            <Text
              style={[
                styles.actionLabel,
                { color: action.isActive ? colors.foundText : colors.textSecondary },
                action.isActive && styles.actionLabelActive,
              ]}
              numberOfLines={1}
            >
              {action.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Warm Editorial Hero Card */}
      <TouchableOpacity
        style={[styles.calloutBanner, { backgroundColor: colors.heroCard }]}
        onPress={() => navigation.navigate('CreateReport', { type: 'found' })}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Menemukan barang di kampus? Lapor Temuan"
      >
        <View style={styles.calloutTextCol}>
          <Text style={[styles.calloutTitle, { color: colors.heroCardText }]}>
            Menemukan barang di kampus?
          </Text>
          <Text style={[styles.calloutDesc, { color: colors.heroCardSub }]}>
            Laporkan segera atau titipkan ke Pos Satpam terdekat agar pemiliknya cepat menemukan.
          </Text>
          <View style={[styles.calloutCtaPill, { backgroundColor: colors.surface }]}>
            <Text style={[styles.calloutCtaText, { color: colors.textPrimary }]}>
              Lapor Temuan
            </Text>
          </View>
        </View>
        <View style={[styles.calloutIconBox, { backgroundColor: colors.tintWarm }]}>
          <Ionicons name="shield-checkmark-outline" size={26} color={colors.heroCardText} />
        </View>
      </TouchableOpacity>

      {/* Section: Laporan Terbaru (Nearby Lost Items) */}
      <View style={styles.sectionHeaderRow}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Laporan Terbaru</Text>
        <TouchableOpacity onPress={() => setActiveType('all')}>
          <Text style={[styles.seeAllText, { color: colors.primaryDark }]}>Lihat Semua</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.nearbyScroll}
      >
        {reports.slice(0, 5).map(item => (
          <TouchableOpacity
            key={`nearby-${item.id}`}
            style={[styles.nearbyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => navigation.navigate('ReportDetail', { reportId: item.id })}
            activeOpacity={0.85}
          >
            {item.images?.length > 0 ? (
              <Image source={{ uri: item.images[0] }} style={styles.nearbyImage} />
            ) : (
              <View style={[styles.nearbyImageFallback, { backgroundColor: colors.surfaceElevated }]}>
                <Ionicons
                  name={item.type === 'lost' ? 'search' : 'checkmark-circle'}
                  size={30}
                  color={item.type === 'lost' ? colors.lost : colors.found}
                />
              </View>
            )}
            <View style={styles.nearbyContent}>
              <Text style={[styles.nearbyTitle, { color: colors.textPrimary }]} numberOfLines={1}>{item.title}</Text>
              <View style={styles.nearbyLocRow}>
                <Ionicons name="location-outline" size={12} color={colors.textMuted} />
                <Text style={[styles.nearbyLocText, { color: colors.textSecondary }]} numberOfLines={1}>
                  {item.locationName || 'Kampus III UMM'}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Section: Kategori Populer (Trending Categories) */}
      <View style={styles.sectionHeaderRow}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Kategori Populer</Text>
        <TouchableOpacity onPress={() => setSelectedCategory(null)}>
          <Text style={[styles.seeAllText, { color: colors.primaryDark }]}>Reset</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryScroll}
      >
        <TouchableOpacity
          style={[
            styles.catPill,
            { backgroundColor: colors.surface, borderColor: colors.border },
            !selectedCategory && styles.catPillActive,
          ]}
          onPress={() => setSelectedCategory(null)}
        >
          <Text style={[styles.catPillText, { color: colors.textSecondary }, !selectedCategory && styles.catPillTextActive]}>
            Semua
          </Text>
        </TouchableOpacity>
        {CATEGORIES.map(cat => {
          const isSelected = selectedCategory === cat.id;
          return (
            <TouchableOpacity
              key={cat.id}
              style={[
                styles.catPill,
                { backgroundColor: colors.surface, borderColor: colors.border },
                isSelected && styles.catPillActive,
              ]}
              onPress={() => setSelectedCategory(isSelected ? null : cat.id)}
            >
              <Ionicons
                name={cat.icon}
                size={14}
                color={isSelected ? '#18181B' : colors.textSecondary}
              />
              <Text style={[styles.catPillText, { color: colors.textSecondary }, isSelected && styles.catPillTextActive]}>
                {cat.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Feed List Title */}
      <View style={styles.feedHeaderRow}>
        <Text style={[styles.feedTitle, { color: colors.textPrimary }]}>
          {activeType === 'found'
            ? `${filtered.length} Laporan Temuan`
            : activeType === 'lost'
              ? `${filtered.length} Laporan Hilang`
              : `${filtered.length} Laporan Kampus`}
        </Text>
        {activeType !== 'all' && (
          <TouchableOpacity
            onPress={() => setActiveType('all')}
            style={styles.clearTypeBtn}
            accessibilityRole="button"
            accessibilityLabel="Tampilkan semua laporan"
          >
            <Text style={[styles.seeAllText, { color: colors.primaryDark }]}>Tampilkan Semua</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={filtered}
        keyExtractor={item => item.id}
        renderItem={renderReportItem}
        ListHeaderComponent={renderHeader()}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        contentContainerStyle={[styles.listContent, { paddingBottom: 96 + insets.bottom }]}
        showsVerticalScrollIndicator={false}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
        removeClippedSubviews={Platform.OS === 'android'}
        ListEmptyComponent={
          fetchError ? (
            <View style={styles.empty}>
              <Ionicons
                name={isOnline ? 'cloud-offline-outline' : 'wifi-outline'}
                size={52}
                color={colors.textMuted}
              />
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                {isOnline ? 'Gagal memuat data' : 'Tidak ada koneksi'}
              </Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>{fetchError}</Text>
              <TouchableOpacity
                style={[styles.retryBtn, { backgroundColor: colors.primary }]}
                onPress={() => { setLoading(true); fetchReports(); }}
                disabled={!isOnline}
              >
                <Text style={styles.retryBtnText}>Coba Lagi</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.empty}>
              <Ionicons name="file-tray-outline" size={52} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>Tidak ada laporan</Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>Belum ada laporan yang sesuai filter.</Text>
            </View>
          )
        }
      />

      <FilterModal
        visible={showFilter}
        onClose={() => setShowFilter(false)}
        onApply={setFilters}
        currentFilters={filters}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  listContent: {
    paddingBottom: 110, // Ruang untuk dock floating tab bar
  },
  headerContainer: {
    paddingTop: 54,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.base,
    marginBottom: SPACING.base,
    gap: SPACING.sm,
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  avatarLetter: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
    fontSize: 17,
    color: '#1A1916',
  },
  userTexts: {
    flex: 1,
    justifyContent: 'center',
  },
  greetingSubtext: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  greetingName: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
    fontSize: 22,
    letterSpacing: -0.3,
    color: COLORS.textPrimary,
  },
  notifBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  notifBadge: {
    position: 'absolute',
    top: 6,
    right: 5,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: COLORS.lostDark,
    borderWidth: 1.5,
    borderColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifBadgeText: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: 10,
    lineHeight: 12,
    color: '#FFFFFF',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.base,
    gap: SPACING.sm,
    marginBottom: SPACING.base,
  },
  searchInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.md,
    height: 48,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.sm,
    ...SHADOWS.sm,
  },
  searchInput: {
    flex: 1,
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  filterBtn: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.sm,
  },
  quickActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.base,
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  actionItem: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  actionIconBox: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.sm,
  },
  actionIconDark: {
    backgroundColor: '#18181B',
  },
  actionIconWhite: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  actionLabel: {
    fontFamily: TYPOGRAPHY.fontFamily.medium,
    fontSize: 11,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  actionLabelActive: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
  },
  calloutBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.heroCard,
    marginHorizontal: SPACING.base,
    borderRadius: 22,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    gap: SPACING.md,
  },
  calloutTextCol: {
    flex: 1,
    gap: 6,
  },
  calloutTitle: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
    fontSize: 17,
    lineHeight: 22,
  },
  calloutDesc: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  calloutCtaPill: {
    alignSelf: 'flex-start',
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: SPACING.base,
    borderRadius: RADIUS.full,
    marginTop: 6,
  },
  calloutCtaText: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: 13,
  },
  calloutIconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.base,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
    fontSize: 17,
    color: COLORS.textPrimary,
  },
  seeAllText: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: 12,
    color: COLORS.primaryDark,
  },
  nearbyScroll: {
    paddingHorizontal: SPACING.base,
    gap: SPACING.md,
    paddingBottom: SPACING.base,
  },
  nearbyCard: {
    width: 175,
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    ...SHADOWS.sm,
  },
  nearbyImage: {
    width: '100%',
    height: 110,
    backgroundColor: COLORS.surfaceElevated,
  },
  nearbyImageFallback: {
    width: '100%',
    height: 110,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nearbyContent: {
    padding: SPACING.sm + 2,
    gap: 4,
  },
  nearbyTitle: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  nearbyLocRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  nearbyLocText: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: 11,
    color: COLORS.textMuted,
    flex: 1,
  },
  categoryScroll: {
    paddingHorizontal: SPACING.base,
    gap: SPACING.sm,
    paddingBottom: SPACING.base,
  },
  catPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  catPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  catPillText: {
    fontFamily: TYPOGRAPHY.fontFamily.medium,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  catPillTextActive: {
    color: '#18181B',
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
  },
  feedHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.base,
    marginBottom: SPACING.sm,
    marginTop: SPACING.xs,
  },
  clearTypeBtn: {
    minHeight: 44,
    justifyContent: 'center',
    paddingLeft: SPACING.sm,
  },
  feedTitle: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  empty: {
    alignItems: 'center',
    paddingTop: 50,
    paddingHorizontal: SPACING['2xl'],
  },
  emptyTitle: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
  },
  emptySubtitle: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
  retryBtn: {
    marginTop: SPACING.md,
    paddingHorizontal: SPACING.xl,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
  },
  retryBtnText: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.sm,
    color: '#18181B',
  },
});
