import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { font, radius, space } from '../theme/typography';
import type { AuthStackParamList } from '../navigation/AuthStack';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'Login'>;

export const LoginScreen: React.FC = () => {
  const { login } = useAuth();
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { colors, mode, toggle } = useTheme();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (): Promise<void> => {
    try {
      setSubmitting(true);
      await login(email, password);
    } catch (error: any) {
      const message = error?.response?.data?.message ?? 'No se pudo iniciar sesión';
      Alert.alert('Error', String(message));
    } finally {
      setSubmitting(false);
    }
  };

  const isDark = mode === 'dark';

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top + space.lg }]}>
      <View style={styles.header}>
        <View style={[styles.logoCircle, { backgroundColor: colors.accent }]}>
          <Text style={styles.logoLetter}>F</Text>
        </View>
        <View style={styles.headerText}>
          <Text style={[styles.appName, { color: colors.text }]}>FlorteApp</Text>
          <Text style={[styles.appSubtitle, { color: colors.muted }]}>Conecta y aprende con Florte</Text>
        </View>
        <TouchableOpacity
          onPress={toggle}
          style={[styles.themeToggle, { backgroundColor: colors.accentSoft }]}
          accessibilityLabel={isDark ? 'Activar tema claro' : 'Activar tema oscuro'}
        >
          <Ionicons
            name={isDark ? 'sunny-outline' : 'moon-outline'}
            size={24}
            color={isDark ? '#FBBF24' : colors.muted}
          />
        </TouchableOpacity>
      </View>

      <Text style={[styles.description, { color: colors.muted }]}>
        Ingresa a la red de aprendices del SENA para colaborar, crear proyectos y acceder a recursos.
      </Text>

      <View
        style={[
          styles.form,
          {
            backgroundColor: colors.background,
            borderColor: colors.glassBorderSubtle,
            shadowColor: isDark ? '#000' : '#000',
          },
        ]}
      >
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

        <Text style={[styles.label, { color: colors.muted }]}>Contraseña</Text>
        <TextInput
          style={[
            styles.input,
            {
              borderColor: colors.border,
              backgroundColor: isDark ? colors.background : '#fff',
              color: colors.text,
            },
          ]}
          placeholder="••••••••"
          placeholderTextColor={colors.muted}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <TouchableOpacity
          onPress={() => {
            void handleSubmit();
          }}
          style={[styles.primaryButton, { backgroundColor: colors.accent }, submitting && styles.primaryButtonDisabled]}
          disabled={submitting}
        >
          <Text style={styles.primaryButtonText}>{submitting ? 'Entrando...' : 'Iniciar sesión'}</Text>
        </TouchableOpacity>

        <View style={styles.linksRow}>
          <TouchableOpacity onPress={() => navigation.navigate('Register')}>
            <Text style={[styles.linkText, { color: colors.accent }]}>Crear cuenta</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')}>
            <Text style={[styles.linkText, { color: colors.accent }]}>Olvidé mi contraseña</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: space.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: space.md,
  },
  logoCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  logoLetter: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 20,
  },
  headerText: {
    flex: 1,
  },
  appName: {
    fontSize: font.screenTitle,
    fontWeight: '700',
  },
  appSubtitle: {
    fontSize: font.caption,
    marginTop: 2,
  },
  themeToggle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  description: {
    fontSize: font.bodySmall,
    marginBottom: space.lg,
    lineHeight: 20,
  },
  form: {
    borderRadius: radius.sheet,
    padding: space.md,
    borderWidth: StyleSheet.hairlineWidth,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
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
    marginTop: 4,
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
  linksRow: {
    marginTop: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  linkText: {
    fontSize: font.bodySmall,
    fontWeight: '600',
  },
});
