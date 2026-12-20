import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Alert, ActivityIndicator, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../context/AuthContext';
import { useAppState } from '../../context/AppStateContext';
import { useNetwork } from '../../context/NetworkContext';
import { useNotifications } from '../../context/NotificationContext';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../constants/theme';
import { getMyReports, deleteReport } from '../../services/reportService';
import dayjs from 'dayjs';

const ROLE_LABELS = {
  mahasiswa: 'Mahasiswa',
  dosen: 'Dosen',
  karyawan: 'Karyawan',
};

function MenuItem({ icon, label, subtitle, onPress, last, badge, danger }) {
  const { colors } = useAppState();
  return (
    <TouchableOpacity
      style={[
        styles.menuItem,
        !last && [styles.menuItemBorder, { borderBottomColor: colors.borderLight }],
      ]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View
        style={[
          styles.menuItemIcon,
          { backgroundColor: danger ? colors.tintLost : colors.surfaceElevated },
        ]}
      >
        <Ionicons
          name={icon}
          size={19}
          color={danger ? colors.lostText : colors.textPrimary}
        />
      </View>
      <View style={styles.menuItemInfo}>
        <Text
          style={[
            styles.menuItemText,
            { color: danger ? colors.lostText : colors.textPrimary },
          ]}
        >
          {label}
        </Text>
        {subtitle ? (
          <Text style={[styles.menuItemSub, { color: colors.textSecondary }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={styles.menuItemRight}>
        {badge ? (
          <View style={[styles.menuBadge, { backgroundColor: colors.primary }]}>
            <Text style={styles.menuBadgeText}>{badge}</Text>
          </View>
        ) : null}
        <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
      </View>
    </TouchableOpacity>
  );
}

function ReportCard({ report, onPress, onLongPress, onDelete, deleting }) {
  const { colors } = useAppState();
  const isLost = report.type === 'lost';
  const isResolved = report.status === 'resolved';
  const badgeBg = isResolved
    ? colors.tintFound
    : isLost
      ? colors.tintLost
      : colors.tintWarm;
  const badgeFg = isResolved
    ? colors.foundText
    : isLost
      ? colors.lostText
      : colors.primaryDark;
  const statusLabel = isResolved
    ? 'Selesai'
    : report.status === 'claimed'
      ? 'Diklaim'
      : 'Aktif';

  return (
    <TouchableOpacity
      style={[styles.reportCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.75}
      accessibilityRole="button"
      accessibilityLabel={`Buka laporan ${report.title}`}
    >
      <View style={styles.reportInfo}>
        <Text style={[styles.reportTitle, { color: colors.textPrimary }]} numberOfLines={1}>
          {report.title}
        </Text>
        <Text style={[styles.reportMeta, { color: colors.textSecondary }]} numberOfLines={1}>
          {report.locationName || 'Kampus UMM'} · {isLost ? 'Hilang' : 'Ditemukan'}
        </Text>
      </View>
      <View style={[styles.statusBadge, { backgroundColor: badgeBg }]}>
        <Text style={[styles.statusText, { color: badgeFg }]}>{statusLabel}</Text>
      </View>
      <TouchableOpacity
        style={[styles.deleteReportBtn, { backgroundColor: colors.tintLost }]}
        onPress={onDelete}
        disabled={deleting}
        accessibilityRole="button"
        accessibilityLabel={`Hapus laporan ${report.title}`}
      >
        {deleting ? (
          <ActivityIndicator size="small" color={colors.lostText} />
        ) : (
          <Ionicons name="trash-outline" size={18} color={colors.lostText} />
        )}
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

export default function ProfileScreen({ navigation }) {
  const { user, userProfile, logout } = useAuth();
  const { colors, reportsVersion, notifyReportsChanged } = useAppState();
  const { isOnline } = useNetwork();
  const { unreadCount } = useNotifications();
  const insets = useSafeAreaInsets();
  const [myReports, setMyReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [showAllReports, setShowAllReports] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const hasMountedRef = useRef(false);

  const fetchMyReports = useCallback(async ({ silent = false } = {}) => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    if (!silent) setFetchError(null);
    const { data, error } = await getMyReports(user.id);
    if (error) {
      if (!silent) setFetchError(error.message || 'Gagal memuat laporan.');
    } else if (data) {
      setMyReports(
        data.map((d) => ({
          ...d,
          locationName: d.location_name,
        }))
      );
      setFetchError(null);
    }
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) {
      setLoading(false);
      return undefined;
    }

    fetchMyReports();
    hasMountedRef.current = true;

    const channel = supabase
      .channel(`public:reports_profile_${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, (payload) => {
        if (payload?.eventType === 'DELETE' && payload?.old?.id) {
          setMyReports((prev) => prev.filter((r) => r.id !== payload.old.id));
        }
        fetchMyReports({ silent: true });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, fetchMyReports]);

  useFocusEffect(
    useCallback(() => {
      if (hasMountedRef.current && user?.id) {
        fetchMyReports({ silent: true });
      }
    }, [user?.id, fetchMyReports])
  );

  useEffect(() => {
    if (reportsVersion > 0 && user?.id) {
      fetchMyReports({ silent: true });
    }
  }, [reportsVersion, user?.id, fetchMyReports]);

  const handleLogout = () => {
    Alert.alert('Keluar', 'Apakah kamu yakin ingin keluar dari akun ini?', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: logout },
    ]);
  };

  const handleDeleteReport = useCallback(
    (reportId, title) => {
      if (deletingId) return;
      if (!isOnline) {
        Alert.alert('Tidak Ada Koneksi', 'Hubungkan ke internet untuk menghapus laporan.');
        return;
      }
      Alert.alert(
        'Hapus Permanen',
        `Laporan "${title}" akan dihapus permanen dari database. Lanjutkan?`,
        [
          { text: 'Batal', style: 'cancel' },
          {
            text: 'Hapus',
            style: 'destructive',
            onPress: async () => {
              setDeletingId(reportId);
              try {
                const { error } = await deleteReport(reportId);
                if (error) {
                  Alert.alert('Gagal Menghapus', error.message || 'Tidak dapat menghapus laporan.');
                } else {
                  setMyReports((prev) => prev.filter((r) => r.id !== reportId));
                  notifyReportsChanged();
                }
              } catch (e) {
                Alert.alert('Gagal Menghapus', e?.message || 'Tidak dapat menghapus laporan.');
              } finally {
                setDeletingId(null);
              }
            },
          },
        ]
      );
    },
    [deletingId, isOnline, notifyReportsChanged]
  );

  const lostCount = myReports.filter((r) => r.type === 'lost').length;
  const foundCount = myReports.filter((r) => r.type === 'found').length;
  const resolvedCount = myReports.filter((r) => r.status === 'resolved').length;
  const initial = (userProfile?.display_name?.[0] || 'P').toUpperCase();
  const joinDate = userProfile?.created_at
    ? dayjs(userProfile.created_at).format('MMM YYYY')
    : null;
  const metaParts = [
    `${ROLE_LABELS[userProfile?.role] || 'Mahasiswa'} UMM`,
    userProfile?.prodi,
    userProfile?.nim,
  ].filter(Boolean);
  const unreadBadge =
    unreadCount > 0 ? String(unreadCount > 99 ? '99+' : unreadCount) : null;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 96 + insets.bottom }}
      >
        {/* Editorial Profile Header */}
        <View style={[styles.profileHeader, { paddingTop: Math.max(insets.top + 14, 44) }]}>
          <View style={styles.headerRow}>
            <View style={styles.headerTextCol}>
              <Text style={[styles.userName, { color: colors.textPrimary }]} numberOfLines={1}>
                {userProfile?.display_name || 'Pengguna'}
              </Text>
              <Text style={[styles.userEmail, { color: colors.textSecondary }]} numberOfLines={1}>
                {user?.email || 'Akun JejaKampus'}
              </Text>
              <Text style={[styles.userMeta, { color: colors.textMuted }]} numberOfLines={1}>
                {metaParts.join(' · ')}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.avatarWrap}
              onPress={() => navigation.navigate('EditProfile')}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Ubah foto dan profil"
            >
              {userProfile?.photo_url ? (
                <Image source={{ uri: userProfile.photo_url }} style={styles.avatarImage} />
              ) : (
                <View style={[styles.avatarFallback, { backgroundColor: colors.primary }]}>
                  <Text style={styles.avatarInitial}>{initial}</Text>
                </View>
              )}
              <View style={[styles.avatarEditDot, { backgroundColor: colors.surface, borderColor: colors.background }]}>
                <Ionicons name="pencil" size={11} color={colors.textPrimary} />
              </View>
            </TouchableOpacity>
          </View>

          <View style={styles.headerActionRow}>
            <TouchableOpacity
              style={[styles.editProfilePill, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => navigation.navigate('EditProfile')}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Edit Profil"
            >
              <Ionicons name="create-outline" size={16} color={colors.textPrimary} />
              <Text style={[styles.editProfileText, { color: colors.textPrimary }]}>Edit Profil</Text>
            </TouchableOpacity>
            {joinDate ? (
              <Text style={[styles.joinDate, { color: colors.textMuted }]}>
                Bergabung {joinDate}
              </Text>
            ) : null}
          </View>
        </View>

        {/* Featured Warm Summary Card */}
        <View style={styles.summarySection}>
          <View style={[styles.heroCard, { backgroundColor: colors.heroCard }]}>
            <View style={styles.heroTopRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.heroEyebrow, { color: colors.heroCardSub }]}>
                  Ringkasan Laporan
                </Text>
                <View style={styles.heroCountRow}>
                  <Text style={[styles.heroCount, { color: colors.heroCardText }]}>
                    {loading ? '-' : myReports.length}
                  </Text>
                  <Text style={[styles.heroCountLabel, { color: colors.heroCardSub }]}>
                    laporan tercatat
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.heroCta, { backgroundColor: colors.surface }]}
                onPress={() => navigation.navigate('CreateReport')}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Buat laporan baru"
              >
                <Ionicons name="add" size={18} color={colors.textPrimary} />
                <Text style={[styles.heroCtaText, { color: colors.textPrimary }]}>Buat Baru</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Soft Matte Tinted Summary Row */}
          <View style={styles.tintRow}>
            <View style={[styles.tintCard, { backgroundColor: colors.tintLost }]}>
              <Text style={[styles.tintValue, { color: colors.lostText }]}>
                {loading ? '-' : lostCount}
              </Text>
              <Text style={[styles.tintLabel, { color: colors.textPrimary }]}>Hilang</Text>
              <View style={[styles.tintChip, { backgroundColor: colors.surface }]}>
                <Text style={[styles.tintChipText, { color: colors.lostText }]}>Aktif</Text>
              </View>
            </View>

            <View style={[styles.tintCard, { backgroundColor: colors.tintFound }]}>
              <Text style={[styles.tintValue, { color: colors.foundText }]}>
                {loading ? '-' : foundCount}
              </Text>
              <Text style={[styles.tintLabel, { color: colors.textPrimary }]}>Temuan</Text>
              <View style={[styles.tintChip, { backgroundColor: colors.surface }]}>
                <Text style={[styles.tintChipText, { color: colors.foundText }]}>Tercatat</Text>
              </View>
            </View>

            <View style={[styles.tintCard, { backgroundColor: colors.tintSand }]}>
              <Text style={[styles.tintValue, { color: colors.textPrimary }]}>
                {loading ? '-' : resolvedCount}
              </Text>
              <Text style={[styles.tintLabel, { color: colors.textPrimary }]}>Selesai</Text>
              <View style={[styles.tintChip, { backgroundColor: colors.surface }]}>
                <Text style={[styles.tintChipText, { color: colors.textSecondary }]}>Tuntas</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Laporan Saya */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary, marginBottom: 0 }]}>
              Laporan Saya
            </Text>
            {myReports.length > 3 ? (
              <TouchableOpacity
                onPress={() => setShowAllReports((prev) => !prev)}
                style={styles.sectionLinkBtn}
                accessibilityRole="button"
                accessibilityLabel={
                  showAllReports
                    ? 'Tampilkan lebih sedikit'
                    : `Lihat semua ${myReports.length} laporan`
                }
              >
                <Text style={[styles.sectionLink, { color: colors.primaryDark }]}>
                  {showAllReports ? 'Ringkas' : `Lihat Semua (${myReports.length})`}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {loading ? (
            <View style={[styles.stateCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <ActivityIndicator color={colors.primaryDark} />
              <Text style={[styles.stateSubtitle, { color: colors.textSecondary }]}>
                Memuat laporan Anda...
              </Text>
            </View>
          ) : fetchError ? (
            <View style={[styles.stateCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={[styles.stateIconWrap, { backgroundColor: colors.tintLost }]}>
                <Ionicons name="cloud-offline-outline" size={26} color={colors.lostText} />
              </View>
              <Text style={[styles.stateTitle, { color: colors.textPrimary }]}>
                Gagal memuat laporan
              </Text>
              <Text style={[styles.stateSubtitle, { color: colors.textSecondary }]}>
                {fetchError}
              </Text>
              <TouchableOpacity
                style={[styles.primaryPillBtn, { backgroundColor: colors.primary }]}
                onPress={() => {
                  setLoading(true);
                  fetchMyReports();
                }}
                disabled={!isOnline}
                accessibilityRole="button"
                accessibilityLabel="Coba muat ulang laporan"
              >
                <Ionicons name="refresh" size={16} color="#1A1916" />
                <Text style={styles.primaryPillBtnText}>Coba Lagi</Text>
              </TouchableOpacity>
            </View>
          ) : myReports.length === 0 ? (
            <View style={[styles.stateCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={[styles.stateIconWrap, { backgroundColor: colors.surfaceElevated }]}>
                <Ionicons name="document-text-outline" size={26} color={colors.textPrimary} />
              </View>
              <Text style={[styles.stateTitle, { color: colors.textPrimary }]}>
                Belum ada laporan
              </Text>
              <Text style={[styles.stateSubtitle, { color: colors.textSecondary }]}>
                Buat laporan pertamamu untuk mulai mencatat barang hilang atau temuan.
              </Text>
              <TouchableOpacity
                style={[styles.primaryPillBtn, { backgroundColor: colors.primary }]}
                onPress={() => navigation.navigate('CreateReport')}
                accessibilityRole="button"
                accessibilityLabel="Buat Laporan"
              >
                <Ionicons name="add" size={18} color="#1A1916" />
                <Text style={styles.primaryPillBtnText}>Buat Laporan</Text>
              </TouchableOpacity>
            </View>
          ) : (
            (showAllReports ? myReports : myReports.slice(0, 3)).map((report) => (
              <ReportCard
                key={report.id}
                report={report}
                onPress={() =>
                  navigation.navigate('Home', {
                    screen: 'ReportDetail',
                    params: { reportId: report.id },
                  })
                }
                onLongPress={() => handleDeleteReport(report.id, report.title)}
                onDelete={() => handleDeleteReport(report.id, report.title)}
                deleting={deletingId === report.id}
              />
            ))
          )}
        </View>

        {/* Pengaturan Akun */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Pengaturan Akun</Text>
          <View style={[styles.menuCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <MenuItem
              icon="settings-outline"
              label="Pengaturan"
              subtitle="Tampilan, tema, dan preferensi"
              onPress={() => navigation.navigate('Settings')}
            />
            <MenuItem
              icon="person-outline"
              label="Edit Profil"
              subtitle="Nama, foto, NIM, dan program studi"
              onPress={() => navigation.navigate('EditProfile')}
            />
            <MenuItem
              icon="notifications-outline"
              label="Notifikasi"
              subtitle="Atur peringatan laporan barang hilang"
              onPress={() => navigation.navigate('NotificationSettings')}
              badge={unreadBadge}
            />
            <MenuItem
              icon="shield-checkmark-outline"
              label="Privasi & Keamanan"
              subtitle="Kata sandi dan keamanan akun"
              onPress={() => navigation.navigate('PrivacySecurity')}
              last
            />
          </View>
        </View>

        {/* Informasi & Dukungan */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Informasi & Dukungan</Text>
          <View style={[styles.menuCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <MenuItem
              icon="help-circle-outline"
              label="Bantuan & FAQ"
              subtitle="Panduan penggunaan dan tanya jawab"
              onPress={() => navigation.navigate('HelpFaq')}
            />
            <MenuItem
              icon="information-circle-outline"
              label="Tentang JejaKampus"
              subtitle="Versi aplikasi dan tim pengembang"
              onPress={() => navigation.navigate('About')}
              last
            />
          </View>
        </View>

        {/* Keluar */}
        <View style={styles.section}>
          <View style={[styles.menuCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <MenuItem
              icon="log-out-outline"
              label="Keluar"
              subtitle="Akhiri sesi dan kembali ke halaman masuk"
              onPress={handleLogout}
              danger
              last
            />
          </View>
        </View>

        <Text style={[styles.version, { color: colors.textMuted }]}>
          JejaKampus v1.0.0 · Universitas Muhammadiyah Malang
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },

  profileHeader: {
    paddingHorizontal: SPACING.base,
    paddingBottom: SPACING.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  headerTextCol: {
    flex: 1,
  },
  userName: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
    fontSize: 24,
    letterSpacing: -0.3,
  },
  userEmail: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.sm,
    marginTop: 2,
  },
  userMeta: {
    fontFamily: TYPOGRAPHY.fontFamily.medium,
    fontSize: TYPOGRAPHY.sizes.xs,
    marginTop: 4,
  },
  avatarWrap: {
    position: 'relative',
    width: 60,
    height: 60,
  },
  avatarImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  avatarFallback: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
    fontSize: 24,
    color: '#1A1916',
  },
  avatarEditDot: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
  },
  editProfilePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: SPACING.base,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  editProfileText: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.sm,
  },
  joinDate: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.xs,
  },

  summarySection: {
    paddingHorizontal: SPACING.base,
    gap: SPACING.sm,
  },
  heroCard: {
    borderRadius: 22,
    padding: SPACING.lg,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  heroEyebrow: {
    fontFamily: TYPOGRAPHY.fontFamily.medium,
    fontSize: TYPOGRAPHY.sizes.xs,
  },
  heroCountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: SPACING.sm,
    marginTop: 4,
  },
  heroCount: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
    fontSize: 34,
    lineHeight: 40,
  },
  heroCountLabel: {
    fontFamily: TYPOGRAPHY.fontFamily.medium,
    fontSize: TYPOGRAPHY.sizes.sm,
  },
  heroCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 44,
    paddingHorizontal: SPACING.base,
    borderRadius: RADIUS.full,
  },
  heroCtaText: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.sm,
  },

  tintRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  tintCard: {
    flex: 1,
    borderRadius: 18,
    padding: SPACING.md,
    alignItems: 'flex-start',
    gap: 4,
  },
  tintValue: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
    fontSize: 22,
    lineHeight: 28,
  },
  tintLabel: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: 13,
  },
  tintChip: {
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  tintChipText: {
    fontFamily: TYPOGRAPHY.fontFamily.medium,
    fontSize: 11,
  },

  section: {
    paddingHorizontal: SPACING.base,
    marginTop: SPACING.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
    fontSize: 17,
    marginBottom: SPACING.sm,
  },
  sectionLinkBtn: {
    minHeight: 44,
    justifyContent: 'center',
    paddingLeft: SPACING.sm,
  },
  sectionLink: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.sm,
  },

  reportCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    paddingVertical: SPACING.md,
    paddingLeft: SPACING.base,
    paddingRight: SPACING.xs,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    gap: SPACING.sm,
    minHeight: 64,
  },
  reportInfo: { flex: 1 },
  reportTitle: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.base,
  },
  reportMeta: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.xs,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
  },
  statusText: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: 11,
  },
  deleteReportBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  stateCard: {
    alignItems: 'center',
    padding: SPACING.xl,
    borderRadius: 18,
    borderWidth: 1,
    gap: SPACING.sm,
  },
  stateIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  stateTitle: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.base,
    textAlign: 'center',
  },
  stateSubtitle: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.sm,
    textAlign: 'center',
    lineHeight: 20,
  },
  primaryPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.full,
    marginTop: 6,
  },
  primaryPillBtnText: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.sm,
    color: '#1A1916',
  },

  menuCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.md,
    gap: SPACING.md,
    minHeight: 60,
  },
  menuItemBorder: { borderBottomWidth: 1 },
  menuItemIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  menuItemInfo: { flex: 1 },
  menuItemText: {
    fontFamily: TYPOGRAPHY.fontFamily.medium,
    fontSize: TYPOGRAPHY.sizes.base,
  },
  menuItemSub: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.xs,
    marginTop: 2,
  },
  menuItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  menuBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  menuBadgeText: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
    fontSize: 11,
    color: '#1A1916',
  },

  version: {
    textAlign: 'center',
    marginTop: SPACING.xl,
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.xs,
  },
});
