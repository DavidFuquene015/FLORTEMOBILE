import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useNotifications } from '../contexts/NotificationsContext';
import { listNotifications, markNotificationAsRead, markAllNotificationsAsRead } from '../api/notifications';
import { listFriendRequests, acceptFriendRequest, rejectFriendRequest } from '../api/friends';
import type { Notification } from '../types/notification';
import type { FriendRequest } from '../types/friend';
import { timeAgo } from '../utils/timeAgo';
import { EmptyState } from './ui/EmptyState';

export const NotificationsModal: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { colors } = useTheme();
  const { isOpen, close } = useNotifications();
  const queryClient = useQueryClient();

  const { data: notifications = [], isLoading: loadingNotif, refetch: refetchNotif } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => listNotifications(50),
    enabled: isOpen,
  });

  const { data: requests = [], isLoading: loadingRequests, refetch: refetchRequests } = useQuery({
    queryKey: ['friendRequests'],
    queryFn: listFriendRequests,
    enabled: isOpen,
  });

  const pendingRequests = requests.filter(
    (r) => r.status === 'pending' && user && r.receiverId === user.id
  );
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markReadMutation = useMutation({
    mutationFn: markNotificationAsRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllReadMutation = useMutation({
    mutationFn: markAllNotificationsAsRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const acceptMutation = useMutation({
    mutationFn: acceptFriendRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friendRequests'] });
      queryClient.invalidateQueries({ queryKey: ['friends'] });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: rejectFriendRequest,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['friendRequests'] }),
  });

  const handleAcceptRequest = (req: FriendRequest) => {
    acceptMutation.mutate(req.id);
  };

  const handleRejectRequest = (req: FriendRequest) => {
    Alert.alert(
      'Rechazar solicitud',
      '¿Rechazar esta solicitud de amistad?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Rechazar', style: 'destructive', onPress: () => rejectMutation.mutate(req.id) },
      ]
    );
  };

  if (!isOpen) return null;

  return (
    <Modal visible={isOpen} animationType="slide" transparent>
      <View style={[styles.overlay, { backgroundColor: colors.background, paddingTop: insets.top }]}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Text style={[styles.title, { color: colors.text }]}>Notificaciones</Text>
          <View style={styles.headerRight}>
            {unreadCount > 0 && (
              <TouchableOpacity
                onPress={() => markAllReadMutation.mutate()}
                disabled={markAllReadMutation.isPending}
              >
                <Text style={[styles.markAll, { color: colors.accent }]}>Marcar todo leído</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={close} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
              <Text style={[styles.close, { color: colors.accent }]}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
          showsVerticalScrollIndicator={false}
        >
          {pendingRequests.length > 0 && (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Solicitudes de amistad</Text>
              {loadingRequests ? (
                <ActivityIndicator color={colors.accent} style={styles.loader} />
              ) : (
                pendingRequests.map((req) => {
                  const name = req.sender
                    ? `${req.sender.firstName ?? ''} ${req.sender.lastName ?? ''}`.trim() || 'Alguien'
                    : 'Alguien';
                  return (
                    <View
                      key={req.id}
                      style={[styles.requestRow, { backgroundColor: colors.accentSoft + '40', borderColor: colors.border }]}
                    >
                      <Text style={[styles.requestName, { color: colors.text }]}>{name}</Text>
                      <Text style={[styles.requestHint, { color: colors.muted }]}>te envió una solicitud</Text>
                      <View style={styles.requestActions}>
                        <TouchableOpacity
                          style={[styles.requestBtn, styles.acceptBtn, { backgroundColor: colors.accent }]}
                          onPress={() => handleAcceptRequest(req)}
                          disabled={acceptMutation.isPending}
                        >
                          <Text style={styles.requestBtnText}>Aceptar</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.requestBtn, { borderColor: colors.border }]}
                          onPress={() => handleRejectRequest(req)}
                          disabled={rejectMutation.isPending}
                        >
                          <Text style={[styles.rejectBtnText, { color: colors.text }]}>Rechazar</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          )}

          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Actividad</Text>
            {loadingNotif ? (
              <ActivityIndicator color={colors.accent} style={styles.loader} />
            ) : notifications.length === 0 && pendingRequests.length === 0 ? (
              <EmptyState
                icon="notifications-off-outline"
                title="Sin notificaciones"
                description="Cuando haya actividad nueva, aparecerá aquí."
                compact
              />
            ) : (
              notifications.map((n) => (
                <TouchableOpacity
                  key={n.id}
                  style={[
                    styles.notifRow,
                    { borderBottomColor: colors.border },
                    !n.isRead && { backgroundColor: colors.accentSoft + '30' },
                  ]}
                  onPress={() => !n.isRead && markReadMutation.mutate(n.id)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.notifMessage, { color: colors.text }]}>{n.message}</Text>
                  <Text style={[styles.notifTime, { color: colors.muted }]}>{timeAgo(n.createdAt)}</Text>
                </TouchableOpacity>
              ))
            )}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { fontSize: 18, fontWeight: '700' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  markAll: { fontSize: 14, fontWeight: '600' },
  close: { fontSize: 16, fontWeight: '600' },
  scroll: { flex: 1 },
  scrollContent: { padding: 16 },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 15, fontWeight: '600', marginBottom: 12 },
  loader: { marginVertical: 16 },
  requestRow: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
  },
  requestName: { fontSize: 15, fontWeight: '600' },
  requestHint: { fontSize: 13, marginTop: 2 },
  requestActions: { flexDirection: 'row', marginTop: 12, gap: 10 },
  requestBtn: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 8 },
  acceptBtn: {},
  requestBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  rejectBtnText: { fontSize: 14 },
  notifRow: {
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  notifMessage: { fontSize: 14 },
  notifTime: { fontSize: 12, marginTop: 4 },
});
