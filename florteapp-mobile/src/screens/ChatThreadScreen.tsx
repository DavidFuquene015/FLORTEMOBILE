import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ListRenderItemInfo,
  Image,
  useWindowDimensions,
  Share,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Audio, Video, ResizeMode } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { getMessages, sendMessage, deleteMessage, uploadChatAttachment } from '../api/chats';
import type { Message, MessageReplyPreview, SendMessagePayload } from '../types/chat';
import type { ChatsStackParamList } from '../navigation/ChatsStack';
import { resolveAssetUrl } from '../utils/resolveUrl';
import { getApiErrorMessage } from '../utils/apiErrorMessage';

function formatMessageTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function isLikelyVideoUrl(url: string): boolean {
  const u = url.toLowerCase();
  return /\/video\/upload\//i.test(u) || /\.(mp4|webm|mov|m4v|mkv)(\?|#|$)/i.test(u);
}

function isLikelyImageUrl(url: string): boolean {
  const u = url.toLowerCase();
  return /\/image\/upload\//i.test(u) || /\.(jpg|jpeg|png|gif|webp|heic|bmp)(\?|#|$)/i.test(u);
}

function isAudioExtension(url: string): boolean {
  return /\.(m4a|mp3|aac|wav|ogg|opus|caf)(\?|#|$)/i.test(url);
}

function replySnippet(reply: MessageReplyPreview): string {
  const t = reply.content?.trim();
  if (t) return t;
  if (reply.attachmentUrl) return '📎 Archivo';
  return 'Mensaje';
}

function replyAuthorLabel(reply: MessageReplyPreview, userId?: string): string {
  return reply.senderId === userId ? 'Tú' : 'Usuario';
}

const WALLPAPER_DOT_OFFSETS: Array<{ lx: number; ty: number }> = [];
for (let row = 0; row < 9; row++) {
  for (let col = 0; col < 7; col++) {
    WALLPAPER_DOT_OFFSETS.push({
      lx: 4 + col * 14 + (row % 2) * 7,
      ty: 3 + row * 11,
    });
  }
}

function ChatWallpaper({
  baseColor,
  dotColor,
}: {
  baseColor: string;
  dotColor: string;
}) {
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: baseColor }]} pointerEvents="none">
      {WALLPAPER_DOT_OFFSETS.map((p, i) => (
        <View
          key={i}
          style={[
            styles.waDot,
            {
              left: `${p.lx}%`,
              top: `${p.ty}%`,
              backgroundColor: dotColor,
            },
          ]}
        />
      ))}
    </View>
  );
}

export const ChatThreadScreen: React.FC = () => {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { user } = useAuth();
  const { colors, mode } = useTheme();
  const route = useRoute<RouteProp<ChatsStackParamList, 'ChatThread'>>();
  const { chatId, chatTitle } = route.params ?? {};
  const queryClient = useQueryClient();
  const listRef = useRef<FlatList<Message>>(null);
  const soundRef = useRef<Audio.Sound | null>(null);
  const recordingRef = useRef<Audio.Recording | null>(null);

  const [text, setText] = useState('');
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [attachmentBusy, setAttachmentBusy] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);

  const wallpaper = mode === 'light' ? '#e4ebe4' : '#0f1410';
  const inputBarBg = mode === 'light' ? '#f0f4f0' : '#161c16';
  const incomingBubble = mode === 'light' ? '#ffffff' : '#1c2420';
  const patternDotColor = mode === 'light' ? colors.accent : colors.accent;

  const maxMediaWidth = Math.min(240, width * 0.68);

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['chats', chatId, 'messages'],
    queryFn: () => getMessages(chatId!),
    enabled: !!chatId,
  });

  useLayoutEffect(() => {
    navigation.setOptions({
      title: chatTitle ?? 'Chat',
      headerStyle: {
        backgroundColor: colors.accent,
      },
      headerTintColor: '#fff',
      headerTitleStyle: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 17,
      },
      headerShadowVisible: false,
    });
  }, [navigation, chatTitle, colors.accent]);

  useEffect(() => {
    if (messages.length > 0) {
      requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: false }));
    }
  }, [messages.length]);

  useEffect(() => {
    return () => {
      void soundRef.current?.unloadAsync();
      const rec = recordingRef.current;
      if (rec) {
        void rec.stopAndUnloadAsync().catch(() => {});
      }
    };
  }, []);

  const sendMutation = useMutation({
    mutationFn: (payload: SendMessagePayload) => sendMessage(chatId!, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chats', chatId, 'messages'] });
      queryClient.invalidateQueries({ queryKey: ['chats'] });
      setText('');
      setReplyingTo(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (messageId: string) => deleteMessage(chatId!, messageId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chats', chatId, 'messages'] });
      queryClient.invalidateQueries({ queryKey: ['chats'] });
    },
  });

  const togglePlayAudio = useCallback(
    async (msgId: string, rawUrl: string) => {
      const uri = resolveAssetUrl(rawUrl);
      if (!uri) return;
      try {
        if (playingAudioId === msgId) {
          await soundRef.current?.stopAsync();
          await soundRef.current?.unloadAsync();
          soundRef.current = null;
          setPlayingAudioId(null);
          return;
        }
        await soundRef.current?.unloadAsync();
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          playsInSilentModeIOS: true,
          staysActiveInBackground: false,
          shouldDuckAndroid: true,
        });
        const { sound } = await Audio.Sound.createAsync({ uri });
        soundRef.current = sound;
        sound.setOnPlaybackStatusUpdate((status) => {
          if (status.isLoaded && 'didJustFinish' in status && status.didJustFinish) {
            setPlayingAudioId(null);
            void sound.unloadAsync();
            soundRef.current = null;
          }
        });
        await sound.playAsync();
        setPlayingAudioId(msgId);
      } catch {
        Alert.alert('Audio', 'No se pudo reproducir el audio.');
      }
    },
    [playingAudioId]
  );

  const stopRecordingAndSend = useCallback(async () => {
    const rec = recordingRef.current;
    if (!rec || !chatId) return;
    recordingRef.current = null;
    setIsRecording(false);
    try {
      const status = await rec.stopAndUnloadAsync();
      const uri = status.uri;
      if (!uri) {
        Alert.alert('Nota de voz', 'No se pudo guardar la grabación.');
        return;
      }
      setAttachmentBusy(true);
      const replyId = replyingTo?.id;
      const url = await uploadChatAttachment(chatId, uri, 'audio/m4a', `voice_${Date.now()}.m4a`);
      await sendMessage(chatId, {
        attachmentUrl: url,
        ...(replyId ? { replyToMessageId: replyId } : {}),
      });
      queryClient.invalidateQueries({ queryKey: ['chats', chatId, 'messages'] });
      queryClient.invalidateQueries({ queryKey: ['chats'] });
      setReplyingTo(null);
    } catch (e: unknown) {
      Alert.alert('Error', getApiErrorMessage(e, 'No se pudo enviar la nota de voz.'));
    } finally {
      setAttachmentBusy(false);
    }
  }, [chatId, queryClient, replyingTo?.id]);

  const startRecording = useCallback(async () => {
    if (!chatId || attachmentBusy || sendMutation.isPending || isRecording) return;
    const perm = await Audio.requestPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permisos', 'Necesitamos acceso al micrófono para grabar.');
      return;
    }
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
      });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recordingRef.current = recording;
      setIsRecording(true);
    } catch {
      Alert.alert('Grabación', 'No se pudo iniciar la grabación.');
    }
  }, [attachmentBusy, chatId, isRecording, sendMutation.isPending]);

  const pickMediaAndSend = useCallback(async () => {
    if (!chatId || attachmentBusy) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permisos', 'Necesitamos acceso a la galería.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      quality: 0.85,
      videoMaxDuration: 120,
    });
    if (res.canceled || !res.assets[0]) return;
    const a = res.assets[0];
    const mime =
      a.mimeType ?? (a.type === 'video' ? 'video/mp4' : 'image/jpeg');
    const ext = mime.startsWith('video/') ? 'mp4' : 'jpg';
    const fileName = a.fileName ?? `adjunto_${Date.now()}.${ext}`;
    setAttachmentBusy(true);
    try {
      const url = await uploadChatAttachment(chatId, a.uri, mime, fileName);
      const caption = text.trim();
      const replyId = replyingTo?.id;
      await sendMessage(chatId, {
        attachmentUrl: url,
        ...(caption ? { content: caption } : {}),
        ...(replyId ? { replyToMessageId: replyId } : {}),
      });
      queryClient.invalidateQueries({ queryKey: ['chats', chatId, 'messages'] });
      queryClient.invalidateQueries({ queryKey: ['chats'] });
      setText('');
      setReplyingTo(null);
    } catch (e: unknown) {
      Alert.alert('Error', getApiErrorMessage(e, 'No se pudo enviar el archivo.'));
    } finally {
      setAttachmentBusy(false);
    }
  }, [attachmentBusy, chatId, queryClient, replyingTo?.id, text]);

  const showAttachMenu = useCallback(() => {
    Alert.alert('Adjuntar', undefined, [
      { text: 'Foto o vídeo', onPress: () => void pickMediaAndSend() },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  }, [pickMediaAndSend]);

  const handleSend = useCallback(() => {
    const t = text.trim();
    if (!t || sendMutation.isPending) return;
    sendMutation.mutate({
      content: t,
      ...(replyingTo ? { replyToMessageId: replyingTo.id } : {}),
    });
  }, [text, sendMutation, replyingTo]);

  const showMessageActions = useCallback(
    (msg: Message) => {
      const isOwn = msg.senderId === user?.id;
      Alert.alert('Mensaje', undefined, [
        {
          text: 'Responder',
          onPress: () => setReplyingTo(msg),
        },
        {
          text: 'Reenviar',
          onPress: () => {
            const parts: string[] = [];
            if (msg.content?.trim()) parts.push(msg.content.trim());
            if (msg.attachmentUrl) parts.push(resolveAssetUrl(msg.attachmentUrl));
            const line = parts.join('\n');
            if (line) void Share.share({ message: line });
            else Alert.alert('Reenviar', 'Este mensaje no tiene contenido para compartir.');
          },
        },
        ...(isOwn
          ? [
              {
                text: 'Eliminar',
                style: 'destructive' as const,
                onPress: () => {
                  Alert.alert('Eliminar mensaje', '¿Eliminar este mensaje?', [
                    { text: 'Cancelar', style: 'cancel' },
                    {
                      text: 'Eliminar',
                      style: 'destructive',
                      onPress: () => deleteMutation.mutate(msg.id),
                    },
                  ]);
                },
              },
            ]
          : []),
        { text: 'Cancelar', style: 'cancel' },
      ]);
    },
    [user?.id, deleteMutation]
  );

  const renderMessage = useCallback(
    ({ item, index }: ListRenderItemInfo<Message>) => {
      const isOwn = item.senderId === user?.id;
      const prev = index > 0 ? messages[index - 1] : null;
      const clustered = prev?.senderId === item.senderId;
      const time = formatMessageTime(item.createdAt);
      const attach = item.attachmentUrl ? resolveAssetUrl(item.attachmentUrl) : '';
      const audioExt = attach ? isAudioExtension(attach) : false;
      const showVideo =
        Boolean(attach) && isLikelyVideoUrl(attach) && !audioExt;
      const showImage = Boolean(attach) && !showVideo && isLikelyImageUrl(attach);
      const showAudio = Boolean(attach) && !showVideo && !showImage;

      const bubbleRadius = {
        borderTopLeftRadius: 10,
        borderTopRightRadius: 10,
        borderBottomLeftRadius: isOwn ? 10 : 3,
        borderBottomRightRadius: isOwn ? 3 : 10,
      };

      return (
        <TouchableOpacity
          activeOpacity={0.92}
          onLongPress={() => showMessageActions(item)}
          style={[
            styles.bubbleWrap,
            isOwn ? styles.bubbleWrapOwn : styles.bubbleWrapOther,
            { marginTop: clustered ? 3 : 10 },
          ]}
        >
          <View
            style={[
              styles.bubble,
              bubbleRadius,
              isOwn
                ? { backgroundColor: colors.accent }
                : {
                    backgroundColor: incomingBubble,
                    ...Platform.select({
                      ios: {
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: 0.5 },
                        shadowOpacity: mode === 'light' ? 0.12 : 0.35,
                        shadowRadius: 2,
                      },
                      android: { elevation: 1 },
                    }),
                  },
            ]}
          >
            {item.replyTo ? (
              <View
                style={[
                  styles.quoted,
                  {
                    borderLeftColor: isOwn ? 'rgba(255,255,255,0.85)' : colors.accent,
                    backgroundColor: isOwn ? 'rgba(0,0,0,0.12)' : colors.accentSoft,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.quotedAuthor,
                    { color: isOwn ? 'rgba(255,255,255,0.95)' : colors.accent },
                  ]}
                  numberOfLines={1}
                >
                  {replyAuthorLabel(item.replyTo, user?.id)}
                </Text>
                <Text
                  style={[
                    styles.quotedText,
                    { color: isOwn ? 'rgba(255,255,255,0.88)' : colors.muted },
                  ]}
                  numberOfLines={2}
                >
                  {replySnippet(item.replyTo)}
                </Text>
              </View>
            ) : null}

            {item.content?.trim() ? (
              <Text style={[styles.bubbleText, { color: isOwn ? '#fff' : colors.text }]}>
                {item.content}
              </Text>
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
              />
            ) : null}
            {showAudio ? (
              <TouchableOpacity
                style={[
                  styles.audioRow,
                  { backgroundColor: isOwn ? 'rgba(0,0,0,0.15)' : colors.accentSoft },
                ]}
                onPress={() => void togglePlayAudio(item.id, item.attachmentUrl!)}
              >
                <Ionicons
                  name={playingAudioId === item.id ? 'pause' : 'play'}
                  size={22}
                  color={isOwn ? '#fff' : colors.accent}
                />
                <Text style={[styles.audioLabel, { color: isOwn ? '#fff' : colors.text }]}>
                  Nota de voz
                </Text>
              </TouchableOpacity>
            ) : null}
            <View style={styles.metaRow}>
              <Text
                style={[
                  styles.bubbleTime,
                  { color: isOwn ? 'rgba(255,255,255,0.85)' : colors.muted },
                ]}
              >
                {time}
              </Text>
            </View>
          </View>
        </TouchableOpacity>
      );
    },
    [
      user?.id,
      colors,
      showMessageActions,
      messages,
      incomingBubble,
      mode,
      maxMediaWidth,
      playingAudioId,
      togglePlayAudio,
    ]
  );

  const keyExtractor = useCallback((item: Message) => item.id, []);

  const uploadBusy = sendMutation.isPending || attachmentBusy;
  const canSendText = text.trim().length > 0 && !uploadBusy && !isRecording;

  if (!chatId) {
    return (
      <View style={[styles.centered, { backgroundColor: wallpaper }]}>
        <Text style={{ color: colors.muted }}>Chat no encontrado</Text>
      </View>
    );
  }

  const replyPreviewText = replyingTo
    ? `${replyAuthorLabel(
        {
          id: replyingTo.id,
          senderId: replyingTo.senderId,
          content: replyingTo.content,
          attachmentUrl: replyingTo.attachmentUrl ?? null,
        },
        user?.id
      )}: ${replySnippet({
        id: replyingTo.id,
        senderId: replyingTo.senderId,
        content: replyingTo.content,
        attachmentUrl: replyingTo.attachmentUrl ?? null,
      })}`
    : '';

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
      <ChatWallpaper baseColor={wallpaper} dotColor={patternDotColor} />

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={keyExtractor}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: insets.bottom + (replyingTo ? 140 : 120), paddingTop: 8 },
          ]}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          style={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={[styles.emptyText, { color: colors.muted }]}>
                Sin mensajes. ¡Envía el primero!
              </Text>
            </View>
          }
          keyboardShouldPersistTaps="handled"
        />
      )}

      {isRecording ? (
        <View style={[styles.recordingBanner, { backgroundColor: colors.accent }]}>
          <View style={styles.recordingPulse} />
          <Text style={styles.recordingText}>Grabando…</Text>
          <TouchableOpacity
            style={styles.recordingStop}
            onPress={() => void stopRecordingAndSend()}
            disabled={attachmentBusy}
          >
            <Ionicons name="stop-circle" size={36} color="#fff" />
          </TouchableOpacity>
        </View>
      ) : null}

      {replyingTo ? (
        <View
          style={[
            styles.replyComposerBar,
            {
              backgroundColor: inputBarBg,
              borderTopColor: mode === 'light' ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.06)',
            },
          ]}
        >
          <View style={[styles.replyComposerAccent, { backgroundColor: colors.accent }]} />
          <View style={styles.replyComposerBody}>
            <Text style={[styles.replyComposerLabel, { color: colors.muted }]}>Respondiendo a</Text>
            <Text style={[styles.replyComposerPreview, { color: colors.text }]} numberOfLines={2}>
              {replyPreviewText}
            </Text>
          </View>
          <TouchableOpacity onPress={() => setReplyingTo(null)} hitSlop={12}>
            <Ionicons name="close-circle" size={26} color={colors.muted} />
          </TouchableOpacity>
        </View>
      ) : null}

      <View
        style={[
          styles.inputBar,
          {
            backgroundColor: inputBarBg,
            paddingBottom: Math.max(insets.bottom, 10),
            borderTopColor:
              mode === 'light' ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.06)',
          },
        ]}
      >
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={showAttachMenu}
          disabled={uploadBusy || isRecording}
          accessibilityLabel="Adjuntar"
        >
          <Ionicons
            name="add-circle-outline"
            size={30}
            color={uploadBusy || isRecording ? colors.muted : colors.accent}
          />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => void (isRecording ? stopRecordingAndSend() : startRecording())}
          disabled={uploadBusy}
          accessibilityLabel={isRecording ? 'Detener y enviar' : 'Grabar nota de voz'}
        >
          <Ionicons
            name={isRecording ? 'stop-circle' : 'mic-outline'}
            size={28}
            color={isRecording ? colors.accent : uploadBusy ? colors.muted : colors.accent}
          />
        </TouchableOpacity>
        <View
          style={[
            styles.inputPill,
            {
              backgroundColor: mode === 'light' ? '#fff' : '#222a24',
              borderColor: mode === 'light' ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.06)',
            },
          ]}
        >
          <TextInput
            style={[styles.input, { color: colors.text }]}
            placeholder="Mensaje"
            placeholderTextColor={colors.muted}
            value={text}
            onChangeText={setText}
            multiline
            maxLength={2000}
            editable={!uploadBusy && !isRecording}
          />
        </View>
        <TouchableOpacity
          onPress={handleSend}
          disabled={!canSendText}
          style={[
            styles.sendCircle,
            { backgroundColor: canSendText ? colors.accent : colors.accentSoft },
          ]}
          accessibilityLabel="Enviar"
        >
          {sendMutation.isPending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Ionicons name="send" size={20} color={canSendText ? '#fff' : colors.muted} />
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  list: { backgroundColor: 'transparent' },
  waDot: {
    position: 'absolute',
    width: 5,
    height: 5,
    borderRadius: 2.5,
    opacity: 0.09,
  },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContent: { paddingHorizontal: 10, flexGrow: 1 },
  empty: { paddingVertical: 48, alignItems: 'center' },
  emptyText: { fontSize: 15 },
  bubbleWrap: { maxWidth: '88%' },
  bubbleWrapOwn: { alignSelf: 'flex-end' },
  bubbleWrapOther: { alignSelf: 'flex-start' },
  bubble: {
    paddingHorizontal: 10,
    paddingTop: 6,
    paddingBottom: 5,
    minWidth: 64,
  },
  quoted: {
    borderLeftWidth: 3,
    paddingLeft: 8,
    paddingVertical: 6,
    marginBottom: 6,
    borderRadius: 6,
  },
  quotedAuthor: { fontSize: 13, fontWeight: '700', marginBottom: 2 },
  quotedText: { fontSize: 13, lineHeight: 17 },
  bubbleText: { fontSize: 16, lineHeight: 21 },
  msgImage: {
    marginTop: 6,
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: 8,
    backgroundColor: '#00000014',
  },
  msgVideo: {
    marginTop: 6,
    height: 180,
    borderRadius: 8,
    backgroundColor: '#000',
  },
  audioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    minWidth: 180,
  },
  audioLabel: { fontSize: 15, fontWeight: '600' },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    alignSelf: 'flex-end',
    marginTop: 2,
    gap: 4,
  },
  bubbleTime: { fontSize: 11, fontWeight: '500' },
  recordingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 12,
  },
  recordingPulse: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#fff',
  },
  recordingText: { flex: 1, color: '#fff', fontWeight: '700', fontSize: 16 },
  recordingStop: { padding: 4 },
  replyComposerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  replyComposerAccent: { width: 4, alignSelf: 'stretch', borderRadius: 2 },
  replyComposerBody: { flex: 1, minWidth: 0 },
  replyComposerLabel: { fontSize: 12, fontWeight: '600', marginBottom: 2 },
  replyComposerPreview: { fontSize: 14, lineHeight: 18 },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 6,
    paddingTop: 8,
    gap: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  iconBtn: { padding: 6, marginBottom: 4, justifyContent: 'center' },
  inputPill: {
    flex: 1,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 8 : 4,
    maxHeight: 120,
    justifyContent: 'center',
  },
  input: {
    fontSize: 16,
    lineHeight: 22,
    maxHeight: 104,
    paddingVertical: 4,
  },
  sendCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
});
