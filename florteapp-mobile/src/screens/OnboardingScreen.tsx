import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Dimensions,
  TouchableOpacity,
  type NativeSyntheticEvent,
  type NativeScrollEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { font, radius, space } from '../theme/typography';

const { width: SCREEN_W } = Dimensions.get('window');

const SLIDES = [
  {
    key: 'feed',
    icon: 'images-outline' as const,
    title: 'Tu feed de aprendizaje',
    body: 'Comparte avances, dudas y recursos con aprendices e instructores, como en una red social pensada para el SENA.',
  },
  {
    key: 'groups',
    icon: 'people-outline' as const,
    title: 'Comunidades y canales',
    body: 'Únete a espacios por programa o interés, conversa en canales y mantén el trabajo colaborativo ordenado.',
  },
  {
    key: 'projects',
    icon: 'briefcase-outline' as const,
    title: 'Proyectos y portafolio',
    body: 'Registra tus proyectos, estados y enlaces a repositorios para que tu esfuerzo sea visible.',
  },
];

type Props = {
  onComplete: () => void;
};

export const OnboardingScreen: React.FC<Props> = ({ onComplete }) => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const listRef = useRef<FlatList>(null);
  const [index, setIndex] = useState(0);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    const i = Math.round(x / SCREEN_W);
    if (i !== index && i >= 0 && i < SLIDES.length) setIndex(i);
  };

  const goNext = () => {
    if (index < SLIDES.length - 1) {
      listRef.current?.scrollToIndex({ index: index + 1, animated: true });
    } else {
      onComplete();
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onComplete} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <Text style={[styles.skip, { color: colors.muted }]}>Saltar</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.key}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        getItemLayout={(_, i) => ({ length: SCREEN_W, offset: SCREEN_W * i, index: i })}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width: SCREEN_W }]}>
            <View style={[styles.iconCircle, { backgroundColor: colors.accentSoft }]}>
              <Ionicons name={item.icon} size={56} color={colors.accent} />
            </View>
            <Text style={[styles.slideTitle, { color: colors.text }]}>{item.title}</Text>
            <Text style={[styles.slideBody, { color: colors.muted }]}>{item.body}</Text>
          </View>
        )}
      />

      <View style={[styles.footer, { paddingBottom: insets.bottom + space.md }]}>
        <View style={styles.dots}>
          {SLIDES.map((s, i) => (
            <View
              key={s.key}
              style={[
                styles.dot,
                { backgroundColor: i === index ? colors.accent : colors.border },
                i > 0 && { marginLeft: 8 },
              ]}
            />
          ))}
        </View>
        <TouchableOpacity
          style={[styles.primary, { backgroundColor: colors.accent }]}
          onPress={goNext}
          activeOpacity={0.9}
        >
          <Text style={styles.primaryText}>{index < SLIDES.length - 1 ? 'Siguiente' : 'Empezar'}</Text>
          <Ionicons name="arrow-forward" size={20} color="#fff" style={styles.primaryIcon} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  skip: { fontSize: font.bodySmall, fontWeight: '600' },
  slide: {
    flex: 1,
    paddingHorizontal: space.lg,
    paddingTop: 24,
    alignItems: 'center',
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.lg,
  },
  slideTitle: {
    fontSize: font.screenTitle,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: space.sm,
  },
  slideBody: {
    fontSize: font.body,
    lineHeight: 24,
    textAlign: 'center',
    maxWidth: 320,
  },
  footer: { paddingHorizontal: space.lg },
  dots: { flexDirection: 'row', justifyContent: 'center', marginBottom: space.md },
  dot: { width: 8, height: 8, borderRadius: 4 },
  primary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: radius.input,
  },
  primaryText: { color: '#fff', fontSize: font.body, fontWeight: '700' },
  primaryIcon: { marginLeft: 8 },
});
