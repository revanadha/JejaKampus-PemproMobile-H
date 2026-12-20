import React, { useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppState } from '../../context/AppStateContext';
import { TYPOGRAPHY, SPACING, RADIUS } from '../../constants/theme';

function FaqItem({ q, a, last, colors }) {
  const [open, setOpen] = useState(false);
  return (
    <TouchableOpacity
      style={[
        styles.faqItem,
        !last && { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
        open && { backgroundColor: colors.tintWarm + '66' },
      ]}
      onPress={() => setOpen((prev) => !prev)}
      activeOpacity={0.75}
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      accessibilityLabel={q}
    >
      <View style={styles.faqHeader}>
        <Text
          style={[
            styles.faqQ,
            { color: open ? colors.primaryDark : colors.textPrimary },
          ]}
        >
          {q}
        </Text>
        <Ionicons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={open ? colors.primaryDark : colors.textMuted}
        />
      </View>
      {open ? (
        <Text style={[styles.faqA, { color: colors.textSecondary }]}>{a}</Text>
      ) : null}
    </TouchableOpacity>
  );
}

function ContactCard({ icon, label, value, onPress, colors }) {
  return (
    <TouchableOpacity
      style={[styles.contactCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
      onPress={onPress}
      activeOpacity={0.75}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
    >
      <View style={[styles.contactIcon, { backgroundColor: colors.surfaceElevated }]}>
        <Ionicons name={icon} size={20} color={colors.textPrimary} />
      </View>
      <View style={styles.contactInfo}>
        <Text style={[styles.contactLabel, { color: colors.textPrimary }]}>{label}</Text>
        <Text style={[styles.contactValue, { color: colors.textSecondary }]} numberOfLines={2}>
          {value}
        </Text>
      </View>
      <Ionicons name="open-outline" size={16} color={colors.textMuted} />
    </TouchableOpacity>
  );
}

const FAQS = [
  {
    q: 'Bagaimana cara melaporkan barang hilang?',
    a: 'Buka halaman Beranda, tekan tombol "+" di tengah bar bawah atau tombol "Lapor Hilang", lalu isi detail barang, foto, dan lokasi terakhir.',
  },
  {
    q: 'Bagaimana jika ada yang mengklaim barang saya?',
    a: 'Kamu akan mendapat notifikasi dan pesan baru. Cocokkan ciri barang melalui chat sebelum menyerahkan barang di area kampus atau Pos Satpam.',
  },
  {
    q: 'Apa bedanya "Tandai Ditemukan" dan "Hapus Permanen"?',
    a: 'Tandai Ditemukan memindahkan laporan ke kategori Laporan Temuan dengan status Selesai. Hapus Permanen menghapus laporan dari database.',
  },
  {
    q: 'Apakah data akun saya aman?',
    a: 'Ya. Sesi login disimpan lokal menggunakan penyimpanan terenkripsi perangkat dan autentikasi dikelola oleh Supabase.',
  },
  {
    q: 'Bagaimana cara menghubungi pelapor atau penemu?',
    a: 'Buka detail laporan yang relevan, lalu tekan tombol "Hubungi Pelapor" atau "Klaim Barang Ini" untuk memulai chat langsung.',
  },
  {
    q: 'Siapa yang bisa menggunakan JejaKampus?',
    a: 'JejaKampus ditujukan untuk sivitas akademika UMM (mahasiswa, dosen, dan karyawan) dengan email resmi UMM.',
  },
];

export default function HelpFaqScreen({ navigation }) {
  const { colors } = useAppState();
  const insets = useSafeAreaInsets();

  const guides = [
    {
      icon: 'add-circle-outline',
      label: 'Buat Laporan',
      desc: 'Catat barang hilang atau temuan',
      onPress: () => navigation.navigate('CreateReport'),
    },
    {
      icon: 'search-outline',
      label: 'Cari Barang',
      desc: 'Telusuri laporan aktif kampus',
      onPress: () => navigation.navigate('Main', { screen: 'Home' }),
    },
    {
      icon: 'chatbubbles-outline',
      label: 'Kirim Pesan',
      desc: 'Hubungi pelapor atau penemu',
      onPress: () => navigation.navigate('Main', { screen: 'Chats' }),
    },
    {
      icon: 'compass-outline',
      label: 'Lihat Peta',
      desc: 'Cek titik lokasi laporan',
      onPress: () => navigation.navigate('Main', { screen: 'Map' }),
    },
  ];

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
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Bantuan & FAQ</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom + 32, 48) }}
      >
        <View style={[styles.heroCard, { backgroundColor: colors.tintWarm }]}>
          <Ionicons name="help-buoy-outline" size={32} color={colors.heroCardText} />
          <Text style={[styles.heroTitle, { color: colors.heroCardText }]}>
            Ada yang bisa kami bantu?
          </Text>
          <Text style={[styles.heroDesc, { color: colors.heroCardSub }]}>
            Temukan panduan penggunaan JejaKampus dan jawaban atas pertanyaan umum.
          </Text>
        </View>

        <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>Panduan Cepat</Text>
        <View style={styles.guideGrid}>
          {guides.map((item) => (
            <TouchableOpacity
              key={item.label}
              style={[styles.guideCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={item.onPress}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={`${item.label}: ${item.desc}`}
            >
              <View style={[styles.guideIcon, { backgroundColor: colors.surfaceElevated }]}>
                <Ionicons name={item.icon} size={22} color={colors.textPrimary} />
              </View>
              <Text style={[styles.guideLabel, { color: colors.textPrimary }]}>{item.label}</Text>
              <Text style={[styles.guideDesc, { color: colors.textSecondary }]}>{item.desc}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>Pertanyaan Umum</Text>
        <View style={[styles.faqCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {FAQS.map((faq, i) => (
            <FaqItem
              key={faq.q}
              q={faq.q}
              a={faq.a}
              last={i === FAQS.length - 1}
              colors={colors}
            />
          ))}
        </View>

        <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>Hubungi Tim</Text>
        <View style={styles.contactList}>
          <ContactCard
            icon="mail-outline"
            label="Email Dukungan"
            value="revansa888@webmail.umm.ac.id"
            onPress={() => Linking.openURL('mailto:revansa888@webmail.umm.ac.id bayuadi@webmail.umm.ac.id')}
            colors={colors}
          />
          <ContactCard
            icon="globe-outline"
            label="Website UMM"
            value="www.umm.ac.id"
            onPress={() => Linking.openURL('https://www.umm.ac.id')}
            colors={colors}
          />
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
    gap: 6,
  },
  heroTitle: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
    fontSize: TYPOGRAPHY.sizes.lg,
    marginTop: 4,
  },
  heroDesc: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.sm,
    lineHeight: 20,
  },

  sectionLabel: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
    fontSize: 16,
    marginTop: SPACING.xl,
    marginBottom: SPACING.sm,
    marginHorizontal: SPACING.base,
  },

  guideGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: SPACING.base,
    gap: SPACING.sm,
  },
  guideCard: {
    width: '48.5%',
    borderRadius: 18,
    borderWidth: 1,
    padding: SPACING.md,
    gap: 6,
    minHeight: 112,
  },
  guideIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideLabel: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.base,
    marginTop: 2,
  },
  guideDesc: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.xs,
    lineHeight: 16,
  },

  faqCard: {
    marginHorizontal: SPACING.base,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  faqItem: {
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.md,
    minHeight: 52,
    justifyContent: 'center',
  },
  faqHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  faqQ: {
    fontFamily: TYPOGRAPHY.fontFamily.medium,
    fontSize: TYPOGRAPHY.sizes.base,
    flex: 1,
    lineHeight: 22,
  },
  faqA: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.sm,
    marginTop: SPACING.sm,
    lineHeight: 20,
  },

  contactList: {
    marginHorizontal: SPACING.base,
    gap: SPACING.sm,
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    padding: SPACING.md,
    gap: SPACING.md,
    minHeight: 68,
  },
  contactIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  contactInfo: { flex: 1 },
  contactLabel: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.base,
  },
  contactValue: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.sm,
    marginTop: 2,
  },
});
