import { createContext, useCallback, useContext, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View, type PressableProps, type StyleProp, type TextInputProps, type TextProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { entryText, entryToBase, type Entry } from '../lib/expr';
import { unitFor, type Category } from '../lib/units';
import { useStore } from '../store';
import { BOLD, FONT, useTheme, WIDE } from '../theme';
import { Icon, type IconName } from './icons';
import { show, useKeypad } from './keypad';

type TProps = TextProps & { size?: number; bold?: boolean; dim?: boolean; color?: string };
/** Roboto text. Sizes follow the Material 3 type scale: 12, 14, 16, 22, 24, 28, and 57. */
export function T({ size = 14, bold, dim, color, style, ...p }: TProps) {
  const c = useTheme();
  return <Text maxFontSizeMultiplier={1.4} {...p} style={[{ fontFamily: bold ? BOLD : FONT, fontSize: size, lineHeight: Math.round(size * (size > 30 ? 1.12 : size > 16 ? 1.3 : 1.43)), letterSpacing: size <= 16 ? 0.2 : 0, color: color ?? (dim ? c.onSurfaceVariant : c.onSurface) }, style]} />;
}
export const useWide = () => useWindowDimensions().width >= WIDE;

type TouchProps = Omit<PressableProps, 'style' | 'children'> & { ink: string; style?: StyleProp<ViewStyle>; children: ReactNode };
/** A touch target with the Material 3 state layer: 10% of the content color when pressed, and 8% when hovered. */
export function Touch({ ink, style, children, ...p }: TouchProps) {
  return (
    <Pressable accessibilityRole="button" {...p} style={[{ overflow: 'hidden' }, style]}>
      {({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => (
        <>
          {(pressed || hovered) && <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, pointerEvents: 'none', backgroundColor: ink, opacity: pressed ? 0.1 : 0.08 }} />}
          {children}
        </>
      )}
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  return <View style={[{ backgroundColor: c.surfaceContainerLow, borderRadius: 12, padding: 16 }, style]}>{children}</View>;
}
export function Heading({ children }: { children: ReactNode }) {
  return <T accessibilityRole="header" size={16} bold>{children}</T>;
}
export function IconButton({ name, label, onPress, color, fill }: { name: IconName; label: string; onPress: () => void; color?: string; fill?: boolean }) {
  const c = useTheme();
  const ink = color ?? c.onSurfaceVariant;
  return (
    <Touch ink={ink} accessibilityLabel={label} onPress={onPress} style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={name} color={ink} fill={fill} />
    </Touch>
  );
}
type ButtonKind = 'plain' | 'main' | 'tonal' | 'text' | 'danger';
export function Button({ title, onPress, kind = 'plain', style }: { title: string; onPress: () => void; kind?: ButtonKind; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  const [bg, ink] = { plain: ['transparent', c.primary], main: [c.primary, c.onPrimary], tonal: [c.secondaryContainer, c.onSecondaryContainer], text: ['transparent', c.primary], danger: ['transparent', c.error] }[kind];
  return (
    <Touch ink={ink} onPress={onPress} hitSlop={{ top: 4, bottom: 4 }}
      style={[{ minHeight: 40, paddingHorizontal: kind === 'text' || kind === 'danger' ? 12 : 24, paddingVertical: 8, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: bg, borderWidth: kind === 'plain' ? 1 : 0, borderColor: c.outline }, style]}>
      <T bold color={ink} style={{ textAlign: 'center' }}>{title}</T>
    </Touch>
  );
}
/** Material 3 assist chip. */
export function Chip({ title, onPress, style }: { title: string; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  return (
    <Touch ink={c.onSurface} onPress={onPress} hitSlop={{ top: 8, bottom: 8 }} style={[{ height: 32, borderRadius: 8, borderWidth: 1, borderColor: c.outlineVariant, alignItems: 'center', justifyContent: 'center' }, style]}>
      <T bold numberOfLines={1} maxFontSizeMultiplier={1.1}>{title}</T>
    </Touch>
  );
}
export function Segmented<V extends string>({ options, value, onChange, label }: { options: { id: V; label: string }[]; value: V; onChange: (v: V) => void; label: string }) {
  const c = useTheme();
  return (
    <View accessibilityLabel={label} style={{ flexDirection: 'row', borderWidth: 1, borderColor: c.outline, borderRadius: 20, overflow: 'hidden' }}>
      {options.map((o, i) => {
        const on = o.id === value;
        const ink = on ? c.onSecondaryContainer : c.onSurface;
        return (
          <Touch key={o.id} ink={ink} accessibilityState={{ selected: on }} onPress={() => onChange(o.id)} hitSlop={{ top: 4, bottom: 4 }}
            style={{ flex: 1, minHeight: 40, paddingHorizontal: 4, flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'center', borderLeftWidth: i ? 1 : 0, borderColor: c.outline, backgroundColor: on ? c.secondaryContainer : 'transparent' }}>
            {on && <Icon name="check" size={18} color={ink} />}
            <T bold color={ink} numberOfLines={1} maxFontSizeMultiplier={1.2}>{o.label}</T>
          </Touch>
        );
      })}
    </View>
  );
}
export function Dialog({ title, open, onClose, children, actions }: { title: string; open: boolean; onClose: () => void; children: ReactNode; actions: ReactNode }) {
  const c = useTheme();
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Pressable accessibilityLabel="Close dialog" onPress={onClose} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#00000052' }} />
        <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 400, maxHeight: '80%', backgroundColor: c.surfaceContainerHigh, borderRadius: 28, paddingVertical: 24, gap: 16 }}>
          <T accessibilityRole="header" size={24} style={{ paddingHorizontal: 24 }}>{title}</T>
          <View style={{ paddingHorizontal: 24, flexShrink: 1 }}>{children}</View>
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, paddingHorizontal: 24 }}>{actions}</View>
        </View>
      </View>
    </Modal>
  );
}

type ViewRef = ComponentRef<typeof View>;
const ScrollCtx = createContext<(target: ViewRef) => void>(() => {});
type ScreenProps = { title: string; onBack?: () => void; right?: ReactNode; fab?: { label: string; onPress: () => void }; children: ReactNode };
export function Screen({ title, onBack, right, fab, children }: ScreenProps) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const frame = useRef<ViewRef>(null);
  const y = useRef(0);
  const [scrolled, setScrolled] = useState(false);
  const reveal = useCallback((target: ViewRef) => {
    // Wait for the keypad to take its space, then scroll the field into the space that is left.
    setTimeout(() => {
      frame.current?.measureInWindow((_fx, fy, _fw, fh) => target.measureInWindow((_x, ty, _w, th) => {
        const over = ty + th + 12 - (fy + fh);
        const under = fy + 12 - ty;
        if (over > 0) scroll.current?.scrollTo({ y: y.current + over });
        else if (under > 0) scroll.current?.scrollTo({ y: y.current - under });
      }));
    }, 80);
  }, []);
  return (
    <View style={{ flex: 1, backgroundColor: c.surface }}>
      <View style={{ paddingTop: insets.top, backgroundColor: scrolled ? c.surfaceContainer : c.surface }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingLeft: onBack ? 4 : 16, paddingRight: 4, gap: 4 }}>
          {onBack && <IconButton name="back" label="Back" color={c.onSurface} onPress={onBack} />}
          <T accessibilityRole="header" size={22} numberOfLines={1} style={{ flex: 1 }}>{title}</T>
          {right}
        </View>
      </View>
      <View ref={frame} style={{ flex: 1 }} collapsable={false}>
        <ScrollCtx.Provider value={reveal}>
          <ScrollView ref={scroll} scrollEventThrottle={32} onScroll={(e) => { y.current = e.nativeEvent.contentOffset.y; setScrolled(y.current > 2); }}
            keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingTop: 4, paddingBottom: fab ? 96 : 32, gap: 16 }}>
            {children}
          </ScrollView>
        </ScrollCtx.Provider>
        {fab && (
          <View style={{ position: 'absolute', right: 16, bottom: 16, borderRadius: 16, boxShadow: '0px 3px 8px rgba(0,0,0,0.28)' }}>
            <Touch ink={c.onPrimaryContainer} onPress={fab.onPress} style={{ height: 56, borderRadius: 16, paddingLeft: 16, paddingRight: 20, flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: c.primaryContainer }}>
              <Icon name="add" color={c.onPrimaryContainer} />
              <T bold color={c.onPrimaryContainer}>{fab.label}</T>
            </Touch>
          </View>
        )}
      </View>
    </View>
  );
}

/** Material 3 filled text field, for names and codes. */
export function TextField({ label, style, ...p }: { label: string; style?: StyleProp<ViewStyle> } & Omit<TextInputProps, 'style'>) {
  const c = useTheme();
  const [on, setOn] = useState(false);
  return (
    <View style={[{ minHeight: 56, borderTopLeftRadius: 4, borderTopRightRadius: 4, paddingHorizontal: 16, paddingTop: 8, backgroundColor: c.surfaceContainerHighest, borderBottomWidth: on ? 2 : 1, paddingBottom: on ? 6 : 7, borderColor: on ? c.primary : c.onSurfaceVariant }, style]}>
      <T size={12} color={on ? c.primary : c.onSurfaceVariant}>{label}</T>
      <TextInput accessibilityLabel={label} placeholderTextColor={c.outline} selectionColor={c.primary} {...p}
        onFocus={() => setOn(true)} onBlur={() => setOn(false)}
        style={{ minHeight: 24, padding: 0, color: c.onSurface, fontFamily: FONT, fontSize: 16, minWidth: 0, outlineWidth: 0 }} />
    </View>
  );
}

type FieldProps = { id: string; group: string; label: string; cat: Category; entry?: Entry; onChange: (e: Entry) => void; placeholder?: string; calculated?: boolean; style?: StyleProp<ViewStyle> };
/** A Material 3 filled field for numbers. It opens the aviation keypad. */
export function NumField({ id, group, label, cat, entry, onChange, placeholder, calculated, style }: FieldProps) {
  const c = useTheme();
  const { state } = useStore();
  const kp = useKeypad();
  const reveal = useContext(ScrollCtx);
  const box = useRef<ViewRef>(null);
  const { fields } = kp;
  const on = kp.active === id;
  useEffect(() => { fields.set(id, { label, group, cat, entry, onChange }); });
  useEffect(() => () => { fields.delete(id); }, [fields, id]);
  useEffect(() => { if (on && box.current) reveal(box.current); }, [on, reveal]);
  // While typing, show exactly what was typed.
  const text = on ? kp.text : entryText(entry, cat, state.units);
  const bad = !on && text !== '' && entryToBase(entry, cat, state.units) === null;
  const unit = unitFor(cat, state.units).label;
  const result = calculated && !on;
  const line = bad ? c.error : on ? c.primary : result ? c.tertiary : c.onSurfaceVariant;
  return (
    <Pressable ref={box} accessibilityRole="button" accessibilityLabel={`${label}, ${text || 'empty'} ${unit}`} accessibilityHint="Opens the keypad" onPress={() => kp.open(id)}
      style={[{ minHeight: 56, borderTopLeftRadius: 4, borderTopRightRadius: 4, paddingHorizontal: 12, paddingTop: 8, paddingBottom: on ? 6 : 7, borderBottomWidth: on ? 2 : 1, borderColor: line, outlineColor: 'transparent', backgroundColor: result ? c.tertiaryContainer : c.surfaceContainerHighest }, style]}>
      <T size={12} color={bad ? c.error : on ? c.primary : result ? c.onTertiaryContainer : c.onSurfaceVariant}>{label}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <T size={18} color={bad ? c.error : text ? (result ? c.onTertiaryContainer : c.onSurface) : c.outline} numberOfLines={1} ellipsizeMode="head" style={{ flex: 1, minHeight: 24, fontVariant: ['tabular-nums'] }}>
          {text ? show(text) : on ? '' : placeholder ?? ''}{on ? <T size={18} color={c.primary}>|</T> : null}
        </T>
        {unit ? <T size={12} color={result ? c.onTertiaryContainer : c.onSurfaceVariant}>{unit}</T> : null}
      </View>
    </Pressable>
  );
}
