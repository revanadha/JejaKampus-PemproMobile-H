import { COLORS } from './theme';

export const NOTIFICATION_TYPES = {
  new_lost_report: {
    icon: 'search',
    iconColor: COLORS.lost,
    bgColor: COLORS.lostLight,
    label: 'Barang hilang',
  },
};

export const getNotificationMeta = (type) =>
  NOTIFICATION_TYPES[type] || {
    icon: 'notifications-outline',
    iconColor: COLORS.textSecondary,
    bgColor: COLORS.surfaceElevated,
    label: 'Notifikasi',
  };
