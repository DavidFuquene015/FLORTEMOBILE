import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTheme } from '../contexts/ThemeContext';
import { getGroup, deleteGroup } from '../api/groups';
import { getApiErrorMessage } from '../utils/apiErrorMessage';

type RouteParams = { communityId: string };

export const CommunitySettingsScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();
  const route = useRoute<RouteProp<{ params: RouteParams }, 'params'>>();
  const { communityId } = route.params ?? {};
  const [password, setPassword] = useState('');

  const { data: community, isLoading } = useQuery({
    queryKey: ['groups', communityId],
    queryFn: () => getGroup(communityId!),
    enabled: !!communityId,
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteGroup(communityId!, password),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myGroups'] });
      navigation.navigate('CommunitiesList');
    },
    onError: (e: unknown) => {
      Alert.alert('Error', getApiErrorMessage(e, 'No se pudo eliminar la comunidad.'));
    },
  });

  const handleDelete = () => {
    if (!password.trim()) {
      Alert.alert('Contraseña requerida', 'Ingresa tu contraseña para confirmar.');
      return;
    }
    Alert.alert(
      'Eliminar comunidad',
      'Esta acción es irreversible. ¿Seguro que quieres eliminar la comunidad?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => deleteMutation.mutate(),
        },
      ]
    );
  };

  if (!communityId) return null;
  if (isLoading || !community) {
    return (
      <View style={[styles.centered, styles.root, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  const paddingBottom = insets.bottom + 24;

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom }]}
    >
      <Text style={[styles.sectionTitle, { color: colors.muted }]}>Ajustes de la comunidad</Text>
      <Text style={[styles.communityName, { color: colors.text }]}>{community.name}</Text>

      <View style={[styles.dangerZone, { borderColor: colors.border }]}>
        <Text style={[styles.dangerTitle, { color: colors.text }]}>Eliminar comunidad</Text>
        <Text style={[styles.dangerDesc, { color: colors.muted }]}>
          Esta acción es irreversible. Se eliminarán todos los canales y mensajes. Solo el dueño puede eliminar la comunidad.
        </Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.accentSoft }]}
          placeholder="Tu contraseña"
          placeholderTextColor={colors.muted}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          editable={!deleteMutation.isPending}
        />
        <TouchableOpacity
          style={[styles.deleteBtn, { backgroundColor: '#dc2626' }]}
          onPress={handleDelete}
          disabled={!password.trim() || deleteMutation.isPending}
        >
          {deleteMutation.isPending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.deleteBtnText}>Eliminar comunidad</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  centered: { justifyContent: 'center', alignItems: 'center' },
  content: { paddingHorizontal: 20 },
  sectionTitle: { fontSize: 12, fontWeight: '700', marginBottom: 4 },
  communityName: { fontSize: 18, fontWeight: '700', marginBottom: 24 },
  dangerZone: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    marginTop: 8,
  },
  dangerTitle: { fontSize: 16, fontWeight: '700', marginBottom: 8 },
  dangerDesc: { fontSize: 13, lineHeight: 20, marginBottom: 12 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    marginBottom: 12,
  },
  deleteBtn: { paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  deleteBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
