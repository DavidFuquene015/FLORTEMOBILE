import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../contexts/ThemeContext';
import { EmptyState } from '../components/ui/EmptyState';

const HEADER_HEIGHT = 60;

export const ChatsScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.content, { paddingTop: insets.top + HEADER_HEIGHT + 16, paddingBottom: insets.bottom + 90 }]}>
        <EmptyState
          icon="chatbubble-ellipses-outline"
          title="Chats"
          description="Aquí verás tus conversaciones con instructores y compañeros. Próximamente conectaremos los chats en tiempo real."
          compact
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flex: 1, paddingHorizontal: 16 },
});
