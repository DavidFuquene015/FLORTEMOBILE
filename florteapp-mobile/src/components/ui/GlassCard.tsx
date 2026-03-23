import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { useTheme } from '../../contexts/ThemeContext';

const GLASS_RADIUS = 24;
const GLASS_BORDER_OPACITY = 0.2;

interface GlassCardProps {
  children: React.ReactNode;
  style?: object;
}

export const GlassCard: React.FC<GlassCardProps> = ({ children, style }) => {
  const { mode } = useTheme();
  const isDark = mode === 'dark';
  const borderColor = isDark
    ? `rgba(255, 255, 255, ${GLASS_BORDER_OPACITY})`
    : `rgba(0, 0, 0, ${GLASS_BORDER_OPACITY})`;

  return (
    <View style={[styles.outer, { borderColor }, style]}>
      <BlurView
        intensity={Platform.OS === 'ios' ? 60 : 80}
        tint={isDark ? 'dark' : 'light'}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.inner}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  outer: {
    borderRadius: GLASS_RADIUS,
    overflow: 'hidden',
    borderWidth: 1,
  },
  inner: {
    padding: 16,
    borderRadius: GLASS_RADIUS,
  },
});
