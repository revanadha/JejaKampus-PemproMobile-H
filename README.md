<p align="center">
  <img src="assets/logo.png" alt="Logo JejaKampus" width="72" />
</p>

# JejaKampus

Aplikasi mobile **Lost & Found** berbasis React Native (Expo) untuk sivitas akademika Universitas Muhammadiyah Malang (UMM). Aplikasi ini memudahkan mahasiswa, dosen, dan karyawan melaporkan barang hilang atau temuan, melihat persebaran lokasi di peta kampus, berkoordinasi lewat chat, dan menerima notifikasi laporan barang hilang baru.

## Fitur Utama

### 1. Pelaporan Barang Hilang & Temuan dengan Verifikasi
- Buat laporan **Barang Hilang** atau **Barang Ditemukan** lengkap dengan foto langsung dari **sensor kamera** (`expo-camera` / `expo-image-picker`) maupun galeri.
- Pilih kategori, deskripsi, warna, merek, dan titik lokasi kampus melalui peta interaktif.
- Opsi **penitipan di Pos Satpam** untuk barang temuan.
- Pertanyaan dan jawaban verifikasi rahasia untuk barang temuan agar klaim lebih terverifikasi.
- Dua aksi terpisah untuk pemilik laporan di halaman Detail Laporan:
  - **Tandai Ditemukan**: memindahkan laporan ke kategori Laporan Temuan dengan status **Selesai** dan menghapus pin aktif dari peta.
  - **Hapus Permanen**: menghapus laporan dari database (juga tersedia dari tombol hapus di halaman Profil), dengan validasi RLS dan sinkronisasi otomatis ke Home, Explore/Map, Foto Temuan, dan Profile.

### 2. Peta Lokasi Kampus UMM Interaktif
- Menampilkan titik gedung kampus, Pos Satpam, serta laporan aktif (pin merah untuk barang hilang, pin hijau untuk barang temuan) menggunakan **Leaflet + OpenStreetMap** di dalam `WebView`.
- Filter cepat **Semua / Hilang / Ditemukan** dan pergeseran marker otomatis (*radial offset*) agar beberapa laporan di lokasi yang sama tidak saling menumpuk.

### 3. Chat Koordinasi & Mode Anonim
- Mulai percakapan langsung dari halaman Detail Laporan (**Hubungi Pelapor**, **Hubungi Penemu**, atau setelah lolos verifikasi klaim) maupun dari tombol **Mulai Percakapan Baru** di tab Pesan.
- Mendukung opsi **kirim pesan anonim**, pembaruan otomatis lewat **Supabase Realtime** dengan fallback polling, serta penyimpanan lokal `AsyncStorage` saat menggunakan Mode Demo.
- Validasi pengiriman pesan dengan indikator loading dan pengembalian teks input jika permintaan gagal.

### 4. Notifikasi Broadcast Laporan Barang Hilang
- Saat laporan barang hilang baru dibuat, pengguna lain menerima notifikasi di halaman Notifikasi lengkap dengan badge jumlah belum dibaca yang sinkron di Home dan Profile.
- Mendukung notifikasi banner lokal di **Expo Go** (via Supabase Realtime) dan kesiapan push notification penuh untuk build mandiri (`eas build`).
- Pengaturan preferensi notifikasi per jenis serta tombol **Kirim Tes Notifikasi**.

### 5. Desain, Tema, Persistensi & Lifecycle
- Antarmuka bergaya *Warm Editorial Paper & Honey Amber* dengan dukungan penuh **Light Mode**, **Dark Mode**, dan **System** yang tersimpan di `AsyncStorage`.
- **Global State** melalui React Context (`AuthContext`, `AppStateContext`, `NetworkContext`, `NotificationContext`) sehingga perubahan profil langsung sinkron di Home, Profile, dan Settings.
- Deteksi **App Lifecycle** (`LifecycleBanner` saat aplikasi kembali dari latar belakang) dan deteksi koneksi (`OfflineBanner` saat perangkat offline).

## Akun Demo (Wajib Aktif)

| Role | Email | Password |
|---|---|---|
| Admin | `admin@demo.com` | `Demo1234!` |
| Pengguna | `user@demo.com` | `Demo1234!` |

Halaman Login juga menyediakan tombol **Akun Demo Cepat** (`Akun Pengguna` dan `Akun Admin`) untuk mengisi kredensial otomatis dalam 1 klik.

## Tech Stack

| Lapisan | Teknologi |
|---|---|
| Framework Mobile | Expo `~58.1.5`, React Native `0.88.2`, React `19.3.0` |
| Web Preview | `react-dom` `19.3.0`, `react-native-web` `^0.21.2`, `@expo/metro-runtime` `~58.0.19` |
| Navigasi | React Navigation `7` (Native Stack & Bottom Tabs) |
| Backend & Realtime | Supabase (`@supabase/supabase-js` `^2.117.2`, PostgreSQL, Auth, Storage, Realtime, Edge Functions) |
| Peta | Leaflet + OpenStreetMap via `react-native-webview` `14.0.1` (`iframe` di Web) |
| Kamera, Lokasi & Notifikasi | `expo-camera`, `expo-image-picker`, `expo-location`, `expo-notifications` |
| Penyimpanan Lokal | `@react-native-async-storage/async-storage`, `expo-secure-store` |
| Tipografi & Ikon | `@expo-google-fonts/poppins`, `@expo/vector-icons` (`Ionicons`) |
| Testing & Typecheck | Jest `~30.5.2`, TypeScript `~6.0.3` |

## Tone Warna & Tipografi

| Peran | Light Mode | Dark Mode |
|---|---|---|
| Primary (Honey Amber) | `#F4B024` | `#F7B938` |
| Primary Dark (Teks Aksen) | `#9A5B04` | `#F7B938` |
| Background (Canvas) | `#F5F3EE` | `#141311` |
| Surface (Card) | `#FFFFFF` | `#1F1D1A` |
| Text Primary | `#1A1916` | `#F8F6F1` |
| Text Secondary | `#57534B` | `#CFCAC0` |
| Status Hilang (`lost` / `tintLost` / `lostText`) | `#C9372C` / `#F5E1DC` / `#9F2B24` | `#F87171` / `#3B201D` / `#FCA5A5` |
| Status Ditemukan (`found` / `tintFound` / `foundText`) | `#157A54` / `#E1EFE6` / `#146446` | `#34D399` / `#173226` / `#6EE7B7` |
| Font | Poppins (`Regular`, `Medium`, `SemiBold`, `Bold`) | Poppins (`Regular`, `Medium`, `SemiBold`, `Bold`) |

## Struktur Proyek

```text
JejaKampus-PemproMobile-H/
├── assets/
│   ├── logo.png                      # Logo utama in-app (512x512 RGBA)
│   ├── icon.png                      # Ikon launcher (1024x1024 RGB)
│   ├── android-icon-foreground.png   # Adaptive icon foreground Android
│   ├── android-icon-background.png   # Adaptive icon background Android
│   ├── splash-icon.png               # Splash screen (ikon + teks jejakkampus)
│   └── favicon.png                   # Favicon web
├── src/
│   ├── components/                   # FilterModal, LifecycleBanner, LocationPickerMap, OfflineBanner, ReportCard
│   ├── config/supabase.js            # Konfigurasi client Supabase
│   ├── constants/                    # theme.js (token warna/lokasi/kategori), notificationTypes.js
│   ├── context/                      # AppStateContext, AuthContext, NetworkContext, NotificationContext
│   ├── hooks/                        # useNetworkStatus, useNotificationPrefs
│   ├── navigation/                   # AppNavigator, navigationRef
│   ├── screens/
│   │   ├── auth/                     # LoginScreen, RegisterScreen
│   │   ├── main/                     # HomeScreen, MapScreen, CreateReportScreen, ReportDetailScreen,
│   │   │                             # FoundPhotosScreen, ChatsListScreen, ChatScreen,
│   │   │                             # NotificationsScreen, ProfileScreen, SettingsScreen
│   │   └── settings/                 # EditProfileScreen, NotificationSettingsScreen,
│   │                                 # PrivacySecurityScreen, HelpFaqScreen, AboutScreen
│   ├── services/                     # apiService, reportService, chatService, notificationService,
│   │                                 # pushNotificationService, userService
│   └── utils/                        # appPreferences, notificationPrefs, storageHelper
├── supabase/
│   ├── functions/send-lost-report-push/
│   └── migrations/
│       ├── 20261124000000_add_notifications.sql
│       ├── 20261124000001_push_token_rpc.sql
│       ├── 20261220000000_setup_chats_realtime.sql
│       └── 20261220000001_setup_reports_delete_realtime.sql
└── __tests__/                        # Unit test Jest untuk service, context, dan utilitas
```

## Cara Menjalankan Lokal

1. **Salin template environment**
   ```bash
   cp .env.example .env
   ```
   Isi URL dan Anon Key proyek Supabase Anda (opsional bila menggunakan proyek demo bawaan di `src/config/supabase.js`):
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```
   Client di `src/config/supabase.js` membaca `EXPO_PUBLIC_SUPABASE_*` maupun `SUPABASE_*`.

2. **Install dependensi**
   ```bash
   npm install
   ```

3. **Jalankan migrasi database Supabase** (jika menggunakan proyek Supabase baru)
   Lihat urutan file SQL pada bagian **Migrasi Database Supabase** di bawah.

4. **Jalankan aplikasi**
   ```bash
   npx expo start
   ```
   - Pindai QR code menggunakan **Expo Go** di perangkat fisik.
   - Atau jalankan tampilan web dengan:
     ```bash
     npx expo start --web
     ```

## Video Marketing & Pameran

- Instagram (Publik): `https://www.instagram.com/reel/...` *(ganti dengan URL postingan publik Anda dan pastikan mention/tag `gitkarya.rajatransform.com`)*

## Rilis APK & Web Preview (Khusus Mobile)

- Unduh **`app.apk`** (build Android standalone) dan **`web-dist.zip`** (bundle Expo Web statis) versi terbaru pada halaman [GitHub Releases](https://github.com/revanadha/JejaKampus-PemproMobile-H/releases) repository ini.
- Untuk membangun bundle web lokal:
  ```bash
  npx expo export --platform web
  ```

## Migrasi Database Supabase

Jalankan file SQL berikut secara berurutan melalui **SQL Editor** di dashboard Supabase Anda:

1. `supabase/migrations/20261124000000_add_notifications.sql` - Tabel `notifications`, `push_tokens`, RLS, trigger broadcast laporan barang hilang, dan publikasi Realtime.
2. `supabase/migrations/20261124000001_push_token_rpc.sql` - Fungsi RPC pengelolaan push token.
3. `supabase/migrations/20261220000000_setup_chats_realtime.sql` - Index, kebijakan RLS, dan publikasi Realtime untuk `public.chats` dan `public.messages`.
4. `supabase/migrations/20261220000001_setup_reports_delete_realtime.sql` - `REPLICA IDENTITY FULL`, publikasi Realtime, kebijakan RLS `UPDATE` dan `DELETE` pemilik laporan, serta `ON DELETE CASCADE` untuk FK chat ke laporan.

Edge Function opsional untuk push notification native tersedia di `supabase/functions/send-lost-report-push`.

## Pengujian & Typecheck

Jalankan unit test dan pemeriksaan tipe sebelum melakukan push:

```bash
npm test
npx tsc --noEmit
```

Status saat ini: **8 test suite, 98 unit test lulus**, dan `npx tsc --noEmit` keluar dengan kode `0`.

## Tim Pengembang

Mata Kuliah **Pemrograman Mobile H**, Program Studi Informatika, Universitas Muhammadiyah Malang (2026):

- **Revan Adha** (Frontend & Testing)
- **Bayu Adi Nugroho** (Backend & Testing)

## Lisensi

Lihat file [LICENSE](LICENSE) untuk detail lisensi proyek ini.
