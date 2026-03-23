import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useNotifications } from '../../contexts/NotificationsContext';
import { listNotifications } from '../../api/notifications';
import { listFriendRequests } from '../../api/friends';

const GLASS_BORDER_RADIUS = 24;
const GLASS_BORDER_OPACITY = 0.2;

export const GlassHeader: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { mode, colors, toggle } = useTheme();
  const { open } = useNotifications();
  const isDark = mode === 'dark';

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => listNotifications(50),
    refetchInterval: 60000,
  });
  const { data: requests = [] } = useQuery({
    queryKey: ['friendRequests'],
    queryFn: listFriendRequests,
    refetchInterval: 60000,
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const pendingIncoming = requests.filter(
    (r) => r.status === 'pending' && user && r.receiverId === user.id
  ).length;
  const badgeCount = unreadCount + pendingIncoming;

  const borderColor = isDark
    ? `rgba(255, 255, 255, ${GLASS_BORDER_OPACITY})`
    : `rgba(0, 0, 0, ${GLASS_BORDER_OPACITY})`;

  return (
    <View
      style={[
        styles.wrapper,
        {
          paddingTop: insets.top,
          borderBottomColor: borderColor,
        },
      ]}
    >
      <BlurView
        intensity={Platform.OS === 'ios' ? 80 : 100}
        tint={isDark ? 'dark' : 'light'}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.content}>
        <View style={styles.logoRow}>
          <View style={[styles.logoCircle, { backgroundColor: colors.accent }]}>
            <Text style={styles.logoLetter}>F</Text>
          </View>
          <View>
            <Text style={[styles.appName, { color: colors.text }]}>Florte</Text>
            <Text style={[styles.appSubtitle, { color: colors.muted }]}>Campus social SENA</Text>
          </View>
        </View>
        <View style={styles.rightRow}>
          <TouchableOpacity
            onPress={open}
            style={styles.notifButton}
            activeOpacity={0.7}
            accessibilityLabel="Notificaciones"
          >
            <Ionicons
              name={badgeCount > 0 ? 'notifications' : 'notifications-outline'}
              size={24}
              color={colors.text}
            />
            {badgeCount > 0 && (
              <View style={[styles.badge, { backgroundColor: colors.accent }]}>
                <Text style={styles.badgeText}>{badgeCount > 99 ? '99+' : badgeCount}</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={toggle}
            style={[styles.themeButton, { backgroundColor: colors.accentSoft }]}
            activeOpacity={0.7}
            accessibilityLabel={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          >
            <Ionicons
              name={isDark ? 'sunny-outline' : 'moon-outline'}
              size={22}
              color={colors.text}
            />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    borderBottomLeftRadius: GLASS_BORDER_RADIUS,
    borderBottomRightRadius: GLASS_BORDER_RADIUS,
    overflow: 'hidden',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingBottom: 14,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  notifButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  logoCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  logoLetter: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 18,
  },
  appName: {
    fontSize: 17,
    fontWeight: '700',
  },
  appSubtitle: {
    fontSize: 11,
  },
  themeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
