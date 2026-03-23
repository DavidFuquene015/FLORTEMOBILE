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
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTheme } from '../contexts/ThemeContext';
import { createGroup } from '../api/groups';
import { getApiErrorMessage } from '../utils/apiErrorMessage';

export const CreateCommunityScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');

  const createMutation = useMutation({
    mutationFn: () => createGroup({ name: name.trim() }),
    onSuccess: (group) => {
      queryClient.invalidateQueries({ queryKey: ['myGroups'] });
      navigation.replace('CommunityDetail', { communityId: group.id, communityName: group.name });
    },
    onError: (e: unknown) => {
      Alert.alert('Error', getApiErrorMessage(e, 'No se pudo crear la comunidad.'));
    },
  });

  const handleCreate = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert('Nombre requerido', 'Escribe un nombre para la comunidad.');
      return;
    }
    if (trimmed.length < 3) {
      Alert.alert('Nombre muy corto', 'El nombre debe tener al menos 3 caracteres.');
      return;
    }
    createMutation.mutate();
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.content, { paddingTop: insets.top + 24, paddingHorizontal: 20 }]}>
        <Text style={[styles.title, { color: colors.text }]}>Nueva comunidad</Text>
        <Text style={[styles.subtitle, { color: colors.muted }]}>
          Elige un nombre para tu comunidad. Podrás editar la descripción después.
        </Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.accentSoft }]}
          placeholder="Nombre de la comunidad"
          placeholderTextColor={colors.muted}
          value={name}
          onChangeText={setName}
          maxLength={100}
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
            disabled={name.trim().length < 3 || createMutation.isPending}
          >
            {createMutation.isPending ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.createBtnText}>Crear</Text>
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
    marginBottom: 24,
  },
  actions: { flexDirection: 'row', gap: 12 },
  cancelBtn: { flex: 1, borderWidth: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  cancelBtnText: { fontSize: 15, fontWeight: '600' },
  createBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  createBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
