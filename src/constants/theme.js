/**
 * One shared theme for the whole app so every screen looks consistent
 * (part of the "readable and consistent UI" criterion).
 * Mood: a cosy, dark "secret cinema room" with warm golden accents.
 */
export const colors = {
  background: '#120E1F', // deep night purple — the room
  surface: '#1E1832', // cards
  surfaceAlt: '#2A2245', // inputs / chips
  border: '#3A3060',
  primary: '#F5B942', // popcorn gold
  primaryText: '#1B1405',
  accent: '#9B7BFF', // soft violet
  cloud: '#4FC3F7', // used on the Firestore (cloud) tab
  text: '#F4F1FF',
  textMuted: '#A79FC4',
  success: '#4ADE80',
  danger: '#FF6B81',
  warning: '#FBBF24',
  star: '#FFD166',
  starEmpty: '#4A4170',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 18,
  pill: 999,
};

export const font = {
  title: 26,
  heading: 18,
  body: 15,
  small: 13,
  tiny: 11,
};
