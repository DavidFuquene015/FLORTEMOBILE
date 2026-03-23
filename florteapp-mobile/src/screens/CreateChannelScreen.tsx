import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTheme } from '../contexts/ThemeContext';
import { createChannel } from '../api/channels';
import { getApiErrorMessage } from '../utils/apiErrorMessage';

type RouteParams = { communityId: string };

export const CreateChannelScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();
  const route = useRoute<RouteProp<{ params: RouteParams }, 'params'>>();
  const { communityId } = route.params ?? {};
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const createMutation = useMutation({
    mutationFn: () =>
      createChannel({
        communityId: communityId!,
        name: name.trim(),
        description: description.trim() || undefined,
        type: 'text',
      }),
    onSuccess: (channel) => {
      queryClient.invalidateQueries({ queryKey: ['channels', communityId] });
      navigation.goBack();
    },
    onError: (e: unknown) => {
      Alert.alert('Error', getApiErrorMessage(e, 'No se pudo crear el canal.'));
    },
  });

  const handleCreate = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert('Nombre requerido', 'Escribe un nombre para el canal.');
      return;
    }
    if (!communityId) return;
    createMutation.mutate();
  };

  if (!communityId) {
    return null;
  }

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.content, { paddingTop: insets.top + 24, paddingHorizontal: 20 }]}>
        <Text style={[styles.title, { color: colors.text }]}>Nuevo canal</Text>
        <Text style={[styles.subtitle, { color: colors.muted }]}>
          Crea un canal de texto para conversaciones en tu comunidad.
        </Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.accentSoft }]}
          placeholder="Nombre del canal"
          placeholderTextColor={colors.muted}
          value={name}
          onChangeText={setName}
          maxLength={100}
          editable={!createMutation.isPending}
        />
        <TextInput
          style={[styles.input, styles.inputArea, { color: colors.text, borderColor: colors.border, backgroundColor: colors.accentSoft }]}
          placeholder="Descripción (opcional)"
          placeholderTextColor={colors.muted}
          value={description}
          onChangeText={setDescription}
          multiline
          maxLength={500}
          editable={!createMutation.isPending}
        />
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.cancelBtn, { borderColor: colors.border }]}
            onPress={() => navigation.goBack()}
            disabled={createMutation.isPending}
          >
            <Text style={[styles.cancelBtnText, { color: colors.text }]}>Cancelar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.createBtn, { backgroundColor: colors.accent }]}
            onPress={handleCreate}
            disabled={!name.trim() || createMutation.isPending}
          >
            {createMutation.isPending ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.createBtnText}>Crear canal</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {},
  title: { fontSize: 22, fontWeight: '700', marginBottom: 8 },
  subtitle: { fontSize: 14, marginBottom: 24 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    marginBottom: 16,
  },
  inputArea: { minHeight: 80 },
  actions: { flexDirection: 'row', gap: 12 },
  cancelBtn: { flex: 1, borderWidth: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  cancelBtnText: { fontSize: 15, fontWeight: '600' },
  createBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  createBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
