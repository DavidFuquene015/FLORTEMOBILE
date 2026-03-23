import React, { useState } from 'react';
import { Text, TextInput, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { AuthStackParamList } from '../navigation/AuthStack';
import { requestPasswordReset } from '../api/auth';
import { useTheme } from '../contexts/ThemeContext';
import { font, radius, space } from '../theme/typography';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'ForgotPassword'>;

export const ForgotPasswordScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { colors, mode } = useTheme();
  const isDark = mode === 'dark';
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (): Promise<void> => {
    if (!email) {
      Alert.alert('Correo requerido', 'Ingresa tu correo para continuar.');
      return;
    }
    try {
      setSubmitting(true);
      await requestPasswordReset(email);
      Alert.alert(
        'Revisa tu correo',
        'Si tu correo está registrado, recibirás instrucciones para restablecer tu contraseña.',
        [
          {
            text: 'Volver al inicio de sesión',
            onPress: () => navigation.navigate('Login'),
          },
        ],
      );
    } catch (error: any) {
      const message =
        error?.response?.data?.message ??
        'No pudimos procesar tu solicitud en este momento. Inténtalo de nuevo más tarde.';
      Alert.alert('Error', String(message));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.container, { backgroundColor: colors.background }]}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.title, { color: colors.text }]}>¿Olvidaste tu contraseña?</Text>
      <Text style={[styles.subtitle, { color: colors.muted }]}>
        Ingresa el correo asociado a tu cuenta. Te enviaremos un enlace para restablecer tu contraseña si existe una
        cuenta asociada.
      </Text>

      <Text style={[styles.label, { color: colors.muted }]}>Correo electrónico</Text>
      <TextInput
        style={[
          styles.input,
          {
            borderColor: colors.border,
            backgroundColor: isDark ? colors.background : '#fff',
            color: colors.text,
          },
        ]}
        placeholder="tucorreo@sena.edu.co"
        placeholderTextColor={colors.muted}
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />

      <TouchableOpacity
        onPress={() => {
          void handleSubmit();
        }}
        style={[styles.primaryButton, { backgroundColor: colors.accent }, submitting && styles.primaryButtonDisabled]}
        disabled={submitting}
      >
        <Text style={styles.primaryButtonText}>
          {submitting ? 'Enviando enlace...' : 'Enviar enlace de restablecimiento'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.linkButton}>
        <Text style={[styles.linkButtonText, { color: colors.accent }]}>Volver al inicio de sesión</Text>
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
    fontSize: font.screenTitle,
    fontWeight: '700',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: font.bodySmall,
    marginBottom: 20,
    lineHeight: 20,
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
    marginBottom: 12,
  },
  primaryButton: {
    marginTop: 8,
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
    fontSize: font.bodySmall,
    textAlign: 'center',
  },
  linkButton: {
    marginTop: 18,
    alignItems: 'center',
  },
  linkButtonText: {
    fontSize: font.bodySmall,
    fontWeight: '600',
  },
});
