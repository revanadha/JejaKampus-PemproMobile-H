import { COLORS } from './theme';

export const NOTIFICATION_TYPES = {
  new_lost_report: {
    icon: 'search',
    iconColor: COLORS.lost,
    bgColor: COLORS.lostLight,
    label: 'Barang hilang',
  },
};

export const getNotificationMeta = (type, colors = COLORS) => {
  if (type === 'new_lost_report') {
    return {
      icon: 'search',
      iconColor: colors.lostText || colors.lost,
      bgColor: colors.tintLost || colors.lostLight,
      label: 'Barang hilang',
    };
  }

  return {
    icon: 'notifications-outline',
    iconColor: colors.textPrimary || COLORS.textSecondary,
    bgColor: colors.surfaceElevated || COLORS.surfaceElevated,
    label: 'Notifikasi',
  };
};
