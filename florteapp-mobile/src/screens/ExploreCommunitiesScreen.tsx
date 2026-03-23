import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  TextInput,
  Image,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { EmptyState } from '../components/ui/EmptyState';
import { listGroups, joinGroup } from '../api/groups';
import { getApiErrorMessage } from '../utils/apiErrorMessage';
import type { Group } from '../types/group';
import { API_BASE_URL } from '../config/api';

const HEADER_HEIGHT = 60;

function resolveIconUrl(iconUrl: string | null | undefined): string {
  if (!iconUrl) return '';
  if (iconUrl.startsWith('http')) return iconUrl;
  const base = API_BASE_URL.replace(/\/api\/?$/, '');
  return base + (iconUrl.startsWith('/') ? iconUrl : `/${iconUrl}`);
}

export const ExploreCommunitiesScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');

  const { data: allCommunities = [], isLoading, refetch } = useQuery({
    queryKey: ['exploreGroups'],
    queryFn: listGroups,
  });

  const joinMutation = useMutation({
    mutationFn: joinGroup,
    onSuccess: (_, groupId) => {
      queryClient.invalidateQueries({ queryKey: ['myGroups'] });
      queryClient.invalidateQueries({ queryKey: ['exploreGroups'] });
      navigation.navigate('CommunityDetail', { communityId: groupId });
    },
    onError: (e: unknown) => {
      Alert.alert('Error', getApiErrorMessage(e, 'No se pudo unir a la comunidad.'));
    },
  });

  const filtered = search.trim()
    ? allCommunities.filter(
        (g) =>
          g.name.toLowerCase().includes(search.toLowerCase()) ||
          (g.description ?? '').toLowerCase().includes(search.toLowerCase())
      )
    : allCommunities;

  const paddingTop = insets.top + HEADER_HEIGHT + 8;
  const paddingBottom = insets.bottom + 90;

  const renderItem = useCallback(
    ({ item }: { item: Group }) => {
      const initial = item.name.charAt(0).toUpperCase();
      return (
        <View style={[styles.card, { backgroundColor: colors.accentSoft, borderColor: colors.border }]}>
          <View style={styles.cardTop}>
            {item.iconUrl ? (
              <Image source={{ uri: resolveIconUrl(item.iconUrl) }} style={styles.cardIcon} resizeMode="cover" />
            ) : (
              <View style={[styles.cardIconPlaceholder, { backgroundColor: colors.accent }]}>
                <Text style={styles.cardIconText}>{initial}</Text>
              </View>
            )}
            <View style={styles.cardBody}>
              <Text style={[styles.cardTitle, { color: colors.text }]} numberOfLines={1}>
                {item.name}
              </Text>
              {item.description ? (
                <Text style={[styles.cardDesc, { color: colors.muted }]} numberOfLines={2}>
                  {item.description}
                </Text>
              ) : null}
              <Text style={[styles.cardMeta, { color: colors.muted }]}>
                {item.memberCount ?? 0} {item.memberCount === 1 ? 'miembro' : 'miembros'}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={[styles.joinBtn, { backgroundColor: colors.accent }]}
            onPress={() => joinMutation.mutate(item.id)}
            disabled={joinMutation.isPending}
          >
            <Text style={styles.joinBtnText}>Unirse</Text>
          </TouchableOpacity>
        </View>
      );
    },
    [colors, joinMutation]
  );

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.searchRow, { paddingTop: insets.top + HEADER_HEIGHT + 8, borderBottomColor: colors.border }]}>
        <View style={[styles.searchBox, { backgroundColor: colors.accentSoft, borderColor: colors.border }]}>
          <Ionicons name="search-outline" size={20} color={colors.muted} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Buscar comunidades…"
            placeholderTextColor={colors.muted}
            value={search}
            onChangeText={setSearch}
          />
        </View>
      </View>
      {isLoading ? (
        <View style={[styles.centered, { paddingTop, paddingBottom }]}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={[styles.message, { color: colors.muted }]}>Cargando comunidades…</Text>
        </View>
      ) : filtered.length === 0 ? (
        <View style={[styles.centered, { paddingTop, paddingBottom }]}>
          <EmptyState
            icon="people-outline"
            title={search.trim() ? 'Sin resultados' : 'No hay comunidades públicas'}
            description={search.trim() ? 'Prueba con otros términos.' : 'Crea una para empezar.'}
            compact
          />
        </View>
      ) : (
        <FlatList
          data={filtered}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.listContent, { paddingTop: 12, paddingBottom }]}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  centered: { justifyContent: 'center', alignItems: 'center' },
  message: { marginTop: 12, fontSize: 14 },
  searchRow: { paddingHorizontal: 16, paddingBottom: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 15, paddingVertical: 0 },
  listContent: { paddingHorizontal: 16 },
  card: {
    padding: 14,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 10,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardIcon: { width: 48, height: 48, borderRadius: 12 },
  cardIconPlaceholder: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cardIconText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  cardBody: { flex: 1, minWidth: 0 },
  cardTitle: { fontSize: 16, fontWeight: '700', marginBottom: 2 },
  cardDesc: { fontSize: 13, marginBottom: 2 },
  cardMeta: { fontSize: 12 },
  joinBtn: { marginTop: 10, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  joinBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
});
