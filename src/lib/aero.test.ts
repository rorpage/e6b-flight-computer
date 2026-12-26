import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as a from './aero.ts';

const near = (x: number, y: number, tol: number) => assert.ok(Math.abs(x - y) <= tol, `${x} is not within ${tol} of ${y}`);

test('standard atmosphere', () => {
  near(a.isaTemp(10000), -4.81, 0.01);
  near(a.pressureRatio(18000), 0.4994, 0.0005); // published table
  near(a.pressureRatio(36089), 0.2234, 0.0002);
  near(a.pressureRatio(45000), 0.1455, 0.0003);
});
test('altitudes', () => {
  assert.equal(a.pressureAltitude(5000, 29.92), 5000);
  near(a.pressureAltitude(5000, 29.92126), 5000, 0.01);
  near(a.pressureAltitude(0, 28.92), 939, 5); // about 1,000 ft per inHg
  for (const h of [0, 5000, 20000, 36000, 41000]) near(a.densityAltitude(h, a.isaTemp(h)), h, 1);
  near(a.densityAltitude(5000, 25), 7270, 60); // about 120 ft per °C above ISA
});
test('airspeeds', () => {
  near(a.casToMach(250, 0), 250 / 661.4788, 1e-6);
  // EAS / sqrt(sigma) = 290.9 kt, minus about 2 kt for the compressibility correction
  near(a.casToMach(250, 10000) * a.speedOfSound(-4.81), 288.8, 0.5);
  near(a.casToMach(280, 35000), 0.8215, 0.0005); // calculated by hand from the isentropic equations
  for (const m of [0.1, 0.5, 0.85]) near(a.casToMach(a.machToCas(m, 30000), 30000), m, 1e-9);
});
test('wind triangle', () => {
  const r = a.headingAndGroundSpeed(90, 100, 360, 20)!;
  near(r.gs, 97.98, 0.01); near(r.heading, 78.46, 0.01);
  near(a.headingAndGroundSpeed(360, 100, 360, 20)!.gs, 80, 1e-9);
  assert.equal(a.headingAndGroundSpeed(90, 50, 360, 60), null);
  assert.equal(a.headingAndGroundSpeed(90, 50, 90, 60), null);
  assert.equal(a.headingAndGroundSpeed(90, 0, 90, 0), null);
  for (const c of [0, 77, 181, 359]) for (const w of [10, 135, 280]) {
    const t = a.headingAndGroundSpeed(c, 120, w, 25)!;
    const f = a.findWind(c, t.gs, t.heading, 120);
    near(f.speed, 25, 1e-6); near(f.dir, w, 1e-6);
  }
  const k = a.windComponents(360, 30, 20);
  near(k.head, 17.32, 0.01); near(k.cross, 10, 0.01);
});
test('weather', () => {
  near(a.cloudBase(1000, 20, 20 - 22 / 1.8), 6000, 0.01);
  near(a.freezingLevel(0, 15), 7571, 1);
});
