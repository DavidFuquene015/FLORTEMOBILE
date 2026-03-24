import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
  useWindowDimensions,
  Pressable,
  Alert,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { Video, ResizeMode } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import {
  listChannelMessages,
  createChannelMessage,
  uploadChannelAttachment,
} from '../api/channels';
import type { ChannelMessage } from '../types/channel';
import { resolveAssetUrl } from '../utils/resolveUrl';
import { navigateToUserProfile } from '../utils/navigateToUserProfile';
import { getApiErrorMessage } from '../utils/apiErrorMessage';

type RouteParams = {
  communityId: string;
  communityName?: string;
  channelId: string;
  channelName?: string;
};

function isLikelyVideoUrl(url: string): boolean {
  const u = url.toLowerCase();
  return (
    /\/video\/upload\//i.test(u) ||
    /\.(mp4|webm|mov|m4v|mkv)(\?|#|$)/i.test(u)
  );
}

function isLikelyImageUrl(url: string): boolean {
  const u = url.toLowerCase();
  return (
    /\/image\/upload\//i.test(u) ||
    /\.(jpg|jpeg|png|gif|webp|heic|bmp)(\?|#|$)/i.test(u)
  );
}

function MessageBubble({
  item,
  maxMediaWidth,
  onAvatarPress,
}: {
  item: ChannelMessage;
  maxMediaWidth: number;
  onAvatarPress: (userId: string) => void;
}) {
  const { colors, mode } = useTheme();
  const d = useDiscordSurface(mode);
  const name = item.sender
    ? `${item.sender.firstName ?? ''} ${item.sender.lastName ?? ''}`.trim() || 'Usuario'
    : 'Usuario';
  const time = new Date(item.createdAt).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
  const avatarUri = resolveAssetUrl(item.sender?.avatarUrl);
  const attach = item.attachmentUrl ? resolveAssetUrl(item.attachmentUrl) : '';
  const showVideo = attach && isLikelyVideoUrl(attach);
  const showImage = attach && !showVideo && isLikelyImageUrl(attach);
  const showLinkAttachment = attach && !showVideo && !showImage;

  return (
    <View style={[styles.msgRow, { borderTopColor: d.divider }]}>
      <Pressable
        onPress={() => item.senderId && onAvatarPress(item.senderId)}
        style={styles.msgAvatarHit}
        disabled={!item.senderId}
      >
        {avatarUri ? (
          <Image source={{ uri: avatarUri }} style={styles.msgAvatar} />
        ) : (
          <View style={[styles.msgAvatarPh, { backgroundColor: d.avatarPh }]}>
            <Ionicons name="person" size={18} color={d.textMuted} />
          </View>
        )}
      </Pressable>
      <View style={styles.msgBody}>
        <View style={styles.msgMeta}>
          <Text style={[styles.msgAuthor, { color: d.text }]}>{name}</Text>
          <Text style={[styles.msgTime, { color: d.textMuted }]}>{time}</Text>
        </View>
        {item.content ? (
          <Text style={[styles.msgText, { color: colors.text }]}>{item.content}</Text>
        ) : null}
        {showImage ? (
          <Image
            source={{ uri: attach }}
            style={[styles.msgImage, { maxWidth: maxMediaWidth }]}
            resizeMode="cover"
          />
        ) : null}
        {showVideo ? (
          <Video
            source={{ uri: attach }}
            style={[styles.msgVideo, { width: maxMediaWidth }]}
            useNativeControls
            resizeMode={ResizeMode.CONTAIN}
            isLooping={false}
          />
        ) : null}
        {showLinkAttachment ? (
          <Text style={[styles.msgLink, { color: colors.accent }]} numberOfLines={2}>
            {attach}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function useDiscordSurface(mode: 'light' | 'dark') {
  return useMemo(
    () =>
      mode === 'dark'
        ? {
            bg: '#313338',
            header: '#2b2d31',
            composer: '#383a40',
            divider: '#3f4147',
            inputText: '#dbdee1',
            placeholder: '#949ba4',
            text: '#f2f3f5',
            textMuted: '#949ba4',
            avatarPh: '#3f4147',
            icon: '#b5bac1',
          }
        : {
            bg: '#ffffff',
            header: '#f2f3f5',
            composer: '#ebecef',
            divider: '#e3e5e8',
            inputText: '#2e3338',
            placeholder: '#5c6370',
            text: '#1a1a1a',
            textMuted: '#5c6370',
            avatarPh: '#e3e5e8',
            icon: '#4e5058',
          },
    [mode]
  );
}

export const ChannelChatScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { colors, mode } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();
  const route = useRoute<RouteProp<{ params: RouteParams }, 'params'>>();
  const { channelId, channelName, communityId, communityName } = route.params ?? {};
  const [content, setContent] = useState('');
  const [attachmentBusy, setAttachmentBusy] = useState(false);
  const listRef = useRef<FlatList<ChannelMessage>>(null);
  const d = useDiscordSurface(mode);

  const maxMediaWidth = Math.min(280, width - 88);

  const orderedMessages = useCallback((raw: ChannelMessage[]) => [...raw].reverse(), []);

  const { data: messagesRaw = [], isLoading } = useQuery({
    queryKey: ['channelMessages', channelId],
    queryFn: () => listChannelMessages(channelId!),
    enabled: !!channelId,
    refetchInterval: 12_000,
  });

  const messages = useMemo(() => orderedMessages(messagesRaw), [messagesRaw, orderedMessages]);

  const sendMutation = useMutation({
    mutationFn: async (payload: { content?: string; attachmentUrl?: string }) => {
      return createChannelMessage(channelId!, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['channelMessages', channelId] });
      setContent('');
    },
  });

  const uploadBusy = sendMutation.isPending || attachmentBusy;

  const onAvatarPress = useCallback(
    (senderId: string) => {
      if (!user?.id || senderId === user.id) return;
      navigateToUserProfile(navigation, senderId);
    },
    [navigation, user?.id]
  );

  const onMembersPress = useCallback(() => {
    if (!communityId) return;
    navigation.navigate('CommunityMembers', { communityId, communityName });
  }, [communityId, communityName, navigation]);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: channelName ?? 'Canal',
      headerStyle: { backgroundColor: d.header },
      headerTintColor: colors.accent,
      headerTitleStyle: { color: d.text, fontWeight: '700' },
      headerRight: () => (
        <TouchableOpacity onPress={onMembersPress} style={{ paddingHorizontal: 14 }} accessibilityLabel="Miembros">
          <Ionicons name="people-outline" size={22} color={d.icon} />
        </TouchableOpacity>
      ),
    });
  }, [navigation, channelName, onMembersPress, d.header, d.text, d.icon, colors.accent]);

  const handleSendText = useCallback(() => {
    const text = content.trim();
    if (!text || uploadBusy) return;
    sendMutation.mutate({ content: text });
  }, [content, uploadBusy, sendMutation]);

  const pickAndSendMedia = useCallback(async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permisos', 'Necesitamos acceso a la galería para adjuntar fotos o vídeos.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      quality: 0.85,
      videoMaxDuration: 120,
    });
    if (res.canceled || !res.assets[0] || !channelId) return;
    const a = res.assets[0];
    const mime =
      a.mimeType ?? (a.type === 'video' ? 'video/mp4' : 'image/jpeg');
    const ext = mime.startsWith('video/') ? 'mp4' : 'jpg';
    const fileName = a.fileName ?? `adjunto_${Date.now()}.${ext}`;
    setAttachmentBusy(true);
    try {
      const url = await uploadChannelAttachment(channelId, a.uri, mime, fileName);
      const caption = content.trim();
      await createChannelMessage(channelId, {
        attachmentUrl: url,
        ...(caption ? { content: caption } : {}),
      });
      queryClient.invalidateQueries({ queryKey: ['channelMessages', channelId] });
      setContent('');
    } catch (e: unknown) {
      Alert.alert('Error', getApiErrorMessage(e, 'No se pudo enviar el archivo.'));
    } finally {
      setAttachmentBusy(false);
    }
  }, [channelId, content, queryClient]);

  useEffect(() => {
    if (messages.length > 0) {
      requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
    }
  }, [messages.length, messagesRaw.length]);

  if (!channelId) {
    return (
      <View style={[styles.centered, styles.root, { backgroundColor: d.bg }]}>
        <Text style={{ color: d.textMuted }}>Canal no especificado</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: d.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
    >
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <MessageBubble item={item} maxMediaWidth={maxMediaWidth} onAvatarPress={onAvatarPress} />
        )}
        contentContainerStyle={[styles.listContent, { paddingTop: 8, paddingBottom: 12 }]}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="small" color={colors.accent} />
            </View>
          ) : (
            <View style={styles.emptyWrap}>
              <Text style={[styles.emptyText, { color: d.textMuted }]}>
                Este es el comienzo del canal #{channelName ?? 'general'}.
              </Text>
              <Text style={[styles.emptyHint, { color: d.textMuted }]}>
                Envía un mensaje o adjunta una imagen o vídeo.
              </Text>
            </View>
          )
        }
      />

      <View style={[styles.composerOuter, { paddingBottom: insets.bottom + 8, backgroundColor: d.bg }]}>
        <View style={[styles.composerBar, { backgroundColor: d.composer }]}>
          <TouchableOpacity
            onPress={pickAndSendMedia}
            disabled={uploadBusy}
            style={styles.attachBtn}
            accessibilityLabel="Adjuntar imagen o vídeo"
          >
            <Ionicons name="add-circle-outline" size={28} color={uploadBusy ? d.textMuted : colors.accent} />
          </TouchableOpacity>
          <TextInput
            style={[styles.input, { color: d.inputText }]}
            placeholder={`Mensaje #${channelName ?? 'canal'}`}
            placeholderTextColor={d.placeholder}
            value={content}
            onChangeText={setContent}
            multiline
            maxLength={2000}
            editable={!uploadBusy}
          />
          <TouchableOpacity
            onPress={handleSendText}
            disabled={!content.trim() || uploadBusy}
            style={styles.sendIconBtn}
            accessibilityLabel="Enviar"
          >
            <Ionicons
              name="send"
              size={22}
              color={content.trim() && !uploadBusy ? colors.accent : d.textMuted}
            />
          </TouchableOpacity>
        </View>
        {uploadBusy ? (
          <View style={styles.sendingRow}>
            <ActivityIndicator size="small" color={colors.accent} />
            <Text style={[styles.sendingText, { color: d.textMuted }]}>Enviando…</Text>
          </View>
        ) : null}
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  centered: { justifyContent: 'center', alignItems: 'center' },
  listContent: { paddingHorizontal: 12, flexGrow: 1 },
  loadingWrap: { padding: 24, alignItems: 'center' },
  emptyWrap: { padding: 28, alignItems: 'center' },
  emptyText: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
  emptyHint: { fontSize: 14, marginTop: 8, textAlign: 'center' },
  msgRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  msgAvatarHit: { marginRight: 12, marginTop: 2 },
  msgAvatar: { width: 40, height: 40, borderRadius: 20 },
  msgAvatarPh: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  msgBody: { flex: 1, minWidth: 0 },
  msgMeta: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 },
  msgAuthor: { fontSize: 15, fontWeight: '700' },
  msgTime: { fontSize: 11, fontWeight: '500' },
  msgText: { fontSize: 15, lineHeight: 22, marginTop: 2 },
  msgImage: {
    marginTop: 8,
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: 8,
    backgroundColor: '#00000018',
  },
  msgVideo: {
    marginTop: 8,
    height: 200,
    borderRadius: 8,
    backgroundColor: '#000',
  },
  msgLink: { marginTop: 8, fontSize: 13 },
  composerOuter: {
    paddingHorizontal: 12,
    paddingTop: 8,
  },
  composerBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderRadius: 12,
    paddingLeft: 6,
    paddingRight: 8,
    paddingVertical: 6,
    gap: 4,
  },
  attachBtn: { padding: 6, justifyContent: 'center' },
  input: {
    flex: 1,
    fontSize: 15,
    maxHeight: 120,
    paddingVertical: 10,
    paddingHorizontal: 8,
    lineHeight: 20,
  },
  sendIconBtn: { padding: 10, justifyContent: 'center' },
  sendingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
    paddingLeft: 4,
  },
  sendingText: { fontSize: 12 },
});
