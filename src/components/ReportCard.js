import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS, CATEGORIES } from '../constants/theme';
import { useAppState } from '../context/AppStateContext';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/id';
dayjs.extend(relativeTime);
dayjs.locale('id');

function ReportCard({ report, onPress, onLongPress }) {
  const { colors } = useAppState();
  const category = CATEGORIES.find(c => c.id === report.category);
  const isLost = report.type === 'lost';
  const timeAgo = report.createdAt?.toDate ? dayjs(report.createdAt.toDate()).fromNow() : '';

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={`Buka laporan ${report.title}`}
    >
      <View style={styles.content}>
        <View style={styles.topRow}>
          <View
            style={[
              styles.typeBadge,
              { backgroundColor: isLost ? colors.tintLost : colors.tintFound },
            ]}
          >
            <Ionicons
              name={isLost ? 'search-outline' : 'checkmark-circle-outline'}
              size={12}
              color={isLost ? colors.lostText : colors.foundText}
            />
            <Text
              style={[
                styles.typeText,
                { color: isLost ? colors.lostText : colors.foundText },
              ]}
            >
              {isLost ? 'Hilang' : 'Ditemukan'}
            </Text>
          </View>

          {category ? (
            <View style={[styles.catChip, { backgroundColor: colors.surfaceElevated }]}>
              <Ionicons name={category.icon} size={11} color={colors.textSecondary} />
              <Text style={[styles.catText, { color: colors.textSecondary }]}>{category.name}</Text>
            </View>
          ) : null}

          <Text style={[styles.time, { color: colors.textMuted }]}>{timeAgo}</Text>
        </View>

        <View style={styles.mainRow}>
          {report.images?.length > 0 ? (
            <Image
              source={{ uri: report.images[0] }}
              style={[styles.thumbnail, { backgroundColor: colors.surfaceElevated }]}
            />
          ) : (
            <View style={[styles.noImageThumb, { backgroundColor: colors.surfaceElevated }]}>
              <Ionicons
                name={category?.icon || 'document-text-outline'}
                size={24}
                color={colors.textMuted}
              />
            </View>
          )}

          <View style={styles.info}>
            <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={2}>
              {report.title}
            </Text>
            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={13} color={colors.textMuted} />
              <Text style={[styles.location, { color: colors.textSecondary }]} numberOfLines={1}>
                {report.locationName || 'Lokasi tidak diketahui'}
              </Text>
            </View>
            {report.description ? (
              <Text style={[styles.description, { color: colors.textSecondary }]} numberOfLines={2}>
                {report.description}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={[styles.bottomRow, { borderTopColor: colors.borderLight }]}>
          <Text style={[styles.authorName, { color: colors.textSecondary }]} numberOfLines={1}>
            {report.authorName || 'Anonim'}
            {report.authorRole ? ` · ${report.authorRole}` : ''}
          </Text>

          <View style={styles.badges}>
            {report.hasDropOff ? (
              <View style={[styles.statusBadge, { backgroundColor: colors.tintSand }]}>
                <Ionicons name="shield-checkmark-outline" size={11} color={colors.textPrimary} />
                <Text style={[styles.statusText, { color: colors.textPrimary }]}>Di Pos Satpam</Text>
              </View>
            ) : null}
            {report.status === 'resolved' ? (
              <View style={[styles.statusBadge, { backgroundColor: colors.tintFound }]}>
                <Ionicons name="checkmark-circle-outline" size={11} color={colors.foundText} />
                <Text style={[styles.statusText, { color: colors.foundText }]}>Selesai</Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default React.memo(ReportCard);

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    marginHorizontal: SPACING.base,
    marginBottom: SPACING.sm,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  content: { padding: SPACING.base },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginBottom: SPACING.sm,
    flexWrap: 'wrap',
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
  },
  typeText: { fontFamily: TYPOGRAPHY.fontFamily.semiBold, fontSize: 11 },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
  },
  catText: { fontFamily: TYPOGRAPHY.fontFamily.medium, fontSize: 11 },
  time: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: 11,
    marginLeft: 'auto',
  },
  mainRow: { flexDirection: 'row', gap: SPACING.md, marginBottom: SPACING.sm },
  thumbnail: { width: 72, height: 72, borderRadius: 12 },
  noImageThumb: {
    width: 72,
    height: 72,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1 },
  title: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: TYPOGRAPHY.sizes.base,
    marginBottom: 4,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  location: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.sm,
    flex: 1,
  },
  description: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.sm,
    lineHeight: 18,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: SPACING.xs + 2,
    borderTopWidth: 1,
    gap: SPACING.sm,
  },
  authorName: {
    fontFamily: TYPOGRAPHY.fontFamily.medium,
    fontSize: 11,
    flex: 1,
    textTransform: 'capitalize',
  },
  badges: { flexDirection: 'row', gap: SPACING.xs },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
  },
  statusText: { fontFamily: TYPOGRAPHY.fontFamily.medium, fontSize: 10 },
});
