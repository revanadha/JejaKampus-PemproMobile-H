import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppState } from '../context/AppStateContext';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';

export default function LifecycleBanner() {
  const { showResumeBanner, dismissResumeBanner, lifecycleMeta, preferences, resumeEventId } = useAppState();
  const insets = useSafeAreaInsets();
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-24)).current;

  useEffect(() => {
    if (!showResumeBanner) {
      opacity.setValue(0);
      translateY.setValue(-24);
      return;
    }

    opacity.setValue(0);
    translateY.setValue(-24);

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        tension: 70,
        friction: 11,
      }),
    ]).start();
  }, [showResumeBanner, resumeEventId, opacity, translateY]);

  if (!showResumeBanner) return null;

  const isEnglish = preferences?.language === 'English';
  const duration = lifecycleMeta?.lastBackgroundDurationSec || 1;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.overlay, { top: Math.max(insets.top + 8, 16) }]}
    >
      <Animated.View
        style={[
          styles.banner,
          { opacity, transform: [{ translateY }] },
        ]}
      >
        <View style={styles.iconWrap}>
          <Ionicons name="checkmark-circle" size={20} color={COLORS.found} />
        </View>
        <View style={styles.textWrap}>
          <Text style={styles.title} numberOfLines={1}>
            {isEnglish ? 'Back to active' : 'Aplikasi kembali aktif'}
          </Text>
          <Text style={styles.subtitle} numberOfLines={2}>
            {isEnglish
              ? `State and preferences preserved (${duration}s in background)`
              : `State dan preferensi tetap terjaga (${duration} dtk di latar belakang)`}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.closeBtn}
          onPress={dismissResumeBanner}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={isEnglish ? 'Dismiss banner' : 'Tutup notifikasi status'}
        >
          <Ionicons name="close" size={18} color="#D4D4D8" />
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: SPACING.base,
    right: SPACING.base,
    zIndex: 10000,
    elevation: 24,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#18181B',
    borderRadius: RADIUS.xl,
    paddingLeft: SPACING.md,
    paddingRight: 4,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#27272A',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontFamily: TYPOGRAPHY.fontFamily.semiBold,
    fontSize: 13,
    color: '#FFFFFF',
  },
  subtitle: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: 11,
    color: '#D4D4D8',
    marginTop: 1,
  },
  closeBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
