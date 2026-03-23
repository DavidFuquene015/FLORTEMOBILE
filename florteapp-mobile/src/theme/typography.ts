/**
 * Escala tipográfica y radios unificados para toda la app.
 */

export const font = {
  /** Título de pantalla principal */
  screenTitle: 22,
  /** Secciones dentro de pantalla */
  section: 17,
  /** Cuerpo estándar */
  body: 15,
  bodySmall: 14,
  /** Etiquetas de campo, tabs pequeños */
  label: 12,
  caption: 11,
} as const;

export const radius = {
  input: 15,
  card: 16,
  sheet: 20,
  pill: 999,
} as const;

export const space = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 24,
} as const;
