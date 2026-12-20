import React from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Switch, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useAppState } from '../../context/AppStateContext';
import useNotificationPrefs from '../../hooks/useNotificationPrefs';
import { isExpoGo, presentLocalNotificationAsync } from '../../services/pushNotificationService';

function Header({ title, onBack }) {
  const insets = useSafeAreaInsets();
  const { colors } = useAppState();
  return (
    <LinearGradient
      colors={[colors.headerBackground, colors.background]}
      style={[styles.header, { paddingTop: Math.max(insets.top + 10, 44) }]}
    >
      <TouchableOpacity
        style={[styles.backBtn, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Kembali"
      >
        <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
      </TouchableOpacity>
      <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>{title}</Text>
      <View style={{ width: 44 }} />
    </LinearGradient>
  );
}

function ToggleRow({ icon, iconColor, bgColor, label, desc, value, onToggle, last }) {
  const { colors } = useAppState();
  return (
    <View style={[styles.row, !last && [styles.rowBorder, { borderBottomColor: colors.border }]]}>
      <View style={[styles.rowIcon, { backgroundColor: bgColor }]}>
        <Ionicons name={icon} size={18} color={iconColor} />
      </View>
      <View style={styles.rowContent}>
        <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>{label}</Text>
        {desc && <Text style={[styles.rowDesc, { color: colors.textMuted }]}>{desc}</Text>}
      </View>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: colors.surfaceElevated, true: COLORS.primary + '80' }}
        thumbColor={value ? COLORS.primary : colors.textMuted}
      />
    </View>
  );
}

function SectionTitle({ label }) {
  const { colors } = useAppState();
  return <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>{label}</Text>;
}

export default function NotificationSettingsScreen({ navigation }) {
  const { user } = useAuth();
  const { colors } = useAppState();
  const { prefs, togglePref } = useNotificationPrefs(user?.id);
  const runningInExpoGo = isExpoGo();

  const handleTestNotification = async () => {
    if (!prefs.pushAll) {
      Alert.alert(
        'Notifikasi Dimatikan',
        'Aktifkan tombol "Semua Notifikasi" di atas terlebih dahulu untuk menguji notifikasi.'
      );
      return;
    }

    const id = await presentLocalNotificationAsync({
      title: 'Tes Laporan Barang Hilang',
      body: 'Dompet Hitam dilaporkan hilang di Perpustakaan Pusat UMM. Notifikasi siap digunakan.',
      sound: prefs.soundAlert,
    });

    if (!id) {
      Alert.alert(
        'Izin Notifikasi Diperlukan',
        'Aktifkan izin notifikasi untuk Expo Go di Pengaturan HP Anda agar banner notifikasi bisa muncul.'
      );
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="Pengaturan Notifikasi" onBack={() => navigation.goBack()} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 80 }}>

        {/* Master Switch */}
        <View style={styles.masterWrap}>
          <View
            style={[
              styles.masterCard,
              {
                backgroundColor: prefs.pushAll ? colors.heroCard : colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.masterLeft}>
              <View
                style={[
                  styles.masterIcon,
                  { backgroundColor: prefs.pushAll ? colors.surface : colors.border },
                ]}
              >
                <Ionicons
                  name="notifications"
                  size={24}
                  color={prefs.pushAll ? colors.heroCardText : colors.textSecondary}
                />
              </View>
              <View>
                <Text style={[styles.masterLabel, { color: prefs.pushAll ? colors.heroCardText : colors.textPrimary }]}>
                  Semua Notifikasi
                </Text>
                <Text style={[styles.masterDesc, { color: prefs.pushAll ? colors.heroCardSub : colors.textSecondary }]}>
                  {prefs.pushAll ? 'Notifikasi aktif' : 'Notifikasi dimatikan'}
                </Text>
              </View>
            </View>
            <Switch
              value={prefs.pushAll}
              onValueChange={() => togglePref('pushAll')}
              trackColor={{ false: colors.border, true: colors.primary + '90' }}
              thumbColor={prefs.pushAll ? colors.primary : colors.textMuted}
            />
          </View>
        </View>

        <View style={{ opacity: prefs.pushAll ? 1 : 0.45, pointerEvents: prefs.pushAll ? 'auto' : 'none' }}>
          {/* Aktivitas */}
          <SectionTitle label="AKTIVITAS LAPORAN" />
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <ToggleRow icon="search" iconColor={colors.lostText} bgColor={colors.tintLost}
              label="Laporan Hilang Baru"
              desc="Saat ada laporan barang hilang baru di kampus"
              value={prefs.newLostReport} onToggle={() => togglePref('newLostReport')} />
            <ToggleRow icon="sparkles" iconColor={colors.textPrimary} bgColor={colors.surfaceElevated}
              label="Kecocokan Ditemukan"
              desc="Notifikasi saat sistem menemukan barang yang cocok"
              value={prefs.matchFound} onToggle={() => togglePref('matchFound')} />
            <ToggleRow icon="hand-left" iconColor={colors.textPrimary} bgColor={colors.surfaceElevated}
              label="Permintaan Klaim"
              desc="Saat seseorang mengklaim barang laporanmu"
              value={prefs.claimRequest} onToggle={() => togglePref('claimRequest')} />
            <ToggleRow icon="refresh-circle" iconColor={colors.textPrimary} bgColor={colors.surfaceElevated}
              label="Pembaruan Status"
              desc="Perubahan status pada laporan aktifmu"
              value={prefs.statusUpdate} onToggle={() => togglePref('statusUpdate')} last />
          </View>

          {/* Pesan */}
          <SectionTitle label="PESAN" />
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <ToggleRow icon="chatbubble-ellipses" iconColor={colors.textPrimary} bgColor={colors.surfaceElevated}
              label="Pesan Baru"
              desc="Saat ada pesan masuk di percakapanmu"
              value={prefs.newMessage} onToggle={() => togglePref('newMessage')} last />
          </View>

          {/* Lain-lain */}
          <SectionTitle label="LAINNYA" />
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <ToggleRow icon="mail" iconColor={colors.textPrimary} bgColor={colors.surfaceElevated}
              label="Ringkasan Email"
              desc="Laporan mingguan aktivitas via email"
              value={prefs.emailDigest} onToggle={() => togglePref('emailDigest')} />
            <ToggleRow icon="information-circle" iconColor={colors.textPrimary} bgColor={colors.surfaceElevated}
              label="Info Sistem"
              desc="Pembaruan aplikasi dan pengumuman"
              value={prefs.systemInfo} onToggle={() => togglePref('systemInfo')} last />
          </View>

          {/* Suara & Getaran */}
          <SectionTitle label="SUARA & GETARAN" />
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <ToggleRow icon="volume-high" iconColor={colors.textPrimary} bgColor={colors.surfaceElevated}
              label="Suara Notifikasi"
              desc="Putar suara saat notifikasi masuk"
              value={prefs.soundAlert} onToggle={() => togglePref('soundAlert')} />
            <ToggleRow icon="phone-portrait" iconColor={colors.textPrimary} bgColor={colors.surfaceElevated}
              label="Getaran"
              desc="Getar saat ada notifikasi baru"
              value={prefs.vibrate} onToggle={() => togglePref('vibrate')} />
            <ToggleRow icon="moon" iconColor={colors.textPrimary} bgColor={colors.surfaceElevated}
              label="Jam Sunyi"
              desc="Tunda notifikasi pukul 22.00 sampai 07.00"
              value={prefs.quietHours} onToggle={() => togglePref('quietHours')} last />
          </View>
        </View>

        {/* Pengujian */}
        <SectionTitle label="PENGUJIAN" />
        <View style={[styles.testCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.testHeaderRow}>
            <View style={[styles.modeBadge, { backgroundColor: colors.tintWarm }]}>
              <Text style={[styles.modeBadgeText, { color: colors.heroCardText }]}>
                {runningInExpoGo ? 'Mode Expo Go' : 'Build Mandiri'}
              </Text>
            </View>
          </View>
          <Text style={[styles.testDesc, { color: colors.textSecondary }]}>
            {runningInExpoGo
              ? 'Notifikasi broadcast laporan hilang muncul sebagai banner sistem saat aplikasi Expo Go sedang terbuka atau aktif.'
              : 'Perangkat mendukung notifikasi push penuh di background dan saat aplikasi ditutup.'}
          </Text>
          <TouchableOpacity
            style={[styles.testBtn, { backgroundColor: colors.primary }]}
            onPress={handleTestNotification}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Kirim Tes Notifikasi"
          >
            <Ionicons name="notifications-outline" size={18} color="#1A1916" />
            <Text style={[styles.testBtnText, { color: '#1A1916' }]}>Kirim Tes Notifikasi</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: 55, paddingBottom: SPACING.md, paddingHorizontal: SPACING.base,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: COLORS.border,
  },
  headerTitle: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.lg, color: COLORS.textPrimary,
  },

  masterWrap: { paddingHorizontal: SPACING.base, paddingTop: SPACING.lg },
  masterCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: SPACING.base, borderRadius: RADIUS.xl,
    borderWidth: 1, borderColor: COLORS.border,
  },
  masterLeft: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  masterIcon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  masterLabel: { fontFamily: TYPOGRAPHY.fontFamily.semiBold, fontSize: TYPOGRAPHY.sizes.md, color: COLORS.textPrimary },
  masterDesc: { fontFamily: TYPOGRAPHY.fontFamily.regular, fontSize: TYPOGRAPHY.sizes.sm, color: COLORS.textSecondary, marginTop: 2 },

  sectionLabel: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold, fontSize: TYPOGRAPHY.sizes.xs,
    color: COLORS.textMuted, letterSpacing: 1,
    marginTop: SPACING.xl, marginBottom: SPACING.sm,
    marginLeft: SPACING.base + 4,
  },
  card: {
    marginHorizontal: SPACING.base,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl, borderWidth: 1, borderColor: COLORS.border,
  },
  row: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.base, paddingVertical: SPACING.md, gap: SPACING.md,
  },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: COLORS.border },
  rowIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  rowContent: { flex: 1 },
  rowLabel: { fontFamily: TYPOGRAPHY.fontFamily.medium, fontSize: TYPOGRAPHY.sizes.base, color: COLORS.textPrimary },
  rowDesc: { fontFamily: TYPOGRAPHY.fontFamily.regular, fontSize: TYPOGRAPHY.sizes.xs, color: COLORS.textMuted, marginTop: 2 },
  testCard: {
    marginHorizontal: SPACING.base,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.base,
    gap: SPACING.sm,
  },
  testHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modeBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  modeBadgeText: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: 12,
    color: COLORS.accent,
  },
  testDesc: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textSecondary,
    lineHeight: 19,
  },
  testBtn: {
    marginTop: 4,
    minHeight: 48,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: SPACING.base,
  },
  testBtnText: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.base,
    color: COLORS.textInverse,
  },
});
