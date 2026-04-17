import { useColorScheme } from 'react-native';

export function useAppTheme() {
  const isDark = useColorScheme() === 'dark';

  return {
    isDark,
    primary: '#0CA789',
    bg: isDark ? '#121212' : '#FFFFFF',
    card: isDark ? '#1E1E1E' : '#FFFFFF',
    textMain: isDark ? '#FFFFFF' : '#1A1A1A',
    textSub: isDark ? '#AAAAAA' : '#666666',
    border: isDark ? '#333333' : '#E5E7EB',
    iconBg: isDark ? '#1F3430' : '#E8F5F1',
    inputBg: isDark ? '#1E1E1E' : '#FFFFFF',
    tagBg: isDark ? '#333333' : '#F5F5F5',
    progressBg: 'rgba(255,255,255,0.3)',
    btnDisabled: isDark ? '#333333' : 'rgba(255,255,255,0.4)',
    bottomSheet: isDark ? '#1C1C1E' : '#FFFFFF',
    cardOutline: isDark ? '#2A2A2A' : '#F0F0F0',
  };
}
