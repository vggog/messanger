// "Ember" design — the same tokens as web and desktop (desktop/src/index.css, web/src/index.css).
// Keep the values in sync when changing one of them.

export type Scheme = 'dark' | 'light'

type ColorPair = readonly [string, string]
type NumberPair = readonly [number, number]

const dark = {
  bg: '#0e1014',
  surface: '#15181e',
  surface2: '#1c2028',
  surface3: '#252a34',
  border: '#272c36',
  borderStrong: '#353b47',
  text: '#eceef2',
  textSoft: '#c3c8d2',
  muted: '#858c9a',
  accent: '#ff6a3d',
  accent2: '#ffa24c',
  accentSoft: 'rgba(255,122,69,0.14)',
  danger: '#ff5d6c',
  dangerSoft: 'rgba(255,93,108,0.14)',
  success: '#3ccf91',
  bubbleTheirs: '#1f232c',
  bubbleMineMuted: 'rgba(255,255,255,0.75)',
  chatBg: '#111318',
  white: '#ffffff',
  /** Buttons, send button, brand mark. */
  accentGradient: ['#ffa24c', '#ff6a3d'] as ColorPair,
  /** Outgoing message bubble. */
  bubbleMineGradient: ['#ff8a45', '#ff5a3c'] as ColorPair,
  glowOpacity: [0.16, 0.13] as NumberPair,
}

export type Palette = typeof dark

const light: Palette = {
  bg: '#f3f0ea',
  surface: '#fbfaf7',
  surface2: '#f1ede6',
  surface3: '#e7e2d9',
  border: '#e4dfd6',
  borderStrong: '#d4cec3',
  text: '#1c1e23',
  textSoft: '#3e424b',
  muted: '#7a7f8a',
  accent: '#f05a28',
  accent2: '#ff9a3c',
  accentSoft: 'rgba(240,90,40,0.10)',
  danger: '#e0384a',
  dangerSoft: 'rgba(224,56,74,0.10)',
  success: '#1fa671',
  bubbleTheirs: '#ffffff',
  bubbleMineMuted: 'rgba(255,255,255,0.8)',
  chatBg: '#efebe4',
  white: '#ffffff',
  accentGradient: ['#ff9a3c', '#f05a28'] as ColorPair,
  bubbleMineGradient: ['#ff8a45', '#f0532a'] as ColorPair,
  glowOpacity: [0.14, 0.1] as NumberPair,
}

export const palettes: Record<Scheme, Palette> = { dark, light }

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
}

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
}

export function cardShadow(scheme: Scheme) {
  return {
    shadowColor: scheme === 'dark' ? '#000' : '#3c2d1e',
    shadowOpacity: scheme === 'dark' ? 0.25 : 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  }
}

export function accentShadow(colors: Palette) {
  return {
    shadowColor: colors.accent,
    shadowOpacity: 0.45,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  }
}
