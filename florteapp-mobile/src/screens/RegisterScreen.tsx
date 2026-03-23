import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, TouchableOpacity, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { font, radius, space } from '../theme/typography';
import type { AuthStackParamList } from '../navigation/AuthStack';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'Register'>;

export const RegisterScreen: React.FC = () => {
  const { register } = useAuth();
  const navigation = useNavigation<Nav>();
  const { colors, mode } = useTheme();
  const isDark = mode === 'dark';

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (): Promise<void> => {
    if (password.length < 8) {
      Alert.alert('Contraseña inválida', 'La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Contraseñas no coinciden', 'Verifica que ambas contraseñas sean iguales.');
      return;
    }

    try {
      setSubmitting(true);
      await register({ firstName, lastName, email, password });
    } catch (error: any) {
      const message =
        error?.response?.data?.message ?? 'No pudimos crear tu cuenta. Intenta nuevamente más tarde.';
      Alert.alert('Error', String(message));
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle = [
    styles.input,
    {
      borderColor: colors.border,
      backgroundColor: isDark ? colors.background : '#fff',
      color: colors.text,
    },
  ];

  return (
    <ScrollView
      contentContainerStyle={[styles.container, { backgroundColor: colors.background }]}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.title, { color: colors.text }]}>Únete a FlorteApp</Text>
      <Text style={[styles.subtitle, { color: colors.muted }]}>
        Crea tu cuenta para colaborar, acceder a recursos y conectar con otros aprendices SENA.
      </Text>

      <View style={styles.row}>
        <View style={[styles.inputGroup, { marginRight: 6 }]}>
          <Text style={[styles.label, { color: colors.muted }]}>Nombre</Text>
          <TextInput style={inputStyle} placeholder="Tu nombre" placeholderTextColor={colors.muted} value={firstName} onChangeText={setFirstName} />
        </View>
        <View style={[styles.inputGroup, { marginLeft: 6 }]}>
          <Text style={[styles.label, { color: colors.muted }]}>Apellido</Text>
          <TextInput style={inputStyle} placeholder="Tu apellido" placeholderTextColor={colors.muted} value={lastName} onChangeText={setLastName} />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={[styles.label, { color: colors.muted }]}>Correo institucional</Text>
        <TextInput
          style={inputStyle}
          placeholder="tucorreo@sena.edu.co"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={[styles.label, { color: colors.muted }]}>Contraseña</Text>
        <TextInput
          style={inputStyle}
          placeholder="Mínimo 8 caracteres"
          placeholderTextColor={colors.muted}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={[styles.label, { color: colors.muted }]}>Confirmar contraseña</Text>
        <TextInput
          style={inputStyle}
          placeholder="Repite tu contraseña"
          placeholderTextColor={colors.muted}
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />
      </View>

      <TouchableOpacity
        onPress={() => {
          void handleSubmit();
        }}
        style={[styles.primaryButton, { backgroundColor: colors.accent }, submitting && styles.primaryButtonDisabled]}
        disabled={submitting}
      >
        <Text style={styles.primaryButtonText}>{submitting ? 'Creando cuenta...' : 'Crear cuenta'}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.linkButton}>
        <Text style={[styles.linkButtonText, { color: colors.muted }]}>
          ¿Ya tienes cuenta? <Text style={[styles.linkHighlight, { color: colors.accent }]}>Inicia sesión</Text>
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: space.lg,
    paddingTop: 16,
    paddingBottom: 32,
  },
  title: {
    fontSize: font.screenTitle + 2,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: font.bodySmall,
    marginBottom: 20,
    lineHeight: 20,
  },
  row: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  inputGroup: {
    flex: 1,
    marginBottom: 12,
  },
  label: {
    fontSize: font.label,
    fontWeight: '600',
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: radius.input,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: font.bodySmall,
  },
  primaryButton: {
    marginTop: 12,
    borderRadius: radius.pill,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryButtonDisabled: {
    opacity: 0.7,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: font.body,
  },
  linkButton: {
    marginTop: 18,
    alignItems: 'center',
  },
  linkButtonText: {
    fontSize: font.bodySmall,
  },
  linkHighlight: {
    fontWeight: '700',
  },
});
