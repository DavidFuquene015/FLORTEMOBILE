import React, { useState } from 'react';
import { View, Image, StyleSheet, ActivityIndicator, type ImageStyle, type StyleProp } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';

type Props = {
  uri: string;
  style: StyleProp<ImageStyle>;
  resizeMode?: 'cover' | 'contain' | 'stretch' | 'center';
};

/** Imagen de post con placeholder y carga (evita “salto” visual). */
export const FeedPostImage: React.FC<Props> = ({ uri, style, resizeMode = 'cover' }) => {
  const { colors } = useTheme();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  return (
    <View style={[styles.wrap, style]}>
      {loading && !error ? (
        <View style={[styles.loader, { backgroundColor: colors.accentSoft }]}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      ) : null}
      <Image
        source={{ uri }}
        style={[StyleSheet.absoluteFill, { opacity: error ? 0 : 1 }]}
        resizeMode={resizeMode}
        onLoadStart={() => {
          setLoading(true);
          setError(false);
        }}
        onLoadEnd={() => setLoading(false)}
        onError={() => {
          setLoading(false);
          setError(true);
        }}
      />
      {error ? (
        <View style={[styles.loader, { backgroundColor: colors.accentSoft }]}>
          <Ionicons name="image-outline" size={40} color={colors.muted} />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    overflow: 'hidden',
    backgroundColor: '#1a1a1a',
  },
  loader: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
