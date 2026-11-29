/* Health Connect sync (Android app only). Reads Steps and ActiveCaloriesBurned and writes one
   daily_activity row per day, id "hc_<date>", so a re-sync overwrites instead of duplicating.
   Several apps can write the same steps (phone + watch). We never add sources together:
   per day we keep the single source with the highest total and report the others as a note. */
import { store, dayKey, state } from './core.js';

const ORIGIN_LABEL = {
  'com.google.android.apps.fitness': 'Google Fit',
  'com.sec.android.app.shealth': 'Samsung Health',
  'com.google.android.apps.healthdata': 'Health Connect',
  'com.fitbit.FitbitMobile': 'Fitbit',
  'com.huawei.health': 'Huawei Health',
  'com.xiaomi.wearable': 'Zepp / Mi Fitness',
  'com.mi.health': 'Mi Fitness',
  'com.garmin.android.apps.connectmobile': 'Garmin Connect',
};
export const originLabel = (p) => ORIGIN_LABEL[p] || p || 'unknown';

const kcalOf = (e) => {
  if (!e) return 0;
  const v = +e.value || 0;
  return e.unit === 'kilocalories' ? v : e.unit === 'calories' ? v / 1000 : e.unit === 'kilojoules' ? v / 4.184 : e.unit === 'joules' ? v / 4184 : v;
};

/* Pure: records -> { date: { steps, kcal, stepsSource, kcalSource, others[] } } */
export function aggregateHC(stepRecs = [], calRecs = []) {
  const perDay = {};
  const add = (rec, field, amount) => {
    const date = dayKey(new Date(rec.startTime));
    const origin = rec.metadata?.dataOrigin || 'unknown';
    const d = (perDay[date] ||= { steps: {}, kcal: {} });
    d[field][origin] = (d[field][origin] || 0) + amount;
  };
  const seen = new Set();
  for (const r of stepRecs) { const k = r.metadata?.id || JSON.stringify(r); if (seen.has(k)) continue; seen.add(k); add(r, 'steps', +r.count || 0); }
  for (const r of calRecs) { const k = r.metadata?.id || JSON.stringify(r); if (seen.has(k)) continue; seen.add(k); add(r, 'kcal', kcalOf(r.energy)); }
  const best = (m) => Object.entries(m).sort((a, b) => b[1] - a[1])[0];
  const out = {};
  for (const [date, d] of Object.entries(perDay)) {
    const s = best(d.steps), c = best(d.kcal);
    out[date] = {
      steps: s ? Math.round(s[1]) : 0, stepsSource: s ? s[0] : null,
      kcal: c ? Math.round(c[1]) : 0, kcalSource: c ? c[0] : null,
      others: [...Object.keys(d.steps), ...Object.keys(d.kcal)].filter((o) => o !== (s && s[0]) && o !== (c && c[0])),
    };
  }
  return out;
}

export const hcSupported = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const plugin = () => window.Capacitor.registerPlugin('HealthConnect');
const TYPES = ['Steps', 'ActiveCaloriesBurned'];

async function readAll(HC, type, start, end) {
  const records = []; let pageToken;
  do {
    const r = await HC.readRecords({ type, timeRangeFilter: { type: 'between', startTime: start, endTime: end }, pageSize: 1000, pageToken });
    records.push(...(r.records || [])); pageToken = r.pageToken;
  } while (pageToken && records.length < 50000);
  return records;
}

/* returns { ok, days, reason } */
export async function syncHC({ days = 14, ask = false } = {}) {
  if (!hcSupported()) return { ok: false, reason: 'not-native' };
  const HC = plugin();
  try {
    const { availability } = await HC.checkAvailability();
    if (availability !== 'Available') return { ok: false, reason: availability };
    let perm = await HC.checkHealthPermissions({ read: TYPES, write: [] });
    if (!perm.hasAllPermissions) {
      if (!ask) return { ok: false, reason: 'no-permission' };
      perm = await HC.requestHealthPermissions({ read: TYPES, write: [] });
      if (!perm.hasAllPermissions) return { ok: false, reason: 'denied' };
    }
    const end = new Date(); const start = new Date(); start.setDate(start.getDate() - days); start.setHours(0, 0, 0, 0);
    const [steps, cals] = await Promise.all([readAll(HC, 'Steps', start, end), readAll(HC, 'ActiveCaloriesBurned', start, end)]);
    const agg = aggregateHC(steps, cals);
    const existing = await store.all('daily_activity');
    let n = 0;
    for (const [date, a] of Object.entries(agg)) {
      const prev = existing.find((r) => r.id === 'hc_' + date) || {};
      await store.put('daily_activity', {
        ...prev, id: 'hc_' + date, date, steps: a.steps, active_energy_kcal: a.kcal,
        distance_km: prev.distance_km || 0, active_minutes: prev.active_minutes || 0,
        source: 'Health Connect: ' + [a.stepsSource && originLabel(a.stepsSource), a.kcalSource && a.kcalSource !== a.stepsSource && originLabel(a.kcalSource)].filter(Boolean).join(' + '),
        other_sources: a.others.map(originLabel),
      }, { queue: true });
      // manual rows for a day that has device data would double count, so hide them behind the device total
      for (const m of existing.filter((r) => r.date === date && r.id !== 'hc_' + date && r.source === 'manual')) {
        await store.put('daily_activity', { ...m, superseded_by: 'hc_' + date, steps: 0, active_energy_kcal: 0, distance_km: 0, active_minutes: 0, manual_backup: { steps: m.steps, kcal: m.active_energy_kcal, km: m.distance_km, min: m.active_minutes } });
      }
      n++;
    }
    localStorage.setItem('fos_hc_last', String(Date.now()));
    return { ok: true, days: n };
  } catch (e) {
    return { ok: false, reason: 'error', error: String(e && e.message || e) };
  }
}
