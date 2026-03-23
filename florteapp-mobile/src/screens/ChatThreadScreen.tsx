import React, { useCallback, useState } from 'react';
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
} from 'react-native';
import { useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { getMessages, sendMessage, deleteMessage } from '../api/chats';
import type { Message } from '../types/chat';
import type { ChatsStackParamList } from '../navigation/ChatsStack';
import { timeAgo } from '../utils/timeAgo';

export const ChatThreadScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { colors } = useTheme();
  const route = useRoute<RouteProp<ChatsStackParamList, 'ChatThread'>>();
  const { chatId } = route.params ?? {};
  const queryClient = useQueryClient();

  const [text, setText] = useState('');

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['chats', chatId, 'messages'],
    queryFn: () => getMessages(chatId!),
    enabled: !!chatId,
  });

  const sendMutation = useMutation({
    mutationFn: (content: string) => sendMessage(chatId!, { content: content.trim() }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chats', chatId, 'messages'] });
      queryClient.invalidateQueries({ queryKey: ['chats'] });
      setText('');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (messageId: string) => deleteMessage(chatId!, messageId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chats', chatId, 'messages'] });
      queryClient.invalidateQueries({ queryKey: ['chats'] });
    },
  });

  const handleSend = useCallback(() => {
    const t = text.trim();
    if (!t || sendMutation.isPending) return;
    sendMutation.mutate(t);
  }, [text, sendMutation]);

  const handleLongPressMessage = useCallback(
    (msg: Message) => {
      if (msg.senderId !== user?.id) return;
      Alert.alert('Eliminar mensaje', '¿Eliminar este mensaje?', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: () => deleteMutation.mutate(msg.id) },
      ]);
    },
    [user?.id, deleteMutation],
  );

  const renderMessage = useCallback(
    ({ item }: { item: Message }) => {
      const isOwn = item.senderId === user?.id;
      return (
        <TouchableOpacity
          activeOpacity={1}
          onLongPress={() => handleLongPressMessage(item)}
          style={[styles.bubbleWrap, isOwn ? styles.bubbleWrapOwn : styles.bubbleWrapOther]}
        >
          <View
            style={[
              styles.bubble,
              isOwn ? { backgroundColor: colors.accent } : { backgroundColor: colors.accentSoft },
            ]}
          >
            <Text style={[styles.bubbleText, { color: isOwn ? '#fff' : colors.text }]}>{item.content}</Text>
            <Text style={[styles.bubbleTime, { color: isOwn ? 'rgba(255,255,255,0.8)' : colors.muted }]}>
              {timeAgo(item.createdAt)}
            </Text>
          </View>
        </TouchableOpacity>
      );
    },
    [user?.id, colors, handleLongPressMessage],
  );

  const keyExtractor = useCallback((item: Message) => item.id, []);

  if (!chatId) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.muted }}>Chat no encontrado</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : (
        <FlatList
          data={messages}
          renderItem={renderMessage}
          keyExtractor={keyExtractor}
          contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 100 }]}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={[styles.emptyText, { color: colors.muted }]}>Sin mensajes. ¡Envía el primero!</Text>
            </View>
          }
          keyboardShouldPersistTaps="handled"
        />
      )}
      <View style={[styles.inputRow, { backgroundColor: colors.background, borderTopColor: colors.border, paddingBottom: insets.bottom + 72 }]}>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.accentSoft }]}
          placeholder="Escribe un mensaje…"
          placeholderTextColor={colors.muted}
          value={text}
          onChangeText={setText}
          multiline
          maxLength={2000}
          editable={!sendMutation.isPending}
        />
        <TouchableOpacity
          onPress={handleSend}
          disabled={!text.trim() || sendMutation.isPending}
          style={[styles.sendBtn, { backgroundColor: colors.accent }, (!text.trim() || sendMutation.isPending) && styles.sendBtnDisabled]}
        >
          <Text style={styles.sendBtnText}>{sendMutation.isPending ? '…' : 'Enviar'}</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContent: { padding: 16, paddingTop: 12 },
  empty: { paddingVertical: 32, alignItems: 'center' },
  emptyText: { fontSize: 14 },
  bubbleWrap: { marginBottom: 8, maxWidth: '85%' },
  bubbleWrapOwn: { alignSelf: 'flex-end' },
  bubbleWrapOther: { alignSelf: 'flex-start' },
  bubble: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  bubbleText: { fontSize: 15, lineHeight: 20 },
  bubbleTime: { fontSize: 11, marginTop: 4 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 10,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxHeight: 100,
    fontSize: 15,
  },
  sendBtn: { paddingVertical: 12, paddingHorizontal: 18, borderRadius: 22 },
  sendBtnDisabled: { opacity: 0.5 },
  sendBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
});
