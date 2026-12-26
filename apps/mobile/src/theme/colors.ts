export const colors = {
  light: {
    primary: '#A8D5BA',
    secondary: '#F7D1E0',
    accent: '#B8D4E3',
    background: '#FFF8F0',
    surface: '#FFFFFF',
    text: '#2D3436',
    textSecondary: '#636E72',
    success: '#55EFC4',
    warning: '#FDCB6E',
    error: '#FF7675',
    border: '#E8E0D8',
    // Para texto e iconos: los tonos pastel de arriba no se leen sobre fondo claro.
    primaryText: '#2A6B4A',
    errorText: '#B3322F',
    warningText: '#8A5A00',
    accentText: '#2F6480',
    // Texto sobre primary, secondary, accent, success, warning o error.
    onColor: '#1A1A1A',
  },
  dark: {
    primary: '#7BBF9A',
    secondary: '#D4A8B8',
    accent: '#8FB8C8',
    background: '#1A1A2E',
    surface: '#16213E',
    text: '#E0E0E0',
    textSecondary: '#A0A0B0',
    success: '#45B894',
    warning: '#D4A84E',
    error: '#D45A58',
    border: '#2A2A3E',
    primaryText: '#8FD0AD',
    errorText: '#F29A97',
    warningText: '#E8C06A',
    accentText: '#A9CDDB',
    onColor: '#1A1A1A',
  },
}

export type ThemeColors = typeof colors.light
