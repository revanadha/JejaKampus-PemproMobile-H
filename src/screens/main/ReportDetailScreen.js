import React, { useState, useCallback, useMemo } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Image, Alert, ActivityIndicator, TextInput, Modal,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { useAppState } from '../../context/AppStateContext';
import { useNetwork } from '../../context/NetworkContext';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS, CATEGORIES, CAMPUS_LOCATIONS } from '../../constants/theme';
import { getReportById, updateReport, deleteReport, markReportAsFound } from '../../services/reportService';
import { getChatsForReport, getOrCreateChat } from '../../services/chatService';
import dayjs from 'dayjs';
import 'dayjs/locale/id';
dayjs.locale('id');

const MetaItem = ({ icon, label, value, color, colors }) => (
  <View style={[styles.metaItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
    <Ionicons name={icon} size={16} color={color} />
    <View style={{ flex: 1 }}>
      <Text style={[styles.metaLabel, { color: colors.textMuted }]}>{label}</Text>
      <Text style={[styles.metaValue, { color: colors.textPrimary }]}>{value}</Text>
    </View>
  </View>
);

export default function ReportDetailScreen({ route, navigation }) {
  const { reportId } = route.params || {};
  const { user, userProfile } = useAuth();
  const { colors, notifyReportsChanged } = useAppState();
  const { isOnline } = useNetwork();
  const insets = useSafeAreaInsets();
  const [report, setReport] = useState(null);
  const [reportChats, setReportChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chatOpening, setChatOpening] = useState(false);
  const [markingFound, setMarkingFound] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showClaimModal, setShowClaimModal] = useState(false);
  const [showChatsPicker, setShowChatsPicker] = useState(false);
  const [claimAnswer, setClaimAnswer] = useState('');
  const [claimLoading, setClaimLoading] = useState(false);
  const [activeImage, setActiveImage] = useState(0);

  const fetchReport = useCallback(async () => {
    if (!reportId) {
      setLoading(false);
      return;
    }

    try {
      const [{ data, error }, chatsResult] = await Promise.all([
        getReportById(reportId),
        user?.id ? getChatsForReport(reportId, user.id) : Promise.resolve({ data: [], error: null }),
      ]);

      if (!error && data) {
        setReport({
          ...data,
          locationId: data.location_id,
          locationName: data.location_name,
          authorId: data.author_id,
          authorName: data.author_name,
          authorRole: data.author_role,
          verificationAnswer: data.verification_answer,
          verificationQuestion: data.verification_question,
          dropOffLocationId: data.drop_off_location_id,
          dropOffLocationName: data.drop_off_location_name,
          dropOffStatus: data.drop_off_status,
          hasDropOff: data.has_drop_off,
          claimRequests: Array.isArray(data.claim_requests) ? data.claim_requests : [],
          createdAt: data.created_at ? { toDate: () => new Date(data.created_at) } : null,
        });
      }

      if (!chatsResult?.error && Array.isArray(chatsResult?.data)) {
        setReportChats(chatsResult.data);
      }
    } catch (e) {
      console.error('Fetch report error:', e);
    } finally {
      setLoading(false);
    }
  }, [reportId, user?.id]);

  useFocusEffect(
    useCallback(() => {
      fetchReport();
    }, [fetchReport])
  );

  const navigateToChat = useCallback((chatParams) => {
    navigation.navigate('Chat', {
      chatId: chatParams.chatId || chatParams.id,
      reportId,
      reportTitle: chatParams.reportTitle || report?.title || 'Laporan',
      otherUserId: chatParams.otherUserId,
      otherUserName: chatParams.otherUserName || 'Pengguna',
    });
  }, [navigation, reportId, report?.title]);

  const handleStartOrOpenChat = useCallback(async () => {
    if (!report || chatOpening) return;

    const existing = reportChats[0];
    if (existing?.id) {
      navigateToChat(existing);
      return;
    }

    setChatOpening(true);
    try {
      const { data: chat, error } = await getOrCreateChat({
        report,
        currentUser: user,
        currentUserProfile: userProfile,
      });

      if (error || !chat) {
        Alert.alert('Gagal Membuka Chat', error?.message || 'Tidak dapat memulai percakapan saat ini.');
        return;
      }

      setReportChats((prev) => (prev.some((c) => c.id === chat.id) ? prev : [chat, ...prev]));
      navigateToChat(chat);
    } catch (e) {
      Alert.alert('Gagal Membuka Chat', e?.message || 'Periksa koneksi internet Anda lalu coba lagi.');
    } finally {
      setChatOpening(false);
    }
  }, [report, chatOpening, reportChats, user, userProfile, navigateToChat]);

  const ownerChatOptions = useMemo(() => {
    if (reportChats.length > 0) {
      return reportChats.map((chat) => ({
        chatId: chat.id,
        reportTitle: chat.reportTitle || report?.title || 'Laporan',
        otherUserId: chat.otherUserId,
        otherUserName: chat.otherUserName || 'Pengguna',
        lastMessage: chat.lastMessage || 'Belum ada pesan',
      }));
    }

    const claims = Array.isArray(report?.claimRequests) ? report.claimRequests : [];
    return claims
      .filter((claim) => claim?.chatId)
      .map((claim) => ({
        chatId: claim.chatId,
        reportTitle: report?.title || 'Laporan',
        otherUserId: claim.userId,
        otherUserName: claim.userName || 'Pengguna',
        lastMessage: 'Klaim barang',
      }));
  }, [reportChats, report?.claimRequests, report?.title]);

  const openOwnerChat = useCallback(() => {
    if (ownerChatOptions.length === 0) {
      Alert.alert('Belum Ada Percakapan', 'Belum ada pesan untuk laporan ini.');
      return;
    }
    if (ownerChatOptions.length === 1) {
      navigateToChat(ownerChatOptions[0]);
      return;
    }
    setShowChatsPicker(true);
  }, [ownerChatOptions, navigateToChat]);

  const handleMarkAsFound = useCallback(() => {
    if (!report || markingFound || deleting) return;
    if (!isOnline) {
      Alert.alert('Tidak Ada Koneksi', 'Hubungkan ke internet untuk memperbarui status laporan.');
      return;
    }

    Alert.alert(
      'Tandai Sudah Ditemukan',
      `Pindahkan laporan "${report.title}" ke Laporan Temuan dengan status Selesai?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Tandai Ditemukan',
          onPress: async () => {
            setMarkingFound(true);
            try {
              const { error } = await markReportAsFound(reportId);
              if (error) {
                Alert.alert('Gagal Memperbarui', error.message || 'Tidak dapat memperbarui laporan.');
                return;
              }
              setReport((prev) => (prev ? { ...prev, type: 'found', status: 'resolved' } : prev));
              notifyReportsChanged();
              Alert.alert('Berhasil', 'Laporan telah dipindahkan ke Laporan Temuan (Selesai).');
            } catch (e) {
              Alert.alert('Gagal Memperbarui', e?.message || 'Tidak dapat memperbarui laporan.');
            } finally {
              setMarkingFound(false);
            }
          },
        },
      ]
    );
  }, [report, markingFound, deleting, isOnline, reportId, notifyReportsChanged]);

  const handleDeleteReport = useCallback(() => {
    if (!report || deleting || markingFound) return;
    if (!isOnline) {
      Alert.alert('Tidak Ada Koneksi', 'Hubungkan ke internet untuk menghapus laporan.');
      return;
    }

    Alert.alert(
      'Hapus Permanen',
      `Laporan "${report.title}" akan dihapus permanen dari database dan tidak masuk ke Laporan Temuan. Lanjutkan?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus Permanen',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              const { error } = await deleteReport(reportId);
              if (error) {
                Alert.alert('Gagal Menghapus', error.message || 'Tidak dapat menghapus laporan.');
                return;
              }
              notifyReportsChanged();
              navigation.goBack();
            } catch (e) {
              Alert.alert('Gagal Menghapus', e?.message || 'Tidak dapat menghapus laporan.');
            } finally {
              setDeleting(false);
            }
          },
        },
      ]
    );
  }, [report, deleting, markingFound, isOnline, reportId, notifyReportsChanged, navigation]);

  const handleClaim = async () => {
    if (!claimAnswer.trim()) {
      Alert.alert('Jawaban Diperlukan', 'Ketik jawaban verifikasi terlebih dahulu.');
      return;
    }

    setClaimLoading(true);
    try {
      const expectedAnswer = (report.verificationAnswer || '').trim().toLowerCase();
      const isCorrect = !expectedAnswer || claimAnswer.trim().toLowerCase() === expectedAnswer;
      if (!isCorrect) {
        Alert.alert('Jawaban Salah', 'Jawaban verifikasi tidak sesuai. Silakan coba lagi.');
        setClaimLoading(false);
        return;
      }

      const { data: chat, error: chatError } = await getOrCreateChat({
        report,
        currentUser: user,
        currentUserProfile: userProfile,
      });

      if (chatError || !chat) {
        throw chatError || new Error('Gagal membuat ruang percakapan.');
      }

      const myName =
        userProfile?.display_name?.trim() ||
        user?.email?.split('@')[0] ||
        'Pengguna';
      const newClaim = {
        userId: user.id,
        userName: myName,
        chatId: chat.id,
        timestamp: new Date().toISOString(),
      };
      const updatedClaims = [
        ...(report.claimRequests || []).filter((c) => c.userId !== user.id),
        newClaim,
      ];

      try {
        const { error: updateError } = await updateReport(reportId, {
          status: 'claimed',
          claim_requests: updatedClaims,
        });
        if (updateError) {
          console.warn('[ReportDetail] Gagal menyimpan status klaim ke laporan:', updateError.message || updateError);
        }
      } catch (updateErr) {
        console.warn('[ReportDetail] Gagal memperbarui laporan:', updateErr?.message);
      }

      setReportChats((prev) => (prev.some((c) => c.id === chat.id) ? prev : [chat, ...prev]));
      setShowClaimModal(false);
      setClaimAnswer('');
      Alert.alert('Verifikasi Berhasil', 'Anda bisa mulai chat dengan penemu untuk koordinasi pengambilan.', [
        {
          text: 'Buka Chat',
          onPress: () => navigateToChat(chat),
        },
      ]);
      fetchReport();
    } catch (e) {
      Alert.alert('Error', e?.message || 'Gagal memproses klaim barang.');
    } finally {
      setClaimLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!report) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Ionicons name="alert-circle-outline" size={44} color={colors.textMuted} />
        <Text style={[styles.errorText, { color: colors.textSecondary }]}>Laporan tidak ditemukan</Text>
        <TouchableOpacity
          style={[styles.fallbackBackBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Kembali"
        >
          <Text style={[styles.fallbackBackText, { color: colors.textPrimary }]}>Kembali</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const category = CATEGORIES.find((c) => c.id === report.category);
  const location = CAMPUS_LOCATIONS.find((l) => l.id === report.locationId);
  const dropOffLocation = CAMPUS_LOCATIONS.find((l) => l.id === report.dropOffLocationId);
  const isOwner = user?.id === report.authorId;
  const isClaimed = report.claimRequests?.some((c) => c.userId === user?.id);
  const hasVerification =
    report.type === 'found' &&
    Boolean(report.verificationQuestion?.trim()) &&
    Boolean(report.verificationAnswer?.trim());
  const existingUserChat = !isOwner ? reportChats[0] : null;
  const canNonOwnerChat = !isOwner && report.status !== 'resolved' && Boolean(report.authorId);
  const canOwnerOpenChat = isOwner && ownerChatOptions.length > 0;
  const directChatLabel = report.type === 'found' ? 'Hubungi Penemu' : 'Hubungi Pelapor';

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 150 + insets.bottom }}>
        <View style={styles.imageContainer}>
          {report.images?.length > 0 ? (
            <>
              <Image source={{ uri: report.images[activeImage] }} style={[styles.mainImage, { backgroundColor: colors.surfaceElevated }]} resizeMode="cover" />
              {report.images.length > 1 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.thumbRow}>
                  {report.images.map((img, i) => (
                    <TouchableOpacity key={i} onPress={() => setActiveImage(i)} accessibilityRole="button" accessibilityLabel={`Foto ${i + 1}`}>
                      <Image source={{ uri: img }} style={[styles.thumbImg, activeImage === i && styles.thumbActive]} />
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}
            </>
          ) : (
            <View style={[styles.noImage, { backgroundColor: colors.surface }]}>
              <Ionicons name={category?.icon || 'image-outline'} size={60} color={colors.textMuted} />
            </View>
          )}
          <TouchableOpacity
            style={[styles.backBtn, { top: Math.max(insets.top + 8, 44) }]}
            onPress={() => navigation.goBack()}
            accessibilityRole="button"
            accessibilityLabel="Kembali"
          >
            <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <View
            style={[
              styles.typeBadge,
              {
                top: Math.max(insets.top + 12, 48),
                backgroundColor: report.type === 'lost' ? COLORS.lost : COLORS.found,
              },
            ]}
          >
            <Ionicons name={report.type === 'lost' ? 'search-outline' : 'checkmark-circle-outline'} size={14} color="#FFFFFF" />
            <Text style={styles.typeBadgeText}>{report.type === 'lost' ? 'HILANG' : 'DITEMUKAN'}</Text>
          </View>
        </View>

        <View style={styles.content}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>{report.title}</Text>
            <View style={[styles.statusBadge, { backgroundColor: report.status === 'resolved' ? colors.found + '24' : colors.pending + '24' }]}>
              <Text style={[styles.statusText, { color: report.status === 'resolved' ? colors.found : colors.primaryDark }]}>
                {report.status === 'active' ? 'Aktif' : report.status === 'claimed' ? 'Diklaim' : 'Selesai'}
              </Text>
            </View>
          </View>

          <View style={styles.metaGrid}>
            <MetaItem icon="location-outline" label="Lokasi" value={location?.name || report.locationName || '-'} color={colors.primary} colors={colors} />
            <MetaItem icon={category?.icon || 'help-outline'} label="Kategori" value={category?.name || '-'} color={category?.color || colors.textSecondary} colors={colors} />
            {report.color && <MetaItem icon="color-palette-outline" label="Warna" value={report.color} color={colors.accent} colors={colors} />}
            {report.brand && <MetaItem icon="pricetag-outline" label="Merek" value={report.brand} color={colors.accent} colors={colors} />}
            <MetaItem icon="time-outline" label="Dilaporkan" value={report.createdAt ? dayjs(report.createdAt.toDate()).format('D MMM YYYY, HH:mm') : '-'} color={colors.textSecondary} colors={colors} />
          </View>

          {report.description ? (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Deskripsi</Text>
              <Text style={[styles.description, { color: colors.textSecondary }]}>{report.description}</Text>
            </View>
          ) : null}

          {report.hasDropOff && (
            <View style={[styles.dropOffCard, { backgroundColor: colors.primary + '14', borderColor: colors.primary + '40' }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: SPACING.sm }}>
                <Ionicons name="shield-checkmark" size={20} color={colors.primaryDark} />
                <Text style={[styles.dropOffTitle, { color: colors.textPrimary }]}>Barang di Pos Satpam</Text>
                <View style={[styles.dropOffStatusBadge, { backgroundColor: report.dropOffStatus === 'confirmed' ? colors.found + '28' : colors.pending + '28' }]}>
                  <Text style={[styles.dropOffStatusText, { color: report.dropOffStatus === 'confirmed' ? colors.found : colors.primaryDark }]}>
                    {report.dropOffStatus === 'confirmed' ? 'Dikonfirmasi' : report.dropOffStatus === 'received' ? 'Sudah Diterima' : 'Menunggu'}
                  </Text>
                </View>
              </View>
              <View style={styles.dropOffLocationRow}>
                <Ionicons name="location" size={14} color={colors.textSecondary} />
                <Text style={[styles.dropOffLocation, { color: colors.textSecondary }]}>{dropOffLocation?.name || report.dropOffLocationName}</Text>
              </View>
              <Text style={[styles.dropOffHint, { color: colors.textMuted }]}>Tunjukkan laporan ini ke petugas untuk mengambil barang.</Text>
            </View>
          )}

          {hasVerification && (
            <View style={[styles.verifySection, { backgroundColor: colors.primary + '14', borderColor: colors.primary + '40' }]}>
              <Ionicons name="shield-outline" size={18} color={colors.primaryDark} />
              <Text style={[styles.verifySectionTitle, { color: colors.textPrimary }]}>Verifikasi Kepemilikan Diperlukan</Text>
              <Text style={[styles.verifySectionText, { color: colors.textSecondary }]}>
                Untuk klaim barang ini, Anda perlu menjawab pertanyaan verifikasi dari penemu.
              </Text>
            </View>
          )}

          <View style={[styles.authorRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={[styles.authorAvatar, { backgroundColor: colors.surfaceElevated }]}>
              <Ionicons name="person" size={20} color={colors.textSecondary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.authorName, { color: colors.textPrimary }]}>{report.authorName || 'Anonim'}</Text>
              <Text style={[styles.authorRole, { color: colors.textSecondary }]}>{report.authorRole || 'Pengguna'} · UMM</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {canNonOwnerChat && (
        <View
          style={[
            styles.bottomBar,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              paddingBottom: Math.max(insets.bottom + 12, 24),
            },
          ]}
        >
          {existingUserChat || isClaimed ? (
            <TouchableOpacity
              style={styles.chatBtn}
              onPress={handleStartOrOpenChat}
              disabled={chatOpening}
              accessibilityRole="button"
              accessibilityLabel="Buka Chat"
            >
              <View style={[styles.actionGradient, { backgroundColor: colors.primary }]}>
                {chatOpening ? (
                  <ActivityIndicator color="#1A1916" />
                ) : (
                  <>
                    <Ionicons name="chatbubbles" size={20} color="#1A1916" />
                    <Text style={[styles.actionText, { color: '#1A1916' }]}>Buka Chat</Text>
                  </>
                )}
              </View>
            </TouchableOpacity>
          ) : hasVerification ? (
            <TouchableOpacity
              style={styles.claimBtn}
              onPress={() => setShowClaimModal(true)}
              accessibilityRole="button"
              accessibilityLabel="Klaim Barang Ini"
            >
              <View style={[styles.actionGradient, { backgroundColor: '#146446' }]}>
                <Ionicons name="hand-right" size={20} color="#FFFFFF" />
                <Text style={styles.actionText}>Klaim Barang Ini</Text>
              </View>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.chatBtn}
              onPress={handleStartOrOpenChat}
              disabled={chatOpening}
              accessibilityRole="button"
              accessibilityLabel={directChatLabel}
            >
              <View style={[styles.actionGradient, { backgroundColor: colors.primary }]}>
                {chatOpening ? (
                  <ActivityIndicator color="#1A1916" />
                ) : (
                  <>
                    <Ionicons name="chatbubble-ellipses" size={20} color="#1A1916" />
                    <Text style={[styles.actionText, { color: '#1A1916' }]}>{directChatLabel}</Text>
                  </>
                )}
              </View>
            </TouchableOpacity>
          )}
        </View>
      )}

      {isOwner && (
        <View
          style={[
            styles.bottomBar,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              paddingBottom: Math.max(insets.bottom + 12, 20),
              gap: SPACING.sm,
            },
          ]}
        >
          {canOwnerOpenChat && (
            <TouchableOpacity
              style={styles.chatBtn}
              onPress={openOwnerChat}
              accessibilityRole="button"
              accessibilityLabel={ownerChatOptions.length === 1 ? 'Buka Chat' : `Lihat ${ownerChatOptions.length} Percakapan`}
            >
              <View style={[styles.actionGradient, { backgroundColor: colors.primary }]}>
                <Ionicons name="chatbubbles" size={20} color="#1A1916" />
                <Text style={[styles.actionText, { color: '#1A1916' }]}>
                  {ownerChatOptions.length === 1
                    ? 'Buka Chat'
                    : `Lihat Percakapan (${ownerChatOptions.length})`}
                </Text>
              </View>
            </TouchableOpacity>
          )}

          {report.status !== 'resolved' ? (
            <View style={styles.ownerActionRow}>
              <TouchableOpacity
                style={[styles.chatBtn, { flex: 1.35 }]}
                onPress={handleMarkAsFound}
                disabled={markingFound || deleting}
                accessibilityRole="button"
                accessibilityLabel="Tandai laporan sudah ditemukan"
              >
                <View style={[styles.ownerPrimaryAction, { backgroundColor: '#146446' }]}>
                  {markingFound ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
                      <Text style={styles.ownerPrimaryActionText}>Tandai Ditemukan</Text>
                    </>
                  )}
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.deleteCompactBtn,
                  {
                    flex: 0.85,
                    backgroundColor: colors.lost + '14',
                    borderColor: colors.lost + '55',
                  },
                ]}
                onPress={handleDeleteReport}
                disabled={markingFound || deleting}
                accessibilityRole="button"
                accessibilityLabel="Hapus permanen laporan"
              >
                {deleting ? (
                  <ActivityIndicator size="small" color={colors.lost} />
                ) : (
                  <>
                    <Ionicons name="trash-outline" size={18} color={colors.lost} />
                    <Text style={[styles.deleteFullBtnText, { color: colors.lost }]}>Hapus</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[
                styles.deleteFullBtn,
                {
                  backgroundColor: colors.lost + '14',
                  borderColor: colors.lost + '55',
                },
              ]}
              onPress={handleDeleteReport}
              disabled={markingFound || deleting}
              accessibilityRole="button"
              accessibilityLabel="Hapus permanen laporan"
            >
              {deleting ? (
                <ActivityIndicator size="small" color={colors.lost} />
              ) : (
                <>
                  <Ionicons name="trash-outline" size={20} color={colors.lost} />
                  <Text style={[styles.deleteFullBtnText, { color: colors.lost }]}>Hapus Permanen</Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>
      )}

      <Modal visible={showClaimModal} transparent animationType="slide" onRequestClose={() => setShowClaimModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border, paddingBottom: Math.max(insets.bottom + 20, 32) }]}>
            <View style={[styles.modalHandle, { backgroundColor: colors.border }]} />
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Verifikasi Kepemilikan</Text>
            <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>Jawab pertanyaan dari penemu untuk mengklaim barang ini.</Text>
            <View style={[styles.questionBox, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
              <Ionicons name="help-circle" size={18} color={colors.primary} />
              <Text style={[styles.questionText, { color: colors.textPrimary }]}>{report.verificationQuestion}</Text>
            </View>
            <TextInput
              style={[styles.answerInput, { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.textPrimary }]}
              placeholder="Ketik jawaban Anda..."
              placeholderTextColor={colors.textMuted}
              value={claimAnswer}
              onChangeText={setClaimAnswer}
            />
            <TouchableOpacity
              style={styles.submitClaimBtn}
              onPress={handleClaim}
              disabled={claimLoading}
              accessibilityRole="button"
              accessibilityLabel="Kirim Jawaban"
            >
              <View style={[styles.actionGradient, { backgroundColor: colors.primary }]}>
                {claimLoading ? (
                  <ActivityIndicator color="#1A1916" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={20} color="#1A1916" />
                    <Text style={[styles.actionText, { color: '#1A1916' }]}>Kirim Jawaban</Text>
                  </>
                )}
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowClaimModal(false)} accessibilityRole="button" accessibilityLabel="Batal">
              <Text style={[styles.cancelText, { color: colors.textSecondary }]}>Batal</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={showChatsPicker} transparent animationType="slide" onRequestClose={() => setShowChatsPicker(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border, paddingBottom: Math.max(insets.bottom + 20, 32) }]}>
            <View style={[styles.modalHandle, { backgroundColor: colors.border }]} />
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Pilih Percakapan</Text>
            <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>Pilih pengguna yang ingin Anda balas terkait laporan ini.</Text>
            <ScrollView style={{ maxHeight: 280 }} showsVerticalScrollIndicator={false}>
              {ownerChatOptions.map((option) => (
                <TouchableOpacity
                  key={option.chatId}
                  style={[styles.pickerItem, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}
                  onPress={() => {
                    setShowChatsPicker(false);
                    navigateToChat(option);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Buka chat dengan ${option.otherUserName}`}
                >
                  <View style={[styles.pickerAvatar, { backgroundColor: colors.primary + '24' }]}>
                    <Ionicons name="person" size={18} color={colors.primaryDark} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.pickerName, { color: colors.textPrimary }]} numberOfLines={1}>{option.otherUserName}</Text>
                    <Text style={[styles.pickerMessage, { color: colors.textSecondary }]} numberOfLines={1}>{option.lastMessage}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowChatsPicker(false)} accessibilityRole="button" accessibilityLabel="Tutup">
              <Text style={[styles.cancelText, { color: colors.textSecondary }]}>Tutup</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.background, gap: SPACING.md, padding: SPACING.xl },
  imageContainer: { position: 'relative' },
  mainImage: { width: '100%', height: 280, backgroundColor: COLORS.surfaceElevated },
  noImage: { height: 200, backgroundColor: COLORS.surface, alignItems: 'center', justifyContent: 'center' },
  thumbRow: { position: 'absolute', bottom: 8, left: 0, right: 0 },
  thumbImg: { width: 50, height: 50, borderRadius: RADIUS.sm, marginLeft: SPACING.sm, opacity: 0.7, borderWidth: 2, borderColor: 'transparent' },
  thumbActive: { opacity: 1, borderColor: '#FFFFFF' },
  backBtn: { position: 'absolute', left: SPACING.base, width: 44, height: 44, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  typeBadge: { position: 'absolute', right: SPACING.base, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: SPACING.md, paddingVertical: 6, borderRadius: RADIUS.full },
  typeBadgeText: { fontFamily: TYPOGRAPHY.fontFamily.bold, fontSize: 11, color: '#FFFFFF', letterSpacing: 0.5 },
  content: { padding: SPACING.base },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: SPACING.md },
  title: { fontFamily: TYPOGRAPHY.fontFamily.bold, fontSize: TYPOGRAPHY.sizes.xl, color: COLORS.textPrimary, flex: 1, marginRight: SPACING.sm },
  statusBadge: { paddingHorizontal: SPACING.sm, paddingVertical: 4, borderRadius: RADIUS.full },
  statusText: { fontFamily: TYPOGRAPHY.fontFamily.semiBold, fontSize: 11 },
  metaGrid: { gap: SPACING.sm, marginBottom: SPACING.base },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, backgroundColor: COLORS.surface, borderRadius: RADIUS.md, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.border },
  metaLabel: { fontFamily: TYPOGRAPHY.fontFamily.regular, fontSize: 11, color: COLORS.textMuted },
  metaValue: { fontFamily: TYPOGRAPHY.fontFamily.medium, fontSize: TYPOGRAPHY.sizes.sm, color: COLORS.textPrimary },
  section: { marginBottom: SPACING.base },
  sectionTitle: { fontFamily: TYPOGRAPHY.fontFamily.semiBold, fontSize: TYPOGRAPHY.sizes.base, color: COLORS.textPrimary, marginBottom: SPACING.sm },
  description: { fontFamily: TYPOGRAPHY.fontFamily.regular, fontSize: TYPOGRAPHY.sizes.base, color: COLORS.textSecondary, lineHeight: 22 },
  dropOffCard: { borderRadius: RADIUS.lg, padding: SPACING.base, marginBottom: SPACING.base, borderWidth: 1 },
  dropOffTitle: { fontFamily: TYPOGRAPHY.fontFamily.semiBold, fontSize: TYPOGRAPHY.sizes.base, flex: 1 },
  dropOffStatusBadge: { paddingHorizontal: SPACING.sm, paddingVertical: 3, borderRadius: RADIUS.full },
  dropOffStatusText: { fontFamily: TYPOGRAPHY.fontFamily.semiBold, fontSize: 10 },
  dropOffLocationRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: SPACING.xs },
  dropOffLocation: { fontFamily: TYPOGRAPHY.fontFamily.medium, fontSize: TYPOGRAPHY.sizes.sm },
  dropOffHint: { fontFamily: TYPOGRAPHY.fontFamily.regular, fontSize: TYPOGRAPHY.sizes.sm },
  verifySection: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, borderRadius: RADIUS.lg, padding: SPACING.base, marginBottom: SPACING.base, borderWidth: 1 },
  verifySectionTitle: { fontFamily: TYPOGRAPHY.fontFamily.semiBold, fontSize: TYPOGRAPHY.sizes.base },
  verifySectionText: { fontFamily: TYPOGRAPHY.fontFamily.regular, fontSize: TYPOGRAPHY.sizes.sm, width: '100%' },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.border },
  authorAvatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: COLORS.surfaceElevated, alignItems: 'center', justifyContent: 'center' },
  authorName: { fontFamily: TYPOGRAPHY.fontFamily.semiBold, fontSize: TYPOGRAPHY.sizes.base, color: COLORS.textPrimary },
  authorRole: { fontFamily: TYPOGRAPHY.fontFamily.regular, fontSize: TYPOGRAPHY.sizes.sm, color: COLORS.textSecondary, textTransform: 'capitalize' },
  errorText: { fontFamily: TYPOGRAPHY.fontFamily.medium, fontSize: TYPOGRAPHY.sizes.base },
  fallbackBackBtn: { minHeight: 44, paddingHorizontal: SPACING.xl, borderRadius: RADIUS.lg, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  fallbackBackText: { fontFamily: TYPOGRAPHY.fontFamily.semiBold, fontSize: TYPOGRAPHY.sizes.base },
  bottomBar: { padding: SPACING.base, backgroundColor: COLORS.surface, borderTopWidth: 1, borderTopColor: COLORS.border },
  ownerActionRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  ownerPrimaryAction: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 48, paddingHorizontal: SPACING.md },
  ownerPrimaryActionText: { fontFamily: TYPOGRAPHY.fontFamily.semiBold, fontSize: TYPOGRAPHY.sizes.base, color: '#FFFFFF' },
  deleteCompactBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 48, borderRadius: RADIUS.lg, borderWidth: 1, paddingHorizontal: SPACING.md },
  deleteFullBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, borderRadius: RADIUS.lg, borderWidth: 1 },
  deleteFullBtnText: { fontFamily: TYPOGRAPHY.fontFamily.semiBold, fontSize: TYPOGRAPHY.sizes.base },
  chatBtn: { borderRadius: RADIUS.lg, overflow: 'hidden' },
  claimBtn: { borderRadius: RADIUS.lg, overflow: 'hidden' },
  actionGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: 50, paddingVertical: 14, gap: 8 },
  actionText: { fontFamily: TYPOGRAPHY.fontFamily.semiBold, fontSize: TYPOGRAPHY.sizes.md, color: '#FFFFFF' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' },
  modalCard: { backgroundColor: COLORS.surface, borderTopLeftRadius: RADIUS['2xl'], borderTopRightRadius: RADIUS['2xl'], padding: SPACING.xl, borderWidth: 1, borderColor: COLORS.border },
  modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: COLORS.border, alignSelf: 'center', marginBottom: SPACING.lg },
  modalTitle: { fontFamily: TYPOGRAPHY.fontFamily.bold, fontSize: TYPOGRAPHY.sizes.xl, color: COLORS.textPrimary, marginBottom: SPACING.sm },
  modalSubtitle: { fontFamily: TYPOGRAPHY.fontFamily.regular, fontSize: TYPOGRAPHY.sizes.sm, color: COLORS.textSecondary, marginBottom: SPACING.lg },
  questionBox: { flexDirection: 'row', gap: SPACING.sm, backgroundColor: COLORS.surfaceElevated, borderRadius: RADIUS.md, padding: SPACING.md, marginBottom: SPACING.md, borderWidth: 1, borderColor: COLORS.border },
  questionText: { fontFamily: TYPOGRAPHY.fontFamily.medium, fontSize: TYPOGRAPHY.sizes.base, color: COLORS.textPrimary, flex: 1 },
  answerInput: { backgroundColor: COLORS.surfaceElevated, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: SPACING.md, height: 50, color: COLORS.textPrimary, fontFamily: TYPOGRAPHY.fontFamily.regular, fontSize: TYPOGRAPHY.sizes.base, marginBottom: SPACING.md },
  submitClaimBtn: { borderRadius: RADIUS.lg, overflow: 'hidden', marginBottom: SPACING.sm },
  cancelBtn: { alignItems: 'center', justifyContent: 'center', minHeight: 44, paddingVertical: SPACING.sm },
  cancelText: { fontFamily: TYPOGRAPHY.fontFamily.medium, fontSize: TYPOGRAPHY.sizes.base, color: COLORS.textSecondary },
  pickerItem: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, padding: SPACING.md, borderRadius: RADIUS.lg, borderWidth: 1, marginBottom: SPACING.sm, minHeight: 56 },
  pickerAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  pickerName: { fontFamily: TYPOGRAPHY.fontFamily.semiBold, fontSize: TYPOGRAPHY.sizes.base },
  pickerMessage: { fontFamily: TYPOGRAPHY.fontFamily.regular, fontSize: TYPOGRAPHY.sizes.sm },
});
