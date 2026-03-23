import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
  Linking,
  TextInput,
  Modal,
  ScrollView,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../contexts/ThemeContext';
import { EmptyState } from '../components/ui/EmptyState';
import { Ionicons } from '@expo/vector-icons';
import {
  fetchLibraryResources,
  searchLibraryResources,
  fetchMyLibraryResources,
} from '../api/library';
import type { LibraryResource } from '../types/library';

const HEADER_HEIGHT = 60;

/** Recursos estáticos "Recursos Educativos y Plataformas Oficiales" (igual que en web) */
interface OfficialResource {
  id: string;
  title: string;
  category: string;
  url?: string;
  type: 'external' | 'academic';
  content?: {
    title: string;
    description: string;
    sections: Array<{ title: string; content: string }>;
  };
}

const OFFICIAL_RESOURCES: OfficialResource[] = [
  {
    id: 'betowa',
    title: 'Betowa',
    category: 'Plataforma Educativa',
    url: 'https://betowa.sena.edu.co/',
    type: 'external',
  },
  {
    id: 'portal-ceet',
    title: 'Portal CEET',
    category: 'Centro de Excelencia',
    url: 'https://www.gics-sennova.com/portal_ceet/',
    type: 'external',
  },
  {
    id: 'sofia-plus',
    title: 'Sofia Plus',
    category: 'Sistema de Gestión',
    url: 'http://senasofiaplus.edu.co/sofia-public/',
    type: 'external',
  },
  {
    id: 'guia-innovacion',
    title: 'Guía de Innovación Tecnológica',
    category: 'Recurso Académico',
    type: 'academic',
    content: {
      title: 'Guía de Innovación Tecnológica para Aprendices SENA',
      description:
        'Esta guía te ayudará a comprender los fundamentos de la innovación tecnológica y cómo aplicarlos en tus proyectos de formación.',
      sections: [
        {
          title: 'Introducción a la Innovación',
          content:
            'La innovación tecnológica es el proceso mediante el cual se introducen nuevos productos, servicios o procesos que mejoran la eficiencia y la calidad. En el contexto del SENA, la innovación se enfoca en desarrollar soluciones prácticas que respondan a las necesidades del sector productivo.',
        },
        {
          title: 'Metodologías de Innovación',
          content:
            'Existen diversas metodologías que puedes aplicar en tus proyectos: Design Thinking, Lean Startup, Agile, entre otras. Cada una tiene sus propias características y se adapta mejor a diferentes tipos de proyectos.',
        },
        {
          title: 'Prototipado y Validación',
          content:
            'El prototipado es una fase crucial en el proceso de innovación. Permite materializar ideas y validarlas con usuarios reales antes de invertir grandes recursos.',
        },
        {
          title: 'Recursos y Herramientas',
          content:
            'Para desarrollar proyectos innovadores puedes utilizar diversas herramientas: Figma, Trello, Visual Studio Code, GitHub. El SENA también ofrece acceso a laboratorios y equipos especializados.',
        },
        {
          title: 'Casos de Éxito',
          content:
            'Muchos aprendices del SENA han desarrollado proyectos innovadores con impacto real. Con dedicación, metodología adecuada y apoyo de instructores es posible crear soluciones que transformen comunidades y sectores productivos.',
        },
      ],
    },
  },
];
const RESOURCE_TYPE_LABELS: Record<string, string> = {
  document: 'Documento',
  video: 'Video',
  link: 'Enlace',
  course: 'Curso',
  other: 'Otro',
};

type TabKey = 'all' | 'mine';

function OfficialSection({
  colors,
  onOpenUrl,
  onOpenAcademic,
}: {
  colors: { text: string; muted: string; accent: string; border: string; accentSoft: string };
  onOpenUrl: (url: string) => void;
  onOpenAcademic: (resource: OfficialResource) => void;
}) {
  return (
    <View style={[styles.officialSection, { borderLeftColor: colors.accent }]}>
      <View style={styles.officialHeader}>
        <Ionicons name="book" size={22} color={colors.accent} />
        <View style={styles.officialHeaderText}>
          <Text style={[styles.officialTitle, { color: colors.text }]}>
            Recursos Educativos y Plataformas Oficiales
          </Text>
          <Text style={[styles.officialDesc, { color: colors.muted }]}>
            Accede a las plataformas oficiales del SENA y recursos académicos seleccionados para tu aprendizaje.
          </Text>
        </View>
      </View>
      {OFFICIAL_RESOURCES.map((res) => (
        <TouchableOpacity
          key={res.id}
          style={[styles.officialCard, { backgroundColor: colors.accentSoft, borderColor: colors.border }]}
          onPress={() => {
            if (res.type === 'external' && res.url) onOpenUrl(res.url);
            else if (res.type === 'academic') onOpenAcademic(res);
          }}
          activeOpacity={0.7}
        >
          <View style={styles.officialCardContent}>
            <Ionicons
              name={res.type === 'external' ? 'globe-outline' : 'document-text-outline'}
              size={24}
              color={colors.accent}
            />
            <View style={styles.officialCardBody}>
              <Text style={[styles.officialCardTitle, { color: colors.text }]} numberOfLines={2}>
                {res.title}
              </Text>
              <Text style={[styles.officialCardCategory, { color: colors.accent }]}>{res.category}</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.muted} />
        </TouchableOpacity>
      ))}
    </View>
  );
}

function ResourceRow({
  item,
  onOpen,
}: {
  item: LibraryResource;
  onOpen: (url: string) => void;
}) {
  const { colors } = useTheme();
  const typeLabel = RESOURCE_TYPE_LABELS[item.resourceType] ?? item.resourceType;
  const hasUrl = item.url && item.url.trim().length > 0;

  return (
    <TouchableOpacity
      style={[styles.resourceRow, { borderBottomColor: colors.border }]}
      onPress={() => hasUrl && item.url && onOpen(item.url)}
      activeOpacity={0.7}
      disabled={!hasUrl}
    >
      <View style={[styles.resourceIconWrap, { backgroundColor: colors.accentSoft }]}>
        <Ionicons name="document-text-outline" size={22} color={colors.accent} />
      </View>
      <View style={styles.resourceBody}>
        <Text style={[styles.resourceTitle, { color: colors.text }]} numberOfLines={2}>
          {item.title}
        </Text>
        <View style={styles.resourceMeta}>
          <Text style={[styles.resourceType, { color: colors.accent }]}>{typeLabel}</Text>
          {item.description ? (
            <Text style={[styles.resourceDesc, { color: colors.muted }]} numberOfLines={2}>
              {item.description}
            </Text>
          ) : null}
        </View>
      </View>
      {hasUrl ? (
        <Ionicons name="open-outline" size={20} color={colors.muted} />
      ) : null}
    </TouchableOpacity>
  );
}

export const LibraryScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [tab, setTab] = useState<TabKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [academicModalResource, setAcademicModalResource] = useState<OfficialResource | null>(null);

  const {
    data: allResources = [],
    isLoading: loadingAll,
    isError: errorAll,
    error: errAll,
    refetch: refetchAll,
    isRefetching: refetchingAll,
  } = useQuery({
    queryKey: ['library'],
    queryFn: fetchLibraryResources,
  });

  const {
    data: myResources = [],
    isLoading: loadingMine,
    isError: errorMine,
    error: errMine,
    refetch: refetchMine,
    isRefetching: refetchingMine,
  } = useQuery({
    queryKey: ['library', 'me'],
    queryFn: fetchMyLibraryResources,
  });

  const {
    data: searchResults,
    isLoading: searching,
    isFetching: searchFetching,
  } = useQuery({
    queryKey: ['library', 'search', searchQuery],
    queryFn: () => searchLibraryResources(searchQuery),
    enabled: searchQuery.trim().length >= 2,
  });

  const showSearchResults = searchQuery.trim().length >= 2;
  const listData = showSearchResults
    ? (searchResults ?? [])
    : tab === 'all'
      ? allResources
      : myResources;
  const isLoading =
    showSearchResults ? searching || searchFetching : tab === 'all' ? loadingAll : loadingMine;
  const isError = showSearchResults ? false : tab === 'all' ? errorAll : errorMine;
  const error = tab === 'all' ? errAll : errMine;
  const isRefetching = tab === 'all' ? refetchingAll : refetchingMine;

  const refetch = useCallback(() => {
    refetchAll();
    refetchMine();
  }, [refetchAll, refetchMine]);

  const openUrl = useCallback((url: string) => {
    Linking.openURL(url).catch(() => {});
  }, []);

  const openAcademic = useCallback((resource: OfficialResource) => {
    setAcademicModalResource(resource);
  }, []);

  const paddingTop = insets.top + HEADER_HEIGHT + 8;
  const paddingBottom = insets.bottom + 90;

  const renderItem = useCallback(
    ({ item }: { item: LibraryResource }) => (
      <ResourceRow item={item} onOpen={openUrl} />
    ),
    [openUrl],
  );
  const keyExtractor = useCallback((item: LibraryResource) => item.id, []);

  if (isLoading && listData.length === 0 && !showSearchResults) {
    return (
      <View style={[styles.root, styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={[styles.message, { color: colors.muted }]}>Cargando biblioteca…</Text>
      </View>
    );
  }

  if (isError && listData.length === 0) {
    const message = error instanceof Error ? error.message : 'No se pudo cargar la biblioteca';
    return (
      <View
        style={[
          styles.root,
          styles.centered,
          { backgroundColor: colors.background, paddingTop, paddingBottom },
        ]}
      >
        <Text style={[styles.errorText, { color: colors.text }]}>{message}</Text>
        <TouchableOpacity
          onPress={() => refetch()}
          style={[styles.retryButton, { backgroundColor: colors.accentSoft }]}
        >
          <Text style={[styles.retryText, { color: colors.accent }]}>Reintentar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.toolbar, { paddingTop: insets.top + HEADER_HEIGHT, borderBottomColor: colors.border }]}>
        <View style={[styles.searchRow, { backgroundColor: colors.accentSoft, borderColor: colors.border }]}>
          <Ionicons name="search-outline" size={20} color={colors.muted} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Buscar recursos…"
            placeholderTextColor={colors.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
          />
          {searchQuery.length > 0 ? (
            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close-circle" size={20} color={colors.muted} />
            </TouchableOpacity>
          ) : null}
        </View>
        {!showSearchResults && (
          <View style={styles.tabs}>
            <TouchableOpacity
              style={[styles.tab, tab === 'all' && { borderBottomColor: colors.accent }]}
              onPress={() => setTab('all')}
              activeOpacity={0.7}
            >
              <Text style={[styles.tabLabel, { color: tab === 'all' ? colors.accent : colors.muted }]}>
                Todos
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, tab === 'mine' && { borderBottomColor: colors.accent }]}
              onPress={() => setTab('mine')}
              activeOpacity={0.7}
            >
              <Text style={[styles.tabLabel, { color: tab === 'mine' ? colors.accent : colors.muted }]}>
                Mis recursos
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <FlatList
        data={listData}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        contentContainerStyle={[styles.listContent, { paddingTop: 8, paddingBottom }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching && !showSearchResults}
            onRefresh={refetch}
            tintColor={colors.accent}
          />
        }
        ListHeaderComponent={
          <>
            {!showSearchResults && (
              <OfficialSection
                colors={colors}
                onOpenUrl={openUrl}
                onOpenAcademic={openAcademic}
              />
            )}
            {showSearchResults && searchFetching ? (
              <View style={styles.searchLoading}>
                <ActivityIndicator size="small" color={colors.accent} />
                <Text style={[styles.searchLoadingText, { color: colors.muted }]}>Buscando…</Text>
              </View>
            ) : null}
          </>
        }
        ListEmptyComponent={
          <EmptyState
            icon="library-outline"
            title={
              showSearchResults ? 'Sin resultados' : tab === 'mine' ? 'Sin recursos propios' : 'Sin recursos aún'
            }
            description={
              showSearchResults
                ? 'Prueba con otros términos.'
                : tab === 'mine'
                  ? 'Los recursos que crees aparecerán aquí.'
                  : 'Cuando tu comunidad comparta materiales, aparecerán aquí.'
            }
            compact
          />
        }
      />

      {/* Modal recurso académico (Guía de Innovación, etc.) */}
      <Modal
        visible={academicModalResource != null}
        animationType="slide"
        transparent
        onRequestClose={() => setAcademicModalResource(null)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: 'rgba(0,0,0,0.5)' }]}>
          <View style={[styles.modalContent, { backgroundColor: colors.background, paddingBottom: insets.bottom }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]} numberOfLines={1}>
                {academicModalResource?.content?.title ?? academicModalResource?.title}
              </Text>
              <TouchableOpacity
                onPress={() => setAcademicModalResource(null)}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Ionicons name="close" size={28} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView
              style={styles.modalScroll}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator={true}
            >
              {academicModalResource?.content?.description ? (
                <Text style={[styles.modalDesc, { color: colors.muted }]}>
                  {academicModalResource.content.description}
                </Text>
              ) : null}
              {academicModalResource?.content?.sections?.map((section, idx) => (
                <View key={idx} style={styles.modalSection}>
                  <Text style={[styles.modalSectionTitle, { color: colors.accent }]}>
                    {section.title}
                  </Text>
                  <Text style={[styles.modalSectionContent, { color: colors.text }]}>
                    {section.content}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  centered: { justifyContent: 'center', alignItems: 'center' },
  toolbar: { paddingHorizontal: 16, paddingBottom: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 15, paddingVertical: 0 },
  tabs: { flexDirection: 'row', marginTop: 10 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabLabel: { fontSize: 14, fontWeight: '600' },
  listContent: { paddingHorizontal: 16 },
  officialSection: {
    marginBottom: 20,
    paddingLeft: 12,
    borderLeftWidth: 4,
  },
  officialHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 14 },
  officialHeaderText: { flex: 1 },
  officialTitle: { fontSize: 18, fontWeight: '700', marginBottom: 4 },
  officialDesc: { fontSize: 13, lineHeight: 18 },
  officialCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 10,
  },
  officialCardContent: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 12 },
  officialCardBody: { flex: 1, minWidth: 0 },
  officialCardTitle: { fontSize: 16, fontWeight: '600', marginBottom: 2 },
  officialCardCategory: { fontSize: 12, fontWeight: '600' },
  resourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  resourceIconWrap: { width: 44, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  resourceBody: { flex: 1, minWidth: 0 },
  resourceTitle: { fontSize: 16, fontWeight: '600', marginBottom: 2 },
  resourceMeta: {},
  resourceType: { fontSize: 12, fontWeight: '600' },
  resourceDesc: { fontSize: 13, marginTop: 2 },
  message: { marginTop: 12, fontSize: 14 },
  errorText: { fontSize: 15, textAlign: 'center', marginBottom: 12 },
  retryButton: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12 },
  retryText: { fontSize: 14, fontWeight: '600' },
  searchLoading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12 },
  searchLoadingText: { fontSize: 14 },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '85%' },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', flex: 1 },
  modalScroll: { maxHeight: 400 },
  modalScrollContent: { padding: 20, paddingBottom: 32 },
  modalDesc: { fontSize: 14, lineHeight: 20, marginBottom: 16 },
  modalSection: { marginBottom: 20 },
  modalSectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 6 },
  modalSectionContent: { fontSize: 14, lineHeight: 22 },
});
