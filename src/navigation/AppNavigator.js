import React from 'react';
import { NavigationContainer, getFocusedRouteNameFromRoute } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, Image, ActivityIndicator, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '../context/AuthContext';
import { useAppState } from '../context/AppStateContext';
import { COLORS, TYPOGRAPHY } from '../constants/theme';
import { navigationRef } from './navigationRef';

// Auth Screens
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';

// Main Screens
import HomeScreen from '../screens/main/HomeScreen';
import FoundPhotosScreen from '../screens/main/FoundPhotosScreen';
import MapScreen from '../screens/main/MapScreen';
import ChatsListScreen from '../screens/main/ChatsListScreen';
import ProfileScreen from '../screens/main/ProfileScreen';
import CreateReportScreen from '../screens/main/CreateReportScreen';
import ReportDetailScreen from '../screens/main/ReportDetailScreen';
import ChatScreen from '../screens/main/ChatScreen';
import NotificationsScreen from '../screens/main/NotificationsScreen';
import SettingsScreen from '../screens/main/SettingsScreen';

// Settings Screens
import EditProfileScreen from '../screens/settings/EditProfileScreen';
import NotificationSettingsScreen from '../screens/settings/NotificationSettingsScreen';
import PrivacySecurityScreen from '../screens/settings/PrivacySecurityScreen';
import HelpFaqScreen from '../screens/settings/HelpFaqScreen';
import AboutScreen from '../screens/settings/AboutScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const APP_LOGO = require('../../assets/logo.png');

// Home Stack
function HomeStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Feed" component={HomeScreen} />
      <Stack.Screen name="FoundPhotos" component={FoundPhotosScreen} />
      <Stack.Screen name="ReportDetail" component={ReportDetailScreen} />
      <Stack.Screen name="CreateReport" component={CreateReportScreen} />
    </Stack.Navigator>
  );
}

// Custom Tab Bar: Grounded warm paper bar matching editorial reference
function CustomTabBar({ state, descriptors, navigation }) {
  const insets = useSafeAreaInsets();
  const { colors } = useAppState();
  const currentTabRoute = state.routes[state.index];
  const nestedRouteName = currentTabRoute
    ? getFocusedRouteNameFromRoute(currentTabRoute)
    : undefined;
  if (nestedRouteName === 'ReportDetail' || nestedRouteName === 'CreateReport') {
    return null;
  }

  const tabs = [
    { name: 'Home', icon: 'home-outline', activeIcon: 'home', label: 'Home' },
    { name: 'Map', icon: 'compass-outline', activeIcon: 'compass', label: 'Explore' },
    { isCenter: true },
    { name: 'Chats', icon: 'chatbubbles-outline', activeIcon: 'chatbubbles', label: 'Messages' },
    { name: 'Profile', icon: 'person-outline', activeIcon: 'person', label: 'Profile' },
  ];

  return (
    <View
      style={[
        tabStyles.bar,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, 10),
          paddingLeft: Math.max(insets.left, 12),
          paddingRight: Math.max(insets.right, 12),
        },
      ]}
    >
      {tabs.map((tab) => {
        if (tab.isCenter) {
          return (
            <TouchableOpacity
              key="center-fab"
              style={[tabStyles.centerBtn, { backgroundColor: colors.primary }]}
              onPress={() => navigation.navigate('CreateReport')}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Buat laporan baru"
            >
              <Ionicons name="add" size={26} color="#1A1916" />
            </TouchableOpacity>
          );
        }

        const routeIndex = state.routes.findIndex(r => r.name === tab.name);
        const isFocused = state.index === routeIndex;

        return (
          <TouchableOpacity
            key={tab.name}
            style={tabStyles.tabItem}
            onPress={() => navigation.navigate(tab.name)}
            activeOpacity={0.7}
            accessibilityRole="tab"
            accessibilityState={{ selected: isFocused }}
            accessibilityLabel={tab.label}
          >
            <Ionicons
              name={isFocused ? tab.activeIcon : tab.icon}
              size={22}
              color={isFocused ? colors.textPrimary : colors.textMuted}
            />
            <Text
              style={[
                tabStyles.tabLabel,
                {
                  color: isFocused ? colors.textPrimary : colors.textMuted,
                  fontFamily: isFocused
                    ? TYPOGRAPHY.fontFamily.semiBold
                    : TYPOGRAPHY.fontFamily.medium,
                },
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// Main Tab Navigator
function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={props => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="Home" component={HomeStack} />
      <Tab.Screen name="Map" component={MapScreen} />
      <Tab.Screen name="Chats" component={ChatsListScreen} />
      <Tab.Screen name="Notifications" component={NotificationsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

// Auth Stack
function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
    </Stack.Navigator>
  );
}

// Root Navigator
export default function AppNavigator() {
  const { user, loading } = useAuth();
  const { colors } = useAppState();

  if (loading) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.background }]}>
        <Image
          source={APP_LOGO}
          style={styles.loadingLogo}
          resizeMode="contain"
          accessibilityLabel="Logo JejaKampus"
        />
        <ActivityIndicator color={colors.textPrimary} style={{ marginTop: 20 }} />
      </View>
    );
  }

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          <>
            <Stack.Screen name="Main" component={MainTabs} />
            <Stack.Screen name="Chat" component={ChatScreen} options={{ presentation: 'card' }} />
            <Stack.Screen name="CreateReport" component={CreateReportScreen} options={{ presentation: 'modal' }} />
            <Stack.Screen name="Settings" component={SettingsScreen} options={{ presentation: 'card' }} />
            {/* Settings Screens */}
            <Stack.Screen name="EditProfile" component={EditProfileScreen} options={{ presentation: 'card' }} />
            <Stack.Screen name="NotificationSettings" component={NotificationSettingsScreen} options={{ presentation: 'card' }} />
            <Stack.Screen name="PrivacySecurity" component={PrivacySecurityScreen} options={{ presentation: 'card' }} />
            <Stack.Screen name="HelpFaq" component={HelpFaqScreen} options={{ presentation: 'card' }} />
            <Stack.Screen name="About" component={AboutScreen} options={{ presentation: 'card' }} />
          </>
        ) : (
          <Stack.Screen name="Auth" component={AuthStack} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.background },
  loadingLogo: { width: 76, height: 76 },
});

const tabStyles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
  },
  tabItem: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    gap: 3,
  },
  tabLabel: {
    fontFamily: TYPOGRAPHY.fontFamily.medium,
    fontSize: 11,
  },
  centerBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 8,
  },
});
