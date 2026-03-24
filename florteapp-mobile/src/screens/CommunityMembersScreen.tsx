import React, { useCallback, useLayoutEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { listGroupMembers } from '../api/groups';
import { resolveAssetUrl } from '../utils/resolveUrl';
import { navigateToUserProfile } from '../utils/navigateToUserProfile';
import type { GroupMemberProfile } from '../types/group';

type RouteParams = { communityId: string; communityName?: string };

function roleLabel(role: GroupMemberProfile['role']): string {
  if (role === 'admin') return 'Administrador';
  if (role === 'mentor') return 'Mentor';
  return 'Miembro';
}

export const CommunityMembersScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<{ params: RouteParams }, 'params'>>();
  const { communityId, communityName } = route.params ?? {};

  const { data: members = [], isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ['groupMembers', communityId],
    queryFn: () => listGroupMembers(communityId!),
    enabled: !!communityId,
  });

  useLayoutEffect(() => {
    navigation.setOptions({
      title: communityName ? `Miembros · ${communityName}` : 'Miembros',
    });
  }, [navigation, communityName]);

  const onAvatarPress = useCallback(
    (memberId: string) => {
      if (!user?.id || memberId === user.id) return;
      navigateToUserProfile(navigation, memberId);
    },
    [navigation, user?.id]
  );

  const paddingBottom = insets.bottom + 24;

  const renderItem = useCallback(
    ({ item }: { item: GroupMemberProfile }) => {
      const name = `${item.firstName ?? ''} ${item.lastName ?? ''}`.trim() || 'Usuario';
      const avatarUri = resolveAssetUrl(item.avatarUrl);
      return (
        <TouchableOpacity
          style={[styles.row, { borderBottomColor: colors.border }]}
          onPress={() => onAvatarPress(item.userId)}
          activeOpacity={0.75}
          disabled={item.userId === user?.id}
          accessibilityRole="button"
          accessibilityLabel={item.userId === user?.id ? name : `Ver perfil de ${name}`}
        >
          <View style={styles.avatarWrap}>
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatarPlaceholder, { backgroundColor: colors.accentSoft }]}>
                <Ionicons name="person" size={22} color={colors.accent} />
              </View>
            )}
          </View>
          <View style={styles.rowText}>
            <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
              {name}
              {item.userId === user?.id ? ' (tú)' : ''}
            </Text>
            <Text style={[styles.role, { color: colors.muted }]}>{roleLabel(item.role)}</Text>
          </View>
          {item.userId !== user?.id ? (
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          ) : null}
        </TouchableOpacity>
      );
    },
    [colors, onAvatarPress, user?.id]
  );

  if (!communityId) {
    return (
      <View style={[styles.centered, styles.root, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.muted }}>Comunidad no especificada</Text>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <FlatList
        data={members}
        keyExtractor={(item) => item.userId}
        renderItem={renderItem}
        contentContainerStyle={[styles.listContent, { paddingBottom }]}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={() => refetch()} tintColor={colors.accent} />
        }
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.centered}>
              <ActivityIndicator size="large" color={colors.accent} />
            </View>
          ) : isError ? (
            <View style={styles.centered}>
              <Text style={{ color: colors.muted }}>No se pudieron cargar los miembros.</Text>
            </View>
          ) : (
            <View style={styles.centered}>
              <Text style={{ color: colors.muted }}>No hay miembros para mostrar.</Text>
            </View>
          )
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  centered: { padding: 24, alignItems: 'center', justifyContent: 'center' },
  listContent: { flexGrow: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  avatarWrap: { borderRadius: 22, overflow: 'hidden' },
  avatar: { width: 44, height: 44, borderRadius: 22 },
  avatarPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: { flex: 1, minWidth: 0 },
  name: { fontSize: 16, fontWeight: '600' },
  role: { fontSize: 13, marginTop: 2 },
});
