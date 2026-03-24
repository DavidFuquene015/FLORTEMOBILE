import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../contexts/ThemeContext';
import { EmptyState } from '../components/ui/EmptyState';
import { listChats, createChat } from '../api/chats';
import { listFriends } from '../api/friends';
import type { Chat } from '../types/chat';
import type { Friend } from '../types/friend';
import { timeAgo } from '../utils/timeAgo';
import type { ChatsStackParamList } from '../navigation/ChatsStack';

const HEADER_HEIGHT = 60;

function getChatTitle(chat: Chat): string {
  if (chat.name?.trim()) return chat.name.trim();
  return chat.isGroup ? 'Grupo' : 'Chat privado';
}

export const ChatsListScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { colors, mode } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<ChatsStackParamList>>();
  const queryClient = useQueryClient();
  const [newChatVisible, setNewChatVisible] = useState(false);

  const listBg = mode === 'light' ? '#ffffff' : colors.background;

  const {
    data: chats = [],
    isLoading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ['chats'],
    queryFn: listChats,
    refetchInterval: 30000,
    refetchOnWindowFocus: false,
    staleTime: 15000,
  });

  const { data: friends = [], isLoading: loadingFriends } = useQuery({
    queryKey: ['friends'],
    queryFn: listFriends,
    enabled: newChatVisible,
  });

  const createChatMutation = useMutation({
    mutationFn: (memberIds: string[]) => createChat({ isGroup: false, memberIds }),
    onSuccess: (chat) => {
      if (!chat?.id) {
        Alert.alert('Error', 'No se pudo abrir el chat. Vuelve a la lista.');
        return;
      }
      queryClient.invalidateQueries({ queryKey: ['chats'] });
      setNewChatVisible(false);
      navigation.navigate('ChatThread', { chatId: chat.id, chatTitle: getChatTitle(chat) });
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'No se pudo crear el chat. Comprueba que tienes conexión.';
      Alert.alert('Error al crear chat', msg);
    },
  });

  const handleChatPress = useCallback(
    (chat: Chat) => {
      navigation.navigate('ChatThread', { chatId: chat.id, chatTitle: getChatTitle(chat) });
    },
    [navigation],
  );

  const handleStartChatWith = useCallback(
    (friend: Friend) => {
      if (createChatMutation.isPending) return;
      if (!friend?.id) {
        Alert.alert('Error', 'Contacto no válido.');
        return;
      }
      createChatMutation.mutate([friend.id]);
    },
    [createChatMutation],
  );

  const renderChat = useCallback(
    ({ item }: { item: Chat }) => {
      const title = getChatTitle(item);
      const last = item.lastMessage ?? 'Sin mensajes';
      const time = item.lastMessageAt ? timeAgo(item.lastMessageAt) : '';
      return (
        <TouchableOpacity
          activeOpacity={0.65}
          onPress={() => handleChatPress(item)}
          style={[styles.chatRow, { borderBottomColor: colors.border, backgroundColor: listBg }]}
        >
          <View style={[styles.avatar, { backgroundColor: colors.accentSoft }]}>
            {item.isGroup ? (
              <Ionicons name="people" size={26} color={colors.accent} />
            ) : (
              <Text style={[styles.avatarText, { color: colors.accent }]}>
                {(title.length >= 2 ? title.slice(0, 2) : title).toUpperCase() || '•'}
              </Text>
            )}
          </View>
          <View style={styles.chatBody}>
            <View style={styles.titleRow}>
              <Text style={[styles.chatTitle, { color: colors.text }]} numberOfLines={1}>
                {title}
              </Text>
              {time ? (
                <Text style={[styles.chatTime, { color: colors.muted }]}>{time}</Text>
              ) : null}
            </View>
            <Text style={[styles.chatPreview, { color: colors.muted }]} numberOfLines={1}>
              {last}
            </Text>
          </View>
        </TouchableOpacity>
      );
    },
    [colors, handleChatPress, listBg],
  );

  const renderFriend = useCallback(
    ({ item }: { item: Friend }) => {
      const name = `${item.firstName} ${item.lastName}`.trim() || item.email;
      const initials = name
        .split(/\s+/)
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
      return (
        <TouchableOpacity
          style={[styles.friendRow, { borderBottomColor: colors.border }]}
          onPress={() => handleStartChatWith(item)}
          disabled={createChatMutation.isPending}
        >
          <View style={[styles.friendAvatar, { backgroundColor: colors.accentSoft }]}>
            <Text style={[styles.friendInitials, { color: colors.accent }]}>{initials}</Text>
          </View>
          <Text style={[styles.friendName, { color: colors.text }]}>{name}</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </TouchableOpacity>
      );
    },
    [colors, handleStartChatWith, createChatMutation.isPending],
  );

  const paddingTop = insets.top + HEADER_HEIGHT + 8;
  const paddingBottom = insets.bottom + 88;

  if (isLoading && chats.length === 0) {
    return (
      <View style={[styles.centered, { backgroundColor: listBg, paddingTop, paddingBottom }]}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={[styles.loadingText, { color: colors.muted }]}>Cargando chats…</Text>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: listBg }]}>
      <View style={[styles.listWrap, { paddingTop, paddingBottom }]}>
        <FlatList
          data={chats}
          renderItem={renderChat}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <EmptyState
              icon="chatbubble-ellipses-outline"
              title="Sin conversaciones"
              description='Toca el botón verde para hablar con un amigo.'
              actionLabel="Nuevo chat"
              onAction={() => setNewChatVisible(true)}
              compact
            />
          }
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.accent} />
          }
        />
      </View>

      <TouchableOpacity
        style={[styles.fab, { backgroundColor: colors.accent, bottom: insets.bottom + 56 }]}
        onPress={() => setNewChatVisible(true)}
        activeOpacity={0.88}
        accessibilityLabel="Nuevo chat"
      >
        <Ionicons name="chatbubble-ellipses" size={26} color="#fff" />
      </TouchableOpacity>

      <View
        style={[
          styles.bottomBar,
          {
            paddingBottom: insets.bottom + 12,
            borderTopColor: colors.border,
            backgroundColor: listBg,
          },
        ]}
      >
        <TouchableOpacity
          style={[styles.backHomeBtn, { backgroundColor: colors.accentSoft }]}
          onPress={() => navigation.getParent()?.navigate('Inicio' as never)}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={22} color={colors.accent} />
          <Text style={[styles.backHomeText, { color: colors.accent }]}>Volver al inicio</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={newChatVisible} transparent animationType="slide">
        <View style={[styles.modalOverlay, { backgroundColor: listBg }]}>
          <View style={[styles.modalHeader, { backgroundColor: colors.accent, borderBottomColor: 'transparent' }]}>
            <Text style={styles.modalTitle}>Nuevo chat</Text>
            <TouchableOpacity
              onPress={() => setNewChatVisible(false)}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Text style={styles.modalClose}>Cerrar</Text>
            </TouchableOpacity>
          </View>
          {loadingFriends ? (
            <View style={styles.friendsLoading}>
              <ActivityIndicator color={colors.accent} />
            </View>
          ) : friends.length === 0 ? (
            <View style={styles.friendsEmpty}>
              <EmptyState
                icon="people-outline"
                title="Sin contactos para chatear"
                description="Agrega amigos desde el perfil para iniciar una conversación."
                compact
              />
            </View>
          ) : (
            <FlatList
              data={friends}
              renderItem={renderFriend}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.friendsList}
              keyboardShouldPersistTaps="handled"
            />
          )}
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, fontSize: 14 },
  listWrap: { flex: 1 },
  listContent: { flexGrow: 1 },
  chatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  avatarText: { fontSize: 19, fontWeight: '700' },
  chatBody: { flex: 1, minWidth: 0 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 3,
  },
  chatTitle: { fontSize: 17, fontWeight: '600', flex: 1 },
  chatTime: { fontSize: 12, fontWeight: '500' },
  chatPreview: { fontSize: 14, lineHeight: 18 },
  fab: {
    position: 'absolute',
    right: 18,
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 4,
    elevation: 5,
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 10,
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
  modalOverlay: { flex: 1, paddingTop: 56 },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  modalClose: { fontSize: 16, fontWeight: '600', color: '#fff', opacity: 0.95 },
  friendsLoading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  friendsEmpty: { flex: 1, padding: 24, justifyContent: 'center' },
  friendsList: { padding: 8, paddingBottom: 40 },
  friendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  friendAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  friendInitials: { fontSize: 17, fontWeight: '700' },
  friendName: { flex: 1, fontSize: 16 },
});
