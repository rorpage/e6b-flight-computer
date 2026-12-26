export type Metar = { station: string; raw: string; category?: string };
export type MetarSummary = { observed: number | null; wind: string | null; visibility: string | null; temp: number | null; dew: number | null; altimeter: number | null };

const signed = (s: string) => (s.startsWith('M') ? -Number(s.slice(1)) : Number(s));

/** Reads the main groups of a raw METAR. Groups it cannot read are null. */
export function summarize(raw: string, now: number): MetarSummary {
  const body = raw.split(/\sRMK\b/)[0];
  const t = /\b(\d{2})(\d{2})(\d{2})Z\b/.exec(body);
  let observed: number | null = null;
  if (t) {
    const d = new Date(now);
    observed = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), +t[1], +t[2], +t[3]);
    // A day-of-month well ahead of today belongs to last month.
    if (observed - now > 86400000) observed = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, +t[1], +t[2], +t[3]);
  }
  const w = /\b(\d{3}|VRB)(\d{2,3})(?:G(\d{2,3}))?(KT|MPS)\b/.exec(body);
  const unit = w?.[4] === 'MPS' ? 'm/s' : 'kt';
  const wind = !w ? null : +w[2] === 0 ? 'Calm' : `${w[1] === 'VRB' ? 'Variable' : `${w[1]}°`} at ${+w[2]}${w[3] ? `, gusts ${+w[3]}` : ''} ${unit}`;
  const v = /\s([PM]?(?:\d+\s)?\d+(?:\/\d+)?)SM\b/.exec(body);
  const m = /\s(\d{4})(?=\s)/.exec(body.replace(/\b\d{6}Z\b/, ''));
  const visibility = v ? `${v[1].replace('P', 'more than ').replace('M', 'less than ')} SM`
    : /\bCAVOK\b/.test(body) || m?.[1] === '9999' ? '10 km or more' : m ? `${+m[1]} m` : null;
  const td = /\s(M?\d{2})\/(M?\d{2})?(?=\s|$)/.exec(body);
  const a = /\b([AQ])(\d{4})\b/.exec(body);
  return {
    observed, wind, visibility,
    temp: td ? signed(td[1]) : null, dew: td?.[2] ? signed(td[2]) : null,
    altimeter: a ? (a[1] === 'A' ? +a[2] / 100 : +a[2] / 33.8638866667) : null,
  };
}

/** Latest METAR from the U.S. Aviation Weather Center. */
export async function fetchMetar(station: string): Promise<Metar> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 15000);
  try {
    const res = await fetch(`https://aviationweather.gov/api/data/metar?ids=${encodeURIComponent(station)}&format=json`, { signal: ctl.signal });
    const text = res.ok ? await res.text() : '';
    if (!res.ok && res.status !== 404) throw new Error('The weather service returned an error. Try again later.');
    const row = text.trim() ? JSON.parse(text)?.[0] : null;
    if (!row?.rawOb) throw new Error(`No recent METAR for ${station}. Check the four-letter airport code.`);
    return { station, raw: String(row.rawOb), category: row.fltCat ? String(row.fltCat) : undefined };
  } catch (e) {
    if (e instanceof Error && /^(No recent|The weather)/.test(e.message)) throw e;
    throw new Error('Could not reach the weather service. Check your connection.');
  } finally {
    clearTimeout(timer);
  }
}
