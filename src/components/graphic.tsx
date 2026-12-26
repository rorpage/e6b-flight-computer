import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import type { Graphic as Spec, Q } from '../lib/functions';
import { withUnit } from '../lib/units';
import { useStore } from '../store';
import { BOLD, FONT, useTheme, type Theme } from '../theme';

const W = 340;
const H = 200;
const rad = (d: number) => (d * Math.PI) / 180;
type P = [number, number];
type Ctx = { c: Theme; fmt: (q: Q) => string };

function Label({ x, y, children, color, bold, anchor = 'start', size = 12 }: { x: number; y: number; children: string; color: string; bold?: boolean; anchor?: 'start' | 'middle' | 'end'; size?: number }) {
  return <SvgText x={x} y={y} fill={color} fontFamily={bold ? BOLD : FONT} fontSize={size} textAnchor={anchor}>{children}</SvgText>;
}
function Arrow({ a, b, color, width = 2.5, dash }: { a: P; b: P; color: string; width?: number; dash?: string }) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  if (len < 1) return null;
  const s = Math.min(9, len);
  const [ux, uy] = [dx / len, dy / len];
  const base: P = [b[0] - ux * s, b[1] - uy * s];
  const pts = [b, [base[0] - uy * s * 0.45, base[1] + ux * s * 0.45], [base[0] + uy * s * 0.45, base[1] - ux * s * 0.45]];
  return (
    <G>
      <Line x1={a[0]} y1={a[1]} x2={base[0]} y2={base[1]} stroke={color} strokeWidth={width} strokeDasharray={dash} />
      <Polygon points={pts.map((p) => p.join(',')).join(' ')} fill={color} />
    </G>
  );
}
const Plane = ({ x, y, rot, color, k = 1 }: { x: number; y: number; rot: number; color: string; k?: number }) => (
  <Path transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`} fill={color} d="M0-11 1.8-6 1.8-2.5 11 1.5 11 4 1.8 2.2 1.2 8 4.5 10.2 4.5 12 0 11-4.5 12-4.5 10.2-1.2 8-1.8 2.2-11 4-11 1.5-1.8-2.5-1.8-6z" />
);
/** Side view, nose to the right. */
const PlaneSide = ({ x, y, rot = 0, color }: { x: number; y: number; rot?: number; color: string }) => (
  <Path transform={`translate(${x} ${y}) rotate(${rot})`} fill={color} d="M15 0C13-3 7-4 2-4L-11-2.5-15-9-17.500-9-16 1C-9 3.500 9 4 15 0z" />
);
const Legend = ({ rows, x, y, k }: { rows: { q: Q; color: string }[]; x: number; y: number; k: Ctx }) => (
  <>{rows.map(({ q, color }, i) => (
    <G key={q.label}>
      <Rect x={x} y={y + i * 38 - 8} width={3} height={28} fill={color} />
      <Label x={x + 9} y={y + i * 38 + 2} color={k.c.onSurfaceVariant} size={11}>{q.label}</Label>
      <Label x={x + 9} y={y + i * 38 + 18} color={k.c.onSurface} bold size={13}>{k.fmt(q)}</Label>
    </G>
  ))}</>
);
const toneOf = (q: Q, c: Theme) => (q.tone === 'in' ? c.primary : q.tone === 'out' ? c.tertiary : c.onSurfaceVariant);

function Levels({ s, k }: { s: Extract<Spec, { kind: 'levels' }>; k: Ctx }) {
  const vals = [...s.levels.map((l) => l.value), ...(s.ground === undefined ? [0] : [s.ground])];
  const lo = Math.min(...vals);
  const span = Math.max(Math.max(...vals) - lo, 1);
  const top = s.cloudAt === undefined ? 30 : 52;
  const y = (v: number) => 172 - ((v - lo) / span) * (172 - top);
  const sorted = [...s.levels].sort((a, b) => a.value - b.value);
  // Keep labels at least 30 units apart, first pushing up and then back down from the top edge.
  const ly = sorted.map((l) => y(l.value));
  for (let i = 1; i < ly.length; i++) ly[i] = Math.min(ly[i], ly[i - 1] - 30);
  if (ly.length && ly[ly.length - 1] < 22) {
    ly[ly.length - 1] = 22;
    for (let i = ly.length - 2; i >= 0; i--) ly[i] = Math.max(ly[i], ly[i + 1] + 30);
  }
  const g = y(s.ground ?? lo);
  const cl = s.cloudAt === undefined ? null : y(s.cloudAt);
  return (
    <>
      <Path d={`M10 ${g} Q40 ${g - 5} 70 ${g} T130 ${g} L175 ${g} V${H} H10z`} fill={k.c.ground} />
      <Line x1={10} y1={20} x2={10} y2={H} stroke={k.c.onSurfaceVariant} strokeWidth={1} />
      {Array.from({ length: 10 }, (_, i) => <Line key={i} x1={10} x2={i % 5 ? 14 : 19} y1={H - i * 20} y2={H - i * 20} stroke={k.c.onSurfaceVariant} />)}
      {cl !== null && <Path d={`M45 ${cl} a13 13 0 0 1 9-23 a19 19 0 0 1 35-7 a16 16 0 0 1 28 9 a11 11 0 0 1 4 21z`} fill={k.c.surfaceContainerHighest} stroke={k.c.onSurfaceVariant} />}
      {sorted.map((l, i) => {
        const col = toneOf(l, k.c);
        return (
          <G key={l.label}>
            <Path d={`M10 ${y(l.value)} H175 L192 ${ly[i]}`} stroke={col} strokeWidth={2} fill="none" strokeDasharray={l.tone ? undefined : '4 3'} />
            <Label x={197} y={ly[i] - 3} color={k.c.onSurfaceVariant} size={11}>{l.label}</Label>
            <Label x={197} y={ly[i] + 12} color={col} bold size={13}>{k.fmt(l)}</Label>
          </G>
        );
      })}
    </>
  );
}
function Triangle({ s, k }: { s: Extract<Spec, { kind: 'triangle' }>; k: Ctx }) {
  const air: P = [s.tas * Math.sin(rad(s.heading)), -s.tas * Math.cos(rad(s.heading))];
  const gnd: P = [s.gs * Math.sin(rad(s.course)), -s.gs * Math.cos(rad(s.course))];
  const pts: P[] = [[0, 0], air, gnd];
  const [x0, x1] = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0]))];
  const [y0, y1] = [Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))];
  const f = Math.min(170 / Math.max(x1 - x0, 1), 150 / Math.max(y1 - y0, 1));
  const at = (p: P): P => [230 + (p[0] - (x0 + x1) / 2) * f, 100 + (p[1] - (y0 + y1) / 2) * f];
  const [o, a, g] = pts.map(at);
  return (
    <>
      <Arrow a={o} b={g} color={k.c.tertiary} width={3.500} />
      <Arrow a={o} b={a} color={k.c.onSurface} />
      <Arrow a={a} b={g} color={k.c.primary} />
      <Plane x={o[0]} y={o[1]} rot={s.heading} color={k.c.onSurface} />
      <Arrow a={[325, 34]} b={[325, 12]} color={k.c.onSurfaceVariant} width={1.500} />
      <Label x={325} y={46} anchor="middle" color={k.c.onSurfaceVariant} size={11}>N</Label>
      <Legend k={k} x={8} y={18} rows={[
        { color: k.c.tertiary, q: { label: 'Course over ground', value: s.course, cat: 'angle' } },
        { color: k.c.tertiary, q: { label: 'Groundspeed', value: s.gs, cat: 'speed' } },
        { color: k.c.onSurface, q: { label: 'Heading', value: s.heading, cat: 'angle' } },
        { color: k.c.primary, q: { label: 'Wind from', value: s.windDir, cat: 'angle' } },
        { color: k.c.primary, q: { label: 'Wind speed', value: s.wind, cat: 'speed' } },
      ]} />
    </>
  );
}
function Runway({ s, k }: { s: Extract<Spec, { kind: 'runway' }>; k: Ctx }) {
  const cx = 235;
  const rel = rad(s.windDir - s.heading);
  const num = (h: number) => String(Math.round((((h % 360) + 360) % 360) / 10) || 36).padStart(2, '0');
  const from: P = [cx + 88 * Math.sin(rel), 100 - 88 * Math.cos(rel)];
  const f = 62 / Math.max(s.wind, 0.01);
  return (
    <>
      <Rect x={cx - 19} y={8} width={38} height={184} fill={k.c.dark ? '#46484E' : '#5D5E64'} rx={2} />
      <Line x1={cx} x2={cx} y1={36} y2={158} stroke="#FFFFFF" strokeWidth={2} strokeDasharray="12 9" />
      <Label x={cx} y={184} anchor="middle" color="#FFFFFF" bold size={16}>{num(s.heading)}</Label>
      <Plane x={cx} y={124} rot={0} color="#FFFFFF" k={1.100} />
      {s.wind > 0 && <>
        <Arrow a={from} b={[cx + 30 * Math.sin(rel), 100 - 30 * Math.cos(rel)]} color={k.c.primary} width={4} />
        <Arrow a={[cx + Math.sign(s.cross) * 26 + s.cross * f, 124]} b={[cx + Math.sign(s.cross) * 26, 124]} color={k.c.tertiary} width={3} />
      </>}
      <Legend k={k} x={8} y={34} rows={[
        { color: k.c.primary, q: { label: `Wind from ${String(Math.round(s.windDir)).padStart(3, '0')}°`, value: s.wind, cat: 'speed' } },
        { color: k.c.tertiary, q: { label: Math.abs(s.cross) < 0.05 ? 'Crosswind' : `Crosswind, from ${s.cross > 0 ? 'right' : 'left'}`, value: Math.abs(s.cross), cat: 'speed' } },
        { color: k.c.onSurfaceVariant, q: { label: s.head < 0 ? 'Tailwind' : 'Headwind', value: Math.abs(s.head), cat: 'speed' } },
      ]} />
    </>
  );
}
function Compass({ s, k }: { s: Extract<Spec, { kind: 'compass' }>; k: Ctx }) {
  const cx = 230;
  const pt = (d: number, r: number): P => [cx + r * Math.sin(rad(d)), 100 - r * Math.cos(rad(d))];
  return (
    <>
      <Circle cx={cx} cy={100} r={90} fill="none" stroke={k.c.onSurfaceVariant} />
      {Array.from({ length: 36 }, (_, i) => { const [a, b] = [pt(i * 10, 90), pt(i * 10, i % 3 ? 84 : 79)]; return <Line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={k.c.onSurfaceVariant} />; })}
      {['N', '3', '6', 'E', '12', '15', 'S', '21', '24', 'W', '30', '33'].map((l, i) => { const p = pt(i * 30, 69); return <Label key={l} x={p[0]} y={p[1] + 4} anchor="middle" color={k.c.onSurfaceVariant} size={11}>{l}</Label>; })}
      {s.marks.map((m, i) => <Arrow key={m.label} a={[cx, 100]} b={pt(m.value, 58 - i * 5)} color={m.tone ? toneOf(m, k.c) : k.c.onSurface} />)}
      <Circle cx={cx} cy={100} r={4} fill={k.c.onSurface} />
      <Legend k={k} x={8} y={50} rows={s.marks.map((q) => ({ q, color: q.tone ? toneOf(q, k.c) : k.c.onSurface }))} />
    </>
  );
}
function Path2({ s, k }: { s: Extract<Spec, { kind: 'path' }>; k: Ctx }) {
  const { c, fmt } = k;
  const up = s.mode === 'climb';
  const [ax, ay, bx, by] = up ? [60, 150, 275, 62] : [62, 58, 275, 150];
  const mx = (ax + bx) / 2;
  const ang = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
  return (
    <>
      <Rect x={0} y={155} width={W} height={H - 155} fill={c.ground} />
      <Line x1={ax} y1={ay} x2={bx} y2={by} stroke={c.onSurface} strokeWidth={2.500} strokeDasharray="7 5" />
      <PlaneSide x={up ? mx : ax} y={up ? (ay + by) / 2 : ay} rot={ang} color={c.onSurface} />
      <Line x1={up ? bx : ax} y1={up ? by : ay + 10} x2={up ? bx : ax} y2={155} stroke={c.onSurfaceVariant} strokeDasharray="2 3" />
      <Label x={up ? bx - 60 : 12} y={20} color={c.onSurfaceVariant} size={11}>{s.high.label}</Label>
      <Label x={up ? bx - 60 : 12} y={36} color={toneOf(s.high, c)} bold size={13}>{fmt(s.high)}</Label>
      {!up && <><Label x={330} y={118} anchor="end" color={c.onSurfaceVariant} size={11}>{s.low.label}</Label><Label x={330} y={134} anchor="end" color={toneOf(s.low, c)} bold size={13}>{fmt(s.low)}</Label></>}
      <Label x={up ? 60 : 190} y={up ? 78 : 60} color={c.onSurfaceVariant} size={11}>{s.slope.label}</Label>
      <Label x={up ? 60 : 190} y={up ? 94 : 76} color={toneOf(s.slope, c)} bold size={13}>{fmt(s.slope)}</Label>
      <Arrow a={[mx, 170]} b={[ax, 170]} color={c.onSurfaceVariant} width={1.500} />
      <Arrow a={[mx, 170]} b={[bx, 170]} color={c.onSurfaceVariant} width={1.500} />
      <Label x={mx} y={190} anchor="middle" color={c.onSurface} bold size={13}>{`${s.run.label} ${fmt(s.run)}`}</Label>
    </>
  );
}
function Body({ s, k }: { s: Spec; k: Ctx }) {
  const { c, fmt } = k;
  switch (s.kind) {
    case 'levels': return <Levels s={s} k={k} />;
    case 'triangle': return <Triangle s={s} k={k} />;
    case 'runway': return <Runway s={s} k={k} />;
    case 'compass': return <Compass s={s} k={k} />;
    case 'path': return <Path2 s={s} k={k} />;
    case 'bars': {
      const max = Math.max(...s.bars.map((b) => b.value), 1e-9);
      return <>{s.bars.map((b, i) => (
        <G key={b.label}>
          <Label x={12} y={48 + i * 76} color={c.onSurfaceVariant}>{b.label}</Label>
          <Label x={328} y={48 + i * 76} anchor="end" color={toneOf(b, c)} bold size={14}>{fmt(b)}</Label>
          <Rect x={12} y={56 + i * 76} width={316} height={18} rx={3} fill={c.outlineVariant} />
          <Rect x={12} y={56 + i * 76} width={Math.max(2, (316 * b.value) / max)} height={18} rx={3} fill={toneOf(b, c)} />
        </G>
      ))}</>;
    }
    case 'route': return (
      <>
        <Line x1={40} x2={300} y1={100} y2={100} stroke={c.tertiary} strokeWidth={4} />
        <Circle cx={40} cy={100} r={9} fill={c.surfaceContainerLow} stroke={c.tertiary} strokeWidth={3} />
        <Circle cx={300} cy={100} r={9} fill={c.surfaceContainerLow} stroke={c.tertiary} strokeWidth={3} />
        <Plane x={170} y={100} rot={90} color={c.onSurface} k={1.500} />
        <Label x={28} y={130} color={c.onSurfaceVariant}>{s.left}</Label>
        <Label x={312} y={130} anchor="end" color={c.onSurfaceVariant}>{s.right}</Label>
        <Label x={170} y={46} anchor="middle" color={c.onSurfaceVariant}>{s.above.label}</Label>
        <Label x={170} y={66} anchor="middle" color={toneOf(s.above, c)} bold size={16}>{fmt(s.above)}</Label>
        <Label x={170} y={150} anchor="middle" color={c.onSurfaceVariant}>{s.below.label}</Label>
        <Label x={170} y={170} anchor="middle" color={toneOf(s.below, c)} bold size={16}>{fmt(s.below)}</Label>
      </>
    );
    case 'tank': {
      const total = Math.max(s.parts.reduce((n, p) => n + p.value, 0), 1e-9);
      return (
        <>
          {s.caption && <><Label x={20} y={30} color={c.onSurfaceVariant}>{s.caption.label}</Label><Label x={20} y={51} color={toneOf(s.caption, c)} bold size={17}>{fmt(s.caption)}</Label></>}
          <Rect x={262} y={64} width={26} height={12} fill={c.onSurfaceVariant} />
          {s.parts.map((p, i) => {
            const before = s.parts.slice(0, i).reduce((n, q) => n + q.value, 0);
            return <Rect key={p.label} x={20 + (300 * before) / total} y={74} width={(300 * p.value) / total} height={62} fill={toneOf(p, c)} />;
          })}
          <Rect x={20} y={74} width={300} height={62} fill="none" stroke={c.onSurface} strokeWidth={3} />
          {s.parts.map((p, i) => (
            <G key={p.label}>
              <Rect x={20 + i * 150} y={153} width={12} height={12} fill={toneOf(p, c)} />
              <Label x={38 + i * 150} y={163} color={c.onSurfaceVariant}>{p.label}</Label>
              <Label x={38 + i * 150} y={181} color={c.onSurface} bold size={14}>{fmt(p)}</Label>
            </G>
          ))}
        </>
      );
    }
    case 'pylon': return (
      <>
        <Rect x={0} y={165} width={W} height={35} fill={c.ground} />
        <Polygon points="262,165 270,132 278,165" fill={c.error} />
        <Line x1={96} y1={52} x2={270} y2={132} stroke={c.onSurfaceVariant} strokeWidth={1.500} strokeDasharray="6 4" />
        <Path transform="translate(96 52) rotate(24.500)" fill={c.onSurface} d="M-34-1.500H-6A6.500 6.500 0 0 1 6-1.500H34V1.500H6A6.500 6.500 0 0 1-6 1.500H-34zM-1-16H1V-5H-1z" />
        <Arrow a={[96, 110]} b={[96, 66]} color={c.tertiary} />
        <Arrow a={[96, 110]} b={[96, 164]} color={c.tertiary} />
        <Label x={106} y={122} color={c.onSurfaceVariant}>{s.altitude.label}</Label>
        <Label x={106} y={140} color={c.tertiary} bold size={15}>{fmt(s.altitude)}</Label>
        <Label x={328} y={40} anchor="end" color={c.onSurfaceVariant}>{s.speed.label}</Label>
        <Label x={328} y={58} anchor="end" color={c.primary} bold size={15}>{fmt(s.speed)}</Label>
        <Label x={270} y={184} anchor="middle" color={c.onSurface}>Pylon</Label>
      </>
    );
  }
}
export function Graphic({ spec, dimmed, label }: { spec: Spec; dimmed?: boolean; label: string }) {
  const c = useTheme();
  const { state } = useStore();
  const [w, setW] = useState(0);
  const width = Math.min(w, 560);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ alignItems: 'center', opacity: dimmed ? 0.4 : 1, minHeight: 100 }}>
      {width > 0 && <Svg width={width} height={(width * H) / W} viewBox={`0 0 ${W} ${H}`}><Body s={spec} k={{ c, fmt: (q) => withUnit(q.value, q.cat, state.units) }} /></Svg>}
    </View>
  );
}
