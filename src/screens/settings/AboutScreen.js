import React from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Linking, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppState } from '../../context/AppStateContext';
import { TYPOGRAPHY, SPACING, RADIUS } from '../../constants/theme';

const APP_LOGO = require('../../../assets/logo.png');

function InfoRow({ label, value, last, colors }) {
  return (
    <View
      style={[
        styles.infoRow,
        !last && { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
      ]}
    >
      <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.infoValue, { color: colors.textPrimary }]}>{value}</Text>
    </View>
  );
}

function LinkRow({ icon, label, onPress, last, colors }) {
  return (
    <TouchableOpacity
      style={[
        styles.linkRow,
        !last && { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
      ]}
      onPress={onPress}
      activeOpacity={0.75}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View style={[styles.linkIcon, { backgroundColor: colors.surfaceElevated }]}>
        <Ionicons name={icon} size={18} color={colors.textPrimary} />
      </View>
      <Text style={[styles.linkLabel, { color: colors.textPrimary }]}>{label}</Text>
      <Ionicons name="open-outline" size={16} color={colors.textMuted} />
    </TouchableOpacity>
  );
}

const TEAM = [
  { name: 'Revan Adha', role: 'Frontend & testing', initials: 'RA' },
  { name: 'Bayu Adi Nugroho', role: 'Backend & testing', initials: 'BA' },
];

const FEATURES = [
  { icon: 'document-text-outline', label: 'Laporan Digital', desc: 'Buat laporan hilang atau temuan dengan foto' },
  { icon: 'compass-outline', label: 'Peta Kampus', desc: 'Lihat titik laporan aktif di area UMM' },
  { icon: 'chatbubbles-outline', label: 'Chat Langsung', desc: 'Hubungi pelapor atau penemu secara cepat' },
  { icon: 'notifications-outline', label: 'Notifikasi', desc: 'Peringatan laporan barang hilang baru' },
];

export default function AboutScreen({ navigation }) {
  const { colors } = useAppState();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: Math.max(insets.top + 10, 44),
            backgroundColor: colors.background,
          },
        ]}
      >
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Kembali"
        >
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Tentang JejaKampus</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom + 32, 48) }}
      >
        <View style={[styles.heroCard, { backgroundColor: colors.heroCard }]}>
          <View style={[styles.logoMark, { backgroundColor: colors.surface }]}>
            <Image
              source={APP_LOGO}
              style={styles.logoImage}
              resizeMode="contain"
              accessibilityLabel="Logo JejaKampus"
            />
          </View>
          <Text style={[styles.appName, { color: colors.heroCardText }]}>JejaKampus</Text>
          <Text style={[styles.tagline, { color: colors.heroCardSub }]}>
            Platform pelaporan barang hilang dan temuan untuk sivitas akademika Universitas Muhammadiyah Malang.
          </Text>
          <View style={[styles.versionPill, { backgroundColor: colors.surface }]}>
            <Text style={[styles.versionPillText, { color: colors.textPrimary }]}>Versi 1.0.0</Text>
          </View>
        </View>

        <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>Fitur Utama</Text>
        <View style={styles.featureGrid}>
          {FEATURES.map((f) => (
            <View
              key={f.label}
              style={[styles.featureCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <View style={[styles.featureIcon, { backgroundColor: colors.surfaceElevated }]}>
                <Ionicons name={f.icon} size={22} color={colors.textPrimary} />
              </View>
              <Text style={[styles.featureLabel, { color: colors.textPrimary }]}>{f.label}</Text>
              <Text style={[styles.featureDesc, { color: colors.textSecondary }]}>{f.desc}</Text>
            </View>
          ))}
        </View>

        <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>Informasi Versi</Text>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <InfoRow label="Versi Aplikasi" value="1.0.0" colors={colors} />
          <InfoRow label="Expo SDK" value="58" colors={colors} />
          <InfoRow label="React Native" value="0.88" colors={colors} />
          <InfoRow label="Backend" value="Supabase" colors={colors} />
          <InfoRow label="Platform" value="Android & iOS" colors={colors} />
          <InfoRow label="Tahun Rilis" value="2026" last colors={colors} />
        </View>

        <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>Tim Pengembang</Text>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {TEAM.map((member, i) => (
            <View
              key={member.name}
              style={[
                styles.teamRow,
                i < TEAM.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
              ]}
            >
              <View style={[styles.teamAvatar, { backgroundColor: colors.tintSand }]}>
                <Text style={[styles.teamAvatarText, { color: colors.textPrimary }]}>
                  {member.initials}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.teamName, { color: colors.textPrimary }]}>{member.name}</Text>
                <Text style={[styles.teamRole, { color: colors.textSecondary }]}>{member.role}</Text>
              </View>
            </View>
          ))}
        </View>

        <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>Tautan</Text>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <LinkRow
            icon="globe-outline"
            label="Website UMM"
            onPress={() => Linking.openURL('https://www.umm.ac.id')}
            colors={colors}
          />
          <LinkRow
            icon="logo-github"
            label="Source Code (GitHub)"
            onPress={() => Linking.openURL('https://github.com/revanadha/JejaKampus-PemproMobile-H')}
            last
            colors={colors}
          />
        </View>

        <View style={styles.footer}>
          <Text style={[styles.footerSub, { color: colors.textMuted }]}>
            2026 JejaKampus · Universitas Muhammadiyah Malang
          </Text>
          <Text style={[styles.footerSub, { color: colors.textMuted }]}>
            Mata Kuliah Pemrograman Mobile H, Informatika UMM
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: SPACING.md,
    paddingHorizontal: SPACING.base,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  headerTitle: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.lg,
  },

  heroCard: {
    marginHorizontal: SPACING.base,
    marginTop: SPACING.sm,
    padding: SPACING.lg,
    borderRadius: 22,
    gap: SPACING.sm,
  },
  logoMark: {
    width: 68,
    height: 68,
    borderRadius: 18,
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  appName: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
    fontSize: 26,
    letterSpacing: -0.4,
  },
  tagline: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.sm,
    lineHeight: 20,
  },
  versionPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: SPACING.md,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    marginTop: 4,
  },
  versionPillText: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.xs,
  },

  sectionLabel: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
    fontSize: 16,
    marginTop: SPACING.xl,
    marginBottom: SPACING.sm,
    marginHorizontal: SPACING.base,
  },

  featureGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: SPACING.base,
    gap: SPACING.sm,
  },
  featureCard: {
    width: '48.5%',
    borderRadius: 18,
    borderWidth: 1,
    padding: SPACING.md,
    gap: 6,
  },
  featureIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureLabel: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.base,
    marginTop: 2,
  },
  featureDesc: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.xs,
    lineHeight: 16,
  },

  card: {
    marginHorizontal: SPACING.base,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.md,
    minHeight: 48,
  },
  infoLabel: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.base,
  },
  infoValue: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.base,
  },

  teamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.md,
  },
  teamAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  teamAvatarText: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
    fontSize: 14,
  },
  teamName: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.base,
  },
  teamRole: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.sm,
    marginTop: 2,
  },

  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.md,
    minHeight: 56,
  },
  linkIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  linkLabel: {
    flex: 1,
    fontFamily: TYPOGRAPHY.fontFamily.medium,
    fontSize: TYPOGRAPHY.sizes.base,
  },

  footer: {
    marginHorizontal: SPACING.base,
    marginTop: SPACING.xl,
    alignItems: 'center',
    gap: 4,
  },
  footerSub: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.xs,
    textAlign: 'center',
  },
});
