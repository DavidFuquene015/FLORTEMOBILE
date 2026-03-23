import React from 'react';
import { TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';

/**
 * Botón de flecha atrás para volver al tab Inicio desde Chats o Comunidades.
 */
export const HeaderBackToHome: React.FC = () => {
  const navigation = useNavigation();
  const { colors } = useTheme();

  const goToInicio = () => {
    (navigation.getParent() as any)?.navigate('Inicio');
  };

  return (
    <TouchableOpacity
      onPress={goToInicio}
      style={{ padding: 8, marginLeft: 4 }}
      hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
      accessibilityLabel="Volver al inicio"
    >
      <Ionicons name="chevron-back" size={28} color={colors.text} />
    </TouchableOpacity>
  );
};
