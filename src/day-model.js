// A clear April Tuesday in Sacramento: 7.2 kW rooftop array, 4-bed house, one 20 kWh Strata.
// Simple self-consumption model at 10-minute resolution; numbers in kW / kWh.
export const CAP = 20;
const RESERVE = 0.1;
const MAX_KW = 11.5;

export function solarKW(h) {
  if (h < 6.7 || h > 19.6) return 0;
  return 6.2 * Math.pow(Math.sin(Math.PI * (h - 6.7) / 12.9), 1.6);
}
const bump = (h, c, w, a) => a * Math.exp(-((h - c) ** 2) / (2 * w * w));
export function loadKW(h) {
  return 0.42
    + bump(h, 7.4, 0.7, 1.4)   // breakfast, kettle, shower pump
    + bump(h, 12.5, 1.6, 0.35) // midday
    + bump(h, 18.4, 1.0, 2.1)  // dinner, laundry
    + bump(h, 20.3, 0.7, 1.6)  // EV top-up
    + bump(h, 22.2, 0.6, 0.5);
}

export function simulate(socStart = 0.5) {
  const dt = 1 / 6;
  const rows = [];
  let soc = socStart * CAP;
  let sum = { sSolar: 0, sLoad: 0, sImport: 0, sExport: 0 };
  for (let i = 0; i <= 144; i++) {
    const h = i * dt;
    const s = solarKW(h), l = loadKW(h);
    const net = s - l;
    let batt = 0, grid = 0; // batt + = charging; grid + = importing
    if (net >= 0) {
      batt = Math.min(net, MAX_KW, (CAP - soc) / dt);
      grid = -(net - batt);
    } else {
      const avail = Math.max(0, (soc - RESERVE * CAP) / dt);
      batt = -Math.min(-net, MAX_KW, avail);
      grid = -net + batt;
    }
    rows.push({ h, solar: s, load: l, batt, grid, soc: soc / CAP, ...sum });
    soc += batt * dt;
    sum = {
      sSolar: sum.sSolar + s * dt, sLoad: sum.sLoad + l * dt,
      sImport: sum.sImport + Math.max(0, grid) * dt, sExport: sum.sExport + Math.max(0, -grid) * dt,
    };
  }
  return rows;
}

export function at(rows, h) {
  const f = Math.min(143.999, Math.max(0, h * 6));
  const i = Math.floor(f), t = f - i;
  const a = rows[i], b = rows[i + 1];
  const o = {};
  for (const k in a) o[k] = a[k] + (b[k] - a[k]) * t;
  return o;
}
