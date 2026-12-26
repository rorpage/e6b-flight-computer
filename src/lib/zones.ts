export const ZONES = [
  'Pacific/Honolulu', 'America/Anchorage', 'America/Los_Angeles', 'America/Phoenix', 'America/Denver', 'America/Chicago', 'America/New_York', 'America/Halifax', 'America/St_Johns',
  'America/Mexico_City', 'America/Bogota', 'America/Sao_Paulo', 'Atlantic/Reykjavik', 'Europe/London', 'Europe/Paris', 'Europe/Athens', 'Africa/Lagos', 'Africa/Johannesburg', 'Africa/Nairobi',
  'Asia/Dubai', 'Asia/Karachi', 'Asia/Kolkata', 'Asia/Bangkok', 'Asia/Singapore', 'Asia/Shanghai', 'Asia/Tokyo', 'Australia/Perth', 'Australia/Brisbane', 'Australia/Sydney', 'Pacific/Auckland',
];
export const zoneLabel = (z: string) => `${z.split('/')[1].replace(/_/g, ' ')} (${z.split('/')[0]})`;
export function clockIn(now: number, zone?: string) {
  const o = { timeZone: zone || undefined, hourCycle: 'h23' } as const;
  const d = new Date(now);
  return {
    time: d.toLocaleTimeString('en-US', { ...o, hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    date: d.toLocaleDateString('en-US', { timeZone: zone || undefined, weekday: 'short', month: 'short', day: 'numeric' }),
  };
}
