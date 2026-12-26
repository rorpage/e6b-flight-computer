import { useColorScheme } from 'react-native';
import { useStore } from './store';

/**
 * Material 3 color roles (tonal spot scheme), generated with Google's material-color-utilities from #174A94.
 * Primary marks what you enter and tertiary marks what is calculated.
 * good, warn, and ground are extra colors, shifted toward the same source color.
 */
const light = {
  dark: false,
  primary: '#435E91',
  onPrimary: '#FFFFFF',
  primaryContainer: '#D8E2FF',
  onPrimaryContainer: '#2A4678',
  secondaryContainer: '#DBE2F9',
  onSecondaryContainer: '#3F4759',
  tertiary: '#715574',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#FBD7FC',
  onTertiaryContainer: '#583E5B',
  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#93000A',
  surface: '#F9F9FF',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#F3F3FA',
  surfaceContainer: '#EDEDF4',
  surfaceContainerHigh: '#E8E7EE',
  surfaceContainerHighest: '#E2E2E9',
  onSurface: '#1A1B20',
  onSurfaceVariant: '#44474F',
  outline: '#74777F',
  outlineVariant: '#C4C6D0',
  inverseSurface: '#2F3036',
  inverseOnSurface: '#F0F0F7',
  good: '#006C4C',
  warn: '#96491E',
  ground: '#CBE5BD',
  goodContainer: '#CFE9DB',
  onGoodContainer: '#0B5138',
  warnContainer: '#FFDBCC',
  onWarnContainer: '#773207',
};
const dark: typeof light = {
  dark: true,
  primary: '#ADC6FF',
  onPrimary: '#0F2F60',
  primaryContainer: '#2A4678',
  onPrimaryContainer: '#D8E2FF',
  secondaryContainer: '#3F4759',
  onSecondaryContainer: '#DBE2F9',
  tertiary: '#DEBCDF',
  onTertiary: '#402843',
  tertiaryContainer: '#583E5B',
  onTertiaryContainer: '#FBD7FC',
  error: '#FFB4AB',
  onError: '#690005',
  errorContainer: '#93000A',
  onErrorContainer: '#FFDAD6',
  surface: '#111318',
  surfaceContainerLowest: '#0C0E13',
  surfaceContainerLow: '#1A1B20',
  surfaceContainer: '#1E1F25',
  surfaceContainerHigh: '#282A2F',
  surfaceContainerHighest: '#33353A',
  onSurface: '#E2E2E9',
  onSurfaceVariant: '#C4C6D0',
  outline: '#8E9099',
  outlineVariant: '#44474F',
  inverseSurface: '#E2E2E9',
  inverseOnSurface: '#2F3036',
  good: '#7FD8B0',
  warn: '#FFB693',
  ground: '#2F4A2B',
  goodContainer: '#0B5138',
  onGoodContainer: '#CFE9DB',
  warnContainer: '#773207',
  onWarnContainer: '#FFDBCC',
};
export type Theme = typeof light;

export function useTheme(): Theme {
  const system = useColorScheme();
  const { state } = useStore();
  const mode = state.theme === 'system' ? system : state.theme;
  return mode === 'dark' ? dark : light;
}
export const FONT = 'Roboto_400Regular';
export const BOLD = 'Roboto_500Medium';
export const WIDE = 820;
