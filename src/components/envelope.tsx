import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { formatNumber, fromBase, unitFor } from '../lib/units';
import type { WbResult } from '../lib/wb';
import { useStore } from '../store';
import { BOLD, FONT, useTheme } from '../theme';

const W = 360;
const H = 270;
const nice = (span: number) => {
  const p = 10 ** Math.floor(Math.log10(span));
  return [0.2, 0.5, 1, 2, 5, 10].map((k) => k * p).find((s) => span / s <= 8) ?? span;
};
export function Envelope({ r, emptyWeight }: { r: WbResult; emptyWeight: number }) {
  const c = useTheme();
  const { state } = useStore();
  const [w, setW] = useState(0);
  const env = r.envelope;
  if (!env.length) return null;
  const uw = unitFor('weight', state.units);
  const ua = unitFor('arm', state.units);
  const X = (v: number) => fromBase(v, ua);
  const Y = (v: number) => fromBase(v, uw);
  const low = env[0];
  const top = env[env.length - 1];
  const floor = Math.min(emptyWeight || low.weight * 0.8, low.weight * 0.9);
  const cs = r.conditions;
  const xs = [...env.flatMap((e) => [e.fwd, e.aft]), ...cs.map((k) => k.cg)].map(X);
  const ys = [floor, top.weight, ...cs.map((k) => k.weight)].map(Y);
  const pad = (a: number[], f: number) => { const lo = Math.min(...a); const hi = Math.max(...a); const d = (hi - lo || 1) * f; return [lo - d, hi + d]; };
  const [x0, x1] = pad(xs, 0.12);
  const [y0, y1] = pad(ys, 0.1);
  const px = (v: number) => 50 + ((v - x0) / (x1 - x0)) * (W - 62);
  const py = (v: number) => H - 40 - ((v - y0) / (y1 - y0)) * (H - 52);
  const ticks = (a: number, b: number) => { const s = nice(b - a); const out: number[] = []; for (let v = Math.ceil(a / s) * s; v <= b; v += s) out.push(v); return { out, d: s < 1 ? 1 : 0 }; };
  const tx = ticks(x0, x1);
  const ty = ticks(y0, y1);
  const poly = [[low.fwd, floor], ...env.map((e) => [e.fwd, e.weight]), ...[...env].reverse().map((e) => [e.aft, e.weight]), [low.aft, floor]];
  const width = Math.min(w, 560);
  const txt = { fontFamily: FONT, fontSize: 11, fill: c.onSurfaceVariant };
  const pts = cs.map((k) => ({ x: px(X(k.cg)), y: py(Y(k.weight)), bad: k.problems.length > 0 }));
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Center of gravity limits chart with takeoff, landing, and zero fuel points" onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ alignItems: 'center', minHeight: 100 }}>
      {width > 0 && (
        <Svg width={width} height={(width * H) / W} viewBox={`0 0 ${W} ${H}`}>
          {tx.out.map((v) => <G key={`x${v}`}><Line x1={px(v)} x2={px(v)} y1={12} y2={H - 40} stroke={c.outlineVariant} /><SvgText {...txt} x={px(v)} y={H - 25} textAnchor="middle">{formatNumber(v, tx.d)}</SvgText></G>)}
          {ty.out.map((v) => <G key={`y${v}`}><Line x1={50} x2={W - 12} y1={py(v)} y2={py(v)} stroke={c.outlineVariant} /><SvgText {...txt} x={45} y={py(v) + 4} textAnchor="end">{formatNumber(v, ty.d)}</SvgText></G>)}
          <Polygon points={poly.map(([a, b]) => `${px(X(a))},${py(Y(b))}`).join(' ')} fill={c.primaryContainer} fillOpacity={0.75} stroke={c.primary} strokeWidth={2} />
          <Path d={`M${pts.map((p) => `${p.x} ${p.y}`).join('L')}`} stroke={c.onSurfaceVariant} strokeDasharray="4 3" fill="none" />
          {pts.map((p, i) => {
            const col = p.bad ? c.error : c.tertiary;
            return i === 0 ? <Circle key={i} cx={p.x} cy={p.y} r={7} fill={col} />
              : i === 1 ? <Rect key={i} x={p.x - 6} y={p.y - 6} width={12} height={12} fill={col} />
              : <Polygon key={i} points={`${p.x},${p.y - 7} ${p.x + 7},${p.y + 6} ${p.x - 7},${p.y + 6}`} fill={col} />;
          })}
          <SvgText {...txt} x={(W + 38) / 2} y={H - 7} textAnchor="middle">{`CG (${ua.label})`}</SvgText>
          <SvgText {...txt} fontFamily={BOLD} x={54} y={24}>{uw.label}</SvgText>
        </Svg>
      )}
    </View>
  );
}
/** The same marker shapes as the chart, for the result rows. */
export function Marker({ index, color }: { index: number; color: string }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16">
      {index === 0 ? <Circle cx={8} cy={8} r={7} fill={color} /> : index === 1 ? <Rect x={2} y={2} width={12} height={12} fill={color} /> : <Polygon points="8,1 15,14 1,14" fill={color} />}
    </Svg>
  );
}
