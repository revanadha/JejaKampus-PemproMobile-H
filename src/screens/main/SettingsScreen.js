import React from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Switch, Platform, Alert, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import dayjs from 'dayjs';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useAppState } from '../../context/AppStateContext';
import useNotificationPrefs from '../../hooks/useNotificationPrefs';

const ROLE_LABELS = {
  mahasiswa: 'Mahasiswa',
  dosen: 'Dosen',
  karyawan: 'Karyawan / Staff',
};

export default function SettingsScreen({ navigation }) {
  const { logout, user, userProfile } = useAuth();
  const { preferences, setPreference, appState, lifecycleMeta, colors, isDarkMode } = useAppState();
  const { prefs, togglePref } = useNotificationPrefs(user?.id);
  const insets = useSafeAreaInsets();

  const { appearanceMode, language, securityActive, privacyActive } = preferences;
  const displayName = userProfile?.display_name || 'Mahasiswa UMM';
  const roleLabel = ROLE_LABELS[userProfile?.role] || 'Mahasiswa';
  const initial = (displayName[0] || 'U').toUpperCase();
  const lastResumeLabel = lifecycleMeta?.lastResumeAt
    ? dayjs(lifecycleMeta.lastResumeAt).format('HH:mm:ss')
    : 'Belum ada';

  const cardThemeStyle = { backgroundColor: colors.surface, borderColor: colors.border };
  const dividerThemeStyle = { backgroundColor: colors.borderLight };
  const primaryTextStyle = { color: colors.textPrimary };
  const secondaryTextStyle = { color: colors.textSecondary };

  const handleLanguageChange = () => {
    Alert.alert(
      'Pilih Bahasa / Language',
      'Pilih preferensi bahasa tampilan:',
      [
        { text: 'Bahasa Indonesia', onPress: () => setPreference('language', 'Indonesia') },
        { text: 'English', onPress: () => setPreference('language', 'English') },
        { text: 'Batal', style: 'cancel' },
      ]
    );
  };

  const handleLogout = () => {
    Alert.alert('Keluar Akun', 'Apakah Anda yakin ingin keluar?', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header matching Reference Screen 3 */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 10, 44) }]}>
        <TouchableOpacity
          style={[styles.circleBtn, cardThemeStyle]}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>

        <Text style={[styles.headerTitle, primaryTextStyle]}>Settings</Text>

        <TouchableOpacity
          style={[styles.circleBtn, cardThemeStyle]}
          onPress={() => Alert.alert('QR Tag JejaKampus', 'Fitur scan QR tag barang hilang/temuan.')}
          activeOpacity={0.7}
        >
          <Ionicons name="qr-code-outline" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* ── ACCOUNT SUMMARY (Global State Sinkron lintas Home/Profile/Settings) ── */}
        <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>PROFIL PENGGUNA</Text>
        <TouchableOpacity
          style={[styles.profileCard, cardThemeStyle]}
          onPress={() => navigation.navigate('EditProfile')}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Edit Profil Pengguna"
        >
          <View style={[styles.profileAvatar, { backgroundColor: colors.primaryLight }]}>
            {userProfile?.photo_url ? (
              <Image source={{ uri: userProfile.photo_url }} style={styles.profileAvatarImg} />
            ) : (
              <Text style={[styles.profileAvatarText, { color: colors.accent }]}>{initial}</Text>
            )}
          </View>
          <View style={styles.profileInfo}>
            <Text style={[styles.profileName, primaryTextStyle]} numberOfLines={1}>{displayName}</Text>
            <Text style={[styles.profileMeta, secondaryTextStyle]} numberOfLines={1}>
              {user?.email || 'email@umm.ac.id'} · {roleLabel}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>

        {/* ── SECTION 1: APPEARANCE ────────────────────────── */}
        <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>APPEARANCE</Text>
        <View style={[styles.groupCard, cardThemeStyle]}>
          {/* Light Mode */}
          <TouchableOpacity
            style={styles.cardRow}
            onPress={() => setPreference('appearanceMode', 'light')}
            activeOpacity={0.7}
          >
            <View style={styles.rowLeft}>
              <View style={styles.rowIconWrap}>
                <Ionicons name="sunny-outline" size={20} color={colors.textPrimary} />
              </View>
              <Text style={[styles.rowLabel, primaryTextStyle]}>Light Mode</Text>
            </View>
            <View style={[styles.radioCircle, { borderColor: colors.border }, appearanceMode === 'light' && styles.radioCircleActive]}>
              {appearanceMode === 'light' && <View style={styles.radioDot} />}
            </View>
          </TouchableOpacity>

          <View style={[styles.rowDivider, dividerThemeStyle]} />

          {/* Dark Mode */}
          <TouchableOpacity
            style={styles.cardRow}
            onPress={() => setPreference('appearanceMode', 'dark')}
            activeOpacity={0.7}
          >
            <View style={styles.rowLeft}>
              <View style={styles.rowIconWrap}>
                <Ionicons name="moon-outline" size={20} color={colors.textPrimary} />
              </View>
              <Text style={[styles.rowLabel, primaryTextStyle]}>Dark Mode</Text>
            </View>
            <View style={[styles.radioCircle, { borderColor: colors.border }, appearanceMode === 'dark' && styles.radioCircleActive]}>
              {appearanceMode === 'dark' && <View style={styles.radioDot} />}
            </View>
          </TouchableOpacity>

          <View style={[styles.rowDivider, dividerThemeStyle]} />

          {/* System */}
          <TouchableOpacity
            style={styles.cardRow}
            onPress={() => setPreference('appearanceMode', 'system')}
            activeOpacity={0.7}
          >
            <View style={styles.rowLeft}>
              <View style={styles.rowIconWrap}>
                <Ionicons name="phone-portrait-outline" size={20} color={colors.textPrimary} />
              </View>
              <Text style={[styles.rowLabel, primaryTextStyle]}>System</Text>
            </View>
            <View style={[styles.radioCircle, { borderColor: colors.border }, appearanceMode === 'system' && styles.radioCircleActive]}>
              {appearanceMode === 'system' && <View style={styles.radioDot} />}
            </View>
          </TouchableOpacity>
        </View>

        {/* ── SECTION 2: NOTIFICATIONS ─────────────────────── */}
        <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>NOTIFICATIONS</Text>
        <View style={[styles.groupCard, cardThemeStyle]}>
          {/* Push Notifications */}
          <View style={styles.cardRow}>
            <View style={styles.rowLeft}>
              <View style={styles.rowIconWrap}>
                <Ionicons name="notifications-outline" size={20} color={colors.textPrimary} />
              </View>
              <Text style={[styles.rowLabel, primaryTextStyle]}>Push Notifications</Text>
            </View>
            <Switch
              value={prefs.pushAll}
              onValueChange={() => togglePref('pushAll')}
              trackColor={{ false: colors.surfaceElevated, true: colors.primary + '70' }}
              thumbColor={prefs.pushAll ? colors.primary : colors.textMuted}
            />
          </View>

          <View style={[styles.rowDivider, dividerThemeStyle]} />

          {/* Match Alerts */}
          <View style={styles.cardRow}>
            <View style={styles.rowLeft}>
              <View style={styles.rowIconWrap}>
                <Ionicons name="sparkles-outline" size={20} color={colors.textPrimary} />
              </View>
              <Text style={[styles.rowLabel, primaryTextStyle]}>Match Alerts</Text>
            </View>
            <Switch
              value={prefs.matchFound}
              onValueChange={() => togglePref('matchFound')}
              trackColor={{ false: colors.surfaceElevated, true: colors.primary + '70' }}
              thumbColor={prefs.matchFound ? colors.primary : colors.textMuted}
            />
          </View>

          <View style={[styles.rowDivider, dividerThemeStyle]} />

          {/* Reward Updates */}
          <View style={styles.cardRow}>
            <View style={styles.rowLeft}>
              <View style={styles.rowIconWrap}>
                <Ionicons name="gift-outline" size={20} color={colors.textPrimary} />
              </View>
              <Text style={[styles.rowLabel, primaryTextStyle]}>Reward Updates</Text>
            </View>
            <Switch
              value={prefs.rewardUpdates}
              onValueChange={() => togglePref('rewardUpdates')}
              trackColor={{ false: colors.surfaceElevated, true: colors.primary + '70' }}
              thumbColor={prefs.rewardUpdates ? colors.primary : colors.textMuted}
            />
          </View>
        </View>

        {/* ── SECTION 3: PREFERENCES ───────────────────────── */}
        <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>PREFERENCES</Text>
        <View style={[styles.groupCard, cardThemeStyle]}>
          {/* Language */}
          <TouchableOpacity
            style={styles.cardRow}
            onPress={handleLanguageChange}
            activeOpacity={0.7}
          >
            <View style={styles.rowLeft}>
              <View style={styles.rowIconWrap}>
                <Ionicons name="globe-outline" size={20} color={colors.textPrimary} />
              </View>
              <Text style={[styles.rowLabel, primaryTextStyle]}>Language</Text>
            </View>
            <View style={styles.rowRightWithText}>
              <Text style={[styles.rightValueText, secondaryTextStyle]}>{language}</Text>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </View>
          </TouchableOpacity>

          <View style={[styles.rowDivider, dividerThemeStyle]} />

          {/* Security */}
          <View style={styles.cardRow}>
            <View style={styles.rowLeft}>
              <View style={styles.rowIconWrap}>
                <Ionicons name="lock-closed-outline" size={20} color={colors.textPrimary} />
              </View>
              <Text style={[styles.rowLabel, primaryTextStyle]}>Security</Text>
            </View>
            <Switch
              value={securityActive}
              onValueChange={(val) => setPreference('securityActive', val)}
              trackColor={{ false: colors.surfaceElevated, true: colors.primary + '70' }}
              thumbColor={securityActive ? colors.primary : colors.textMuted}
            />
          </View>

          <View style={[styles.rowDivider, dividerThemeStyle]} />

          {/* Privacy */}
          <View style={styles.cardRow}>
            <View style={styles.rowLeft}>
              <View style={styles.rowIconWrap}>
                <Ionicons name="shield-outline" size={20} color={colors.textPrimary} />
              </View>
              <Text style={[styles.rowLabel, primaryTextStyle]}>Privacy</Text>
            </View>
            <Switch
              value={privacyActive}
              onValueChange={(val) => setPreference('privacyActive', val)}
              trackColor={{ false: colors.surfaceElevated, true: colors.primary + '70' }}
              thumbColor={privacyActive ? colors.primary : colors.textMuted}
            />
          </View>
        </View>

        {/* ── SECTION 4: APP LIFECYCLE & PERSISTENCE ───────── */}
        <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>LIFECYCLE &amp; PENYIMPANAN</Text>
        <View style={[styles.groupCard, cardThemeStyle]}>
          <View style={styles.cardRow}>
            <View style={styles.rowLeft}>
              <View style={styles.rowIconWrap}>
                <Ionicons name="pulse-outline" size={20} color={colors.found} />
              </View>
              <Text style={[styles.rowLabel, primaryTextStyle]}>Status Aplikasi</Text>
            </View>
            <View style={[styles.statusPill, { backgroundColor: colors.foundLight }]}>
              <View style={[styles.statusDot, { backgroundColor: colors.found }]} />
              <Text style={[styles.statusPillText, { color: isDarkMode ? '#6EE7B7' : '#065F46' }]}>
                {appState === 'active' ? 'Aktif (Foreground)' : 'Background'}
              </Text>
            </View>
          </View>

          <View style={[styles.rowDivider, dividerThemeStyle]} />

          <View style={styles.cardRow}>
            <View style={styles.rowLeft}>
              <View style={styles.rowIconWrap}>
                <Ionicons name="swap-vertical-outline" size={20} color={colors.textPrimary} />
              </View>
              <Text style={[styles.rowLabel, primaryTextStyle]}>Kembali dari Background</Text>
            </View>
            <Text style={[styles.rightValueText, secondaryTextStyle]}>
              {lifecycleMeta?.backgroundCount || 0} kali
            </Text>
          </View>

          <View style={[styles.rowDivider, dividerThemeStyle]} />

          <View style={styles.cardRow}>
            <View style={styles.rowLeft}>
              <View style={styles.rowIconWrap}>
                <Ionicons name="time-outline" size={20} color={colors.textPrimary} />
              </View>
              <Text style={[styles.rowLabel, primaryTextStyle]}>Terakhir Kembali Aktif</Text>
            </View>
            <Text style={[styles.rightValueText, secondaryTextStyle]}>{lastResumeLabel}</Text>
          </View>

          <View style={[styles.rowDivider, dividerThemeStyle]} />

          <View style={styles.cardRow}>
            <View style={styles.rowLeft}>
              <View style={styles.rowIconWrap}>
                <Ionicons name="save-outline" size={20} color={colors.primary} />
              </View>
              <Text style={[styles.rowLabel, primaryTextStyle]}>Persistensi Lokal</Text>
            </View>
            <Text style={[styles.rightValueText, secondaryTextStyle]}>Aktif (AsyncStorage)</Text>
          </View>
        </View>

        {/* Logout Row */}
        <TouchableOpacity
          style={[styles.logoutBtn, { backgroundColor: colors.surface, borderColor: isDarkMode ? '#4C1D1D' : '#FEE2E2' }]}
          onPress={handleLogout}
          activeOpacity={0.8}
        >
          <Ionicons name="log-out-outline" size={18} color={colors.lost} />
          <Text style={[styles.logoutText, { color: colors.lost }]}>Keluar dari Akun</Text>
        </TouchableOpacity>
      </ScrollView>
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
    paddingTop: Platform.OS === 'ios' ? 56 : 46,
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
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 120,
    paddingTop: 8,
  },
  sectionHeader: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: 12,
    letterSpacing: 0.8,
    color: '#8E8E93',
    marginBottom: 8,
    marginTop: 18,
    marginLeft: 4,
  },
  groupCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#EDEFF3',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: {
    fontFamily: TYPOGRAPHY.fontFamily.medium,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  rowDivider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginLeft: 44,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleActive: {
    borderColor: COLORS.primary,
  },
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.primary,
  },
  rowRightWithText: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rightValueText: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: 14,
    color: '#71717A',
  },
  profileCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#EDEFF3',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
    minHeight: 68,
  },
  profileAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  profileAvatarImg: {
    width: '100%',
    height: '100%',
  },
  profileAvatarText: {
    fontFamily: TYPOGRAPHY.fontFamily.bold,
    fontSize: 18,
    color: COLORS.accent,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  profileMeta: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.foundLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.found,
  },
  statusPillText: {
    fontFamily: TYPOGRAPHY.fontFamily.medium,
    fontSize: 12,
    color: '#065F46',
  },
  logoutBtn: {
    marginTop: 32,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#FEE2E2',
  },
  logoutText: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: 14,
    color: COLORS.lost,
  },
});
