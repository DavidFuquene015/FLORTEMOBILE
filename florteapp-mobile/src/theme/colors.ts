/**
 * Paleta global FlorteApp — paridad exacta con la versión web.
 * Modo claro: fondos limpios y luminosos; modo oscuro: fondos profundos.
 */

export const lightColors = {
  background: '#ffffff',
  surface: 'rgba(255, 255, 255, 0.75)',
  text: '#1a1a1a',
  muted: 'rgba(60, 60, 60, 0.72)',
  border: 'rgba(255, 255, 255, 0.35)',
  accent: '#39A900',
  accentSoft: 'rgba(57, 169, 0, 0.18)',
  /** Borde cristal en modo claro */
  glassBorder: 'rgba(255, 255, 255, 0.5)',
  glassBorderSubtle: 'rgba(0, 0, 0, 0.08)',
} as const;

export const darkColors = {
  background: '#0f0f0f',
  surface: 'rgba(30, 30, 30, 0.7)',
  text: '#e8e8e8',
  muted: 'rgba(170, 170, 170, 0.65)',
  border: 'rgba(255, 255, 255, 0.03)',
  accent: '#5BD116',
  accentSoft: 'rgba(91, 209, 22, 0.12)',
  /** Borde cristal en modo oscuro */
  glassBorder: 'rgba(255, 255, 255, 0.12)',
  glassBorderSubtle: 'rgba(0, 0, 0, 0.2)',
} as const;

/** Unión claro | oscuro (mismas claves; literales distintos por modo). */
export type ThemeColors = typeof lightColors | typeof darkColors;

export const themeColors = {
  light: lightColors,
  dark: darkColors,
} as const;
