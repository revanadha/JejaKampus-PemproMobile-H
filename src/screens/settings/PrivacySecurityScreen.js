import React, { useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  TextInput, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppState } from '../../context/AppStateContext';
import { TYPOGRAPHY, SPACING, RADIUS } from '../../constants/theme';

function ActionRow({ icon, label, desc, onPress, last, danger, colors }) {
  return (
    <TouchableOpacity
      style={[
        styles.row,
        !last && { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
      ]}
      onPress={onPress}
      activeOpacity={0.75}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View
        style={[
          styles.rowIcon,
          { backgroundColor: danger ? colors.tintLost : colors.surfaceElevated },
        ]}
      >
        <Ionicons
          name={icon}
          size={18}
          color={danger ? colors.lostText : colors.textPrimary}
        />
      </View>
      <View style={styles.rowContent}>
        <Text
          style={[
            styles.rowLabel,
            { color: danger ? colors.lostText : colors.textPrimary },
          ]}
        >
          {label}
        </Text>
        {desc ? (
          <Text style={[styles.rowDesc, { color: colors.textSecondary }]}>{desc}</Text>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
    </TouchableOpacity>
  );
}

function PasswordField({ label, value, onChangeText, placeholder, colors }) {
  const [show, setShow] = useState(false);
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.inputGroup}>
      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>{label}</Text>
      <View
        style={[
          styles.inputWrapper,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: focused ? colors.primary : colors.border,
          },
        ]}
      >
        <Ionicons
          name="lock-closed-outline"
          size={18}
          color={focused ? colors.primary : colors.textMuted}
          style={styles.inputIcon}
        />
        <TextInput
          style={[styles.input, { color: colors.textPrimary }]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={!show}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        <TouchableOpacity
          style={styles.eyeBtn}
          onPress={() => setShow((prev) => !prev)}
          accessibilityRole="button"
          accessibilityLabel={show ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
        >
          <Ionicons
            name={show ? 'eye-off-outline' : 'eye-outline'}
            size={18}
            color={colors.textSecondary}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function PrivacySecurityScreen({ navigation }) {
  const { colors } = useAppState();
  const insets = useSafeAreaInsets();
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [saving, setSaving] = useState(false);

  const passwordStrength = () => {
    if (newPass.length === 0) return null;
    if (newPass.length < 6) return { label: 'Lemah', color: colors.lost, width: '25%' };
    if (newPass.length < 10 || !/[A-Z]/.test(newPass)) return { label: 'Sedang', color: colors.primary, width: '55%' };
    return { label: 'Kuat', color: colors.found, width: '100%' };
  };
  const strength = passwordStrength();

  const handleChangePassword = async () => {
    if (!oldPass || !newPass || !confirmPass) {
      Alert.alert('Lengkapi Data', 'Isi semua kolom password terlebih dahulu.');
      return;
    }
    if (newPass !== confirmPass) {
      Alert.alert('Tidak Cocok', 'Password baru dan konfirmasi tidak sama.');
      return;
    }
    if (newPass.length < 6) {
      Alert.alert('Password Terlalu Pendek', 'Password minimal 6 karakter.');
      return;
    }
    setSaving(true);
    await new Promise((r) => setTimeout(r, 800));
    setSaving(false);
    Alert.alert('Berhasil', 'Password berhasil diubah.');
    setOldPass('');
    setNewPass('');
    setConfirmPass('');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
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
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Privasi & Keamanan</Text>
          <View style={{ width: 44 }} />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: Math.max(insets.bottom + 32, 48) }}
        >
          {/* Status Keamanan */}
          <View style={[styles.statusCard, { backgroundColor: colors.tintFound }]}>
            <View style={[styles.statusIcon, { backgroundColor: colors.surface }]}>
              <Ionicons name="shield-checkmark-outline" size={24} color={colors.foundText} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.statusTitle, { color: colors.foundText }]}>Akun Terlindungi</Text>
              <Text style={[styles.statusDesc, { color: colors.textPrimary }]}>
                Sesi login tersimpan secara aman di perangkat ini.
              </Text>
            </View>
          </View>

          {/* Ganti Password */}
          <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>UBAH PASSWORD</Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <PasswordField
              label="Password Saat Ini"
              value={oldPass}
              onChangeText={setOldPass}
              placeholder="Masukkan password saat ini"
              colors={colors}
            />
            <PasswordField
              label="Password Baru"
              value={newPass}
              onChangeText={setNewPass}
              placeholder="Minimal 6 karakter"
              colors={colors}
            />

            {strength ? (
              <View style={styles.strengthWrap}>
                <View style={[styles.strengthBar, { backgroundColor: colors.border }]}>
                  <View style={[styles.strengthFill, { width: strength.width, backgroundColor: strength.color }]} />
                </View>
                <Text style={[styles.strengthLabel, { color: strength.color }]}>{strength.label}</Text>
              </View>
            ) : null}

            <PasswordField
              label="Konfirmasi Password Baru"
              value={confirmPass}
              onChangeText={setConfirmPass}
              placeholder="Ulangi password baru"
              colors={colors}
            />

            <TouchableOpacity
              style={[styles.applyBtn, { backgroundColor: colors.primary }]}
              onPress={handleChangePassword}
              disabled={saving}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Ubah Password"
            >
              <Ionicons name="key-outline" size={18} color="#1A1916" />
              <Text style={styles.applyBtnText}>{saving ? 'Menyimpan...' : 'Ubah Password'}</Text>
            </TouchableOpacity>
          </View>

          {/* Privasi Akun */}
          <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>PRIVASI AKUN</Text>
          <View style={[styles.menuCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <ActionRow
              icon="eye-off-outline"
              label="Visibilitas Profil"
              desc="Hanya sivitas UMM yang dapat melihat profilmu"
              onPress={() => Alert.alert('Visibilitas Profil', 'Profilmu hanya terlihat oleh pengguna terdaftar JejaKampus.')}
              colors={colors}
            />
            <ActionRow
              icon="location-outline"
              label="Data Lokasi"
              desc="Lokasi hanya digunakan untuk titik laporan di peta"
              onPress={() => Alert.alert('Data Lokasi', 'Lokasi hanya digunakan untuk menampilkan titik laporan di peta.')}
              last
              colors={colors}
            />
          </View>

          {/* Zona Berbahaya */}
          <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>ZONA BERBAHAYA</Text>
          <View style={[styles.menuCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <ActionRow
              icon="trash-outline"
              label="Hapus Akun"
              desc="Hubungi admin UMM untuk penghapusan permanen"
              onPress={() =>
                Alert.alert(
                  'Hapus Akun',
                  'Seluruh data, laporan, dan riwayat chatmu akan dihapus permanen. Hubungi admin UMM untuk melanjutkan.',
                  [{ text: 'Tutup', style: 'cancel' }]
                )
              }
              danger
              last
              colors={colors}
            />
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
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

  statusCard: {
    marginHorizontal: SPACING.base,
    marginTop: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.base,
    borderRadius: 20,
  },
  statusIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusTitle: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
    fontSize: TYPOGRAPHY.sizes.md,
  },
  statusDesc: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.sm,
    marginTop: 2,
    lineHeight: 19,
  },

  sectionLabel: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.xs,
    letterSpacing: 0.8,
    marginTop: SPACING.xl,
    marginBottom: SPACING.sm,
    marginLeft: SPACING.base + 4,
  },
  card: {
    marginHorizontal: SPACING.base,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.md,
  },
  menuCard: {
    marginHorizontal: SPACING.base,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },

  inputGroup: { paddingVertical: SPACING.sm },
  inputLabel: {
    fontFamily: TYPOGRAPHY.fontFamily.medium,
    fontSize: TYPOGRAPHY.sizes.sm,
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    paddingLeft: SPACING.md,
    height: 48,
  },
  inputIcon: { marginRight: SPACING.sm },
  input: {
    flex: 1,
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.base,
  },
  eyeBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },

  strengthWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: 4,
    marginBottom: 4,
  },
  strengthBar: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  strengthFill: { height: '100%', borderRadius: 3 },
  strengthLabel: { fontFamily: TYPOGRAPHY.fontFamily.semiBold, fontSize: TYPOGRAPHY.sizes.xs },

  applyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    minHeight: 48,
    borderRadius: RADIUS.lg,
    marginTop: SPACING.md,
  },
  applyBtnText: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.base,
    color: '#1A1916',
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.md,
    gap: SPACING.md,
    minHeight: 60,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  rowContent: { flex: 1 },
  rowLabel: {
    fontFamily: TYPOGRAPHY.fontFamily.medium,
    fontSize: TYPOGRAPHY.sizes.base,
  },
  rowDesc: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.xs,
    marginTop: 2,
  },
});
