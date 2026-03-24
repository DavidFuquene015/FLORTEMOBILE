import React, { useCallback, useLayoutEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Image,
  Pressable,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { getGroup, leaveGroup, listGroupMembers, uploadGroupCover, uploadGroupIcon } from '../api/groups';
import { getApiErrorMessage } from '../utils/apiErrorMessage';
import { listChannels } from '../api/channels';
import { resolveAssetUrl } from '../utils/resolveUrl';
import type { Group } from '../types/group';
import type { Channel } from '../types/channel';

type RouteParams = { communityId: string; communityName?: string };

export const CommunityDetailScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { colors, mode } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();
  const route = useRoute<RouteProp<{ params: RouteParams }, 'params'>>();
  const { communityId, communityName } = route.params ?? {};

  const { data: community, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ['groups', communityId],
    queryFn: () => getGroup(communityId!),
    enabled: !!communityId,
  });

  const { data: members = [] } = useQuery({
    queryKey: ['groupMembers', communityId],
    queryFn: () => listGroupMembers(communityId!),
    enabled: !!communityId && !!user?.id,
  });

  const { data: channels = [], isLoading: loadingChannels, refetch: refetchChannels } = useQuery({
    queryKey: ['channels', communityId],
    queryFn: () => listChannels(communityId!),
    enabled: !!communityId,
  });

  const myRole = members.find((m) => m.userId === user?.id)?.role;
  const isOwner = Boolean(user?.id && community?.createdBy === user.id);
  const canModerate = isOwner || myRole === 'admin';
  const canManageBranding = canModerate;

  const iconMutation = useMutation({
    mutationFn: ({ uri, mimeType }: { uri: string; mimeType?: string }) =>
      uploadGroupIcon(communityId!, uri, mimeType),
    onSuccess: (g: Group) => {
      queryClient.setQueryData(['groups', communityId], g);
      queryClient.invalidateQueries({ queryKey: ['myGroups'] });
    },
  });

  const coverMutation = useMutation({
    mutationFn: ({ uri, mimeType }: { uri: string; mimeType?: string }) =>
      uploadGroupCover(communityId!, uri, mimeType),
    onSuccess: (g: Group) => {
      queryClient.setQueryData(['groups', communityId], g);
      queryClient.invalidateQueries({ queryKey: ['myGroups'] });
    },
  });

  const pickAndUploadIcon = useCallback(async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permisos', 'Necesitamos acceso a la galería para cambiar el icono.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (res.canceled || !res.assets[0]) return;
    const a = res.assets[0];
    try {
      await iconMutation.mutateAsync({ uri: a.uri, mimeType: a.mimeType ?? undefined });
    } catch (e: unknown) {
      Alert.alert('Error', getApiErrorMessage(e, 'No se pudo actualizar el icono.'));
    }
  }, [iconMutation]);

  const pickAndUploadCover = useCallback(async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permisos', 'Necesitamos acceso a la galería para cambiar la portada.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.85,
    });
    if (res.canceled || !res.assets[0]) return;
    const a = res.assets[0];
    try {
      await coverMutation.mutateAsync({ uri: a.uri, mimeType: a.mimeType ?? undefined });
    } catch (e: unknown) {
      Alert.alert('Error', getApiErrorMessage(e, 'No se pudo actualizar la portada.'));
    }
  }, [coverMutation]);

  const sortedChannels = [...channels].sort((a, b) => a.position - b.position);

  const onChannelPress = useCallback(
    (ch: Channel) => {
      navigation.navigate('ChannelChat', {
        communityId,
        communityName: community?.name ?? communityName,
        channelId: ch.id,
        channelName: ch.name,
      });
    },
    [navigation, communityId, communityName, community?.name]
  );

  const onInvite = useCallback(() => {
    Alert.alert(
      'Invitar amigos',
      'Comparte el enlace de la comunidad con tus amigos para que se unan.',
      [{ text: 'Entendido' }]
    );
  }, []);

  const onSettings = useCallback(() => {
    if (communityId) navigation.navigate('CommunitySettings', { communityId });
  }, [communityId, navigation]);

  const onMembers = useCallback(() => {
    if (!communityId) return;
    navigation.navigate('CommunityMembers', {
      communityId,
      communityName: community?.name ?? communityName,
    });
  }, [communityId, community?.name, communityName, navigation]);

  const onLeave = useCallback(() => {
    if (!communityId) return;
    Alert.alert(
      'Abandonar comunidad',
      `¿Seguro que quieres abandonar ${community?.name ?? 'esta comunidad'}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Abandonar',
          style: 'destructive',
          onPress: async () => {
            try {
              await leaveGroup(communityId);
              navigation.goBack();
            } catch (e: unknown) {
              Alert.alert('Error', getApiErrorMessage(e, 'No se pudo abandonar la comunidad.'));
            }
          },
        },
      ]
    );
  }, [communityId, community?.name, navigation]);

  const onCreateChannel = useCallback(() => {
    navigation.navigate('CreateChannel', { communityId });
  }, [navigation, communityId]);

  useLayoutEffect(() => {
    if (!community) return;
    navigation.setOptions({
      title: community.name,
      headerRight: () => (
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={onMembers} style={styles.headerIconBtn} accessibilityLabel="Miembros">
            <Ionicons name="people-outline" size={22} color={colors.text} />
          </TouchableOpacity>
          {canModerate ? (
            <TouchableOpacity onPress={onSettings} style={styles.headerIconBtn} accessibilityLabel="Ajustes">
              <Ionicons name="settings-outline" size={22} color={colors.text} />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity onPress={onInvite} style={styles.headerIconBtn} accessibilityLabel="Invitar">
            <Ionicons name="person-add-outline" size={22} color={colors.text} />
          </TouchableOpacity>
          {!isOwner ? (
            <TouchableOpacity onPress={onLeave} style={styles.headerIconBtn} accessibilityLabel="Salir">
              <Ionicons name="exit-outline" size={22} color={colors.text} />
            </TouchableOpacity>
          ) : null}
        </View>
      ),
    });
  }, [navigation, community, colors.text, canModerate, isOwner, onMembers, onSettings, onInvite, onLeave]);

  const paddingBottom = insets.bottom + 24;
  const coverUri = resolveAssetUrl(community?.coverImage);
  const iconUri = resolveAssetUrl(community?.iconUrl);
  const placeholderCover = mode === 'dark' ? '#1e1f22' : '#e3e5e8';
  const placeholderIcon = mode === 'dark' ? '#2b2d31' : '#f2f3f5';

  if (!communityId) {
    return (
      <View style={[styles.centered, styles.root, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.muted }}>Comunidad no especificada</Text>
      </View>
    );
  }

  if (isLoading && !community) {
    return (
      <View style={[styles.centered, styles.root, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={[styles.message, { color: colors.muted }]}>Cargando comunidad…</Text>
      </View>
    );
  }

  if (isError || !community) {
    return (
      <View style={[styles.centered, styles.root, { backgroundColor: colors.background }]}>
        <Text style={[styles.errorText, { color: colors.text }]}>Comunidad no encontrada</Text>
        <TouchableOpacity
          onPress={() => refetch()}
          style={[styles.retryBtn, { backgroundColor: colors.accentSoft }]}
        >
          <Text style={[styles.retryText, { color: colors.accent }]}>Reintentar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const brandingBusy = iconMutation.isPending || coverMutation.isPending;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <FlatList
        data={sortedChannels}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.listContent, { paddingBottom }]}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching || loadingChannels}
            onRefresh={() => {
              refetch();
              refetchChannels();
            }}
            tintColor={colors.accent}
          />
        }
        ListHeaderComponent={
          <View>
            <Pressable
              onPress={canManageBranding ? pickAndUploadCover : undefined}
              disabled={!canManageBranding || brandingBusy}
              style={({ pressed }) => [
                styles.coverWrap,
                { backgroundColor: placeholderCover },
                canManageBranding && pressed ? { opacity: 0.92 } : null,
              ]}
            >
              {coverUri ? (
                <Image source={{ uri: coverUri }} style={styles.coverImg} resizeMode="cover" />
              ) : null}
              {canManageBranding ? (
                <View style={[styles.coverHint, { backgroundColor: 'rgba(0,0,0,0.45)' }]}>
                  <Ionicons name="image-outline" color="#fff" size={20} />
                  <Text style={styles.coverHintText}>Portada</Text>
                </View>
              ) : null}
            </Pressable>

            <View style={styles.iconRow}>
              <Pressable
                onPress={canManageBranding ? pickAndUploadIcon : undefined}
                disabled={!canManageBranding || brandingBusy}
                style={({ pressed }) => [
                  styles.iconOuter,
                  {
                    borderColor: colors.background,
                    backgroundColor: placeholderIcon,
                  },
                  canManageBranding && pressed ? { opacity: 0.9 } : null,
                ]}
              >
                {iconUri ? (
                  <Image source={{ uri: iconUri }} style={styles.iconImg} />
                ) : (
                  <Ionicons name="people" size={36} color={colors.muted} />
                )}
                {canManageBranding ? (
                  <View
                    style={[
                      styles.iconEditBadge,
                      { backgroundColor: colors.accent, borderColor: colors.background },
                    ]}
                  >
                    <Ionicons name="camera" size={14} color="#fff" />
                  </View>
                ) : null}
              </Pressable>
              <View style={styles.titleBlock}>
                <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
                  {community.name}
                </Text>
                {community.description ? (
                  <Text style={[styles.subtitle, { color: colors.muted }]} numberOfLines={3}>
                    {community.description}
                  </Text>
                ) : null}
                <TouchableOpacity
                  onPress={onMembers}
                  style={styles.membersLink}
                  activeOpacity={0.7}
                >
                  <Ionicons name="people" size={16} color={colors.accent} />
                  <Text style={[styles.membersLinkText, { color: colors.accent }]}>
                    {community.memberCount ?? members.length} miembros — ver lista
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {brandingBusy ? (
              <View style={styles.brandingLoading}>
                <ActivityIndicator size="small" color={colors.accent} />
                <Text style={[styles.brandingLoadingText, { color: colors.muted }]}>Subiendo imagen…</Text>
              </View>
            ) : null}

            <View style={[styles.sectionHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.sectionTitle, { color: colors.muted }]}>Canales de texto</Text>
              {canModerate ? (
                <TouchableOpacity onPress={onCreateChannel} style={styles.addChannelBtn}>
                  <Ionicons name="add" size={20} color={colors.accent} />
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.channelRow, { borderBottomColor: colors.border }]}
            onPress={() => onChannelPress(item)}
            activeOpacity={0.7}
          >
            <Ionicons name="chatbubble-outline" size={18} color={colors.muted} />
            <Text style={[styles.channelName, { color: colors.text }]}>{item.name}</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.emptyChannels}>
            <Text style={[styles.emptyText, { color: colors.muted }]}>
              No hay canales aún. {canModerate ? 'Crea uno con el botón +' : ''}
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  centered: { justifyContent: 'center', alignItems: 'center' },
  message: { marginTop: 12, fontSize: 14 },
  errorText: { marginBottom: 12, fontSize: 15 },
  retryBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12 },
  retryText: { fontSize: 14, fontWeight: '600' },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginRight: 4 },
  headerIconBtn: { padding: 8 },
  listContent: { paddingBottom: 24 },
  coverWrap: {
    width: '100%',
    height: 150,
    justifyContent: 'flex-end',
  },
  coverImg: { ...StyleSheet.absoluteFillObject },
  coverHint: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  coverHintText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    marginTop: -40,
    gap: 14,
  },
  iconOuter: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  iconImg: { width: 80, height: 80, borderRadius: 40 },
  iconEditBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
  },
  titleBlock: { flex: 1, paddingTop: 44, minWidth: 0 },
  title: { fontSize: 20, fontWeight: '800' },
  subtitle: { fontSize: 14, marginTop: 6, lineHeight: 20 },
  membersLink: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  membersLinkText: { fontSize: 14, fontWeight: '600' },
  brandingLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  brandingLoadingText: { fontSize: 13 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginTop: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sectionTitle: { fontSize: 12, fontWeight: '700' },
  addChannelBtn: { padding: 4 },
  channelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  channelName: { flex: 1, fontSize: 15 },
  emptyChannels: { padding: 24, alignItems: 'center' },
  emptyText: { fontSize: 14 },
});
