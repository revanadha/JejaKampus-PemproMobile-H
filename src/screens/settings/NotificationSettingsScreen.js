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
  return <Text style={styles.sectionLabel}>{label}</Text>;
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
          <LinearGradient
            colors={prefs.pushAll ? [COLORS.primary + '20', COLORS.primaryDark + '10'] : [colors.surfaceElevated, colors.surfaceElevated]}
            style={[styles.masterCard, { borderColor: colors.border }]}
          >
            <View style={styles.masterLeft}>
              <LinearGradient
                colors={prefs.pushAll ? [COLORS.gradientStart, COLORS.gradientEnd] : [colors.textMuted, colors.textMuted]}
                style={styles.masterIcon}
              >
                <Ionicons name="notifications" size={26} color="white" />
              </LinearGradient>
              <View>
                <Text style={[styles.masterLabel, { color: colors.textPrimary }]}>Semua Notifikasi</Text>
                <Text style={[styles.masterDesc, { color: colors.textSecondary }]}>
                  {prefs.pushAll ? 'Notifikasi aktif' : 'Notifikasi dimatikan'}
                </Text>
              </View>
            </View>
            <Switch
              value={prefs.pushAll}
              onValueChange={() => togglePref('pushAll')}
              trackColor={{ false: colors.border, true: COLORS.primary + '80' }}
              thumbColor={prefs.pushAll ? COLORS.primary : colors.textMuted}
            />
          </LinearGradient>
        </View>

        <View style={{ opacity: prefs.pushAll ? 1 : 0.4, pointerEvents: prefs.pushAll ? 'auto' : 'none' }}>
          {/* Aktivitas */}
          <SectionTitle label="AKTIVITAS LAPORAN" />
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <ToggleRow icon="search" iconColor={colors.lost} bgColor={colors.lostLight}
              label="Laporan Hilang Baru"
              desc="Saat ada laporan barang hilang baru di kampus"
              value={prefs.newLostReport} onToggle={() => togglePref('newLostReport')} />
            <ToggleRow icon="sparkles" iconColor="#FFD60A" bgColor="#FFD60A20"
              label="Kecocokan Ditemukan"
              desc="Notifikasi saat sistem menemukan barang yang cocok"
              value={prefs.matchFound} onToggle={() => togglePref('matchFound')} />
            <ToggleRow icon="hand-left" iconColor={colors.accent} bgColor={colors.accent + '20'}
              label="Permintaan Klaim"
              desc="Saat seseorang mengklaim barang laporanmu"
              value={prefs.claimRequest} onToggle={() => togglePref('claimRequest')} />
            <ToggleRow icon="refresh-circle" iconColor={colors.primary} bgColor={colors.primary + '20'}
              label="Pembaruan Status"
              desc="Perubahan status pada laporan aktifmu"
              value={prefs.statusUpdate} onToggle={() => togglePref('statusUpdate')} last />
          </View>

          {/* Pesan */}
          <SectionTitle label="PESAN" />
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <ToggleRow icon="chatbubble-ellipses" iconColor="#BF5AF2" bgColor="#BF5AF220"
              label="Pesan Baru"
              desc="Saat ada pesan masuk di percakapanmu"
              value={prefs.newMessage} onToggle={() => togglePref('newMessage')} last />
          </View>

          {/* Lain-lain */}
          <SectionTitle label="LAINNYA" />
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <ToggleRow icon="mail" iconColor={colors.found} bgColor={colors.found + '20'}
              label="Ringkasan Email"
              desc="Laporan mingguan aktivitas via email"
              value={prefs.emailDigest} onToggle={() => togglePref('emailDigest')} />
            <ToggleRow icon="information-circle" iconColor={colors.textSecondary} bgColor={colors.surfaceElevated}
              label="Info Sistem"
              desc="Pembaruan aplikasi dan pengumuman"
              value={prefs.systemInfo} onToggle={() => togglePref('systemInfo')} last />
          </View>

          {/* Suara & Getaran */}
          <SectionTitle label="SUARA & GETARAN" />
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <ToggleRow icon="volume-high" iconColor="#FF9F0A" bgColor="#FF9F0A20"
              label="Suara Notifikasi"
              desc="Putar suara saat notifikasi masuk"
              value={prefs.soundAlert} onToggle={() => togglePref('soundAlert')} />
            <ToggleRow icon="phone-portrait" iconColor={colors.primary} bgColor={colors.primary + '20'}
              label="Getaran"
              desc="Getar saat ada notifikasi baru"
              value={prefs.vibrate} onToggle={() => togglePref('vibrate')} />
            <ToggleRow icon="moon" iconColor="#5E5CE6" bgColor="#5E5CE620"
              label="Jam Sunyi"
              desc="Tunda notifikasi pukul 22.00–07.00"
              value={prefs.quietHours} onToggle={() => togglePref('quietHours')} last />
          </View>
        </View>

        {/* Pengujian */}
        <SectionTitle label="PENGUJIAN" />
        <View style={[styles.testCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.testHeaderRow}>
            <View style={[styles.modeBadge, { backgroundColor: colors.primaryLight }]}>
              <Text style={[styles.modeBadgeText, { color: colors.accent }]}>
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
            style={styles.testBtn}
            onPress={handleTestNotification}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Kirim Tes Notifikasi"
          >
            <Ionicons name="notifications-outline" size={18} color={COLORS.primary} />
            <Text style={styles.testBtnText}>Kirim Tes Notifikasi</Text>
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
