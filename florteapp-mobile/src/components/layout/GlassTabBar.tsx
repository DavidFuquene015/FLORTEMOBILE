import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';

const GLASS_RADIUS = 24;
const BORDER_OPACITY = 0.2;

export const GlassTabBar: React.FC<BottomTabBarProps> = ({ state, descriptors, navigation }) => {
  const insets = useSafeAreaInsets();
  const { mode, colors } = useTheme();
  const isDark = mode === 'dark';

  const focusedRoute = state.routes[state.index];
  const focusedOptions = focusedRoute ? descriptors[focusedRoute.key]?.options : undefined;
  const tabBarStyle = focusedOptions?.tabBarStyle as { display?: string } | undefined;
  if (tabBarStyle?.display === 'none') {
    return null;
  }

  const borderColor = isDark
    ? `rgba(255, 255, 255, ${BORDER_OPACITY})`
    : `rgba(0, 0, 0, ${BORDER_OPACITY})`;

  return (
    <View
      style={[
        styles.wrapper,
        {
          paddingBottom: insets.bottom + 8,
          paddingTop: 10,
          borderTopColor: borderColor,
        },
      ]}
    >
      <BlurView
        intensity={Platform.OS === 'ios' ? 80 : 100}
        tint={isDark ? 'dark' : 'light'}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.tabs}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;
          const label = options.title ?? route.name;
          const icon = options.tabBarIcon
            ? options.tabBarIcon({
                focused: isFocused,
                color: isFocused ? colors.accent : colors.muted,
                size: 22,
              })
            : null;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          return (
            <TouchableOpacity
              key={route.key}
              onPress={onPress}
              style={styles.tab}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
            >
              <View style={styles.iconColumn}>
                {icon}
                <View style={styles.dotTrack}>
                  {isFocused ? (
                    <View style={[styles.activeDot, { backgroundColor: colors.accent }]} />
                  ) : (
                    <View style={styles.dotPlaceholder} />
                  )}
                </View>
              </View>
              <Text
                style={[
                  styles.label,
                  { color: isFocused ? colors.accent : colors.muted },
                  isFocused && styles.labelFocused,
                ]}
                numberOfLines={1}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: GLASS_RADIUS,
    borderTopRightRadius: GLASS_RADIUS,
    overflow: 'hidden',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tabs: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  iconColumn: {
    alignItems: 'center',
    minHeight: 30,
  },
  dotTrack: {
    height: 5,
    marginTop: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  dotPlaceholder: {
    width: 4,
    height: 4,
  },
  label: {
    fontSize: 11,
    marginTop: 2,
  },
  labelFocused: {
    fontWeight: '600',
  },
});
