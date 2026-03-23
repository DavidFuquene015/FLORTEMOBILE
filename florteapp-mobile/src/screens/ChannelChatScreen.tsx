import React, { useCallback, useEffect, useRef } from 'react';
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
} from 'react-native';
import { useRoute, RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTheme } from '../contexts/ThemeContext';
import { listChannelMessages, createChannelMessage } from '../api/channels';
import type { ChannelMessage } from '../types/channel';
import { API_BASE_URL } from '../config/api';

type RouteParams = { communityId: string; communityName?: string; channelId: string; channelName?: string };

function resolveAvatarUrl(url: string | null | undefined): string {
  if (!url) return '';
  if (url.startsWith('http')) return url;
  const base = API_BASE_URL.replace(/\/api\/?$/, '');
  return base + (url.startsWith('/') ? url : `/${url}`);
}

function MessageRow({ item }: { item: ChannelMessage }) {
  const { colors } = useTheme();
  const name = item.sender
    ? `${item.sender.firstName ?? ''} ${item.sender.lastName ?? ''}`.trim() || 'Usuario'
    : 'Usuario';
  const time = new Date(item.createdAt).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });

  return (
    <View style={[styles.messageRow, { borderBottomColor: colors.border }]}>
      <View style={styles.messageMeta}>
        <Text style={[styles.messageAuthor, { color: colors.text }]}>{name}</Text>
        <Text style={[styles.messageTime, { color: colors.muted }]}>{time}</Text>
      </View>
      {item.content ? (
        <Text style={[styles.messageContent, { color: colors.text }]}>{item.content}</Text>
      ) : null}
    </View>
  );
}

export const ChannelChatScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const route = useRoute<RouteProp<{ params: RouteParams }, 'params'>>();
  const { channelId, channelName } = route.params ?? {};
  const [content, setContent] = React.useState('');
  const listRef = useRef<FlatList>(null);

  const { data: messages = [], isLoading, refetch } = useQuery({
    queryKey: ['channelMessages', channelId],
    queryFn: () => listChannelMessages(channelId!),
    enabled: !!channelId,
    refetchInterval: 15000,
  });

  const sendMutation = useMutation({
    mutationFn: (text: string) => createChannelMessage(channelId!, { content: text }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['channelMessages', channelId] });
      setContent('');
    },
  });

  const handleSend = useCallback(() => {
    const text = content.trim();
    if (!text || sendMutation.isPending) return;
    sendMutation.mutate(text);
  }, [content, sendMutation]);

  useEffect(() => {
    if (messages.length > 0) {
      listRef.current?.scrollToEnd({ animated: true });
    }
  }, [messages.length]);

  if (!channelId) {
    return (
      <View style={[styles.centered, styles.root, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.muted }}>Canal no especificado</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <MessageRow item={item} />}
        contentContainerStyle={[styles.listContent, { paddingTop: 12, paddingBottom: 24 }]}
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="small" color={colors.accent} />
            </View>
          ) : (
            <View style={styles.emptyWrap}>
              <Text style={[styles.emptyText, { color: colors.muted }]}>Aún no hay mensajes. ¡Envía el primero!</Text>
            </View>
          )
        }
      />
      <View style={[styles.inputRow, { paddingBottom: insets.bottom + 72, borderTopColor: colors.border }]}>
        <TextInput
          style={[styles.input, { color: colors.text, backgroundColor: colors.accentSoft, borderColor: colors.border }]}
          placeholder="Escribe un mensaje…"
          placeholderTextColor={colors.muted}
          value={content}
          onChangeText={setContent}
          multiline
          maxLength={2000}
          editable={!sendMutation.isPending}
        />
        <TouchableOpacity
          style={[styles.sendBtn, { backgroundColor: colors.accent }]}
          onPress={handleSend}
          disabled={!content.trim() || sendMutation.isPending}
        >
          <Text style={styles.sendBtnText}>Enviar</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  centered: { justifyContent: 'center', alignItems: 'center' },
  listContent: { paddingHorizontal: 16 },
  loadingWrap: { padding: 24, alignItems: 'center' },
  emptyWrap: { padding: 24, alignItems: 'center' },
  emptyText: { fontSize: 14 },
  messageRow: { paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  messageMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  messageAuthor: { fontSize: 14, fontWeight: '700' },
  messageTime: { fontSize: 12 },
  messageContent: { fontSize: 15, lineHeight: 22 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    maxHeight: 100,
  },
  sendBtn: { paddingVertical: 12, paddingHorizontal: 18, borderRadius: 22, justifyContent: 'center' },
  sendBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
});
