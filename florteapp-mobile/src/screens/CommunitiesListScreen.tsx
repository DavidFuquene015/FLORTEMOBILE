import React, { useCallback } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { listMyGroups } from '../api/groups';
import type { Group } from '../types/group';
import { API_BASE_URL } from '../config/api';

const HEADER_HEIGHT = 60;

function resolveIconUrl(iconUrl: string | null | undefined): string {
  if (!iconUrl) return '';
  if (iconUrl.startsWith('http')) return iconUrl;
  const base = API_BASE_URL.replace(/\/api\/?$/, '');
  return base + (iconUrl.startsWith('/') ? iconUrl : `/${iconUrl}`);
}

/** Mensaje legible cuando falla GET /groups/me (no es lo mismo que “lista vacía”). */
function describeMyGroupsError(err: unknown): { title: string; hint: string } {
  if (axios.isAxiosError(err)) {
    const status = err.response?.status;
    const data = err.response?.data as { message?: unknown } | undefined;
    const serverMsg = typeof data?.message === 'string' ? data.message : null;
    if (status === 401) {
      return {
        title: 'No se pudieron cargar tus comunidades',
        hint:
          'Tu sesión puede haber expirado o el token no es válido. Cierra sesión e inicia de nuevo. Si el problema continúa, pulsa Reintentar.',
      };
    }
    if (status === 403) {
      return {
        title: 'No se pudieron cargar tus comunidades',
        hint: serverMsg ?? 'No tienes permiso para ver este listado.',
      };
    }
    if (status && status >= 500) {
      return {
        title: 'No se pudieron cargar tus comunidades',
        hint: serverMsg ?? 'El servidor respondió con error. Inténtalo más tarde o pulsa Reintentar.',
      };
    }
    return {
      title: 'No se pudieron cargar tus comunidades',
      hint: serverMsg ?? err.message ?? 'Comprueba tu conexión a internet.',
    };
  }
  if (err instanceof Error) {
    return {
      title: 'No se pudieron cargar tus comunidades',
      hint: err.message,
    };
  }
  return {
    title: 'No se pudieron cargar tus comunidades',
    hint: 'Error desconocido. Comprueba la conexión.',
  };
}

export const CommunitiesListScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const navigation = useNavigation<any>();

  const { data: communities = [], isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['myGroups'],
    queryFn: listMyGroups,
  });

  const paddingTop = insets.top + HEADER_HEIGHT + 16;
  const paddingBottom = insets.bottom + 90;

  const onExplore = useCallback(() => {
    navigation.navigate('ExploreCommunities');
  }, [navigation]);

  const onCreate = useCallback(() => {
    navigation.navigate('CreateCommunity');
  }, [navigation]);

  const goToInicio = useCallback(() => {
    navigation.getParent()?.navigate('Inicio');
  }, [navigation]);

  const onSelectCommunity = useCallback(
    (group: Group) => {
      navigation.navigate('CommunityDetail', { communityId: group.id, communityName: group.name });
    },
    [navigation]
  );

  const renderItem = useCallback(
    ({ item }: { item: Group }) => {
      const initial = item.name.charAt(0).toUpperCase();
      return (
        <TouchableOpacity
          style={[styles.card, { backgroundColor: colors.accentSoft, borderColor: colors.border }]}
          onPress={() => onSelectCommunity(item)}
          activeOpacity={0.7}
        >
          {item.iconUrl ? (
            <Image
              source={{ uri: resolveIconUrl(item.iconUrl) }}
              style={styles.cardIcon}
              resizeMode="cover"
            />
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
            {typeof item.memberCount === 'number' && (
              <Text style={[styles.cardMeta, { color: colors.muted }]}>
                {item.memberCount} {item.memberCount === 1 ? 'miembro' : 'miembros'}
              </Text>
            )}
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.muted} />
        </TouchableOpacity>
      );
    },
    [colors, onSelectCommunity]
  );

  const BottomBackBar = () => (
    <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12, borderTopColor: colors.border, backgroundColor: colors.background }]}>
      <TouchableOpacity
        style={[styles.backHomeBtn, { backgroundColor: colors.accentSoft }]}
        onPress={goToInicio}
        activeOpacity={0.7}
      >
        <Ionicons name="chevron-back" size={22} color={colors.accent} />
        <Text style={[styles.backHomeText, { color: colors.accent }]}>Volver al inicio</Text>
      </TouchableOpacity>
    </View>
  );

  if (isLoading && communities.length === 0) {
    return (
      <View style={[styles.centered, styles.root, { backgroundColor: colors.background, paddingTop, paddingBottom }]}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={[styles.message, { color: colors.muted }]}>Cargando comunidades…</Text>
        <BottomBackBar />
      </View>
    );
  }

  if (isError) {
    const { title, hint } = describeMyGroupsError(error);
    return (
      <View style={[styles.root, { backgroundColor: colors.background, paddingTop, paddingBottom }]}>
        <ScrollView
          contentContainerStyle={styles.errorScroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.emptyCard, { backgroundColor: colors.accentSoft, borderColor: colors.border }]}>
            <View style={[styles.emptyIconWrap, { backgroundColor: colors.accent }]}>
              <Ionicons name="cloud-offline-outline" size={40} color="#fff" />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>{title}</Text>
            <Text style={[styles.emptySubtitle, { color: colors.muted }]}>{hint}</Text>
            <Text style={[styles.errorNote, { color: colors.muted }]}>
              Esto no significa que no existan comunidades: solo falló la petición de “mis comunidades”. Puedes explorar o crear una abajo.
            </Text>
            <TouchableOpacity
              onPress={() => refetch()}
              style={[styles.retryBtn, { backgroundColor: colors.accent, marginBottom: 16, alignSelf: 'stretch' }]}
            >
              <Text style={[styles.retryText, { color: '#fff' }]}>Reintentar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.primaryButton, { backgroundColor: colors.accent }]}
              onPress={onExplore}
              activeOpacity={0.8}
            >
              <Text style={styles.primaryButtonText}>Explorar comunidades</Text>
            </TouchableOpacity>
            <View style={styles.orRow}>
              <View style={[styles.orLine, { backgroundColor: colors.border }]} />
              <Text style={[styles.orText, { color: colors.muted }]}>o</Text>
              <View style={[styles.orLine, { backgroundColor: colors.border }]} />
            </View>
            <TouchableOpacity
              style={[styles.secondaryButton, { borderColor: colors.border }]}
              onPress={onCreate}
              activeOpacity={0.8}
            >
              <Text style={[styles.secondaryButtonText, { color: colors.text }]}>Crear mi comunidad</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
        <BottomBackBar />
      </View>
    );
  }

  if (communities.length === 0) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background, paddingTop, paddingBottom }]}>
        <View style={[styles.emptyCard, { backgroundColor: colors.accentSoft, borderColor: colors.border }]}>
          <View style={[styles.emptyIconWrap, { backgroundColor: colors.accent }]}>
            <Ionicons name="people" size={40} color="#fff" />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            Aún no formas parte de ninguna comunidad
          </Text>
          <Text style={[styles.emptySubtitle, { color: colors.muted }]}>
            Descubre espacios de aprendizaje o crea tu propia comunidad.
          </Text>
          <TouchableOpacity
            style={[styles.primaryButton, { backgroundColor: colors.accent }]}
            onPress={onExplore}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryButtonText}>Explorar comunidades</Text>
          </TouchableOpacity>
          <View style={styles.orRow}>
            <View style={[styles.orLine, { backgroundColor: colors.border }]} />
            <Text style={[styles.orText, { color: colors.muted }]}>o</Text>
            <View style={[styles.orLine, { backgroundColor: colors.border }]} />
          </View>
          <TouchableOpacity
            style={[styles.secondaryButton, { borderColor: colors.border }]}
            onPress={onCreate}
            activeOpacity={0.8}
          >
            <Text style={[styles.secondaryButtonText, { color: colors.text }]}>Crear mi comunidad</Text>
          </TouchableOpacity>
        </View>
        <BottomBackBar />
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.actionsRow, { paddingTop: insets.top + HEADER_HEIGHT + 8, paddingHorizontal: 16 }]}>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: colors.accentSoft }]}
          onPress={onExplore}
          activeOpacity={0.7}
        >
          <Ionicons name="compass-outline" size={20} color={colors.accent} />
          <Text style={[styles.actionLabel, { color: colors.accent }]}>Explorar</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: colors.accentSoft }]}
          onPress={onCreate}
          activeOpacity={0.7}
        >
          <Ionicons name="add-circle-outline" size={20} color={colors.accent} />
          <Text style={[styles.actionLabel, { color: colors.accent }]}>Crear</Text>
        </TouchableOpacity>
      </View>
      <FlatList
        data={communities}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.listContent, { paddingTop: 12, paddingBottom }]}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.accent} />
        }
      />
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12, borderTopColor: colors.border, backgroundColor: colors.background }]}>
        <TouchableOpacity
          style={[styles.backHomeBtn, { backgroundColor: colors.accentSoft }]}
          onPress={goToInicio}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={22} color={colors.accent} />
          <Text style={[styles.backHomeText, { color: colors.accent }]}>Volver al inicio</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  centered: { justifyContent: 'center', alignItems: 'center' },
  message: { marginTop: 12, fontSize: 14 },
  errorScroll: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 100, justifyContent: 'center' },
  errorNote: { fontSize: 12, lineHeight: 18, textAlign: 'center', marginBottom: 16 },
  errorText: { fontSize: 15, marginBottom: 12 },
  retryBtn: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14, alignItems: 'center' },
  retryText: { fontSize: 15, fontWeight: '700' },
  actionsRow: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  actionButton: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 12 },
  actionLabel: { fontSize: 14, fontWeight: '600' },
  listContent: { paddingHorizontal: 16 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 10,
  },
  cardIcon: { width: 48, height: 48, borderRadius: 12 },
  cardIconPlaceholder: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cardIconText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  cardBody: { flex: 1, marginLeft: 12, minWidth: 0 },
  cardTitle: { fontSize: 16, fontWeight: '700', marginBottom: 2 },
  cardDesc: { fontSize: 13, marginBottom: 2 },
  cardMeta: { fontSize: 12 },
  emptyCard: {
    marginHorizontal: 20,
    padding: 24,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  emptyIconWrap: { width: 72, height: 72, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '700', marginBottom: 8, textAlign: 'center' },
  emptySubtitle: { fontSize: 14, textAlign: 'center', marginBottom: 20 },
  primaryButton: { paddingVertical: 14, paddingHorizontal: 24, borderRadius: 14, width: '100%', alignItems: 'center' },
  primaryButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  orRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 12, gap: 10 },
  orLine: { width: 40, height: 1 },
  orText: { fontSize: 12 },
  secondaryButton: {
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 14,
    width: '100%',
    alignItems: 'center',
  },
  secondaryButtonText: { fontSize: 15, fontWeight: '600' },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 12,
    paddingHorizontal: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  backHomeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
  },
  backHomeText: { fontSize: 15, fontWeight: '600' },
});
