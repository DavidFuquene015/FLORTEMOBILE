import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { getGroup, leaveGroup } from '../api/groups';
import { getApiErrorMessage } from '../utils/apiErrorMessage';
import { listChannels } from '../api/channels';
import type { Group } from '../types/group';
import type { Channel } from '../types/channel';

type RouteParams = { communityId: string; communityName?: string };

export const CommunityDetailScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<{ params: RouteParams }, 'params'>>();
  const { communityId, communityName } = route.params ?? {};

  const { data: community, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ['groups', communityId],
    queryFn: () => getGroup(communityId!),
    enabled: !!communityId,
  });

  const { data: channels = [], isLoading: loadingChannels, refetch: refetchChannels } = useQuery({
    queryKey: ['channels', communityId],
    queryFn: () => listChannels(communityId!),
    enabled: !!communityId,
  });

  const isAdmin = user?.id && community?.createdBy === user.id;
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

  const paddingBottom = insets.bottom + 24;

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
        <TouchableOpacity onPress={() => refetch()} style={[styles.retryBtn, { backgroundColor: colors.accentSoft }]}>
          <Text style={[styles.retryText, { color: colors.accent }]}>Reintentar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.headerBar, { paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
        <Text style={[styles.communityName, { color: colors.text }]} numberOfLines={1}>
          {community.name}
        </Text>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={onInvite} style={styles.iconBtn}>
            <Ionicons name="person-add-outline" size={22} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity onPress={onSettings} style={styles.iconBtn}>
            <Ionicons name="settings-outline" size={22} color={colors.text} />
          </TouchableOpacity>
          {!isAdmin && (
            <TouchableOpacity onPress={onLeave} style={styles.iconBtn}>
              <Ionicons name="exit-outline" size={22} color={colors.text} />
            </TouchableOpacity>
          )}
        </View>
      </View>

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
          <View style={[styles.sectionHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.muted }]}>Canales de texto</Text>
            {isAdmin && (
              <TouchableOpacity onPress={onCreateChannel} style={styles.addChannelBtn}>
                <Ionicons name="add" size={20} color={colors.accent} />
              </TouchableOpacity>
            )}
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
              No hay canales aún. {isAdmin ? 'Crea uno con el botón +' : ''}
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
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  communityName: { fontSize: 18, fontWeight: '700', flex: 1 },
  headerActions: { flexDirection: 'row', gap: 4 },
  iconBtn: { padding: 8 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sectionTitle: { fontSize: 12, fontWeight: '700' },
  addChannelBtn: { padding: 4 },
  listContent: { paddingBottom: 24 },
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
