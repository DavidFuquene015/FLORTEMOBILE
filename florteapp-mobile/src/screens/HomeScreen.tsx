import React, { useCallback, useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Image,
  Dimensions,
  InteractionManager,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import {
  fetchFeed,
  createPost,
  reactToPost,
  toggleSavePost,
  sharePost,
  reportPost,
  deletePost,
  updatePost,
  fetchComments,
  addComment,
  updateComment,
  deleteComment,
} from '../api/feed';
import type { FeedPostAggregate, FeedComment } from '../types/feed';
import { timeAgo } from '../utils/timeAgo';
import { API_BASE_URL } from '../config/api';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { FEED_ACTION_ICON_SIZE, INSTAGRAM_LIKE_RED } from '../constants/socialUi';
import { FeedPostImage } from '../components/ui/FeedPostImage';
import { EmptyState } from '../components/ui/EmptyState';

const resolveImageUrl = (url: string): string => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const base = API_BASE_URL.replace(/\/api\/?$/, '');
  return base + (url.startsWith('/') ? url : `/${url}`);
};

const HEADER_HEIGHT = 60;
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const LIST_PADDING = 12;
const POST_IMAGE_SIZE = SCREEN_WIDTH;
const isImageUrl = (url: string, mime?: string | null): boolean => {
  if (!url) return false;
  const u = url.toLowerCase();
  const m = (mime ?? '').toLowerCase();
  if (m.startsWith('image/')) return true;
  return /\.(jpe?g|png|gif|webp|bmp)(\?|$)/i.test(u) || u.includes('cloudinary') || u.includes('img');
};

const REPORT_REASONS = [
  'Contenido inapropiado',
  'Información falsa',
  'Discurso dañino o spam',
  'Violación de derechos',
  'Otro',
];

function FeedPostCard({
  item,
  onComment,
  onReaction,
  onSave,
  onMore,
  onAuthorPress,
}: {
  item: FeedPostAggregate;
  onComment: (post: FeedPostAggregate) => void;
  onReaction: (postId: string, type: string) => void;
  onSave: (postId: string) => void;
  onMore: (post: FeedPostAggregate) => void;
  onAuthorPress?: (authorId: string) => void;
}) {
  const { colors } = useTheme();
  const authorName = item.author?.fullName ?? 'Usuario';
  const authorId = item.authorId ?? item.author?.id;
  const avatarUrl = item.author?.avatarUrl ? resolveImageUrl(item.author.avatarUrl) : null;
  const initials = authorName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  // Una sola lista de imágenes sin duplicados: la web envía la misma imagen en mediaUrl y en attachments.
  const imageUrls: string[] = [];
  const seen = new Set<string>();
  const normalizeForDedup = (url: string): string => {
    const resolved = resolveImageUrl(url);
    let n = resolved.replace(/^https?:\/\//i, '').split('?')[0].toLowerCase();
    if (n.endsWith('/')) n = n.slice(0, -1);
    try {
      n = decodeURIComponent(n);
    } catch {
      // dejar n como está si falla decode
    }
    return n;
  };
  const add = (url: string, mime?: string | null) => {
    if (!url) return;
    const resolved = resolveImageUrl(url);
    if (!isImageUrl(resolved, mime)) return;
    const norm = normalizeForDedup(url);
    if (seen.has(norm)) return;
    seen.add(norm);
    imageUrls.push(resolved);
  };
  if (item.mediaUrl) add(item.mediaUrl);
  item.attachments?.forEach((a) => a.url && add(a.url, a.mimeType));

  const authorBlock = (
    <>
      {avatarUrl ? (
        <Image
          source={{ uri: avatarUrl }}
          style={[styles.avatarImage, { borderColor: colors.border }]}
        />
      ) : (
        <View style={[styles.avatarFallback, { backgroundColor: colors.accentSoft }]}>
          <Text style={[styles.avatarText, { color: colors.accent }]}>{initials}</Text>
        </View>
      )}
      {/* Solo nombre en cabecera (estilo Instagram); fecha va una sola vez abajo */}
      <View style={styles.postMeta}>
        <Text style={[styles.authorName, { color: colors.text }]} numberOfLines={1}>
          {authorName}
        </Text>
      </View>
    </>
  );

  const mainImage = imageUrls[0] ?? null;
  const extraImagesCount = Math.max(0, imageUrls.length - 1);
  const lastTap = useRef<number | null>(null);

  const handleImageTap = () => {
    const now = Date.now();
    if (lastTap.current && now - lastTap.current < 300) {
      onReaction(item.id, 'like');
    }
    lastTap.current = now;
  };

  const totalLikesLabel =
    item.reactionCount > 0 ? `${item.reactionCount} Me gusta` : undefined;
  const totalCommentsLabel =
    item.commentCount > 0 ? `Ver los ${item.commentCount} comentarios` : undefined;

  const captionPreview = item.content?.trim() ?? '';
  const isTextOnly = !mainImage && !!captionPreview;

  return (
    <View style={[styles.postCard, { borderBottomColor: colors.border, backgroundColor: colors.background }]}>
      <View style={styles.postHeaderPadded}>
        <View style={styles.postHeader}>
          {onAuthorPress && authorId ? (
            <TouchableOpacity style={styles.authorTouchable} onPress={() => onAuthorPress(authorId)} activeOpacity={0.7}>
              {authorBlock}
            </TouchableOpacity>
          ) : (
            authorBlock
          )}
          <TouchableOpacity
            onPress={() => onMore(item)}
            style={styles.moreButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityLabel="Más opciones de la publicación"
            accessibilityRole="button"
          >
            <Ionicons name="ellipsis-horizontal" size={26} color={colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Solo texto: bloque legible entre cabecera y acciones (sin repetir nombre abajo como segunda “cabecera”) */}
      {isTextOnly ? (
        <View style={styles.postHeaderPadded}>
          <Text style={[styles.textOnlyBody, { color: colors.text }]}>{captionPreview}</Text>
        </View>
      ) : null}

      {mainImage ? (
        <View style={styles.postImageBleed}>
          <TouchableOpacity activeOpacity={0.9} onPress={handleImageTap} accessibilityLabel="Foto de la publicación. Doble toque rápido para me gusta">
            <FeedPostImage uri={mainImage} style={styles.postImage} resizeMode="cover" />
            {extraImagesCount > 0 ? (
              <View style={styles.multiImageBadge}>
                <Text style={styles.multiImageBadgeText}>+{extraImagesCount}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        </View>
      ) : null}

      <View style={styles.postHeaderPadded}>
        <View style={styles.actionsRow}>
          <View style={styles.actionsLeft}>
            <TouchableOpacity
              onPress={() => onReaction(item.id, 'like')}
              style={styles.actionButton}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
              accessibilityLabel={item.viewerReaction === 'like' ? 'Quitar me gusta' : 'Me gusta'}
              accessibilityRole="button"
              accessibilityState={{ selected: item.viewerReaction === 'like' }}
            >
              <View style={styles.actionIconHit}>
                <Ionicons
                  name={item.viewerReaction === 'like' ? 'heart' : 'heart-outline'}
                  size={FEED_ACTION_ICON_SIZE}
                  color={item.viewerReaction === 'like' ? INSTAGRAM_LIKE_RED : colors.text}
                />
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onComment(item)}
              style={styles.actionButton}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
              accessibilityLabel="Comentar"
              accessibilityRole="button"
            >
              <View style={styles.actionIconHit}>
                <Ionicons name="chatbubble-outline" size={FEED_ACTION_ICON_SIZE - 2} color={colors.text} />
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onMore(item)}
              style={styles.actionButton}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
              accessibilityLabel="Compartir u otras acciones"
              accessibilityRole="button"
            >
              <View style={styles.actionIconHit}>
                <Ionicons name="paper-plane-outline" size={FEED_ACTION_ICON_SIZE - 2} color={colors.text} />
              </View>
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            onPress={() => onSave(item.id)}
            style={styles.actionButtonLast}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 4 }}
            accessibilityLabel={item.isSaved ? 'Quitar de guardados' : 'Guardar publicación'}
            accessibilityRole="button"
            accessibilityState={{ selected: !!item.isSaved }}
          >
            <View style={styles.actionIconHit}>
              <Ionicons
                name={item.isSaved ? 'bookmark' : 'bookmark-outline'}
                size={FEED_ACTION_ICON_SIZE}
                color={colors.text}
              />
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.postBody}>
          {totalLikesLabel ? (
            <TouchableOpacity activeOpacity={0.7} onPress={() => onReaction(item.id, 'like')}>
              <Text style={[styles.likesText, { color: colors.text }]} numberOfLines={1}>
                {totalLikesLabel}
              </Text>
            </TouchableOpacity>
          ) : null}

          {/* Con imagen: pie clásico Instagram = usuario en negrita + texto */}
          {!isTextOnly && captionPreview ? (
            <Text style={[styles.captionText, { color: colors.text }]} numberOfLines={5}>
              <Text style={[styles.captionAuthor, { color: colors.text }]}>{authorName} </Text>
              <Text style={[styles.captionPlain, { color: colors.text }]}>{captionPreview}</Text>
            </Text>
          ) : null}

          {totalCommentsLabel ? (
            <TouchableOpacity onPress={() => onComment(item)} hitSlop={{ top: 4, bottom: 4 }}>
              <Text style={[styles.viewCommentsText, { color: colors.muted }]}>{totalCommentsLabel}</Text>
            </TouchableOpacity>
          ) : null}

          <Text style={[styles.timeText, { color: colors.muted }]}>{timeAgo(item.createdAt)}</Text>
        </View>
      </View>
    </View>
  );
}

export const HomeScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const navigation = useNavigation<any>();
  const handleAuthorPress = useCallback(
    (authorId: string) => {
      if (authorId === user?.id) return;
      navigation.getParent()?.navigate('UserProfile', { userId: authorId });
    },
    [user?.id, navigation],
  );

  const [composerText, setComposerText] = useState('');
  const [composerImages, setComposerImages] = useState<string[]>([]);
  const [commentsPost, setCommentsPost] = useState<FeedPostAggregate | null>(null);
  const [newCommentText, setNewCommentText] = useState('');
  const [morePost, setMorePost] = useState<FeedPostAggregate | null>(null);
  const [reportPostId, setReportPostId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState('');
  const [sharePostId, setSharePostId] = useState<string | null>(null);
  const [shareMessage, setShareMessage] = useState('');
  const [editPost, setEditPost] = useState<FeedPostAggregate | null>(null);
  const [editPostContent, setEditPostContent] = useState('');
  const [publishToast, setPublishToast] = useState<string | null>(null);
  const publishToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showPublishToast = useCallback((message: string) => {
    if (publishToastTimerRef.current) clearTimeout(publishToastTimerRef.current);
    setPublishToast(message);
    publishToastTimerRef.current = setTimeout(() => {
      setPublishToast(null);
      publishToastTimerRef.current = null;
    }, 2600);
  }, []);

  useEffect(
    () => () => {
      if (publishToastTimerRef.current) clearTimeout(publishToastTimerRef.current);
    },
    [],
  );

  const {
    data: posts = [],
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['feed'],
    queryFn: () => fetchFeed({ limit: 25 }),
  });

  const createPostMutation = useMutation({
    mutationFn: (payload: { content: string; mediaUrl?: string | null; attachments?: Array<{ url: string; mimeType?: string | null }> }) =>
      createPost({
        content: payload.content.trim() || 'Publicación',
        mediaUrl: payload.mediaUrl ?? null,
        attachments: payload.attachments,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      setComposerText('');
      setComposerImages([]);
      showPublishToast('Publicación publicada');
    },
  });

  const pickImage = useCallback(async (useCamera: boolean) => {
    try {
      const { status } = useCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permiso necesario',
          'Se necesita acceso a ' + (useCamera ? 'la cámara' : 'la galería') + ' para subir fotos. Actívalo en Ajustes del dispositivo.',
        );
        return;
      }
      // Expo SDK 54 / módulo nativo: espera el id en minúsculas ('images'), no el enum 'Images'.
      const opts: ImagePicker.ImagePickerOptions = {
        mediaTypes: 'images' as unknown as ImagePicker.MediaTypeOptions,
        quality: 0.8,
        base64: true,
        allowsEditing: false,
        preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      };
      const result = useCamera
        ? await ImagePicker.launchCameraAsync(opts)
        : await ImagePicker.launchImageLibraryAsync(opts);
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      // Forzar JPEG para compatibilidad web (HEIC no se ve en navegadores).
      let mime = asset.mimeType ?? 'image/jpeg';
      if (mime === 'image/heic' || mime === 'image/heif') mime = 'image/jpeg';
      const b64 = asset.base64;
      if (b64) {
        const dataUrl = `data:${mime};base64,${b64}`;
        setComposerImages((prev) => (prev.length >= 6 ? prev : [...prev, dataUrl]));
      } else {
        Alert.alert('Error', 'No se pudo obtener la imagen. Prueba con otra foto.');
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      Alert.alert('Error al abrir imagen', msg || 'No se pudo abrir la cámara o la galería.');
    }
  }, []);

  const showImageSourcePicker = useCallback(() => {
    Alert.alert('Añadir imagen', 'Elige el origen de la foto', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Cámara',
        onPress: () => {
          InteractionManager.runAfterInteractions(() => {
            pickImage(true);
          });
        },
      },
      {
        text: 'Galería',
        onPress: () => {
          InteractionManager.runAfterInteractions(() => {
            pickImage(false);
          });
        },
      },
    ]);
  }, [pickImage]);

  const reactMutation = useMutation({
    mutationFn: ({ postId, type }: { postId: string; type: string }) =>
      reactToPost(postId, type as 'like'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['feed'] }),
  });

  const saveMutation = useMutation({
    mutationFn: toggleSavePost,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['feed'] }),
  });

  const shareMutation = useMutation({
    mutationFn: ({ postId, message }: { postId: string; message?: string }) =>
      sharePost(postId, message),
    onSuccess: (_, { postId }) => {
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      setSharePostId(null);
      setShareMessage('');
    },
  });

  const reportMutation = useMutation({
    mutationFn: ({ postId, reason, details }: { postId: string; reason: string; details: string }) =>
      reportPost(postId, reason, details),
    onSuccess: () => {
      setReportPostId(null);
      setReportDetails('');
      setReportReason(REPORT_REASONS[0]);
    },
  });

  const deletePostMutation = useMutation({
    mutationFn: deletePost,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      setMorePost(null);
    },
  });

  const updatePostMutation = useMutation({
    mutationFn: ({ postId, content }: { postId: string; content: string }) =>
      updatePost(postId, { content }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      setEditPost(null);
      setEditPostContent('');
    },
  });

  const handlePublish = () => {
    const text = composerText.trim();
    if (!text && composerImages.length === 0) return;
    createPostMutation.mutate({
      content: text || 'Adjunto multimedia',
      mediaUrl: composerImages[0] ?? undefined,
      attachments: composerImages.length > 1 ? composerImages.slice(1).map((url) => ({ url })) : undefined,
    });
  };

  const handleMoreAction = (post: FeedPostAggregate) => {
    setMorePost(post);
    Alert.alert(
      'Opciones',
      undefined,
      [
        { text: 'Cancelar', style: 'cancel', onPress: () => setMorePost(null) },
        {
          text: 'Compartir',
          onPress: () => {
            setMorePost(null);
            setSharePostId(post.id);
            setShareMessage('');
          },
        },
        {
          text: 'Reportar',
          onPress: () => {
            setMorePost(null);
            setReportPostId(post.id);
          },
        },
        ...(post.authorId === user?.id
          ? [
              {
                text: 'Editar',
                onPress: () => {
                  setMorePost(null);
                  setEditPost(post);
                  setEditPostContent(post.content);
                },
              },
              {
                text: 'Eliminar',
                style: 'destructive' as const,
                onPress: () => {
                  Alert.alert(
                    'Eliminar publicación',
                    '¿Estás seguro?',
                    [
                      { text: 'Cancelar', style: 'cancel' },
                      {
                        text: 'Eliminar',
                        style: 'destructive',
                        onPress: () => deletePostMutation.mutate(post.id),
                      },
                    ],
                  );
                  setMorePost(null);
                },
              },
            ]
          : []),
      ],
    );
  };

  const paddingTop = insets.top + HEADER_HEIGHT;
  const paddingBottom = insets.bottom + 90;

  const renderItem = useCallback(
    ({ item }: { item: FeedPostAggregate }) => (
      <FeedPostCard
        item={item}
        onComment={setCommentsPost}
        onReaction={(postId, type) => reactMutation.mutate({ postId, type })}
        onSave={(postId) => saveMutation.mutate(postId)}
        onMore={handleMoreAction}
        onAuthorPress={handleAuthorPress}
      />
    ),
    [user?.id, reactMutation, saveMutation, handleAuthorPress, handleMoreAction],
  );

  const keyExtractor = useCallback((item: FeedPostAggregate) => item.id, []);

  const ListFooter = useCallback(
    () => (
      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: colors.muted }]}>
          {posts.length > 0 ? 'Fin del feed' : ''}
        </Text>
      </View>
    ),
    [colors.muted, posts.length],
  );

  if (isLoading && posts.length === 0) {
    return (
      <View style={[styles.root, styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={[styles.message, { color: colors.muted }]}>Cargando feed…</Text>
      </View>
    );
  }

  if (isError) {
    const message = error instanceof Error ? error.message : 'No se pudo cargar el feed';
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
      <View style={[styles.fixedTop, { paddingTop: insets.top + HEADER_HEIGHT, borderBottomColor: colors.border }]}>
        <View style={styles.composerBar}>
          <TextInput
            style={[styles.composerInput, { color: colors.text }]}
            placeholder="¿Qué quieres compartir?"
            placeholderTextColor={colors.muted}
            value={composerText}
            onChangeText={setComposerText}
            multiline
            maxLength={2000}
            blurOnSubmit={false}
          />
          <TouchableOpacity
            onPress={showImageSourcePicker}
            style={styles.composerPhotoBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="images-outline" size={26} color={colors.accent} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handlePublish}
            disabled={(!composerText.trim() && composerImages.length === 0) || createPostMutation.isPending}
            style={[
              styles.composerPublishBtn,
              { backgroundColor: colors.accent },
              ((!composerText.trim() && composerImages.length === 0) || createPostMutation.isPending) &&
                styles.publishButtonDisabled,
            ]}
          >
            <Text style={styles.publishButtonText}>
              {createPostMutation.isPending ? '…' : 'Publicar'}
            </Text>
          </TouchableOpacity>
        </View>
        {composerImages.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.composerThumbs}>
            {composerImages.map((uri, idx) => (
              <View key={idx} style={styles.composerThumbWrap}>
                <Image source={{ uri }} style={styles.composerThumb} resizeMode="cover" />
                <TouchableOpacity
                  style={styles.composerThumbRemove}
                  onPress={() => setComposerImages((p) => p.filter((_, i) => i !== idx))}
                >
                  <Text style={styles.composerThumbRemoveText}>×</Text>
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        )}
      </View>
      <FlatList
        data={posts}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListFooterComponent={ListFooter}
        contentContainerStyle={[styles.listContent, { paddingBottom }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.accent} />
        }
        ListEmptyComponent={
          <EmptyState
            icon="images-outline"
            title="Sin publicaciones"
            description="Comparte un mensaje o una foto desde la barra superior para empezar."
            compact
          />
        }
        keyboardShouldPersistTaps="handled"
      />

      {publishToast ? (
        <View
          style={[
            styles.publishToast,
            {
              backgroundColor: colors.accent,
              bottom: insets.bottom + 88,
            },
          ]}
          accessibilityLiveRegion="polite"
          accessibilityRole="alert"
        >
          <Text style={styles.publishToastText}>{publishToast}</Text>
        </View>
      ) : null}

      {/* Modal Comentarios */}
      <CommentsModal
        post={commentsPost}
        onClose={() => setCommentsPost(null)}
        colors={colors}
        currentUserId={user?.id ?? ''}
        onCommentsChange={() => queryClient.invalidateQueries({ queryKey: ['feed'] })}
        insets={insets}
      />

      {/* Modal Reportar */}
      <Modal visible={!!reportPostId} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: colors.background }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Reportar publicación</Text>
            <ScrollView style={styles.reportReasons}>
              {REPORT_REASONS.map((r) => (
                <TouchableOpacity
                  key={r}
                  onPress={() => setReportReason(r)}
                  style={[styles.reportOption, reportReason === r && { backgroundColor: colors.accentSoft }]}
                >
                  <Text style={[styles.reportOptionText, { color: colors.text }]}>{r}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TextInput
              style={[styles.reportDetails, { color: colors.text, borderColor: colors.muted }]}
              placeholder="Detalles (opcional)"
              placeholderTextColor={colors.muted}
              value={reportDetails}
              onChangeText={setReportDetails}
              multiline
            />
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => setReportPostId(null)} style={styles.modalButton}>
                <Text style={{ color: colors.muted }}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  if (reportPostId) {
                    reportMutation.mutate({ postId: reportPostId, reason: reportReason, details: reportDetails });
                  }
                  setReportPostId(null);
                }}
                style={[styles.modalButton, { backgroundColor: colors.accentSoft }]}
              >
                <Text style={{ color: colors.accent, fontWeight: '600' }}>Enviar reporte</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Compartir */}
      <Modal visible={!!sharePostId} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: colors.background }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Compartir</Text>
            <TextInput
              style={[styles.shareInput, { color: colors.text, borderColor: colors.muted }]}
              placeholder="Añade un mensaje (opcional)"
              placeholderTextColor={colors.muted}
              value={shareMessage}
              onChangeText={setShareMessage}
              multiline
            />
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => setSharePostId(null)} style={styles.modalButton}>
                <Text style={{ color: colors.muted }}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  if (sharePostId) {
                    shareMutation.mutate({ postId: sharePostId, message: shareMessage.trim() || undefined });
                  }
                }}
                style={[styles.modalButton, { backgroundColor: colors.accent }]}
              >
                <Text style={styles.publishButtonText}>Compartir</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Editar post */}
      <Modal visible={!!editPost} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: colors.background }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Editar publicación</Text>
            <TextInput
              style={[styles.editPostInput, { color: colors.text, borderColor: colors.muted }]}
              value={editPostContent}
              onChangeText={setEditPostContent}
              multiline
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => {
                  setEditPost(null);
                  setEditPostContent('');
                }}
                style={styles.modalButton}
              >
                <Text style={{ color: colors.muted }}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  if (editPost && editPostContent.trim()) {
                    updatePostMutation.mutate({ postId: editPost.id, content: editPostContent.trim() });
                  }
                }}
                disabled={!editPostContent.trim()}
                style={[styles.modalButton, { backgroundColor: colors.accent }]}
              >
                <Text style={styles.publishButtonText}>Guardar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

function CommentsModal({
  post,
  onClose,
  colors,
  currentUserId,
  onCommentsChange,
  insets,
}: {
  post: FeedPostAggregate | null;
  onClose: () => void;
  colors: { text: string; muted: string; accent: string; accentSoft: string; background: string; border: string };
  currentUserId: string;
  onCommentsChange: () => void;
  insets: { top: number; bottom: number };
}) {
  const [commentText, setCommentText] = useState('');
  const queryClient = useQueryClient();

  const { data: comments = [], isLoading, refetch } = useQuery({
    queryKey: ['feed', post?.id, 'comments'],
    queryFn: () => (post ? fetchComments(post.id) : Promise.resolve([])),
    enabled: !!post?.id,
  });

  const addCommentMutation = useMutation({
    mutationFn: (content: string) => addComment(post!.id, content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feed', post?.id, 'comments'] });
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      setCommentText('');
      onCommentsChange();
    },
  });

  const deleteCommentMutation = useMutation({
    mutationFn: (commentId: string) => deleteComment(post!.id, commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feed', post?.id, 'comments'] });
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      onCommentsChange();
    },
  });

  if (!post) return null;

  const handleSubmit = () => {
    const t = commentText.trim();
    if (!t) return;
    addCommentMutation.mutate(t);
  };

  const bg = colors.background;
  return (
    <Modal visible={!!post} transparent animationType="slide">
      <View style={[styles.commentsOverlay, { backgroundColor: bg }]}>
        <TouchableOpacity style={[StyleSheet.absoluteFill, { backgroundColor: bg }]} activeOpacity={1} onPress={onClose} />
        <KeyboardAvoidingView
          style={[styles.commentsSheetWrap, { paddingBottom: insets.bottom, backgroundColor: bg }]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={0}
        >
          <View style={[styles.commentsSheet, { backgroundColor: bg }]}>
            <View style={[styles.commentsHeader, { backgroundColor: bg, borderBottomColor: colors.border, paddingTop: insets.top + 12 }]}>
              <Text style={[styles.commentsTitle, { color: colors.text }]}>Comentarios</Text>
              <TouchableOpacity onPress={onClose} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }} style={styles.commentsCloseBtn}>
                <Text style={[styles.closeButton, { color: colors.accent }]}>Cerrar</Text>
              </TouchableOpacity>
            </View>
            {isLoading ? (
              <View style={[styles.commentsLoading, { backgroundColor: bg }]}>
                <ActivityIndicator color={colors.accent} />
              </View>
            ) : (
              <ScrollView
                style={[styles.commentsList, { backgroundColor: bg }]}
                contentContainerStyle={[styles.commentsListContent, { backgroundColor: bg }]}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={true}
              >
                {comments.length === 0 ? (
                  <Text style={[styles.noComments, { color: colors.muted }]}>Sin comentarios. ¡Sé el primero!</Text>
                ) : (
                  comments.map((c: FeedComment) => {
                    const cName = c.author?.fullName ?? 'Usuario';
                    const cAvatar = c.author?.avatarUrl ? resolveImageUrl(c.author.avatarUrl) : null;
                    const cInitials = cName
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase();
                    return (
                      <View key={c.id} style={styles.commentRowOuter}>
                        {cAvatar ? (
                          <Image source={{ uri: cAvatar }} style={[styles.commentAvatarImg, { borderColor: colors.border }]} />
                        ) : (
                          <View style={[styles.commentAvatarFallback, { backgroundColor: colors.accentSoft }]}>
                            <Text style={[styles.commentAvatarInitials, { color: colors.accent }]}>{cInitials}</Text>
                          </View>
                        )}
                        <View style={styles.commentMain}>
                          <View style={[styles.commentBubble, { backgroundColor: colors.accentSoft }]}>
                            <Text style={styles.commentBubbleText}>
                              <Text style={[styles.commentAuthorInline, { color: colors.text }]}>{cName} </Text>
                              <Text style={[styles.commentTextInline, { color: colors.text }]}>{c.content}</Text>
                            </Text>
                          </View>
                          <View style={styles.commentMetaRow}>
                            <Text style={[styles.commentTimeSmall, { color: colors.muted }]}>{timeAgo(c.createdAt)}</Text>
                            {c.userId === currentUserId ? (
                              <TouchableOpacity
                                onPress={() => {
                                  Alert.alert('Eliminar comentario', '¿Eliminar este comentario?', [
                                    { text: 'Cancelar', style: 'cancel' },
                                    {
                                      text: 'Eliminar',
                                      style: 'destructive',
                                      onPress: () => deleteCommentMutation.mutate(c.id),
                                    },
                                  ]);
                                }}
                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                              >
                                <Text style={[styles.commentDeleteSmall, { color: colors.muted }]}>Eliminar</Text>
                              </TouchableOpacity>
                            ) : null}
                          </View>
                        </View>
                      </View>
                    );
                  })
                )}
              </ScrollView>
            )}
            <View style={[styles.commentComposer, { backgroundColor: bg, borderTopColor: colors.border }]}>
              <TextInput
                style={[styles.commentInput, { color: colors.text, borderColor: colors.border }]}
                placeholder="Escribe un comentario…"
                placeholderTextColor={colors.muted}
                value={commentText}
                onChangeText={setCommentText}
                multiline
                maxLength={800}
              />
              <TouchableOpacity
                onPress={handleSubmit}
                disabled={!commentText.trim() || addCommentMutation.isPending}
                style={[styles.commentSubmit, { backgroundColor: colors.accent }]}
              >
                <Text style={styles.publishButtonText}>
                  {addCommentMutation.isPending ? '…' : 'Enviar'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  centered: { justifyContent: 'center', alignItems: 'center' },
  fixedTop: { paddingHorizontal: LIST_PADDING, paddingBottom: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  listContent: { paddingHorizontal: 0 },
  composerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    gap: 8,
  },
  composerInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 10,
    paddingHorizontal: 0,
    maxHeight: 100,
  },
  composerPhotoBtn: { padding: 6, justifyContent: 'center', alignItems: 'center' },
  composerPublishBtn: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8, justifyContent: 'center' },
  publishButtonDisabled: { opacity: 0.5 },
  publishButtonText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  composerThumbs: { flexDirection: 'row', marginTop: 8 },
  composerThumbWrap: { position: 'relative', marginRight: 8 },
  composerThumb: { width: 56, height: 56, borderRadius: 8, backgroundColor: '#eee' },
  composerThumbRemove: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  composerThumbRemoveText: { color: '#fff', fontSize: 14, lineHeight: 16 },
  postCard: {
    paddingTop: 10,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  postHeaderPadded: {
    paddingHorizontal: LIST_PADDING,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  authorTouchable: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
  },
  avatarImage: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginRight: 10,
    borderWidth: StyleSheet.hairlineWidth,
    backgroundColor: '#eee',
  },
  avatarFallback: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 13, fontWeight: '700' },
  postMeta: { flex: 1, minWidth: 0, justifyContent: 'center' },
  authorName: { fontSize: 14, fontWeight: '700' },
  moreButton: { paddingLeft: 8, paddingVertical: 4 },
  postContent: { fontSize: 14, lineHeight: 20, marginBottom: 8 },
  postImages: { marginTop: 0, marginBottom: 0, marginHorizontal: -LIST_PADDING },
  postImageBleed: {
    marginTop: 4,
    marginBottom: 2,
    width: SCREEN_WIDTH,
    alignSelf: 'center',
    backgroundColor: '#0a0a0a',
  },
  postImage: { width: SCREEN_WIDTH, height: SCREEN_WIDTH, backgroundColor: '#1a1a1a' },
  multiImageBadge: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  multiImageBadgeText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  textOnlyBody: {
    fontSize: 15,
    lineHeight: 22,
    marginTop: 2,
    marginBottom: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    paddingBottom: 4,
  },
  actionsLeft: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  actionButton: {
    paddingVertical: 2,
    paddingHorizontal: 0,
    marginRight: 10,
  },
  actionButtonLast: { paddingVertical: 2, paddingHorizontal: 0 },
  actionIconHit: {
    minWidth: 40,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  postBody: { paddingTop: 2, gap: 4 },
  likesText: { fontSize: 14, fontWeight: '700', marginTop: 2 },
  captionText: { fontSize: 14, lineHeight: 20, marginTop: 2 },
  captionAuthor: { fontWeight: '700' },
  captionPlain: { fontWeight: '400' },
  viewCommentsText: { fontSize: 13, marginTop: 2 },
  timeText: { fontSize: 11, marginTop: 6, letterSpacing: 0.2 },
  footer: { paddingVertical: 24, alignItems: 'center' },
  footerText: { fontSize: 12 },
  message: { marginTop: 12, fontSize: 14 },
  errorText: { fontSize: 15, textAlign: 'center', marginBottom: 12 },
  retryButton: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12 },
  retryText: { fontSize: 14, fontWeight: '600' },
  publishToast: {
    position: 'absolute',
    left: 16,
    right: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  publishToastText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 24,
  },
  modalBox: {
    borderRadius: 20,
    padding: 20,
    maxHeight: '80%',
  },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 16 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 16 },
  modalButton: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12 },
  reportReasons: { maxHeight: 200, marginBottom: 12 },
  reportOption: { padding: 12, borderRadius: 10, marginBottom: 4 },
  reportOptionText: { fontSize: 14 },
  reportDetails: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    minHeight: 60,
    fontSize: 14,
  },
  shareInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    minHeight: 60,
    fontSize: 14,
    marginBottom: 8,
  },
  editPostInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    minHeight: 100,
    fontSize: 15,
  },
  commentsOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    /* Fondo sólido del tema: no se ve la app detrás al leer comentarios */
  },
  commentsSheetWrap: { maxHeight: '88%', width: '100%' },
  commentsSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
    maxHeight: '100%',
  },
  commentsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 14,
    paddingTop: 14,
    borderBottomWidth: 1,
  },
  commentsCloseBtn: { padding: 4 },
  commentsTitle: { fontSize: 18, fontWeight: '700' },
  closeButton: { fontSize: 16, fontWeight: '600' },
  commentsLoading: { padding: 40, alignItems: 'center' },
  commentsList: { flexGrow: 1, maxHeight: 320 },
  commentsListContent: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24, flexGrow: 1 },
  commentRowOuter: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    paddingRight: 4,
  },
  commentAvatarImg: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 10,
    borderWidth: StyleSheet.hairlineWidth,
    backgroundColor: '#eee',
  },
  commentAvatarFallback: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentAvatarInitials: { fontSize: 12, fontWeight: '700' },
  commentMain: { flex: 1, minWidth: 0 },
  commentBubble: {
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
    maxWidth: '100%',
  },
  commentBubbleText: { fontSize: 14, lineHeight: 20 },
  commentAuthorInline: { fontWeight: '700' },
  commentTextInline: { fontWeight: '400' },
  commentMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    marginLeft: 4,
    gap: 12,
  },
  commentTimeSmall: { fontSize: 11 },
  commentDeleteSmall: { fontSize: 11, fontWeight: '600' },
  noComments: { textAlign: 'center', paddingVertical: 28 },
  commentComposer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 16,
    gap: 10,
    borderTopWidth: 1,
  },
  commentInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 12,
    maxHeight: 100,
    fontSize: 15,
  },
  commentSubmit: { paddingVertical: 12, paddingHorizontal: 18, borderRadius: 22 },
});
