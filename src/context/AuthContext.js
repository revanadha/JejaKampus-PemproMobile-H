import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { supabase, USE_MOCK } from '../config/supabase';
import {
  clearDemoSession,
  loadCachedProfile,
  loadDemoSession,
  saveCachedProfile,
  saveDemoSession,
} from '../utils/appPreferences';

const AuthContext = createContext({});
export const useAuth = () => useContext(AuthContext);

// ─── Normalisasi error Supabase + network ─────────────────────────────────────
const isNetworkError = (e) => {
  const msg = (e?.message || e?.error_description || String(e || '')).toLowerCase();
  return (
    e?.name === 'AbortError' ||
    msg.includes('network request failed') ||
    msg.includes('failed to fetch') ||
    msg.includes('fetch failed') ||
    msg.includes('networkerror') ||
    msg.includes('unable to resolve host') ||
    msg.includes('could not be found') ||
    msg.includes('enotfound') ||
    msg.includes('etimedout')
  );
};

export const parseAuthError = (err) => {
  const msg = (err?.message || err?.error_description || String(err || '')).toLowerCase();
  
  // Periksa error kredensial auth terlebih dahulu
  if (msg.includes('invalid login credentials') || msg.includes('invalid credentials')) {
    return new Error('Email atau password salah.');
  }
  if (msg.includes('email not confirmed')) {
    return new Error('Email belum dikonfirmasi. Periksa kotak masuk email Anda atau hubungi admin.');
  }
  if (msg.includes('user not found')) {
    return new Error('Akun tidak ditemukan. Silakan mendaftar terlebih dahulu.');
  }
  if (msg.includes('already registered') || msg.includes('user already exists')) {
    return new Error('Email sudah terdaftar. Silakan langsung login.');
  }
  if (msg.includes('at least 6 characters') || msg.includes('weak_password')) {
    return new Error('Password minimal 6 karakter.');
  }
  if (msg.includes('valid email') || msg.includes('invalid format')) {
    return new Error('Format email tidak valid.');
  }
  if (msg.includes('too many requests') || msg.includes('rate limit') || msg.includes('over_email_send_rate_limit')) {
    return new Error('Terlalu banyak percobaan. Harap tunggu beberapa saat.');
  }

  // Error koneksi / server
  if (
    msg.includes('hostname could not be found') ||
    msg.includes('could not be found') ||
    msg.includes('unable to resolve host') ||
    msg.includes('enotfound')
  ) {
    return new Error('Tidak dapat menemukan host server Supabase. Pastikan DNS / koneksi internet aktif.');
  }
  if (isNetworkError(err)) {
    return new Error('Gagal terhubung ke server Supabase. Periksa jaringan Anda atau coba beberapa saat lagi.');
  }
  return new Error(err?.message || 'Terjadi kesalahan. Silakan coba lagi.');
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (USE_MOCK) {
      setUser({ id: 'mock123', email: 'test@umm.ac.id' });
      setUserProfile({ display_name: 'Mahasiswa UMM', role: 'mahasiswa' });
      setLoading(false);
      return;
    }

    // Cek session saat awal load
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      const currentUser = session?.user || null;
      if (currentUser) {
        setUser(currentUser);
        const profile = await fetchUserProfile(currentUser.id);
        setUserProfile(profile);
        setLoading(false);
        return;
      }

      // Jika belum ada session Supabase, pulihkan session demo jika sebelumnya pernah login demo
      const demo = await loadDemoSession();
      if (demo?.user?.id) {
        const cached = await loadCachedProfile(demo.user.id);
        setUser(demo.user);
        setUserProfile(cached || demo.profile || null);
      } else {
        setUser(null);
        setUserProfile(null);
      }
      setLoading(false);
    });

    // Dengarkan perubahan state autentikasi
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      const currentUser = session?.user || null;
      if (currentUser) {
        setUser(currentUser);
        const profile = await fetchUserProfile(currentUser.id);
        setUserProfile(profile);
        setLoading(false);
        return;
      }

      if (event === 'SIGNED_OUT') {
        setUser(null);
        setUserProfile(null);
        setLoading(false);
      }
    });

    return () => {
      subscription?.unsubscribe();
    };
  }, []);

  const fetchUserProfile = async (uid) => {
    const cached = await loadCachedProfile(uid);
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', uid)
        .single();

      if (error) {
        // PGRST116 = row not found, bukan error serius
        if (error.code !== 'PGRST116') console.error('Error fetching profile:', error);
        return cached;
      }
      return cached ? { ...data, ...cached, id: uid } : data;
    } catch (e) {
      if (isNetworkError(e)) {
        console.warn('[AuthContext] Offline saat fetch profil, pakai cache lokal.');
      } else {
        console.error('Error fetching profile:', e);
      }
      return cached;
    }
  };

  const register = async ({ email, password, displayName, role }) => {
    const cleanEmail = email.trim().toLowerCase();
    const name = displayName?.trim() || cleanEmail.split('@')[0];

    if (USE_MOCK) {
      const mockUser = { id: 'mock_' + Date.now(), email: cleanEmail };
      const profileData = {
        id: mockUser.id,
        email: cleanEmail,
        display_name: name,
        role: role || 'mahasiswa',
        login_method: 'email',
      };
      setUser(mockUser);
      setUserProfile(profileData);
      return { data: { user: mockUser, session: { access_token: 'mock-session-token' } } };
    }

    let data, error;
    try {
      ({ data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: { data: { display_name: name } },
      }));
    } catch (e) {
      throw parseAuthError(e);
    }

    if (error) throw parseAuthError(error);

    if (data?.user) {
      const profileData = {
        id: data.user.id,
        email: cleanEmail,
        display_name: name,
        role: role || 'mahasiswa',
        login_method: 'email',
      };

      try {
        await supabase.from('users').upsert([profileData]);
      } catch (dbErr) {
        console.warn('[AuthContext] Note on profile upsert:', dbErr?.message);
      }

      if (data.session) {
        setUser(data.user);
        setUserProfile(profileData);
      }
    }

    return data;
  };

  const login = async (email, password) => {
    const cleanEmail = email.trim().toLowerCase();
    if (USE_MOCK) {
      const mockUser = { id: 'mock123', email: cleanEmail };
      const profileData = {
        id: mockUser.id,
        email: cleanEmail,
        display_name: cleanEmail.split('@')[0],
        role: 'mahasiswa',
      };
      setUser(mockUser);
      setUserProfile(profileData);
      return { data: { user: mockUser, session: { access_token: 'mock-session-token' } } };
    }

    let data, error;
    try {
      ({ data, error } = await supabase.auth.signInWithPassword({ email, password }));
    } catch (e) {
      throw parseAuthError(e);
    }
    if (error) throw parseAuthError(error);
    return data;
  };

  const loginWithGoogle = async () => {
    // Google Login belum dikonfigurasi
    throw new Error('Google Login belum dikonfigurasi.');
  };

  const loginAsDemo = async (demoEmail = 'demo@umm.ac.id') => {
    const cleanEmail = demoEmail.trim().toLowerCase();
    const demoId = `demo_${cleanEmail}`;
    const mockUser = { id: demoId, email: cleanEmail };
    const cached = await loadCachedProfile(demoId);
    const profileData = cached || {
      id: mockUser.id,
      email: cleanEmail,
      display_name: cleanEmail.split('@')[0],
      role: 'mahasiswa',
      nim: '202410370311000',
    };
    setUser(mockUser);
    setUserProfile(profileData);
    await saveDemoSession({ user: mockUser, profile: profileData });
    await saveCachedProfile(demoId, profileData);
    return { data: { user: mockUser, session: { access_token: 'demo-token' } } };
  };

  const updateProfile = async (updates = {}) => {
    if (!user?.id) {
      return { data: null, error: new Error('Pengguna belum masuk.') };
    }

    const displayName = (
      updates.display_name ??
      updates.displayName ??
      userProfile?.display_name ??
      ''
    ).trim();

    const nextProfile = {
      ...(userProfile || {}),
      id: user.id,
      email: user.email || userProfile?.email || '',
      role: updates.role ?? userProfile?.role ?? 'mahasiswa',
      display_name: displayName || userProfile?.display_name || 'Pengguna',
      nim: updates.nim !== undefined ? updates.nim : userProfile?.nim || '',
      prodi: updates.prodi !== undefined ? updates.prodi : userProfile?.prodi || '',
      bio: updates.bio !== undefined ? updates.bio : userProfile?.bio || '',
      phone: updates.phone !== undefined ? updates.phone : userProfile?.phone || '',
      photo_url:
        updates.photo_url !== undefined
          ? updates.photo_url
          : updates.photoURL !== undefined
            ? updates.photoURL
            : userProfile?.photo_url || null,
      updated_at: new Date().toISOString(),
    };

    // Update global state segera agar Home, Profile, dan Settings sinkron
    setUserProfile(nextProfile);
    await saveCachedProfile(user.id, nextProfile);

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(user.id);
    if (!USE_MOCK && isUuid) {
      try {
        const remotePayload = {
          display_name: nextProfile.display_name,
        };
        if (nextProfile.photo_url !== undefined) {
          remotePayload.photo_url = nextProfile.photo_url;
        }
        await supabase.from('users').update(remotePayload).eq('id', user.id);
      } catch (e) {
        console.warn('[AuthContext] Gagal sinkron profil ke Supabase, tersimpan di lokal:', e?.message);
      }
    }

    return { data: nextProfile, error: null };
  };

  const logout = async () => {
    try {
      const { unregisterPushTokenAsync } = await import('../services/pushNotificationService');
      await unregisterPushTokenAsync();
    } catch {}

    await clearDemoSession();

    if (USE_MOCK || user?.id?.startsWith('demo_') || user?.id === 'mock123') {
      setUser(null);
      setUserProfile(null);
      return;
    }
    await supabase.auth.signOut();
  };

  /**
   * Kembalikan access token (JWT) dari session yang aktif.
   * Digunakan oleh apiService untuk header Authorization: Bearer <token>
   */
  const getAccessToken = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token || null;
  };

  const value = useMemo(
    () => ({
      user,
      userProfile,
      loading,
      register,
      login,
      loginAsDemo,
      loginWithGoogle,
      logout,
      fetchUserProfile,
      updateProfile,
      getAccessToken,
    }),
    [user, userProfile, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
