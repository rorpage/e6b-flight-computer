import * as a from './aero.ts';
import type { Category } from './units.ts';

export type Values = Record<string, number>;
export type Field = { id: string; label: string; cat: Category; min?: number; max?: number; positive?: boolean };
/** A quantity drawn in a graphic. */
export type Q = { label: string; value: number; cat: Category; tone?: 'in' | 'out' };
export type Graphic =
  | { kind: 'levels'; levels: Q[]; ground?: number; cloudAt?: number }
  | { kind: 'triangle'; course: number; heading: number; windDir: number; wind: number; tas: number; gs: number }
  | { kind: 'runway'; heading: number; windDir: number; wind: number; head: number; cross: number }
  | { kind: 'bars'; bars: Q[] }
  | { kind: 'compass'; marks: Q[] }
  | { kind: 'route'; left: string; right: string; above: Q; below: Q; marker?: number }
  | { kind: 'tank'; parts: Q[]; caption?: Q }
  | { kind: 'path'; mode: 'climb' | 'descent' | 'glide'; high: Q; low: Q; run: Q; slope: Q }
  | { kind: 'pylon'; altitude: Q; speed: Q };
export type FnGroup = 'Weather' | 'Preflight' | 'In flight';
export type Fn = {
  id: string; title: string; group: FnGroup; summary: string;
  inputs: Field[]; outputs: Field[];
  /** Returns results in canonical units, or a sentence that explains why there is no answer. */
  compute: (v: Values) => Values | string;
  note?: (v: Values, r: Values) => string;
  example: Values;
  guide: string[]; formula: string;
  graphic: (v: Values, r: Values) => Graphic;
};

const f = (id: string, label: string, cat: Category, rule: Partial<Field> = {}): Field => ({ id, label, cat, ...rule });
const pos = { positive: true };
const nn = { min: 0 };
const dir = { min: 0, max: 360 };
const alt = { min: -2000, max: 60000 };
const altim = f('altimeter', 'Altimeter setting', 'pressure', { min: 25, max: 33 });
const oat = f('oat', 'Outside air temperature', 'temperature', { min: -100, max: 70 });
const pa = f('pa', 'Pressure altitude', 'altitude', alt);
const elev = f('elev', 'Field elevation', 'altitude', alt);
const gs = f('gs', 'Groundspeed', 'speed', pos);
const tas = f('tas', 'True airspeed', 'speed', pos);
const cas = f('cas', 'Calibrated airspeed', 'speed', { positive: true, max: 600 });
const dist = f('dist', 'Distance', 'distance', pos);
const time = f('time', 'Time', 'time', pos);
const flow = f('flow', 'Fuel flow', 'fuelFlow', pos);
const windDir = f('windDir', 'Wind direction (from)', 'angle', dir);
const windSpeed = f('windSpeed', 'Wind speed', 'speed', nn);
const deg = (r: number) => (r * 180) / Math.PI;
const NO_WIND_SOLUTION = 'The wind is too strong to hold this course at this airspeed.';
const SUBSONIC = 'These values give a speed at or above Mach 1. The formula covers subsonic flight only.';

export const FUNCTIONS: Fn[] = [
  // Weather
  { id: 'pressure-altitude', title: 'Pressure Altitude', group: 'Weather',
    summary: 'Altitude above the standard 29.92 inHg level',
    inputs: [f('elev', 'Indicated altitude or elevation', 'altitude', alt), altim],
    outputs: [f('pa', 'Pressure altitude', 'altitude')],
    compute: (v) => ({ pa: a.pressureAltitude(v.elev, v.altimeter) }),
    example: { elev: 1500, altimeter: 29.42 },
    guide: ['Performance charts use pressure altitude. It is what your altimeter would show if you set it to 29.92 inHg (1013.25 hPa).', 'When the altimeter setting is below standard, pressure altitude is higher than your elevation.'],
    formula: 'PA = elevation + 145,442 × (1 - (altimeter ÷ 29.92)^0.19026). Quick estimate: 1,000 ft for each 1 inHg.',
    graphic: (v, r) => ({ kind: 'levels', levels: [{ label: 'Indicated', value: v.elev, cat: 'altitude', tone: 'in' }, { label: 'Pressure altitude', value: r.pa, cat: 'altitude', tone: 'out' }] }) },
  { id: 'density-altitude', title: 'Density Altitude', group: 'Weather',
    summary: 'Pressure altitude corrected for temperature',
    inputs: [elev, altim, oat],
    outputs: [f('da', 'Density altitude', 'altitude'), f('pa', 'Pressure altitude', 'altitude'), f('isa', 'Standard temperature', 'temperature')],
    compute: (v) => { const p = a.pressureAltitude(v.elev, v.altimeter); return { pa: p, da: a.densityAltitude(p, v.oat), isa: a.isaTemp(p) }; },
    note: (v, r) => (r.da - v.elev > 2000 ? 'Density altitude is well above field elevation. Expect a longer takeoff roll and a lower rate of climb.' : ''),
    example: { elev: 5000, altimeter: 29.92, oat: 30 },
    guide: ['High, hot, and low-pressure conditions make the air less dense. Wings, propellers, and engines all perform worse.', 'Compare density altitude with your takeoff and climb performance charts. This calculation uses dry air. Humid air raises density altitude slightly more.'],
    formula: 'DA = 145,442 × (1 - (pressure ratio ÷ temperature ratio)^0.235). Quick estimate: PA + 120 ft for each °C above standard.',
    graphic: (v, r) => ({ kind: 'levels', ground: v.elev, levels: [{ label: 'Field elevation', value: v.elev, cat: 'altitude', tone: 'in' }, { label: 'Pressure altitude', value: r.pa, cat: 'altitude' }, { label: 'Density altitude', value: r.da, cat: 'altitude', tone: 'out' }] }) },
  { id: 'crosswind', title: 'Crosswind', group: 'Weather',
    summary: 'Crosswind and headwind on a runway',
    inputs: [f('runway', 'Runway heading', 'angle', dir), windDir, windSpeed],
    outputs: [f('cross', 'Crosswind', 'speed'), f('head', 'Headwind (minus is tailwind)', 'speed')],
    compute: (v) => { const w = a.windComponents(v.runway, v.windDir, v.windSpeed); return { cross: Math.abs(w.cross), head: w.head }; },
    note: (v, r) => {
      const c = a.windComponents(v.runway, v.windDir, v.windSpeed).cross;
      return [Math.abs(c) >= 0.05 ? `Crosswind from the ${c > 0 ? 'right' : 'left'}.` : '', r.head <= -0.05 ? 'This runway has a tailwind.' : ''].filter(Boolean).join(' ');
    },
    example: { runway: 180, windDir: 210, windSpeed: 20 },
    guide: ['Enter the runway heading in degrees, for example 180 for runway 18. Tower and ATIS winds are magnetic, the same as runway numbers. METAR and TAF winds are true, so convert them first where variation is large.', 'Compare the result with the demonstrated crosswind in your flight manual and with your personal limit. Run it again with the gust speed.'],
    formula: 'Crosswind = wind speed × sin(angle). Headwind = wind speed × cos(angle). The angle is wind direction minus runway heading.',
    graphic: (v) => ({ kind: 'runway', heading: v.runway, windDir: v.windDir, wind: v.windSpeed, ...a.windComponents(v.runway, v.windDir, v.windSpeed) }) },
  { id: 'cloud-base', title: 'Cloud Base', group: 'Weather',
    summary: 'Estimated base of cumulus clouds',
    inputs: [elev, f('temp', 'Surface temperature', 'temperature', { min: -100, max: 70 }), f('dew', 'Dew point', 'temperature', { min: -100, max: 70 })],
    outputs: [f('msl', 'Cloud base above sea level', 'altitude'), f('agl', 'Cloud base above ground', 'altitude')],
    compute: (v) => { if (v.dew > v.temp) return 'The dew point cannot be higher than the temperature.'; const m = a.cloudBase(v.elev, v.temp, v.dew); return { msl: m, agl: m - v.elev }; },
    example: { elev: 1000, temp: 25, dew: 15 },
    guide: ['Rising air cools until it reaches its dew point, and then cloud forms. This estimate works for cumulus clouds formed by rising surface air.', 'It is not a forecast. Use reported and forecast ceilings for flight decisions.'],
    formula: 'Height above ground = (temperature - dew point in °C) ÷ 2.44 × 1,000 ft. This is 4.4 °F for each 1,000 ft.',
    graphic: (v, r) => ({ kind: 'levels', ground: v.elev, cloudAt: r.msl, levels: [{ label: 'Field elevation', value: v.elev, cat: 'altitude', tone: 'in' }, { label: 'Cloud base', value: r.msl, cat: 'altitude', tone: 'out' }] }) },
  { id: 'freezing-level', title: 'Freezing Level', group: 'Weather',
    summary: 'Estimated altitude where the air reaches 0 °C',
    inputs: [elev, f('temp', 'Surface temperature', 'temperature', { min: -100, max: 70 })],
    outputs: [f('msl', 'Freezing level above sea level', 'altitude'), f('agl', 'Freezing level above ground', 'altitude')],
    compute: (v) => { if (v.temp <= 0) return 'The surface temperature is already at or below freezing.'; const m = a.freezingLevel(v.elev, v.temp); return { msl: m, agl: m - v.elev }; },
    example: { elev: 800, temp: 14 },
    guide: ['This assumes that temperature falls at the standard rate of about 2 °C for each 1,000 ft.', 'Temperature inversions are common and make this estimate wrong. Check forecast freezing levels before you fly in cloud or precipitation.'],
    formula: 'Freezing level = elevation + temperature in °C ÷ 1.98 × 1,000 ft',
    graphic: (v, r) => ({ kind: 'levels', ground: v.elev, levels: [{ label: 'Field elevation', value: v.elev, cat: 'altitude', tone: 'in' }, { label: 'Freezing level', value: r.msl, cat: 'altitude', tone: 'out' }] }) },
  { id: 'hydroplane-speed', title: 'Hydroplane Speed', group: 'Weather',
    summary: 'Speed where tires can lose contact with a wet runway',
    inputs: [f('tire', 'Tire pressure', 'tire', pos)],
    outputs: [f('spin', 'Rolling tire', 'speed'), f('lock', 'Tire not rotating', 'speed')],
    compute: (v) => ({ spin: 9 * Math.sqrt(v.tire), lock: 7.7 * Math.sqrt(v.tire) }),
    example: { tire: 36 },
    guide: ['Above this speed on standing water, a tire can lose contact with the runway. Braking and steering then have little effect.', 'A tire that has not started to rotate, such as at touchdown, can hydroplane at a lower speed. Once hydroplaning starts, it can continue below these speeds.'],
    formula: 'Rolling: 9 × √(tire pressure in psi). Not rotating: 7.7 × √(tire pressure). Results are in knots.',
    graphic: (_v, r) => ({ kind: 'bars', bars: [{ label: 'Tire not rotating', value: r.lock, cat: 'speed', tone: 'out' }, { label: 'Rolling tire', value: r.spin, cat: 'speed', tone: 'out' }] }) },
  { id: 'standard-atmosphere', title: 'Standard Atmosphere', group: 'Weather',
    summary: 'Standard temperature, pressure, and speed of sound',
    inputs: [pa],
    outputs: [f('temp', 'Standard temperature', 'temperature'), f('press', 'Standard pressure', 'pressure'), f('sound', 'Speed of sound', 'speed'), f('dens', 'Air density, percent of sea level', 'percent')],
    compute: (v) => { const t = a.isaTemp(v.pa); const p = a.pressureRatio(v.pa); return { temp: t, press: p * a.P0, sound: a.speedOfSound(t), dens: (100 * p * 288.15) / (t + 273.15) }; },
    example: { pa: 10000 },
    guide: ['The International Standard Atmosphere is the reference for aircraft performance data. Sea level is 15 °C and 29.92 inHg.', 'Compare the standard temperature with your actual outside air temperature to see how far conditions are from standard.'],
    formula: 'Temperature = 15 - 1.98 × altitude ÷ 1,000, in °C, up to 36,089 ft. Above that level, the tropopause, it is constant at -56.5 °C.',
    graphic: (v) => ({ kind: 'levels', levels: [{ label: 'Pressure altitude', value: v.pa, cat: 'altitude', tone: 'in' }, { label: 'Tropopause', value: 36089, cat: 'altitude' }], ground: 0 }) },

  // Preflight
  { id: 'planned-tas', title: 'Planned True Airspeed', group: 'Preflight',
    summary: 'True airspeed from forecast conditions',
    inputs: [pa, oat, cas],
    outputs: [f('tas', 'True airspeed', 'speed'), f('mach', 'Mach number', 'mach'), f('da', 'Density altitude', 'altitude')],
    compute: (v) => { const m = a.casToMach(v.cas, v.pa); return m >= 1 ? SUBSONIC : { tas: m * a.speedOfSound(v.oat), mach: m, da: a.densityAltitude(v.pa, v.oat) }; },
    example: { pa: 8000, oat: 5, cas: 120 },
    guide: ['Use this before the flight, with a forecast temperature. Calibrated airspeed is indicated airspeed corrected with the table in your flight manual.', 'True airspeed increases with altitude for the same indicated airspeed. In flight, use Actual True Airspeed with the temperature on your probe.'],
    formula: 'Mach comes from calibrated airspeed and pressure altitude. TAS = Mach × 38.97 × √(temperature in kelvin).',
    graphic: (v, r) => ({ kind: 'bars', bars: [{ label: 'Calibrated airspeed', value: v.cas, cat: 'speed', tone: 'in' }, { label: 'True airspeed', value: r.tas, cat: 'speed', tone: 'out' }] }) },
  { id: 'heading-groundspeed', title: 'Heading and Groundspeed', group: 'Preflight',
    summary: 'Heading to hold a course in wind',
    inputs: [f('course', 'Course', 'angle', dir), tas, windDir, windSpeed],
    outputs: [f('heading', 'Heading', 'angle'), f('gs', 'Groundspeed', 'speed'), f('wca', 'Wind correction (minus is left)', 'slope')],
    compute: (v) => a.headingAndGroundSpeed(v.course, v.tas, v.windDir, v.windSpeed) ?? NO_WIND_SOLUTION,
    example: { course: 90, tas: 110, windDir: 40, windSpeed: 20 },
    guide: ['This replaces the wind side of a mechanical E6B. Enter the course you want to fly over the ground and the forecast wind.', 'Winds aloft forecasts are in degrees true, so use a true course. Then use Compass Heading to change the result to a heading you can fly.'],
    formula: 'Wind correction = arcsin(wind speed × sin(wind angle) ÷ TAS). GS = TAS × cos(correction) - wind speed × cos(wind angle).',
    graphic: (v, r) => ({ kind: 'triangle', course: v.course, heading: r.heading, windDir: v.windDir, wind: v.windSpeed, tas: v.tas, gs: r.gs }) },
  { id: 'compass-heading', title: 'Compass Heading', group: 'Preflight',
    summary: 'True heading to magnetic and compass heading',
    inputs: [f('trueHdg', 'True heading', 'angle', dir), f('variation', 'Variation (east is minus)', 'slope', { min: -180, max: 180 }), f('deviation', 'Compass card correction', 'slope', { min: -45, max: 45 })],
    outputs: [f('mag', 'Magnetic heading', 'angle'), f('compass', 'Compass heading', 'angle')],
    compute: (v) => { const m = a.norm360(v.trueHdg + v.variation); return { mag: m, compass: a.norm360(m + v.deviation) }; },
    example: { trueHdg: 82, variation: 6, deviation: -2 },
    guide: ['Find variation on the dashed magenta isogonic lines of a sectional chart. Enter east variation as minus and west variation as plus.', 'The compass card near your magnetic compass gives the correction. Enter 0 if your heading indicator corrects itself automatically.'],
    formula: 'Magnetic = true - east variation, or true + west variation. Compass = magnetic + card correction.',
    graphic: (v, r) => ({ kind: 'compass', marks: [{ label: 'True', value: v.trueHdg, cat: 'angle', tone: 'in' }, { label: 'Magnetic', value: r.mag, cat: 'angle' }, { label: 'Compass', value: r.compass, cat: 'angle', tone: 'out' }] }) },
  { id: 'leg-time', title: 'Leg Time', group: 'Preflight',
    summary: 'Time to fly a distance',
    inputs: [dist, gs], outputs: [time],
    compute: (v) => ({ time: v.dist / v.gs }),
    example: { dist: 85, gs: 102 },
    guide: ['Use groundspeed, not airspeed. Get it from Heading and Groundspeed when you plan, or from your GPS in flight.'],
    formula: 'Time = distance ÷ groundspeed',
    graphic: (v, r) => ({ kind: 'route', left: 'Start', right: 'End', above: { label: 'Distance', value: v.dist, cat: 'distance', tone: 'in' }, below: { label: 'Time', value: r.time, cat: 'time', tone: 'out' } }) },
  { id: 'eta', title: 'Estimated Arrival', group: 'Preflight',
    summary: 'Arrival time from departure time and time enroute',
    inputs: [f('dep', 'Departure time', 'clock'), dist, gs],
    outputs: [f('arr', 'Arrival time', 'clock'), f('time', 'Time enroute', 'time')],
    compute: (v) => ({ time: v.dist / v.gs, arr: v.dep + v.dist / v.gs }),
    example: { dep: 14.5, dist: 180, gs: 120 },
    guide: ['Use the same time zone for departure and arrival. Zulu time avoids mistakes on flights that cross time zones.', 'Type the time as 14:30 or 1430.'],
    formula: 'Arrival = departure + distance ÷ groundspeed',
    graphic: (v, r) => ({ kind: 'route', left: 'Depart', right: 'Arrive', above: { label: 'Departure', value: v.dep, cat: 'clock', tone: 'in' }, below: { label: 'Arrival', value: r.arr, cat: 'clock', tone: 'out' } }) },
  { id: 'fuel-required', title: 'Fuel Required', group: 'Preflight',
    summary: 'Trip fuel plus reserve',
    inputs: [f('time', 'Time enroute', 'time', pos), flow, f('reserve', 'Reserve time', 'time', nn)],
    outputs: [f('total', 'Total fuel', 'volume'), f('trip', 'Trip fuel', 'volume'), f('res', 'Reserve fuel', 'volume')],
    compute: (v) => ({ trip: v.time * v.flow, res: v.reserve * v.flow, total: (v.time + v.reserve) * v.flow }),
    example: { time: 2.25, flow: 9.2, reserve: 0.75 },
    guide: ['Add fuel for taxi, runup, climb, and an alternate if you need one. They are not included here.', 'In the United States, the minimum VFR reserve is 30 minutes by day and 45 minutes at night. The IFR reserve is 45 minutes. Many pilots plan for a reserve of at least one hour.'],
    formula: 'Fuel = (time enroute + reserve time) × fuel flow',
    graphic: (_v, r) => ({ kind: 'tank', parts: [{ label: 'Reserve', value: r.res, cat: 'volume' }, { label: 'Trip', value: r.trip, cat: 'volume', tone: 'out' }], caption: { label: 'Total', value: r.total, cat: 'volume', tone: 'out' } }) },
  { id: 'endurance', title: 'Endurance', group: 'Preflight',
    summary: 'How long and how far your fuel lasts',
    inputs: [f('fuel', 'Usable fuel', 'volume', pos), flow, gs],
    outputs: [f('time', 'Endurance', 'time'), f('range', 'Range', 'distance')],
    compute: (v) => ({ time: v.fuel / v.flow, range: (v.fuel / v.flow) * v.gs }),
    example: { fuel: 40, flow: 8, gs: 105 },
    guide: ['This is the time until the usable fuel is gone. Subtract your reserve before you use it to plan a flight.'],
    formula: 'Endurance = fuel ÷ fuel flow. Range = endurance × groundspeed.',
    graphic: (v, r) => ({ kind: 'tank', parts: [{ label: 'Usable fuel', value: v.fuel, cat: 'volume', tone: 'in' }], caption: { label: 'Endurance', value: r.time, cat: 'time', tone: 'out' } }) },
  { id: 'pivotal-altitude', title: 'Pivotal Altitude', group: 'Preflight',
    summary: 'Height for eights on pylons',
    inputs: [gs, f('elev', 'Ground elevation', 'altitude', alt)],
    outputs: [f('agl', 'Pivotal altitude above ground', 'altitude'), f('msl', 'Pivotal altitude above sea level', 'altitude')],
    compute: (v) => { const h = (v.gs * v.gs) / 11.3; return { agl: h, msl: h + v.elev }; },
    example: { gs: 100, elev: 900 },
    guide: ['At this height, the wingtip reference line stays on the pylon as you turn. Student commercial pilots use it for eights on pylons.', 'It changes with groundspeed. Expect to climb as you turn downwind and descend as you turn upwind.'],
    formula: 'Height above ground = groundspeed in knots² ÷ 11.3',
    graphic: (v, r) => ({ kind: 'pylon', altitude: { label: 'Above ground', value: r.agl, cat: 'altitude', tone: 'out' }, speed: { label: 'Groundspeed', value: v.gs, cat: 'speed', tone: 'in' } }) },
  { id: 'specific-range', title: 'Specific Range', group: 'Preflight',
    summary: 'Distance flown for each unit of fuel',
    inputs: [f('gs', 'Speed', 'speed', pos), flow],
    outputs: [f('sr', 'Specific range', 'specificRange')],
    compute: (v) => ({ sr: v.gs / v.flow }),
    example: { gs: 120, flow: 8 },
    guide: ['Use this to compare power settings or altitudes. The highest number uses the least fuel for the distance.', 'Enter true airspeed to compare aircraft settings. Enter groundspeed to include wind.'],
    formula: 'Specific range = speed ÷ fuel flow',
    graphic: (_v, r) => ({ kind: 'route', left: 'Start', right: 'End', above: { label: 'Fuel used', value: 1, cat: 'volume', tone: 'in' }, below: { label: 'Distance', value: r.sr, cat: 'distance', tone: 'out' } }) },
  { id: 'climb-rate', title: 'Required Climb Rate', group: 'Preflight',
    summary: 'Rate of climb needed for a departure gradient',
    inputs: [f('grad', 'Required gradient', 'gradient', pos), gs],
    outputs: [f('fpm', 'Rate of climb', 'verticalSpeed'), f('angle', 'Climb angle', 'slope')],
    compute: (v) => ({ fpm: (v.grad * v.gs) / 60, angle: deg(Math.atan(v.grad / a.FT_PER_NM)) }),
    example: { grad: 300, gs: 90 },
    guide: ['Departure procedures publish climb gradients in feet per nautical mile. Your instruments show feet per minute.', 'A tailwind raises groundspeed, so you need a higher rate of climb. The standard gradient is 200 ft/NM when none is published.'],
    formula: 'Rate = gradient × groundspeed ÷ 60',
    graphic: (v, r) => ({ kind: 'path', mode: 'climb', high: { label: 'Climb in 1 NM', value: v.grad, cat: 'altitude', tone: 'in' }, low: { label: 'Start', value: 0, cat: 'altitude' }, run: { label: 'Distance', value: 1, cat: 'distance' }, slope: { label: 'Rate', value: r.fpm, cat: 'verticalSpeed', tone: 'out' } }) },

  // In flight
  { id: 'actual-tas', title: 'Actual True Airspeed', group: 'In flight',
    summary: 'True airspeed from your instruments in flight',
    inputs: [pa, f('tat', 'Indicated air temperature', 'temperature', { min: -100, max: 70 }), cas],
    outputs: [f('tas', 'True airspeed', 'speed'), f('oat', 'Temperature without probe heating', 'temperature'), f('mach', 'Mach number', 'mach')],
    compute: (v) => { const m = a.casToMach(v.cas, v.pa); if (m >= 1) return SUBSONIC; const t = a.staticTemp(v.tat, m); return { tas: m * a.speedOfSound(t), oat: t, mach: m }; },
    example: { pa: 25000, tat: -20, cas: 200 },
    guide: ['Moving air heats the temperature probe, so it reads warmer than the air around you. This function removes that heating.', 'The effect is small in slow aircraft and several degrees in fast ones. It assumes that the probe measures all of the heating (recovery factor 1.0).'],
    formula: 'Actual temperature = indicated temperature in kelvin ÷ (1 + 0.2 × Mach²). TAS = Mach × 38.97 × √(actual temperature).',
    graphic: (v, r) => ({ kind: 'bars', bars: [{ label: 'Calibrated airspeed', value: v.cas, cat: 'speed', tone: 'in' }, { label: 'True airspeed', value: r.tas, cat: 'speed', tone: 'out' }] }) },
  { id: 'mach-number', title: 'Mach Number', group: 'In flight',
    summary: 'Mach number from true airspeed and temperature',
    inputs: [tas, oat],
    outputs: [f('mach', 'Mach number', 'mach'), f('sound', 'Speed of sound', 'speed')],
    compute: (v) => { const s = a.speedOfSound(v.oat); return { mach: v.tas / s, sound: s }; },
    example: { tas: 450, oat: -50 },
    guide: ['Mach number is your true airspeed as a fraction of the speed of sound. The speed of sound depends only on temperature.'],
    formula: 'Speed of sound = 38.97 × √(temperature in kelvin), in knots. Mach = TAS ÷ speed of sound.',
    graphic: (v, r) => ({ kind: 'bars', bars: [{ label: 'True airspeed', value: v.tas, cat: 'speed', tone: 'in' }, { label: 'Speed of sound', value: r.sound, cat: 'speed', tone: 'out' }] }) },
  { id: 'winds-aloft', title: 'Winds Aloft', group: 'In flight',
    summary: 'Actual wind from your heading and track',
    inputs: [f('track', 'Ground track', 'angle', dir), gs, f('heading', 'Heading', 'angle', dir), tas],
    outputs: [f('dir', 'Wind direction (from)', 'angle'), f('speed', 'Wind speed', 'speed')],
    compute: (v) => a.findWind(v.track, v.gs, v.heading, v.tas),
    note: (_v, r) => (r.speed < 0.5 ? 'The wind is close to calm, so the direction has no meaning.' : ''),
    example: { track: 90, gs: 95, heading: 82, tas: 110 },
    guide: ['Read track and groundspeed from your GPS. Read heading from your heading indicator, and calculate true airspeed first.', 'Use headings that are both magnetic or both true. The wind direction uses the same reference. Small heading errors change the answer a lot.'],
    formula: 'Wind is the difference between the air vector (heading and TAS) and the ground vector (track and GS).',
    graphic: (v, r) => ({ kind: 'triangle', course: v.track, heading: v.heading, windDir: r.dir, wind: r.speed, tas: v.tas, gs: v.gs }) },
  { id: 'groundspeed', title: 'Groundspeed', group: 'In flight',
    summary: 'Speed from distance and elapsed time',
    inputs: [dist, time], outputs: [gs],
    compute: (v) => ({ gs: v.dist / v.time }),
    example: { dist: 12, time: 0.1 },
    guide: ['Time your flight between two checkpoints and measure the distance on the chart.', 'Type the time as minutes and seconds after a zero for the hours, for example 0:06:00 for 6 minutes.'],
    formula: 'Groundspeed = distance ÷ time',
    graphic: (v) => ({ kind: 'route', left: 'Checkpoint 1', right: 'Checkpoint 2', above: { label: 'Distance', value: v.dist, cat: 'distance', tone: 'in' }, below: { label: 'Time', value: v.time, cat: 'time', tone: 'in' } }) },
  { id: 'distance-flown', title: 'Distance Flown', group: 'In flight',
    summary: 'Distance from groundspeed and elapsed time',
    inputs: [gs, time], outputs: [dist],
    compute: (v) => ({ dist: v.gs * v.time }),
    example: { gs: 120, time: 0.4 },
    guide: ['Use this when you navigate by time, speed, and heading (dead reckoning). It shows how far along your course you should be since the last checkpoint.'],
    formula: 'Distance = groundspeed × time',
    graphic: (v, r) => ({ kind: 'route', left: 'Last checkpoint', right: 'Now', above: { label: 'Time', value: v.time, cat: 'time', tone: 'in' }, below: { label: 'Distance', value: r.dist, cat: 'distance', tone: 'out' } }) },
  { id: 'fuel-burn-rate', title: 'Fuel Burn Rate', group: 'In flight',
    summary: 'Actual fuel flow from fuel used and time',
    inputs: [f('used', 'Fuel used', 'volume', pos), time],
    outputs: [f('flow', 'Fuel flow', 'fuelFlow')],
    compute: (v) => ({ flow: v.used / v.time }),
    example: { used: 21, time: 2.5 },
    guide: ['Compare the result with the value in your flight manual to learn how much fuel your aircraft actually uses.', 'The most accurate figure for fuel used is the amount needed to refill the tanks to the same level.'],
    formula: 'Fuel flow = fuel used ÷ time',
    graphic: (v, r) => ({ kind: 'tank', parts: [{ label: 'Fuel used', value: v.used, cat: 'volume', tone: 'in' }], caption: { label: 'Fuel flow', value: r.flow, cat: 'fuelFlow', tone: 'out' } }) },
  { id: 'top-of-descent', title: 'Top of Descent', group: 'In flight',
    summary: 'Where to start your descent',
    inputs: [f('cruise', 'Current altitude', 'altitude', alt), f('target', 'Target altitude', 'altitude', alt), gs, f('rate', 'Descent rate', 'verticalSpeed', pos)],
    outputs: [f('dist', 'Start descent before target', 'distance'), f('time', 'Time to descend', 'time'), f('grad', 'Gradient', 'gradient')],
    compute: (v) => { if (v.cruise <= v.target) return 'The current altitude must be above the target altitude.'; const t = (v.cruise - v.target) / v.rate / 60; return { time: t, dist: t * v.gs, grad: (v.cruise - v.target) / (t * v.gs) }; },
    example: { cruise: 9500, target: 2000, gs: 150, rate: 500 },
    guide: ['Use pattern altitude or a crossing restriction as the target. Use the groundspeed you expect in the descent, which is normally higher than in cruise.', 'The descent rate is positive, for example 500.'],
    formula: 'Time = altitude to lose ÷ descent rate. Distance = time × groundspeed.',
    graphic: (v, r) => ({ kind: 'path', mode: 'descent', high: { label: 'Current', value: v.cruise, cat: 'altitude', tone: 'in' }, low: { label: 'Target', value: v.target, cat: 'altitude', tone: 'in' }, run: { label: 'Distance', value: r.dist, cat: 'distance', tone: 'out' }, slope: { label: 'Rate', value: v.rate, cat: 'verticalSpeed', tone: 'in' } }) },
  { id: 'descent-rate', title: 'Required Descent Rate', group: 'In flight',
    summary: 'Descent rate needed to reach a crossing altitude',
    inputs: [f('cruise', 'Current altitude', 'altitude', alt), f('target', 'Target altitude', 'altitude', alt), f('dist', 'Distance to target', 'distance', pos), gs],
    outputs: [f('fpm', 'Descent rate', 'verticalSpeed'), f('angle', 'Descent angle', 'slope'), f('time', 'Time to target', 'time')],
    compute: (v) => { if (v.cruise <= v.target) return 'The current altitude must be above the target altitude.'; const h = v.cruise - v.target; const t = v.dist / v.gs; return { fpm: h / t / 60, time: t, angle: deg(Math.atan(h / (v.dist * a.FT_PER_NM))) }; },
    example: { cruise: 8000, target: 3000, dist: 20, gs: 120 },
    guide: ['Use this when ATC gives you a crossing restriction. It shows the constant descent rate that you need.', 'A 3° path is about 318 ft/NM and is comfortable for most aircraft.'],
    formula: 'Rate = altitude to lose ÷ (distance ÷ groundspeed)',
    graphic: (v, r) => ({ kind: 'path', mode: 'descent', high: { label: 'Current', value: v.cruise, cat: 'altitude', tone: 'in' }, low: { label: 'Target', value: v.target, cat: 'altitude', tone: 'in' }, run: { label: 'Distance', value: v.dist, cat: 'distance', tone: 'in' }, slope: { label: 'Rate', value: r.fpm, cat: 'verticalSpeed', tone: 'out' } }) },
  { id: 'glide-distance', title: 'Glide Distance', group: 'In flight',
    summary: 'How far you can glide with no engine power',
    inputs: [f('alt', 'Current altitude', 'altitude', alt), f('elev', 'Terrain elevation', 'altitude', alt), f('ratio', 'Glide ratio', 'ratio', pos), f('tas', 'Glide speed (true)', 'speed', pos), f('hw', 'Headwind (minus is tailwind)', 'speed')],
    outputs: [f('dist', 'Glide distance', 'distance'), f('time', 'Time to ground', 'time')],
    compute: (v) => {
      if (v.alt <= v.elev) return 'The current altitude must be above the terrain.';
      if (v.hw >= v.tas) return 'The headwind is as strong as the glide speed, so you do not move forward over the ground.';
      const still = ((v.alt - v.elev) * v.ratio) / a.FT_PER_NM; const t = still / v.tas; return { time: t, dist: t * (v.tas - v.hw) };
    },
    example: { alt: 6500, elev: 500, ratio: 9, tas: 70, hw: 10 },
    guide: ['Get the glide ratio and best glide speed from your flight manual. Many small single-engine airplanes are close to 9:1.', 'This is the longest distance you can expect. It assumes that you reach best glide speed immediately and fly in a straight line. It does not include height for a landing pattern. Plan for a shorter distance.'],
    formula: 'Distance in still air = height × glide ratio. Wind changes it by (glide speed - headwind) ÷ glide speed.',
    graphic: (v, r) => ({ kind: 'path', mode: 'glide', high: { label: 'Current', value: v.alt, cat: 'altitude', tone: 'in' }, low: { label: 'Terrain', value: v.elev, cat: 'altitude', tone: 'in' }, run: { label: 'Glide distance', value: r.dist, cat: 'distance', tone: 'out' }, slope: { label: 'Ratio', value: v.ratio, cat: 'ratio', tone: 'in' } }) },
  { id: 'true-altitude', title: 'Actual True Altitude', group: 'In flight',
    summary: 'Real height above sea level in non-standard temperature',
    inputs: [f('ind', 'Indicated altitude', 'altitude', alt), altim, oat, f('elev', 'Altimeter station elevation', 'altitude', alt)],
    outputs: [f('ta', 'True altitude', 'altitude'), f('err', 'Difference from indicated', 'altitude')],
    compute: (v) => {
      if (v.ind < v.elev) return 'The indicated altitude must be at or above the station elevation.';
      const isa = a.isaTemp(a.pressureAltitude(v.ind, v.altimeter)) + 273.15;
      const t = v.elev + (v.ind - v.elev) * ((v.oat + 273.15) / isa);
      return { ta: t, err: t - v.ind };
    },
    note: (_v, r) => (r.err < -100 ? 'You are lower than your altimeter shows.' : ''),
    example: { ind: 10000, altimeter: 29.92, oat: -20, elev: 1000 },
    guide: ['An altimeter assumes standard temperature. In cold air you are lower than it shows, which reduces your terrain clearance.', 'This is an estimate for awareness. Do not use it in place of published cold temperature altitude corrections on an approach.'],
    formula: 'True altitude = station elevation + (indicated - station elevation) × actual temperature ÷ standard temperature, in kelvin',
    graphic: (v, r) => ({ kind: 'levels', ground: v.elev, levels: [{ label: 'Station elevation', value: v.elev, cat: 'altitude', tone: 'in' }, { label: 'Indicated', value: v.ind, cat: 'altitude', tone: 'in' }, { label: 'True altitude', value: r.ta, cat: 'altitude', tone: 'out' }] }) },
];

export const GROUPS: FnGroup[] = ['Weather', 'Preflight', 'In flight'];
export const findFn = (id: string) => FUNCTIONS.find((x) => x.id === id);

export type Outcome = { status: 'ok'; result: Values } | { status: 'missing' } | { status: 'error'; message: string };
/** Checks ranges, computes, and never returns a non-finite number. */
export function run(fn: Fn, values: Record<string, number | null>): Outcome {
  const v: Values = {};
  let missing = false;
  for (const i of fn.inputs) {
    const x = values[i.id];
    if (x === null || x === undefined) { missing = true; continue; }
    if (i.positive && x <= 0) return { status: 'error', message: `${i.label} must be more than zero.` };
    if ((i.min !== undefined && x < i.min - 1e-6) || (i.max !== undefined && x > i.max + 1e-6)) return { status: 'error', message: `${i.label} is outside the range this function accepts.` };
    v[i.id] = x;
  }
  if (missing) return { status: 'missing' };
  const r = fn.compute(v);
  if (typeof r === 'string') return { status: 'error', message: r };
  return Object.values(r).every(Number.isFinite) ? { status: 'ok', result: r } : { status: 'error', message: 'These values have no valid answer.' };
}
