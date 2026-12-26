import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { CONVERSIONS } from '../lib/conversions';
import { findFn, FUNCTIONS } from '../lib/functions';
import { useTheme } from '../theme';
import { ConversionList, FavoriteButton, FunctionList, openItem, type Kind } from './catalog';
import { ConversionDetail } from './conversion-detail';
import { FunctionDetail } from './function-detail';
import { Card, Screen, T, useWide } from './ui';

/** The list, the detail, or both side by side on a wide screen. */
export function Panes({ kind, id }: { kind: Kind; id?: string }) {
  const c = useTheme();
  const wide = useWide();
  const isFn = kind === 'fn';
  const shownId = id ?? (wide ? (isFn ? FUNCTIONS[0].id : CONVERSIONS[0].id) : undefined);
  const fn = isFn && shownId ? findFn(shownId) : undefined;
  const conv = !isFn && shownId ? CONVERSIONS.find((x) => x.id === shownId) : undefined;
  const select = (next: string) => (wide && id ? router.setParams({ id: next }) : openItem(kind, next));
  const List = isFn ? FunctionList : ConversionList;
  const list = <Screen title={isFn ? 'Functions' : 'Conversions'}><List selected={wide ? shownId : undefined} onSelect={select} /></Screen>;
  if (!shownId) return list;
  const item = fn ?? conv;
  const body: ReactNode = fn ? <FunctionDetail key={fn.id} fn={fn} /> : conv ? <ConversionDetail key={conv.id} conv={conv} /> : <Card><T>This page does not exist.</T></Card>;
  const detail = (
    <Screen key={shownId} title={item?.title ?? 'Not found'} onBack={wide ? undefined : () => router.dismissTo(isFn ? '/functions' : '/convert')} right={item && <FavoriteButton item={`${kind}:${item.id}`} />}>
      {body}
    </Screen>
  );
  if (!wide) return detail;
  return (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      <View style={{ width: 330, borderRightWidth: 1, borderColor: c.outlineVariant }}>{list}</View>
      <View style={{ flex: 1 }}>{detail}</View>
    </View>
  );
}
