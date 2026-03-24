import React, { useCallback, useMemo, useState, type ComponentProps } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
  Modal,
  TextInput,
  RefreshControl,
  Dimensions,
  FlatList,
  Linking,
  Platform,
  KeyboardAvoidingView,
  InteractionManager,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import { getProfile, updateProfile, updateAvatar } from '../api/profile';
import { fetchProfilePosts, fetchSavedPosts } from '../api/feed';
import { listFriends } from '../api/friends';
import { listMyProjects, createProject } from '../api/projects';
import { resolveAssetUrl } from '../utils/resolveUrl';
import type { FeedPostAggregate } from '../types/feed';
import type { Friend } from '../types/friend';
import type { Project, ProjectStatus } from '../types/project';
import type { UpdateProfilePayload } from '../types/profile';
import type { ThemeColors } from '../theme/colors';
import { buildProfileSocialItems, normalizeUrlForApi } from '../utils/profileSocialLinks';
import { getApiErrorMessage } from '../utils/apiErrorMessage';

const HEADER_HEIGHT = 60;

type StatusVisual = {
  strip: string;
  chipBg: string;
  chipText: string;
  label: string;
  icon: ComponentProps<typeof Ionicons>['name'];
};

function getProjectStatusVisual(status: Project['status'], colors: ThemeColors, isDark: boolean): StatusVisual {
  if (status === 'completed') {
    return {
      strip: isDark ? '#4ade80' : '#16a34a',
      chipBg: isDark ? 'rgba(74, 222, 128, 0.18)' : 'rgba(22, 163, 74, 0.14)',
      chipText: isDark ? '#bbf7d0' : '#14532d',
      label: 'Completado',
      icon: 'checkmark-circle',
    };
  }
  if (status === 'in_progress') {
    return {
      strip: colors.accent,
      chipBg: colors.accentSoft,
      chipText: colors.accent,
      label: 'En curso',
      icon: 'rocket-outline',
    };
  }
  return {
    strip: isDark ? '#64748b' : '#94a3b8',
    chipBg: isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(100, 116, 139, 0.12)',
    chipText: colors.muted,
    label: 'Borrador',
    icon: 'document-text-outline',
  };
}

function ProfileProjectCard({
  project,
  colors,
  isDark,
}: {
  project: Project;
  colors: ThemeColors;
  isDark: boolean;
}) {
  const v = getProjectStatusVisual(project.status, colors, isDark);
  const openRepo = () => {
    const raw = project.repositoryUrl?.trim();
    if (!raw) return;
    const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    Linking.openURL(url).catch(() => undefined);
  };

  return (
    <View style={[styles.projectCardWrap, { shadowColor: isDark ? '#000' : '#0f172a' }]}>
      <View style={[styles.projectCard, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={[styles.projectStrip, { backgroundColor: v.strip }]} />
        <View style={styles.projectCardContent}>
          <View style={styles.projectTopRow}>
            <View style={[styles.projectIconBox, { backgroundColor: colors.accentSoft }]}>
              <Ionicons name="folder-open-outline" size={24} color={colors.accent} />
            </View>
            <View style={styles.projectTitleBlock}>
              <Text style={[styles.projectTitle, { color: colors.text }]} numberOfLines={2}>
                {project.title}
              </Text>
              <View style={[styles.projectStatusChip, { backgroundColor: v.chipBg }]}>
                <Ionicons name={v.icon} size={13} color={v.chipText} />
                <Text style={[styles.projectStatusText, { color: v.chipText }]}>{v.label}</Text>
              </View>
            </View>
          </View>
          {project.description?.trim() ? (
            <Text style={[styles.projectDescription, { color: colors.muted }]} numberOfLines={3}>
              {project.description.trim()}
            </Text>
          ) : (
            <Text style={[styles.projectDescriptionPlaceholder, { color: colors.muted }]}>Sin descripción aún</Text>
          )}
          {project.repositoryUrl?.trim() ? (
            <TouchableOpacity
              style={[styles.projectRepoRow, { backgroundColor: colors.accentSoft }]}
              onPress={openRepo}
              activeOpacity={0.75}
            >
              <Ionicons name="git-branch-outline" size={18} color={colors.accent} />
              <Text style={[styles.projectRepoLabel, { color: colors.accent }]} numberOfLines={1}>
                Repositorio
              </Text>
              <Ionicons name="open-outline" size={18} color={colors.muted} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </View>
  );
}
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GRID_GAP = 2;
const GRID_COLS = 3;
const GRID_ITEM_SIZE = (SCREEN_WIDTH - GRID_GAP * (GRID_COLS - 1)) / GRID_COLS;

const roleLabels: Record<string, string> = {
  admin: 'Administrador',
  instructor: 'Instructor',
  apprentice: 'Aprendiz',
};

function getFirstImageUrl(post: FeedPostAggregate): string | null {
  const isImage = (url: string, mime?: string | null) => {
    if (!url) return false;
    const u = url.toLowerCase();
    const m = (mime ?? '').toLowerCase();
    if (m.startsWith('image/')) return true;
    return /\.(jpe?g|png|gif|webp|bmp)(\?|$)/i.test(u) || u.includes('cloudinary') || u.includes('img');
  };
  if (post.mediaUrl && isImage(post.mediaUrl)) return post.mediaUrl;
  const att = post.attachments?.find((a) => a.url && isImage(a.url, a.mimeType));
  return att?.url ?? null;
}

type TabType = 'posts' | 'saved' | 'projects';

export const ProfileScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { user, logout, updateUser } = useAuth();
  const { colors, mode } = useTheme();
  const isDark = mode === 'dark';
  const queryClient = useQueryClient();
  const [editVisible, setEditVisible] = useState(false);
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editHeadline, setEditHeadline] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editGithub, setEditGithub] = useState('');
  const [editLinkedin, setEditLinkedin] = useState('');
  const [editInstagram, setEditInstagram] = useState('');
  const [editFacebook, setEditFacebook] = useState('');
  const [editX, setEditX] = useState('');
  const [editContactEmail, setEditContactEmail] = useState('');
  const [activeTab, setActiveTab] = useState<TabType>('posts');
  const [friendsModalVisible, setFriendsModalVisible] = useState(false);
  const [avatarMenuVisible, setAvatarMenuVisible] = useState(false);
  const navigation = useNavigation<any>();

  const { data: profile, isLoading: loadingProfile, isRefetching, refetch: refetchProfile } = useQuery({
    queryKey: ['profile'],
    queryFn: getProfile,
  });

  const { data: profilePosts = [], refetch: refetchProfilePosts } = useQuery({
    queryKey: ['profile', 'posts'],
    queryFn: () => fetchProfilePosts(30),
  });

  const { data: savedPosts = [], refetch: refetchSaved } = useQuery({
    queryKey: ['profile', 'saved'],
    queryFn: () => fetchSavedPosts(30),
  });

  const { data: friendsList = [] } = useQuery({
    queryKey: ['friends'],
    queryFn: listFriends,
  });

  const { data: myProjects = [] } = useQuery({
    queryKey: ['projects', 'me'],
    queryFn: listMyProjects,
  });

  const updateProfileMutation = useMutation({
    mutationFn: (payload: UpdateProfilePayload) => updateProfile(payload),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      updateUser({
        firstName: updated.firstName,
        lastName: updated.lastName,
        avatarUrl: updated.avatarUrl ?? undefined,
      });
      setEditVisible(false);
    },
  });

  const updateAvatarMutation = useMutation({
    mutationFn: (p: { uri: string; mimeType: string; fileName: string }) =>
      updateAvatar(p.uri, p.mimeType, p.fileName),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      updateUser({ avatarUrl: updated.avatarUrl ?? undefined });
    },
    onError: (e: unknown) => {
      Alert.alert('Error', getApiErrorMessage(e, 'No se pudo subir la foto. Intenta de nuevo.'));
    },
  });

  const [projectModalVisible, setProjectModalVisible] = useState(false);
  const [projectTitle, setProjectTitle] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const [projectRepo, setProjectRepo] = useState('');
  const [projectStatus, setProjectStatus] = useState<ProjectStatus>('in_progress');

  const createProjectMutation = useMutation({
    mutationFn: () =>
      createProject({
        title: projectTitle.trim(),
        description: projectDescription.trim() || undefined,
        repositoryUrl: projectRepo.trim() || undefined,
        status: projectStatus,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects', 'me'] });
      setProjectModalVisible(false);
      setProjectTitle('');
      setProjectDescription('');
      setProjectRepo('');
      setProjectStatus('in_progress');
    },
    onError: (err: any) => {
      const message =
        err?.response?.data?.message || err?.message || 'No se pudo crear el proyecto. Intenta de nuevo.';
      Alert.alert('Error', message);
    },
  });

  const onRefresh = useCallback(() => {
    refetchProfile();
    refetchProfilePosts();
    refetchSaved();
  }, [refetchProfile, refetchProfilePosts, refetchSaved]);

  const openFriendsModal = useCallback(() => setFriendsModalVisible(true), []);
  const closeFriendsModal = useCallback(() => setFriendsModalVisible(false), []);
  const handleFriendPress = useCallback(
    (friend: Friend) => {
      setFriendsModalVisible(false);
      if (friend?.id && friend.id !== user?.id) {
        navigation.getParent()?.navigate('UserProfile', { userId: friend.id });
      }
    },
    [user?.id, navigation],
  );

  const openEdit = useCallback(() => {
    if (profile) {
      setEditFirstName(profile.firstName);
      setEditLastName(profile.lastName);
      setEditHeadline(profile.headline ?? '');
      setEditBio(profile.bio ?? '');
      setEditGithub(profile.githubUrl ?? '');
      setEditLinkedin(profile.linkedinUrl ?? '');
      setEditInstagram(profile.instagramUrl ?? '');
      setEditFacebook(profile.facebookUrl ?? '');
      setEditX(profile.xUrl ?? '');
      setEditContactEmail(profile.contactEmail ?? '');
      setEditVisible(true);
    }
  }, [profile]);

  const handleSaveEdit = useCallback(() => {
    const firstName = editFirstName.trim();
    const lastName = editLastName.trim();
    if (firstName.length < 2 || lastName.length < 2) {
      Alert.alert('Datos requeridos', 'Nombre y apellido deben tener al menos 2 caracteres.');
      return;
    }
    const contact = editContactEmail.trim();
    updateProfileMutation.mutate({
      firstName,
      lastName,
      headline: editHeadline.trim() || null,
      bio: editBio.trim() || null,
      githubUrl: normalizeUrlForApi(editGithub),
      linkedinUrl: normalizeUrlForApi(editLinkedin),
      instagramUrl: normalizeUrlForApi(editInstagram),
      facebookUrl: normalizeUrlForApi(editFacebook),
      xUrl: normalizeUrlForApi(editX),
      contactEmail: contact ? contact : null,
    });
  }, [
    editFirstName,
    editLastName,
    editHeadline,
    editBio,
    editGithub,
    editLinkedin,
    editInstagram,
    editFacebook,
    editX,
    editContactEmail,
    updateProfileMutation,
  ]);

  /** Mismas opciones que el feed: iOS necesita `Compatible` para que el picker abra bien con fotos recientes (HEIC, etc.). */
  const avatarPickerOptions = useMemo<ImagePicker.ImagePickerOptions>(
    () => ({
      mediaTypes: 'images' as unknown as ImagePicker.MediaTypeOptions,
      quality: 0.85,
      allowsEditing: false,
      preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
    }),
    [],
  );

  const mediaLibraryAllowed = (status: string) => status === 'granted' || status === 'limited';

  const pickAvatarFromLibrary = useCallback(async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!mediaLibraryAllowed(status)) {
        Alert.alert(
          'Permiso',
          'Se necesita acceso a la galería para cambiar la foto. Actívalo en Ajustes del dispositivo.',
        );
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync(avatarPickerOptions);
      if (result.canceled || !result.assets?.[0]?.uri) return;
      const asset = result.assets[0];
      let mime = asset.mimeType ?? 'image/jpeg';
      if (mime === 'image/heic' || mime === 'image/heif') mime = 'image/jpeg';
      const fileName = asset.fileName ?? `avatar_${Date.now()}.jpg`;
      updateAvatarMutation.mutate({ uri: asset.uri, mimeType: mime, fileName });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      Alert.alert('Galería', msg || 'No se pudo abrir la galería.');
    }
  }, [updateAvatarMutation, avatarPickerOptions]);

  const pickAvatarFromCamera = useCallback(async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permiso',
          'Se necesita acceso a la cámara. Actívalo en Ajustes del dispositivo.',
        );
        return;
      }
      const result = await ImagePicker.launchCameraAsync(avatarPickerOptions);
      if (result.canceled || !result.assets?.[0]?.uri) return;
      const asset = result.assets[0];
      let mime = asset.mimeType ?? 'image/jpeg';
      if (mime === 'image/heic' || mime === 'image/heif') mime = 'image/jpeg';
      const fileName = asset.fileName ?? `avatar_${Date.now()}.jpg`;
      updateAvatarMutation.mutate({ uri: asset.uri, mimeType: mime, fileName });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      Alert.alert('Cámara', msg || 'No se pudo abrir la cámara.');
    }
  }, [updateAvatarMutation, avatarPickerOptions]);

  /** Tras cerrar un Modal, iOS no puede presentar el picker al instante; hay que diferir (igual patrón que HomeScreen con Alert). */
  const scheduleAvatarPick = useCallback(
    (mode: 'library' | 'camera') => {
      setAvatarMenuVisible(false);
      InteractionManager.runAfterInteractions(() => {
        const delay = Platform.OS === 'ios' ? 500 : 200;
        setTimeout(() => {
          void (mode === 'library' ? pickAvatarFromLibrary() : pickAvatarFromCamera());
        }, delay);
      });
    },
    [pickAvatarFromLibrary, pickAvatarFromCamera],
  );

  const openAvatarMenu = useCallback(() => setAvatarMenuVisible(true), []);

  const handleOpenProjectModal = useCallback(() => {
    setProjectModalVisible(true);
  }, []);

  const handleCreateProject = useCallback(() => {
    const title = projectTitle.trim();
    if (title.length < 3) {
      Alert.alert('Título requerido', 'El título debe tener al menos 3 caracteres.');
      return;
    }
    createProjectMutation.mutate();
  }, [projectTitle, projectDescription, projectRepo, projectStatus, createProjectMutation]);

  const handleLogout = useCallback(() => {
    Alert.alert(
      'Cerrar sesión',
      '¿Estás seguro de que quieres salir?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Cerrar sesión', style: 'destructive', onPress: () => void logout() },
      ],
    );
  }, [logout]);

  const displayProfile = profile ?? user;
  const fullName = displayProfile
    ? `${displayProfile.firstName} ${displayProfile.lastName}`.trim() || 'Usuario'
    : 'Usuario';
  const initials = displayProfile
    ? `${displayProfile.firstName?.[0] ?? ''}${displayProfile.lastName?.[0] ?? ''}`.toUpperCase() || 'U'
    : 'U';
  const roleLabel = displayProfile ? roleLabels[displayProfile.role] ?? displayProfile.role : '—';
  const headline = profile?.headline?.trim();
  const bio = profile?.bio?.trim();
  const avatarUrl = profile?.avatarUrl ?? user?.avatarUrl;

  const gridData = activeTab === 'posts' ? profilePosts : savedPosts;

  const paddingTop = insets.top + HEADER_HEIGHT + 12;
  const paddingBottom = insets.bottom + 100;

  if (loadingProfile && !profile && !user) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background, paddingTop, paddingBottom }]}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop, paddingBottom }]}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={onRefresh} tintColor={colors.accent} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Instagram-style: row = avatar + stats */}
        <View style={styles.topRow}>
          <TouchableOpacity onPress={openAvatarMenu} style={styles.avatarWrap} activeOpacity={0.9}>
            {avatarUrl ? (
              <Image source={{ uri: resolveAssetUrl(avatarUrl) }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatarPlaceholder, { backgroundColor: colors.accentSoft }]}>
                <Text style={[styles.avatarText, { color: colors.accent }]}>{initials}</Text>
              </View>
            )}
          </TouchableOpacity>
          <View style={styles.stats}>
            <View style={styles.statBlock}>
              <Text style={[styles.statNumber, { color: colors.text }]}>{profilePosts.length}</Text>
              <Text style={[styles.statLabel, { color: colors.muted }]}>publicaciones</Text>
            </View>
            <TouchableOpacity style={styles.statBlock} onPress={openFriendsModal} activeOpacity={0.7}>
              <Text style={[styles.statNumber, { color: colors.text }]}>{friendsList.length}</Text>
              <Text style={[styles.statLabel, { color: colors.muted }]}>amigos</Text>
            </TouchableOpacity>
            <View style={styles.statBlock}>
              <Text style={[styles.statNumber, { color: colors.text }]}>{savedPosts.length}</Text>
              <Text style={[styles.statLabel, { color: colors.muted }]}>guardados</Text>
            </View>
            <View style={styles.statBlock}>
              <Text style={[styles.statNumber, { color: colors.text }]}>{roleLabel}</Text>
              <Text style={[styles.statLabel, { color: colors.muted }]}>rol</Text>
            </View>
          </View>
        </View>

        {/* Name and bio - left aligned like IG */}
        <View style={styles.infoBlock}>
          <Text style={[styles.name, { color: colors.text }]}>{fullName}</Text>
          {headline ? <Text style={[styles.headline, { color: colors.text }]}>{headline}</Text> : null}
          {bio ? <Text style={[styles.bio, { color: colors.text }]}>{bio}</Text> : null}
          {profile ? (
            <View style={styles.socialRow}>
              {buildProfileSocialItems(profile).map((s) => (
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
        </View>

        {/* Edit profile button - full width outline like IG */}
        <TouchableOpacity
          style={[styles.editBtn, { borderColor: colors.border }]}
          onPress={openEdit}
          activeOpacity={0.7}
        >
          <Text style={[styles.editBtnText, { color: colors.text }]}>Editar perfil</Text>
        </TouchableOpacity>

        {/* Tab bar: Publicaciones | Guardados | Proyectos (estilo IG) */}
        <View style={[styles.tabRow, { borderTopColor: colors.border }]}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'posts' && [styles.tabActive, { borderBottomColor: colors.text }]]}
            onPress={() => setActiveTab('posts')}
          >
            <Ionicons
              name={activeTab === 'posts' ? 'grid' : 'grid-outline'}
              size={18}
              color={activeTab === 'posts' ? colors.text : colors.muted}
            />
            <Text style={[styles.tabLabel, { color: activeTab === 'posts' ? colors.text : colors.muted }]}>
              Publicaciones
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'saved' && [styles.tabActive, { borderBottomColor: colors.text }]]}
            onPress={() => setActiveTab('saved')}
          >
            <Ionicons
              name={activeTab === 'saved' ? 'bookmark' : 'bookmark-outline'}
              size={18}
              color={activeTab === 'saved' ? colors.text : colors.muted}
            />
            <Text style={[styles.tabLabel, { color: activeTab === 'saved' ? colors.text : colors.muted }]}>
              Guardados
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'projects' && [styles.tabActive, { borderBottomColor: colors.text }]]}
            onPress={() => setActiveTab('projects')}
          >
            <Ionicons
              name={activeTab === 'projects' ? 'briefcase' : 'briefcase-outline'}
              size={18}
              color={activeTab === 'projects' ? colors.text : colors.muted}
            />
            <Text style={[styles.tabLabel, { color: activeTab === 'projects' ? colors.text : colors.muted }]}>
              Proyectos
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'projects' ? (
          <View style={styles.projectsSection}>
            <View style={[styles.projectsHero, { backgroundColor: colors.accentSoft, borderColor: colors.border }]}>
              <View style={styles.projectsHeroText}>
                <Text style={[styles.projectsKicker, { color: colors.accent }]}>PORTAFOLIO</Text>
                <Text style={[styles.projectsHeadline, { color: colors.text }]}>
                  {myProjects.length === 0
                    ? 'Muestra tu trabajo'
                    : `${myProjects.length} proyecto${myProjects.length === 1 ? '' : 's'}`}
                </Text>
                <Text style={[styles.projectsSub, { color: colors.muted }]}>
                  Proyectos SENA, prácticas y repositorios en un solo lugar.
                </Text>
              </View>
              <TouchableOpacity
                onPress={handleOpenProjectModal}
                style={[styles.projectsFab, { backgroundColor: colors.accent }]}
                activeOpacity={0.85}
                accessibilityLabel="Nuevo proyecto"
              >
                <Ionicons name="add" size={28} color="#fff" />
              </TouchableOpacity>
            </View>

            {myProjects.length === 0 ? (
              <View style={[styles.projectsEmptyBox, { borderColor: colors.border, backgroundColor: colors.background }]}>
                <View style={[styles.projectsEmptyCircle, { backgroundColor: colors.accentSoft }]}>
                  <Ionicons name="rocket-outline" size={40} color={colors.accent} />
                </View>
                <Text style={[styles.projectsEmptyTitle, { color: colors.text }]}>Empieza tu primer proyecto</Text>
                <Text style={[styles.projectsEmptySubtitle, { color: colors.muted }]}>
                  Añade título, descripción y enlace al repo para que instructores y compañeros vean tu avance.
                </Text>
                <TouchableOpacity
                  onPress={handleOpenProjectModal}
                  style={[styles.projectsEmptyCta, { borderColor: colors.accent }]}
                  activeOpacity={0.8}
                >
                  <Ionicons name="add-circle-outline" size={20} color={colors.accent} />
                  <Text style={[styles.projectsEmptyCtaText, { color: colors.accent }]}>Crear proyecto</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.projectsList}>
                {myProjects.map((project) => (
                  <ProfileProjectCard key={project.id} project={project} colors={colors} isDark={isDark} />
                ))}
              </View>
            )}
          </View>
        ) : (
          <View style={styles.grid}>
            {gridData.length === 0 ? (
              <View style={styles.gridEmpty}>
                <Ionicons name="images-outline" size={52} color={colors.muted} style={styles.gridEmptyIcon} />
                <Text style={[styles.gridEmptyText, { color: colors.muted }]}>
                  {activeTab === 'posts' ? 'Aún no hay publicaciones' : 'No hay guardados'}
                </Text>
              </View>
            ) : (
              gridData.map((post, index) => (
                <GridCell
                  key={post.id}
                  post={post}
                  size={GRID_ITEM_SIZE}
                  gap={GRID_GAP}
                  index={index}
                  colors={colors}
                />
              ))
            )}
          </View>
        )}

        <TouchableOpacity onPress={handleLogout} style={styles.logoutWrap} activeOpacity={0.7}>
          <Text style={[styles.logoutText, { color: colors.muted }]}>Cerrar sesión</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Modal crear proyecto */}
      <Modal visible={projectModalVisible} transparent animationType="slide">
        <View style={[styles.modalOverlay, { backgroundColor: colors.background, paddingTop: Math.max(insets.top, 12) }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Nuevo proyecto</Text>
            <TouchableOpacity
              onPress={() => setProjectModalVisible(false)}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Text style={[styles.modalClose, { color: colors.accent }]}>Cerrar</Text>
            </TouchableOpacity>
          </View>
          <ScrollView
            style={styles.modalBody}
            contentContainerStyle={styles.modalBodyContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={[styles.projectModalBanner, { backgroundColor: colors.accentSoft }]}>
              <Ionicons name="briefcase-outline" size={28} color={colors.accent} />
              <Text style={[styles.projectModalBannerTitle, { color: colors.text }]}>
                Dale nombre a tu proyecto y comparte el repositorio si ya lo tienes.
              </Text>
            </View>
            <Text style={[styles.fieldLabel, { color: colors.muted }]}>Título</Text>
            <TextInput
              style={[styles.input, { color: colors.text, borderColor: colors.border }]}
              value={projectTitle}
              onChangeText={setProjectTitle}
              placeholder="Título del proyecto"
              placeholderTextColor={colors.muted}
            />

            <Text style={[styles.fieldLabel, { color: colors.muted }]}>Descripción</Text>
            <TextInput
              style={[styles.input, styles.bioInput, { color: colors.text, borderColor: colors.border }]}
              value={projectDescription}
              onChangeText={setProjectDescription}
              placeholder="Describe brevemente tu proyecto"
              placeholderTextColor={colors.muted}
              multiline
              numberOfLines={3}
            />

            <Text style={[styles.fieldLabel, { color: colors.muted }]}>Repositorio (GitHub, GitLab...)</Text>
            <TextInput
              style={[styles.input, { color: colors.text, borderColor: colors.border }]}
              value={projectRepo}
              onChangeText={setProjectRepo}
              placeholder="URL del repositorio (opcional)"
              placeholderTextColor={colors.muted}
              autoCapitalize="none"
            />

            <Text style={[styles.fieldLabel, { color: colors.muted }]}>Estado</Text>
            <View style={styles.statusRow}>
              <TouchableOpacity
                style={[
                  styles.statusPill,
                  { borderColor: projectStatus === 'draft' ? colors.accent : colors.border },
                  projectStatus === 'draft' && { backgroundColor: colors.accentSoft },
                ]}
                onPress={() => setProjectStatus('draft')}
                activeOpacity={0.7}
              >
                <View style={styles.statusPillInner}>
                  <Ionicons
                    name="document-text-outline"
                    size={16}
                    color={projectStatus === 'draft' ? colors.accent : colors.muted}
                  />
                  <Text
                    style={[
                      styles.statusPillText,
                      { color: projectStatus === 'draft' ? colors.accent : colors.muted },
                    ]}
                  >
                    Borrador
                  </Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.statusPill,
                  { borderColor: projectStatus === 'in_progress' ? colors.accent : colors.border },
                  projectStatus === 'in_progress' && { backgroundColor: colors.accentSoft },
                ]}
                onPress={() => setProjectStatus('in_progress')}
                activeOpacity={0.7}
              >
                <View style={styles.statusPillInner}>
                  <Ionicons
                    name="rocket-outline"
                    size={16}
                    color={projectStatus === 'in_progress' ? colors.accent : colors.muted}
                  />
                  <Text
                    style={[
                      styles.statusPillText,
                      { color: projectStatus === 'in_progress' ? colors.accent : colors.muted },
                    ]}
                  >
                    En curso
                  </Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.statusPill,
                  { borderColor: projectStatus === 'completed' ? colors.accent : colors.border },
                  projectStatus === 'completed' && { backgroundColor: colors.accentSoft },
                ]}
                onPress={() => setProjectStatus('completed')}
                activeOpacity={0.7}
              >
                <View style={styles.statusPillInner}>
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={16}
                    color={projectStatus === 'completed' ? colors.accent : colors.muted}
                  />
                  <Text
                    style={[
                      styles.statusPillText,
                      { color: projectStatus === 'completed' ? colors.accent : colors.muted },
                    ]}
                  >
                    Completado
                  </Text>
                </View>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={handleCreateProject}
              disabled={createProjectMutation.isPending}
              style={[
                styles.saveBtn,
                { backgroundColor: colors.accent },
                createProjectMutation.isPending && styles.saveBtnDisabled,
              ]}
            >
              <Text style={styles.saveBtnText}>
                {createProjectMutation.isPending ? 'Creando…' : 'Crear proyecto'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      <Modal
        visible={avatarMenuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAvatarMenuVisible(false)}
      >
        <View style={styles.avatarPickerRoot}>
          <TouchableOpacity
            style={styles.avatarPickerBackdrop}
            activeOpacity={1}
            onPress={() => setAvatarMenuVisible(false)}
          />
          <View
            style={[
              styles.avatarPickerSheet,
              { backgroundColor: colors.background, borderTopColor: colors.border, paddingBottom: Math.max(insets.bottom, 12) },
            ]}
          >
            <Text style={[styles.avatarPickerTitle, { color: colors.muted }]}>Foto de perfil</Text>
            <TouchableOpacity
              style={[styles.avatarPickerRow, { borderBottomColor: colors.border }]}
              onPress={() => scheduleAvatarPick('library')}
              activeOpacity={0.7}
            >
              <Ionicons name="images-outline" size={22} color={colors.accent} style={styles.avatarPickerIcon} />
              <Text style={[styles.avatarPickerRowText, { color: colors.text }]}>Elegir de la galería</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.avatarPickerRow, { borderBottomColor: colors.border }]}
              onPress={() => scheduleAvatarPick('camera')}
              activeOpacity={0.7}
            >
              <Ionicons name="camera-outline" size={22} color={colors.accent} style={styles.avatarPickerIcon} />
              <Text style={[styles.avatarPickerRowText, { color: colors.text }]}>Tomar foto</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.avatarPickerCancel}
              onPress={() => setAvatarMenuVisible(false)}
              activeOpacity={0.7}
            >
              <Text style={[styles.avatarPickerCancelText, { color: colors.muted }]}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={editVisible} transparent animationType="slide">
        <KeyboardAvoidingView
          style={styles.modalKeyboardWrap}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View
            style={[
              styles.modalOverlay,
              { backgroundColor: colors.background, paddingTop: Math.max(insets.top, 12) },
            ]}
          >
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Editar perfil</Text>
              <TouchableOpacity onPress={() => setEditVisible(false)} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                <Text style={[styles.modalClose, { color: colors.accent }]}>Cerrar</Text>
              </TouchableOpacity>
            </View>
            <ScrollView
              style={styles.modalBody}
              contentContainerStyle={styles.modalBodyContent}
              keyboardShouldPersistTaps="handled"
            >
            <Text style={[styles.fieldLabel, { color: colors.muted }]}>Nombre</Text>
            <TextInput
              style={[styles.input, { color: colors.text, borderColor: colors.border }]}
              value={editFirstName}
              onChangeText={setEditFirstName}
              placeholder="Nombre"
              placeholderTextColor={colors.muted}
            />
            <Text style={[styles.fieldLabel, { color: colors.muted }]}>Apellido</Text>
            <TextInput
              style={[styles.input, { color: colors.text, borderColor: colors.border }]}
              value={editLastName}
              onChangeText={setEditLastName}
              placeholder="Apellido"
              placeholderTextColor={colors.muted}
            />
            <Text style={[styles.fieldLabel, { color: colors.muted }]}>Frase o título</Text>
            <TextInput
              style={[styles.input, { color: colors.text, borderColor: colors.border }]}
              value={editHeadline}
              onChangeText={setEditHeadline}
              placeholder="Ej: Aprendiz en desarrollo web"
              placeholderTextColor={colors.muted}
            />
            <Text style={[styles.fieldLabel, { color: colors.muted }]}>Bio</Text>
            <TextInput
              style={[styles.input, styles.bioInput, { color: colors.text, borderColor: colors.border }]}
              value={editBio}
              onChangeText={setEditBio}
              placeholder="Cuéntanos un poco de ti"
              placeholderTextColor={colors.muted}
              multiline
              numberOfLines={3}
            />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Enlaces y redes</Text>
            <Text style={[styles.fieldHint, { color: colors.muted }]}>
              Pega la URL completa o solo el usuario (se añade https://).
            </Text>
            <Text style={[styles.fieldLabel, { color: colors.muted }]}>GitHub</Text>
            <TextInput
              style={[styles.input, { color: colors.text, borderColor: colors.border }]}
              value={editGithub}
              onChangeText={setEditGithub}
              placeholder="https://github.com/tu-usuario"
              placeholderTextColor={colors.muted}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
            <Text style={[styles.fieldLabel, { color: colors.muted }]}>LinkedIn</Text>
            <TextInput
              style={[styles.input, { color: colors.text, borderColor: colors.border }]}
              value={editLinkedin}
              onChangeText={setEditLinkedin}
              placeholder="https://linkedin.com/in/…"
              placeholderTextColor={colors.muted}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
            <Text style={[styles.fieldLabel, { color: colors.muted }]}>Instagram</Text>
            <TextInput
              style={[styles.input, { color: colors.text, borderColor: colors.border }]}
              value={editInstagram}
              onChangeText={setEditInstagram}
              placeholder="https://instagram.com/…"
              placeholderTextColor={colors.muted}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
            <Text style={[styles.fieldLabel, { color: colors.muted }]}>Facebook</Text>
            <TextInput
              style={[styles.input, { color: colors.text, borderColor: colors.border }]}
              value={editFacebook}
              onChangeText={setEditFacebook}
              placeholder="https://facebook.com/…"
              placeholderTextColor={colors.muted}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
            <Text style={[styles.fieldLabel, { color: colors.muted }]}>X (Twitter)</Text>
            <TextInput
              style={[styles.input, { color: colors.text, borderColor: colors.border }]}
              value={editX}
              onChangeText={setEditX}
              placeholder="https://x.com/…"
              placeholderTextColor={colors.muted}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
            <Text style={[styles.fieldLabel, { color: colors.muted }]}>Correo de contacto público</Text>
            <TextInput
              style={[styles.input, { color: colors.text, borderColor: colors.border }]}
              value={editContactEmail}
              onChangeText={setEditContactEmail}
              placeholder="contacto@ejemplo.com (opcional)"
              placeholderTextColor={colors.muted}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </ScrollView>
            <View
              style={[
                styles.modalFooter,
                { borderTopColor: colors.border, backgroundColor: colors.background, paddingBottom: Math.max(insets.bottom, 12) },
              ]}
            >
              <TouchableOpacity
                onPress={handleSaveEdit}
                disabled={updateProfileMutation.isPending}
                style={[
                  styles.saveBtn,
                  { backgroundColor: colors.accent, marginTop: 0 },
                  updateProfileMutation.isPending && styles.saveBtnDisabled,
                ]}
              >
                <Text style={styles.saveBtnText}>
                  {updateProfileMutation.isPending ? 'Guardando…' : 'Guardar cambios'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={friendsModalVisible} animationType="slide" transparent>
        <View style={[styles.friendsModalOverlay, { backgroundColor: colors.background, paddingTop: insets.top }]}>
          <View style={[styles.friendsModalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.friendsModalTitle, { color: colors.text }]}>Amigos</Text>
            <TouchableOpacity onPress={closeFriendsModal} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
              <Text style={[styles.friendsModalClose, { color: colors.accent }]}>Cerrar</Text>
            </TouchableOpacity>
          </View>
          <FlatList
            data={friendsList}
            keyExtractor={(f) => f.id}
            contentContainerStyle={[styles.friendsListContent, { paddingBottom: insets.bottom + 24 }]}
            ListEmptyComponent={
              <View style={styles.friendsEmpty}>
                <Text style={[styles.friendsEmptyText, { color: colors.muted }]}>Aún no tienes amigos agregados.</Text>
              </View>
            }
            renderItem={({ item: friend }) => {
              const name = `${friend.firstName} ${friend.lastName}`.trim() || friend.email || 'Usuario';
              const initials = name.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase();
              return (
                <TouchableOpacity
                  style={[styles.friendRow, { borderBottomColor: colors.border }]}
                  onPress={() => handleFriendPress(friend)}
                  activeOpacity={0.7}
                >
                  {friend.avatarUrl ? (
                    <Image source={{ uri: resolveAssetUrl(friend.avatarUrl) }} style={styles.friendRowAvatar} />
                  ) : (
                    <View style={[styles.friendRowAvatarPlaceholder, { backgroundColor: colors.accentSoft }]}>
                      <Text style={[styles.friendRowInitials, { color: colors.accent }]}>{initials}</Text>
                    </View>
                  )}
                  <Text style={[styles.friendRowName, { color: colors.text }]} numberOfLines={1}>{name}</Text>
                  <Text style={[styles.friendRowChevron, { color: colors.muted }]}>›</Text>
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </Modal>
    </View>
  );
};

function GridCell({
  post,
  size,
  gap,
  index,
  colors,
}: {
  post: FeedPostAggregate;
  size: number;
  gap: number;
  index: number;
  colors: { text: string; muted: string; background: string };
}) {
  const imageUrl = getFirstImageUrl(post);
  const row = Math.floor(index / GRID_COLS);
  const col = index % GRID_COLS;
  const marginLeft = col === 0 ? 0 : gap;
  const marginTop = row === 0 ? 0 : gap;

  return (
    <View style={[styles.gridCell, { width: size, height: size, marginLeft, marginTop, backgroundColor: colors.background }]}>
      {imageUrl ? (
        <Image
          source={{ uri: resolveAssetUrl(imageUrl) }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
      ) : (
        <View style={[styles.gridPlaceholder, { backgroundColor: colors.muted + '20' }]}>
          {post.content?.trim() ? (
            <Text style={[styles.gridPlaceholderText, { color: colors.muted }]} numberOfLines={3}>
              {post.content.trim().slice(0, 80)}
            </Text>
          ) : (
            <Ionicons name="document-text-outline" size={28} color={colors.muted} />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { paddingBottom: 24 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  avatarWrap: { marginRight: 28 },
  avatar: { width: 86, height: 86, borderRadius: 43 },
  avatarPlaceholder: {
    width: 86,
    height: 86,
    borderRadius: 43,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 32, fontWeight: '700' },
  stats: { flex: 1, flexDirection: 'row', justifyContent: 'space-around' },
  statBlock: { alignItems: 'center' },
  statNumber: { fontSize: 18, fontWeight: '700' },
  statLabel: { fontSize: 12 },
  infoBlock: { paddingHorizontal: 16, paddingVertical: 8 },
  name: { fontSize: 14, fontWeight: '600', marginBottom: 2 },
  headline: { fontSize: 13, marginBottom: 2 },
  bio: { fontSize: 13, lineHeight: 18 },
  socialRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 12,
  },
  socialPill: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editBtn: {
    marginHorizontal: 16,
    marginTop: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  editBtnText: { fontSize: 14, fontWeight: '600' },
  tabRow: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 20,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  tabActive: { borderBottomWidth: 1 },
  tabIcon: { fontSize: 22, marginBottom: 2 },
  tabLabel: { fontSize: 12 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 0,
    marginHorizontal: 0,
  },
  gridCell: {
    overflow: 'hidden',
  },
  gridPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  gridPlaceholderText: { fontSize: 10, textAlign: 'center' },
  gridEmpty: {
    width: '100%',
    paddingVertical: 48,
    alignItems: 'center',
  },
  gridEmptyIcon: { marginBottom: 12 },
  gridEmptyText: { fontSize: 14 },
  projectsSection: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  projectsHero: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 18,
  },
  projectsHeroText: { flex: 1, paddingRight: 12 },
  projectsKicker: { fontSize: 11, fontWeight: '800', letterSpacing: 1.2, marginBottom: 4 },
  projectsHeadline: { fontSize: 20, fontWeight: '800', marginBottom: 4 },
  projectsSub: { fontSize: 13, lineHeight: 18 },
  projectsFab: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  projectsList: { gap: 0 },
  projectsEmptyBox: {
    borderWidth: 1,
    borderRadius: 20,
    paddingVertical: 28,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  projectsEmptyCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  projectsEmptyTitle: { fontSize: 18, fontWeight: '700', textAlign: 'center', marginBottom: 8 },
  projectsEmptySubtitle: { fontSize: 14, lineHeight: 21, textAlign: 'center', marginBottom: 20 },
  projectsEmptyCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 14,
    borderWidth: 2,
  },
  projectsEmptyCtaText: { fontSize: 15, fontWeight: '700' },
  projectCardWrap: {
    marginBottom: 14,
    borderRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  projectCard: {
    flexDirection: 'row',
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    minHeight: 88,
  },
  projectStrip: { width: 5 },
  projectCardContent: { flex: 1, paddingVertical: 14, paddingHorizontal: 14, paddingLeft: 12 },
  projectTopRow: { flexDirection: 'row', alignItems: 'flex-start' },
  projectIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  projectTitleBlock: { flex: 1, minWidth: 0 },
  projectTitle: { fontSize: 17, fontWeight: '700', lineHeight: 22, marginBottom: 8 },
  projectStatusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 20,
  },
  projectStatusText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.3, textTransform: 'uppercase' },
  projectDescription: { fontSize: 14, lineHeight: 21, marginTop: 10 },
  projectDescriptionPlaceholder: { fontSize: 13, fontStyle: 'italic', marginTop: 10 },
  projectRepoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  projectRepoLabel: { flex: 1, fontSize: 14, fontWeight: '700' },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  statusPill: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  statusPillInner: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusPillText: { fontSize: 13, fontWeight: '600' },
  logoutWrap: { alignItems: 'center', paddingVertical: 24 },
  logoutText: { fontSize: 13 },
  friendsModalOverlay: { flex: 1 },
  friendsModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  friendsModalTitle: { fontSize: 18, fontWeight: '700' },
  friendsModalClose: { fontSize: 16, fontWeight: '600' },
  friendsListContent: { padding: 16 },
  friendsEmpty: { paddingVertical: 48, alignItems: 'center' },
  friendsEmptyText: { fontSize: 14 },
  friendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  friendRowAvatar: { width: 48, height: 48, borderRadius: 24, marginRight: 14 },
  friendRowAvatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  friendRowInitials: { fontSize: 16, fontWeight: '700' },
  friendRowName: { flex: 1, fontSize: 16, fontWeight: '500' },
  friendRowChevron: { fontSize: 20, marginLeft: 8 },
  avatarPickerRoot: { flex: 1 },
  avatarPickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  avatarPickerSheet: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingTop: 10,
  },
  avatarPickerTitle: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 4,
  },
  avatarPickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  avatarPickerIcon: { marginRight: 14, width: 28 },
  avatarPickerRowText: { fontSize: 16, fontWeight: '500' },
  avatarPickerCancel: { paddingVertical: 14, alignItems: 'center' },
  avatarPickerCancelText: { fontSize: 16, fontWeight: '600' },
  modalKeyboardWrap: { flex: 1 },
  modalOverlay: { flex: 1 },
  modalFooter: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  modalClose: { fontSize: 16, fontWeight: '600' },
  modalBody: { flex: 1 },
  modalBodyContent: { padding: 20, paddingBottom: 28 },
  projectModalBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 16,
    marginBottom: 8,
  },
  projectModalBannerTitle: { flex: 1, fontSize: 14, lineHeight: 20, fontWeight: '600' },
  sectionTitle: { fontSize: 15, fontWeight: '700', marginTop: 20, marginBottom: 4 },
  fieldHint: { fontSize: 12, lineHeight: 16, marginBottom: 8 },
  fieldLabel: { fontSize: 12, marginBottom: 4, marginTop: 12 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
  },
  bioInput: { minHeight: 80, textAlignVertical: 'top' },
  saveBtn: { marginTop: 24, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
});
