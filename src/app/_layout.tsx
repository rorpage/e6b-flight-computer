import { Roboto_400Regular } from '@expo-google-fonts/roboto/400Regular';
import { Roboto_500Medium } from '@expo-google-fonts/roboto/500Medium';
import { useFonts } from 'expo-font';
import { router, usePathname } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { StatusBar } from 'expo-status-bar';
import { Pressable, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '../components/icons';
import { Keypad, KeypadProvider, useKeypad } from '../components/keypad';
import { TimerAlarm } from '../components/timer';
import { T, useWide } from '../components/ui';
import { StoreProvider } from '../store';
import { useTheme } from '../theme';

const TABS = [
  { href: '/', label: 'Home', icon: 'home' },
  { href: '/functions', label: 'Functions', icon: 'functions' },
  { href: '/convert', label: 'Convert', icon: 'convert' },
  { href: '/balance', label: 'Balance', icon: 'balance' },
  { href: '/settings', label: 'Settings', icon: 'settings' },
] as const satisfies readonly { href: string; label: string; icon: IconName }[];

function Nav({ side }: { side: boolean }) {
  const c = useTheme();
  const path = usePathname();
  const insets = useSafeAreaInsets();
  return (
    <View accessibilityRole="tablist" style={side
      ? { width: 88 + insets.left, paddingLeft: insets.left, paddingTop: insets.top + 12, gap: 6, backgroundColor: c.surface }
      : { flexDirection: 'row', paddingBottom: insets.bottom, backgroundColor: c.surfaceContainer }}>
      {TABS.map((t) => {
        const on = t.href === '/' ? path === '/' : path.startsWith(t.href);
        const ink = on ? c.onSecondaryContainer : c.onSurfaceVariant;
        return (
          <Pressable key={t.href} accessibilityRole="tab" accessibilityLabel={t.label} accessibilityState={{ selected: on }} onPress={() => (on ? path !== t.href && router.dismissTo(t.href) : router.navigate(t.href))}
            style={{ flex: side ? undefined : 1, alignItems: 'center', gap: 4, paddingTop: side ? 6 : 12, paddingBottom: side ? 6 : 16 }}>
            <View style={{ width: side ? 56 : 64, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.secondaryContainer : 'transparent' }}>
              <Icon name={t.icon} color={ink} fill={on} />
            </View>
            <T size={12} bold color={on ? c.onSurface : c.onSurfaceVariant} numberOfLines={1} maxFontSizeMultiplier={1.1}>{t.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}
function Frame() {
  const c = useTheme();
  const wide = useWide();
  const { active } = useKeypad();
  return (
    <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column', backgroundColor: c.surface }}>
      <StatusBar style={c.dark ? 'light' : 'dark'} />
      <TimerAlarm />
      {wide && <Nav side />}
      <View style={{ flex: 1 }}>
        <View style={{ flex: 1 }}>
          <Tabs tabBar={() => null} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.surface } }}>
            <Tabs.Screen name="index" options={{ title: 'E6B Flight Computer' }} />
            <Tabs.Screen name="functions" options={{ title: 'Functions' }} />
            <Tabs.Screen name="convert" options={{ title: 'Convert' }} />
            <Tabs.Screen name="balance" options={{ title: 'Weight and Balance' }} />
            <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
          </Tabs>
        </View>
        {active ? <Keypad /> : null}
      </View>
      {!wide && !active && <Nav side={false} />}
    </View>
  );
}
export default function RootLayout() {
  const [loaded, error] = useFonts({ Roboto_400Regular, Roboto_500Medium });
  if (!loaded && !error) return null;
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <KeypadProvider>
          <Frame />
        </KeypadProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
