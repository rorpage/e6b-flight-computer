/** Flight math in canonical units: ft, kt, NM, hours, °C, inHg, degrees. */
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
export const P0 = 29.92126;
const T0 = 288.15;
const A0 = 661.4788; // speed of sound at sea level, kt
const LAPSE = 0.0019812; // °C per ft
const EXP = 5.255876;
const TROPOPAUSE = 36089.24;
const T_TROP = 216.65;
const P_TROP = Math.pow(T_TROP / T0, EXP);
const STRAT = 20805.8; // scale height above the tropopause, ft

export const norm360 = (d: number) => {
  const r = ((d % 360) + 360) % 360;
  return r > 359.9999999 ? 0 : r;
};

export function isaTemp(ft: number) {
  return Math.max(T0 - LAPSE * ft, T_TROP) - 273.15;
}
/** Pressure ratio (delta) at a pressure altitude. */
export function pressureRatio(pa: number) {
  return pa <= TROPOPAUSE
    ? Math.pow(1 - (LAPSE * pa) / T0, EXP)
    : P_TROP * Math.exp(-(pa - TROPOPAUSE) / STRAT);
}
export function pressureAltitude(indicated: number, altimeter: number) {
  // 29.92 is the rounded form of the standard setting, 29.92126.
  if (Math.abs(altimeter - P0) < 0.0015) return indicated;
  return indicated + (T0 / LAPSE) * (1 - Math.pow(altimeter / P0, 1 / EXP));
}
export function densityAltitude(pa: number, oat: number) {
  const sigma = pressureRatio(pa) / ((oat + 273.15) / T0);
  const sigmaTrop = P_TROP / (T_TROP / T0);
  return sigma >= sigmaTrop
    ? (T0 / LAPSE) * (1 - Math.pow(sigma, 1 / (EXP - 1)))
    : TROPOPAUSE - STRAT * Math.log(sigma / sigmaTrop);
}
export const speedOfSound = (oat: number) => A0 * Math.sqrt((oat + 273.15) / T0);

export function casToMach(cas: number, pa: number) {
  const qc = Math.pow(1 + 0.2 * (cas / A0) ** 2, 3.5) - 1;
  return Math.sqrt(5 * (Math.pow(qc / pressureRatio(pa) + 1, 2 / 7) - 1));
}
export function machToCas(mach: number, pa: number) {
  const qc = pressureRatio(pa) * (Math.pow(1 + 0.2 * mach * mach, 3.5) - 1);
  return A0 * Math.sqrt(5 * (Math.pow(qc + 1, 2 / 7) - 1));
}
/** Static temperature from an indicated (total) temperature, recovery factor 1. */
export const staticTemp = (tat: number, mach: number) => (tat + 273.15) / (1 + 0.2 * mach * mach) - 273.15;

/** Wind direction is the direction the wind blows FROM. Null when the course cannot be held. */
export function headingAndGroundSpeed(course: number, tas: number, windDir: number, windSpeed: number) {
  const a = rad(windDir - course);
  const s = (windSpeed * Math.sin(a)) / tas;
  if (!(Math.abs(s) <= 1)) return null;
  const wca = Math.asin(s);
  const gs = tas * Math.cos(wca) - windSpeed * Math.cos(a);
  return gs > 0 ? { heading: norm360(course + deg(wca)), gs, wca: deg(wca) } : null;
}
export function findWind(course: number, gs: number, heading: number, tas: number) {
  const x = tas * Math.sin(rad(heading)) - gs * Math.sin(rad(course));
  const y = tas * Math.cos(rad(heading)) - gs * Math.cos(rad(course));
  const speed = Math.hypot(x, y);
  return { speed, dir: speed < 1e-9 ? 0 : norm360(deg(Math.atan2(x, y))) };
}
/** head > 0 is a headwind. cross > 0 is from the right. */
export function windComponents(runwayHeading: number, windDir: number, windSpeed: number) {
  const a = rad(windDir - runwayHeading);
  return { head: windSpeed * Math.cos(a), cross: windSpeed * Math.sin(a) };
}
/** Common estimate: the temperature and dew point get closer by 4.4 °F (2.44 °C) per 1,000 ft. */
export const cloudBase = (elev: number, temp: number, dew: number) => elev + ((temp - dew) / (4.4 / 1.8)) * 1000;
/** Standard lapse rate, 1.98 °C per 1,000 ft. */
export const freezingLevel = (elev: number, temp: number) => elev + temp / LAPSE;
export const FT_PER_NM = 1852 / 0.3048;
