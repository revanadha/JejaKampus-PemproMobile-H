import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth, parseAuthError } from '../../context/AuthContext';
import { useAppState } from '../../context/AppStateContext';
import { useNetwork } from '../../context/NetworkContext';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../constants/theme';

const APP_LOGO = require('../../../assets/logo.png');

export default function LoginScreen({ navigation, route }) {
  const { login, loginAsDemo } = useAuth();
  const { colors } = useAppState();
  const { checkNow } = useNetwork();
  const [email, setEmail] = useState(route?.params?.prefillEmail || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  React.useEffect(() => {
    if (route?.params?.prefillEmail) {
      setEmail(route.params.prefillEmail);
    }
  }, [route?.params?.prefillEmail]);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setError('Email dan password wajib diisi.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
      checkNow();
    } catch (e) {
      setError(e.message || 'Login gagal. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.logoArea}>
          <Image
            source={APP_LOGO}
            style={styles.logoImage}
            resizeMode="contain"
            accessibilityLabel="Logo JejaKampus"
          />
          <Text style={[styles.appName, { color: colors.textPrimary }]}>JejaKampus</Text>
          <Text style={[styles.tagline, { color: colors.textSecondary }]}>Temukan yang Hilang, Kembalikan yang Tersesat</Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Masuk ke Akun</Text>
          <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>Gunakan email UMM Anda</Text>

          {error ? (
            <View style={[styles.errorBox, { backgroundColor: colors.tintLost, borderColor: colors.lost }]}>
              <Ionicons name="alert-circle" size={16} color={colors.lostText} />
              <Text style={[styles.errorText, { color: colors.lostText }]}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Email</Text>
            <View style={[styles.inputWrapper, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
              <Ionicons name="mail-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { color: colors.textPrimary }]}
                placeholder="email@umm.ac.id"
                placeholderTextColor={colors.textMuted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Password</Text>
            <View style={[styles.inputWrapper, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
              <Ionicons name="lock-closed-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { color: colors.textPrimary }]}
                placeholder="Masukkan password"
                placeholderTextColor={colors.textMuted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                accessibilityRole="button"
                accessibilityLabel={showPassword ? 'Sembunyikan password' : 'Lihat password'}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={colors.textSecondary}
                />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.loginBtn, { backgroundColor: colors.primary }]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#1A1916" />
            ) : (
              <Text style={styles.loginBtnText}>Masuk</Text>
            )}
          </TouchableOpacity>

          <View style={[styles.quickDemoBox, { borderTopColor: colors.border }]}>
            <Text style={[styles.quickDemoLabel, { color: colors.textSecondary }]}>
              Akun Demo Cepat
            </Text>
            <View style={styles.quickDemoRow}>
              <TouchableOpacity
                style={[
                  styles.quickDemoBtn,
                  { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                ]}
                onPress={() => {
                  setEmail('user@demo.com');
                  setPassword('Demo1234!');
                  setError('');
                }}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Isi akun demo pengguna"
              >
                <Ionicons name="person-outline" size={16} color={colors.textPrimary} />
                <Text style={[styles.quickDemoBtnText, { color: colors.textPrimary }]}>
                  Akun Pengguna
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.quickDemoBtn,
                  { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                ]}
                onPress={() => {
                  setEmail('admin@demo.com');
                  setPassword('Demo1234!');
                  setError('');
                }}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Isi akun demo admin"
              >
                <Ionicons name="shield-checkmark-outline" size={16} color={colors.textPrimary} />
                <Text style={[styles.quickDemoBtnText, { color: colors.textPrimary }]}>
                  Akun Admin
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {error && (error.includes('server') || error.includes('host') || error.includes('jaringan') || error.includes('internet')) ? (
            <TouchableOpacity
              style={[styles.demoBtn, { backgroundColor: colors.tintWarm, borderColor: colors.primary }]}
              onPress={() => loginAsDemo(email || 'mahasiswa@umm.ac.id')}
              activeOpacity={0.8}
            >
              <Ionicons name="offline-pin" size={16} color={colors.heroCardText} />
              <Text style={[styles.demoBtnText, { color: colors.heroCardText }]}>Masuk Mode Demo (Offline)</Text>
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            style={styles.registerBtn}
            onPress={() => navigation.navigate('Register')}
          >
            <Text style={[styles.registerText, { color: colors.textSecondary }]}>
              Belum punya akun? <Text style={[styles.registerLink, { color: colors.primaryDark }]}>Daftar Sekarang</Text>
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.footer, { color: colors.textMuted }]}>Khusus sivitas akademika UMM</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { flexGrow: 1, paddingHorizontal: SPACING.base, paddingTop: 60, paddingBottom: 40 },
  logoArea: { alignItems: 'center', marginBottom: SPACING['2xl'] },
  logoImage: {
    width: 84,
    height: 84,
    marginBottom: SPACING.md,
  },
  appName: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
    fontSize: TYPOGRAPHY.sizes['3xl'],
    color: COLORS.textPrimary,
    letterSpacing: -0.5,
  },
  tagline: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.xs,
    paddingHorizontal: SPACING.xl,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTitle: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
    fontSize: TYPOGRAPHY.sizes.xl,
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  cardSubtitle: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  errorBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'rgba(255,69,58,0.1)',
    borderWidth: 1, borderColor: 'rgba(255,69,58,0.3)',
    borderRadius: RADIUS.md, padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  errorText: { fontFamily: TYPOGRAPHY.fontFamily.regular, fontSize: TYPOGRAPHY.sizes.sm, color: COLORS.lost, flex: 1 },
  inputGroup: { marginBottom: SPACING.md },
  label: {
    fontFamily: TYPOGRAPHY.fontFamily.medium,
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: RADIUS.lg, borderWidth: 1,
    borderColor: COLORS.border, paddingHorizontal: SPACING.md,
    height: 50,
  },
  inputIcon: { marginRight: SPACING.sm },
  input: {
    flex: 1, color: COLORS.textPrimary,
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.base,
  },
  loginBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.sm,
    marginBottom: SPACING.md,
  },
  loginBtnText: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.base,
    color: '#1A1916',
  },
  demoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    backgroundColor: COLORS.primary + '15',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.primary + '35',
    marginBottom: SPACING.md,
  },
  demoBtnText: {
    fontFamily: TYPOGRAPHY.fontFamily.medium,
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.primaryDark,
  },
  quickDemoBox: {
    borderTopWidth: 1,
    paddingTop: SPACING.md,
    marginBottom: SPACING.md,
  },
  quickDemoLabel: {
    fontFamily: TYPOGRAPHY.fontFamily.medium,
    fontSize: TYPOGRAPHY.sizes.sm,
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  quickDemoRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  quickDemoBtn: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    paddingHorizontal: SPACING.sm,
  },
  quickDemoBtnText: {
    fontFamily: TYPOGRAPHY.fontFamily.medium,
    fontSize: TYPOGRAPHY.sizes.sm,
  },
  registerBtn: { alignItems: 'center', paddingVertical: SPACING.xs },
  registerText: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textSecondary,
  },
  registerLink: { color: COLORS.primary, fontFamily: TYPOGRAPHY.fontFamily.semiBold },
  footer: {
    textAlign: 'center',
    marginTop: SPACING.xl,
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textMuted,
  },
});
