// Design System & Theme Constants
// Visual Direction: Warm Editorial Paper & Honey Amber

export const LIGHT_COLORS = {
  // Primary Palette (Honey Amber)
  primary: '#F4B024',
  primaryDark: '#9A5B04',
  primaryLight: '#FDF2D6',

  // Accent (Warm Charcoal Ink)
  accent: '#1A1916',
  accentDark: '#12110F',
  accentLight: '#2E2B26',

  // Status Colors
  lost: '#C9372C',
  lostLight: '#F5E1DC',
  lostDark: '#9F2B24',
  found: '#157A54',
  foundLight: '#E1EFE6',
  foundDark: '#146446',
  pending: '#C27803',

  // Editorial Surface Tints
  heroCard: '#F7CB63',
  heroCardText: '#1A1916',
  heroCardSub: '#3F3829',
  tintLost: '#F5E1DC',
  tintFound: '#E1EFE6',
  tintSand: '#EAE4D7',
  tintWarm: '#FDECC2',
  lostText: '#9F2B24',
  foundText: '#146446',

  // Backgrounds (Warm Paper & Crisp White Cards)
  background: '#F5F3EE',
  headerBackground: '#F5F3EE',
  surface: '#FFFFFF',
  surfaceElevated: '#ECE8DF',
  surfaceCard: '#FFFFFF',

  // Text
  textPrimary: '#1A1916',
  textSecondary: '#57534B',
  textMuted: '#6B665D',
  textInverse: '#FFFFFF',

  // Border
  border: '#E5E0D5',
  borderLight: '#EFECE5',

  // Gradient stops (kept for compatibility on existing buttons)
  gradientStart: '#F4B024',
  gradientEnd: '#D99116',

  // Category colors
  categoryElektronik: '#9A5B04',
  categoryDokumen: '#1E4E8C',
  categoryKunci: '#854D0E',
  categoryPakaian: '#5B3E8C',
  categoryDompet: '#146446',
  categoryLainnya: '#57534B',
};

export const DARK_COLORS = {
  ...LIGHT_COLORS,
  primary: '#F7B938',
  primaryDark: '#F7B938',
  primaryLight: '#3D3117',

  accent: '#F7B938',
  accentDark: '#E09F1F',
  accentLight: '#2E2A24',

  lost: '#F87171',
  lostLight: '#3B201D',
  lostDark: '#EF4444',
  found: '#34D399',
  foundLight: '#173226',
  foundDark: '#10B981',

  heroCard: '#3D3117',
  heroCardText: '#F8F6F1',
  heroCardSub: '#E4DCCB',
  tintLost: '#3B201D',
  tintFound: '#173226',
  tintSand: '#2E2A24',
  tintWarm: '#52421F',
  lostText: '#FCA5A5',
  foundText: '#6EE7B7',

  background: '#141311',
  headerBackground: '#141311',
  surface: '#1F1D1A',
  surfaceElevated: '#2C2924',
  surfaceCard: '#1F1D1A',

  textPrimary: '#F8F6F1',
  textSecondary: '#CFCAC0',
  textMuted: '#ADA79C',
  textInverse: '#141311',

  border: '#3E3932',
  borderLight: '#2C2924',
};

export const COLORS = LIGHT_COLORS;

export const TYPOGRAPHY = {
  fontFamily: {
    regular: 'Poppins_400Regular',
    medium: 'Poppins_500Medium',
    semiBold: 'Poppins_600SemiBold',
    bold: 'Poppins_700Bold',
  },
  sizes: {
    xs: 10,
    sm: 12,
    base: 14,
    md: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
    '4xl': 36,
  },
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  '2xl': 32,
  '3xl': 40,
  '4xl': 48,
};

export const RADIUS = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  '2xl': 28,
  full: 9999,
};

export const SHADOWS = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 6,
  },
};

export const CAMPUS_LOCATIONS = [
  { id: 'perpus_pusat', name: 'Perpustakaan Pusat UMM', lat: -7.92062, lng: 112.59694 },
  { id: 'masjid_ar', name: 'Masjid AR. Fachruddin', lat: -7.92131, lng: 112.59583 },
  { id: 'parkir_barat', name: 'Area Parkir Barat', lat: -7.92095, lng: 112.59560 },
  { id: 'rektorat', name: 'Gedung Rektorat', lat: -7.92167, lng: 112.59813 },
  { id: 'gkb1', name: 'GKB 1', lat: -7.92062, lng: 112.59830 },
  { id: 'gkb2', name: 'GKB 2', lat: -7.92135, lng: 112.59913 },
  { id: 'gkb3', name: 'GKB 3', lat: -7.92112, lng: 112.59924 },
  { id: 'gkb4', name: 'GKB 4', lat: -7.92190, lng: 112.60012 },
  { id: 'fkip', name: 'Gedung FKIP (GKB 1)', lat: -7.92070, lng: 112.59840 },
  { id: 'feb', name: 'Gedung FEB (GKB 2)', lat: -7.92140, lng: 112.59910 },
  { id: 'ft', name: 'Gedung Fakultas Teknik (GKB 3)', lat: -7.92115, lng: 112.59930 },
  { id: 'fk', name: 'Gedung FK & Lab Biomedik', lat: -7.92265, lng: 112.59760 },
  { id: 'kantin_a', name: 'Kantin Danau UMM', lat: -7.92140, lng: 112.59850 },
  { id: 'pos_satpam_utama', name: 'Pos Satpam Utama (Gerbang Depan)', lat: -7.92320, lng: 112.59720, isDropOff: true },
  { id: 'pos_satpam_belakang', name: 'Pos Satpam Belakang', lat: -7.92020, lng: 112.60010, isDropOff: true },
  { id: 'pos_satpam_perpus', name: 'Pos Satpam Perpustakaan', lat: -7.92080, lng: 112.59680, isDropOff: true },
];

export const CATEGORIES = [
  { id: 'elektronik', name: 'Elektronik', icon: 'phone-portrait-outline', color: '#F59E0B' },
  { id: 'dokumen', name: 'Dokumen / KTM', icon: 'document-text-outline', color: '#C41E3A' },
  { id: 'kunci', name: 'Kunci', icon: 'key-outline', color: '#EAB308' },
  { id: 'pakaian', name: 'Pakaian', icon: 'shirt-outline', color: '#A855F7' },
  { id: 'dompet', name: 'Dompet / Tas', icon: 'bag-handle-outline', color: '#10B981' },
  { id: 'aksesoris', name: 'Aksesoris', icon: 'glasses-outline', color: '#EC4899' },
  { id: 'buku', name: 'Buku / Alat Tulis', icon: 'book-outline', color: '#F97316' },
  { id: 'lainnya', name: 'Lainnya', icon: 'ellipsis-horizontal-outline', color: '#71717A' },
];

export const DROP_OFF_LOCATIONS = CAMPUS_LOCATIONS.filter(l => l.isDropOff);
