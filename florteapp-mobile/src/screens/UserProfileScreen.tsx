import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
  Linking,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { getPublicProfile } from '../api/profile';
import { listFriendRequests, sendFriendRequest, cancelFriendRequest, acceptFriendRequest, rejectFriendRequest } from '../api/friends';
import { createChat } from '../api/chats';
import { Ionicons } from '@expo/vector-icons';
import { resolveAssetUrl } from '../utils/resolveUrl';
import { buildProfileSocialItems } from '../utils/profileSocialLinks';
import type { Profile } from '../types/profile';

const roleLabels: Record<string, string> = {
  admin: 'Administrador',
  instructor: 'Instructor',
  apprentice: 'Aprendiz',
};

export type UserProfileRouteParams = { userId: string };

export const UserProfileScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const route = useRoute();
  const navigation = useNavigation();
  const { user } = useAuth();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const userId = (route.params as UserProfileRouteParams)?.userId;

  const { data: profile, isLoading, isError } = useQuery({
    queryKey: ['profile', userId],
    queryFn: () => getPublicProfile(userId!),
    enabled: !!userId,
  });

  const { data: requests = [] } = useQuery({
    queryKey: ['friendRequests'],
    queryFn: listFriendRequests,
    enabled: !!user && !!userId,
  });

  const sendRequestMutation = useMutation({
    mutationFn: () => sendFriendRequest(userId!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friendRequests'] });
      queryClient.invalidateQueries({ queryKey: ['friends'] });
      Alert.alert('Listo', 'Solicitud de amistad enviada.');
    },
    onError: (err: any) => {
      Alert.alert('Error', err?.response?.data?.message ?? 'No se pudo enviar la solicitud.');
    },
  });

  const cancelRequestMutation = useMutation({
    mutationFn: (requestId: string) => cancelFriendRequest(requestId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friendRequests'] });
    },
  });

  const acceptRequestMutation = useMutation({
    mutationFn: (requestId: string) => acceptFriendRequest(requestId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friendRequests'] });
      queryClient.invalidateQueries({ queryKey: ['friends'] });
    },
  });

  const rejectRequestMutation = useMutation({
    mutationFn: (requestId: string) => rejectFriendRequest(requestId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friendRequests'] });
    },
  });

  const startChatMutation = useMutation({
    mutationFn: () => createChat({ isGroup: false, memberIds: [userId!] }),
    onSuccess: (chat) => {
      queryClient.invalidateQueries({ queryKey: ['chats'] });
      (navigation as any).navigate('Main', { screen: 'Chats', params: { screen: 'ChatThread', params: { chatId: chat.id, chatTitle: profile ? `${profile.firstName} ${profile.lastName}`.trim() : 'Chat' } } });
    },
    onError: (err: any) => {
      Alert.alert('Error', err?.response?.data?.message ?? 'No se pudo iniciar el chat.');
    },
  });

  const existingRequest = requests.find((r) => (r.senderId === user?.id && r.receiverId === userId) || (r.senderId === userId && r.receiverId === user?.id));
  const isOwnPending = existingRequest?.status === 'pending' && existingRequest.senderId === user?.id;
  const isTheirPending = existingRequest?.status === 'pending' && existingRequest.receiverId === user?.id;
  const isFriend = existingRequest?.status === 'accepted';
  const isOwnProfile = user?.id === userId;

  const socialItems = profile ? buildProfileSocialItems(profile) : [];

  const fullName = profile ? `${profile.firstName} ${profile.lastName}`.trim() || 'Usuario' : 'Usuario';
  const initials = profile ? `${profile.firstName?.[0] ?? ''}${profile.lastName?.[0] ?? ''}`.toUpperCase() || 'U' : 'U';
  const avatarUrl = profile?.avatarUrl;

  const handleAddFriend = useCallback(() => {
    if (isOwnPending) {
      if (existingRequest?.id) cancelRequestMutation.mutate(existingRequest.id);
      return;
    }
    sendRequestMutation.mutate();
  }, [isOwnPending, existingRequest?.id, cancelRequestMutation, sendRequestMutation]);

  const handleAcceptRequest = useCallback(() => {
    if (existingRequest?.id) acceptRequestMutation.mutate(existingRequest.id);
  }, [existingRequest?.id, acceptRequestMutation]);

  if (!userId) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.muted }}>Usuario no especificado</Text>
      </View>
    );
  }

  if (isLoading && !profile) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background, paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  if (isError || !profile) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background, paddingTop: insets.top }]}>
        <Text style={[styles.errorText, { color: colors.muted }]}>No se pudo cargar el perfil.</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.backBtn, { borderColor: colors.border }]}>
          <Text style={{ color: colors.text }}>Volver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.headerBar, { paddingTop: insets.top, borderBottomColor: colors.border, backgroundColor: colors.background }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtnHeader}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          accessibilityLabel="Atrás"
          accessibilityRole="button"
        >
          <Ionicons name="chevron-back" size={22} color={colors.accent} />
          <Text style={[styles.backBtnLabel, { color: colors.accent }]}>Atrás</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Perfil</Text>
        <View style={styles.headerSpacer} />
      </View>
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      showsVerticalScrollIndicator={false}
    >
      {profile.coverImageUrl ? (
        <Image source={{ uri: resolveAssetUrl(profile.coverImageUrl) }} style={styles.cover} resizeMode="cover" />
      ) : (
        <View style={[styles.coverPlaceholder, { backgroundColor: colors.accentSoft }]} />
      )}
      <View style={styles.content}>
        <View style={styles.avatarRow}>
          {avatarUrl ? (
            <Image source={{ uri: resolveAssetUrl(avatarUrl) }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatarPlaceholder, { backgroundColor: colors.accentSoft }]}>
              <Text style={[styles.avatarText, { color: colors.accent }]}>{initials}</Text>
            </View>
          )}
        </View>
        <Text style={[styles.name, { color: colors.text }]}>{fullName}</Text>
        {profile.headline ? <Text style={[styles.headline, { color: colors.muted }]}>{profile.headline}</Text> : null}
        <Text style={[styles.role, { color: colors.muted }]}>{roleLabels[profile.role] ?? profile.role}</Text>
        {profile.bio ? <Text style={[styles.bio, { color: colors.text }]}>{profile.bio}</Text> : null}

        {socialItems.length > 0 ? (
          <View style={styles.socialRow}>
            {socialItems.map((s) => (
              <TouchableOpacity
                key={s.key}
                style={[styles.socialPill, { borderColor: colors.border, backgroundColor: colors.accentSoft }]}
                onPress={() => Linking.openURL(s.url).catch(() => undefined)}
                activeOpacity={0.7}
              >
                <Ionicons name={s.icon} size={22} color={colors.accent} />
              </TouchableOpacity>
            ))}
          </View>
        ) : null}

        {!isOwnProfile && (
          <View style={styles.actions}>
            {isTheirPending && existingRequest?.id ? (
              <>
                <TouchableOpacity
                  style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
                  onPress={() => handleAcceptRequest()}
                  disabled={acceptRequestMutation.isPending}
                >
                  <Text style={styles.primaryBtnText}>Aceptar solicitud</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.secondaryBtn, { borderColor: colors.border }]}
                  onPress={() => rejectRequestMutation.mutate(existingRequest.id)}
                >
                  <Text style={[styles.secondaryBtnText, { color: colors.text }]}>Rechazar</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TouchableOpacity
                  style={[styles.primaryBtn, { backgroundColor: isFriend ? colors.accentSoft : colors.accent }]}
                  onPress={handleAddFriend}
                  disabled={sendRequestMutation.isPending || cancelRequestMutation.isPending}
                >
                  <Text style={[styles.primaryBtnText, isFriend && { color: colors.accent }]}>
                    {isFriend ? 'Amigos' : isOwnPending ? 'Solicitud enviada' : 'Agregar'}
                  </Text>
                </TouchableOpacity>
                {isFriend && (
                  <TouchableOpacity
                    style={[styles.secondaryBtn, { borderColor: colors.border }]}
                    onPress={() => startChatMutation.mutate()}
                    disabled={startChatMutation.isPending}
                  >
                    <Text style={[styles.secondaryBtnText, { color: colors.text }]}>Mensaje</Text>
                  </TouchableOpacity>
                )}
              </>
            )}
          </View>
        )}
      </View>
    </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtnHeader: { flexDirection: 'row', alignItems: 'center', minWidth: 88 },
  backBtnLabel: { fontSize: 16, fontWeight: '600', marginLeft: 2 },
  headerTitle: { flex: 1, fontSize: 17, fontWeight: '600', textAlign: 'center' },
  headerSpacer: { minWidth: 88 },
  scroll: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorText: { marginBottom: 16 },
  backBtn: { paddingVertical: 10, paddingHorizontal: 20, borderWidth: 1, borderRadius: 12 },
  cover: { width: '100%', height: 140 },
  coverPlaceholder: { width: '100%', height: 140 },
  content: { paddingHorizontal: 20, paddingTop: 16, alignItems: 'center' },
  avatarRow: { marginBottom: 12 },
  avatar: { width: 88, height: 88, borderRadius: 44 },
  avatarPlaceholder: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 32, fontWeight: '700' },
  name: { fontSize: 20, fontWeight: '700', marginBottom: 4, textAlign: 'center' },
  headline: { fontSize: 14, marginBottom: 2, textAlign: 'center' },
  role: { fontSize: 12, textTransform: 'uppercase', marginBottom: 12 },
  bio: { fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: 12 },
  socialRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
    marginBottom: 20,
    width: '100%',
  },
  socialPill: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: { flexDirection: 'row', gap: 12, width: '100%', justifyContent: 'center' },
  primaryBtn: { paddingVertical: 10, paddingHorizontal: 24, borderRadius: 8 },
  primaryBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  secondaryBtn: { paddingVertical: 10, paddingHorizontal: 24, borderRadius: 8, borderWidth: 1 },
  secondaryBtnText: { fontSize: 15 },
});
