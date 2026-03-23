import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { font, radius, space } from '../../theme/typography';

type IconName = ComponentProps<typeof Ionicons>['name'];

type Props = {
  icon: IconName;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Menos padding vertical (listas dentro de scroll) */
  compact?: boolean;
};

export const EmptyState: React.FC<Props> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  compact,
}) => {
  const { colors } = useTheme();
  return (
    <View style={[styles.wrap, compact && styles.wrapCompact]}>
      <View style={[styles.circle, { backgroundColor: colors.accentSoft }]}>
        <Ionicons name={icon} size={compact ? 36 : 44} color={colors.accent} />
      </View>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      {description ? (
        <Text style={[styles.desc, { color: colors.muted }]}>{description}</Text>
      ) : null}
      {actionLabel && onAction ? (
        <TouchableOpacity
          style={[styles.cta, { borderColor: colors.accent }]}
          onPress={onAction}
          activeOpacity={0.8}
        >
          <Text style={[styles.ctaText, { color: colors.accent }]}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: space.md,
  },
  wrapCompact: { paddingVertical: 28 },
  circle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.sm,
  },
  title: {
    fontSize: font.section,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: space.xs,
  },
  desc: {
    fontSize: font.bodySmall,
    lineHeight: 21,
    textAlign: 'center',
    maxWidth: 300,
    marginBottom: space.md,
  },
  cta: {
    paddingVertical: 12,
    paddingHorizontal: space.lg,
    borderRadius: radius.input,
    borderWidth: 2,
  },
  ctaText: { fontSize: font.bodySmall, fontWeight: '700' },
});
