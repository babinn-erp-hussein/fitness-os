globalThis.localStorage = { _d: {}, getItem(k){ return this._d[k] ?? null; }, setItem(k,v){ this._d[k]=String(v); }, removeItem(k){ delete this._d[k]; } };
// node provides navigator
globalThis.window = { addEventListener(){}, scrollTo(){}, location:{hash:''} };
globalThis.document = { documentElement:{}, body:{classList:{toggle(){}}}, querySelector(){return null;}, querySelectorAll(){return [];}, addEventListener(){}, dispatchEvent(){} };
globalThis.CustomEvent = class { constructor(t,o){ this.type=t; this.detail=o?.detail; } };
const core = await import('../public/js/core.js');
let pass = 0, fail = 0;
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) pass++; else { fail++; console.log('FAIL', name, 'got', got, 'want', want); }
};
eq('epley 100x5', core.epley(100, 5), 116.7);
eq('epley 1 rep', core.epley(120, 1), 120);
eq('epley zero', core.epley(0, 5), 0);
eq('setVolume', core.setVolume({ weight: 40, reps: 10 }), 400);
eq('setVolume skipped', core.setVolume({ weight: 40, reps: 10, done: false }), 0);
eq('sum', core.sum([{ v: 1 }, { v: 2 }], (x) => x.v), 3);
eq('avg empty', core.avg([]), 0);
eq('round', core.round(1.2345, 2), 1.23);
eq('dayKey shape', /^\d{4}-\d{2}-\d{2}$/.test(core.dayKey(new Date(2026, 10, 29))), true);
eq('daysBetween', core.daysBetween('2026-11-01', '2026-11-29'), 28);
eq('seed count', core.seedExercises().length, core.SEED_EXERCISES.length);
eq('seed ids unique', new Set(core.seedExercises().map((e) => e.id)).size, core.SEED_EXERCISES.length);
eq('muscle groups', core.MUSCLE_GROUPS.length, 12);
eq('line chart svg', core.lineChart([{ label: 'a', v: 1 }, { label: 'b', v: 2 }]).startsWith('<svg'), true);
eq('line chart empty', core.lineChart([]).startsWith(String.fromCharCode(60)+"p class=\"muted"), true);
eq('bar chart svg', core.barChart([{ label: 'a', v: 3 }]).startsWith('<svg'), true);
eq('donut svg', core.donut([{ v: 1 }, { v: 2 }]).startsWith('<svg'), true);
eq('escapeHtml', core.escapeHtml('<b>"x"</b>'), '&lt;b&gt;&quot;x&quot;&lt;/b&gt;');
eq('collections has workouts', core.COLLECTIONS.includes('workouts'), true);
eq('t en', (core.state.lang = 'en', core.t('nav.dashboard')), 'Dashboard');
eq('t ar', (core.state.lang = 'ar', core.t('nav.dashboard')), 'الرئيسية');

const hc = await import('../public/js/hc.js');
{
  const mk = (id, o, count, h) => ({ type: 'Steps', startTime: `2026-11-28T${h}:00:00.000Z`, endTime: `2026-11-28T${h}:30:00.000Z`, count, metadata: { id, dataOrigin: o } });
  const steps = [mk('a1','com.google.android.apps.fitness',3000,'08'), mk('a2','com.google.android.apps.fitness',2000,'10'), mk('a1','com.google.android.apps.fitness',3000,'08'), mk('w1','com.sec.android.app.shealth',4000,'08')];
  const cals = [{ type:'ActiveCaloriesBurned', startTime:'2026-11-28T09:00:00.000Z', energy:{unit:'kilocalories',value:150.4}, metadata:{id:'c1',dataOrigin:'com.google.android.apps.fitness'} }, { type:'ActiveCaloriesBurned', startTime:'2026-11-28T11:00:00.000Z', energy:{unit:'calories',value:50000}, metadata:{id:'c2',dataOrigin:'com.google.android.apps.fitness'} }];
  const r = hc.aggregateHC(steps, cals)['2026-11-28'];
  eq('hc steps: best source, no cross-source sum, no dup id', r.steps, 5000);
  eq('hc source', r.stepsSource, 'com.google.android.apps.fitness');
  eq('hc kcal converts cal->kcal', r.kcal, 200);
  eq('hc other source noted', r.others, ['com.sec.android.app.shealth']);
}

{
  const d = '2026-11-28';
  await core.store.put('daily_activity', { id: 'man1', date: d, steps: 1234, active_energy_kcal: 99, source: 'manual' });
  const recs = [{ type:'Steps', startTime: d+'T08:00:00.000Z', count: 5000, metadata:{id:'s1',dataOrigin:'com.google.android.apps.fitness'} }];
  globalThis.window.Capacitor = { isNativePlatform: () => true, registerPlugin: () => ({
    checkAvailability: async () => ({ availability: 'Available' }), checkHealthPermissions: async () => ({ hasAllPermissions: true }),
    readRecords: async ({ type }) => ({ records: type === 'Steps' ? recs : [] }) }) };
  const r1 = await hc.syncHC({ days: 365 }); const r2 = await hc.syncHC({ days: 365 });
  const all = await core.store.all('daily_activity'); const live = await core.liveActivity();
  const man = all.find((x) => x.id === 'man1');
  eq('sync ok twice', [r1.ok, r2.ok], [true, true]);
  eq('manual original kept intact', [man.steps, man.active_energy_kcal, man.superseded_by], [1234, 99, 'hc_' + d]);
  eq('totals count device row only, once', live.filter((x) => x.date === d).map((x) => x.steps), [5000]);
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
