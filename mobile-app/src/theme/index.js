export const palette = {
  primary: '#0f6b3a',       // deep green
  primaryDark: '#0b4f2b',
  accent: '#0ea66c',
  warning: '#fd7e14',
  success: '#1e8f4f',
  info: '#0c7a8a',
  danger: '#dc3545',
  background: '#f3f7f4',
  surface: '#ffffff',
  text: '#12231b',
  subtext: '#5b6a63',
  border: '#d9e3dc',
};

export const typography = {
  title: { fontSize: 24, fontWeight: '700', color: palette.text },
  subtitle: { fontSize: 16, fontWeight: '500', color: palette.subtext },
  body: { fontSize: 14, color: palette.text },
  caption: { fontSize: 12, color: palette.subtext },
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
};

export const spacing = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
};

export const shadow = {
  card: {
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
};

export const appTheme = {
  colors: palette,
  typography,
  radius,
  spacing,
  shadow,
};
