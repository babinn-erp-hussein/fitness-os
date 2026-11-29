/* FITNESS OS - views: nutrition, activity, sleep, body, health, analytics, AI, goals, planner, reports, settings */
import {
  state, t, store, route, navigate, render, $, $$, uid, num, round, sum, avg, groupBy, escapeHtml,
  dayKey, parseDay, addDays, startOfWeek, daysBetween, fmtDate, fmtDateShort, epley, setVolume,
  card, statCard, toast, modal, confirmDialog, lineChart, barChart, donut, MUSCLE_GROUPS,
  liveActivity,
} from './core.js';
import { hcSupported, syncHC } from './hc.js';

const mgName = (id) => { const g = MUSCLE_GROUPS.find((m) => m.id === id); return g ? (state.lang === 'ar' ? g.name_ar : g.name_en) : id; };
const today = () => dayKey();
const last = (rows, n = 30, field = 'date') => {
  const from = dayKey(addDays(new Date(), -n + 1));
  return rows.filter((r) => (r[field] || r.date) >= from);
};
const field = (label, input) => `<label class="field"><span>${escapeHtml(label)}</span>${input}</label>`;
const save = (msg = t('common.save')) => toast(msg);

/* ============================================================ NUTRITION */
async function viewNutrition() {
  const entries = (await store.all('nutrition_entries')).sort((a, b) => (a.date < b.date ? 1 : -1));
  const foods = await store.all('foods');
  const todayEntries = entries.filter((e) => e.date === today());
  const macros = { kcal: sum(todayEntries, (e) => e.calories), p: sum(todayEntries, (e) => e.protein), c: sum(todayEntries, (e) => e.carbs), f: sum(todayEntries, (e) => e.fat), fiber: sum(todayEntries, (e) => e.fiber) };
  const week = [];
  for (let i = 6; i >= 0; i--) {
    const d = dayKey(addDays(new Date(), -i));
    week.push({ label: fmtDateShort(parseDay(d)), v: sum(entries.filter((e) => e.date === d), (e) => e.calories) });
  }
  const meals = ['breakfast', 'lunch', 'dinner', 'snack'];
  return `
  <div class="grid cols-4">
    ${statCard(t('dash.kcalIn'), num(macros.kcal))}
    ${statCard(t('dash.protein'), num(macros.p) + ' g')}
    ${statCard(t('dash.carbs'), num(macros.c) + ' g')}
    ${statCard(t('dash.fat'), num(macros.f) + ' g')}
  </div>
  <div class="grid cols-2" style="margin-top:14px">
    ${card('Last 7 days (kcal)', lineChart(week, { height: 180 }))}
    ${card('Macro split today', donut([{ v: macros.p * 4 }, { v: macros.c * 4 }, { v: macros.f * 9 }], { size: 150 }) + `
      <div class="row small muted" style="justify-content:center;gap:14px"><span>P ${num(macros.p)}g</span><span>C ${num(macros.c)}g</span><span>F ${num(macros.f)}g</span><span>Fiber ${num(macros.fiber)}g</span></div>`)}
  </div>
  <div class="card" style="margin-top:14px">
    <div class="card-head"><h2>${t('nav.nutrition')} · ${fmtDate(new Date())}</h2><span class="spacer"></span>
      <button class="btn primary small" id="add-meal">+ ${t('common.add')}</button></div>
    ${meals.map((m) => {
      const list = todayEntries.filter((e) => e.meal === m);
      if (!list.length) return '';
      return `<h3 style="margin-top:12px">${m}</h3><div class="list">${list.map((e) => `
        <div class="list-item"><div class="main"><div class="title">${escapeHtml(e.name)}</div>
        <div class="sub">${num(e.grams)} g · P${num(e.protein)} C${num(e.carbs)} F${num(e.fat)}</div></div>
        <strong>${num(e.calories)} kcal</strong>
        <button class="btn small ghost" data-del-nut="${e.id}">✕</button></div>`).join('')}</div>`;
    }).join('') || `<p class="muted small">${t('common.none')}</p>`}
  </div>`;
}

function openMealForm() {
  modal(`<h2>+ ${t('nav.nutrition')}</h2>
    <div class="grid cols-2">
      ${field('Meal', `<select id="m-meal">${['breakfast', 'lunch', 'dinner', 'snack'].map((m) => `<option>${m}</option>`).join('')}</select>`)}
      ${field('Date', `<input id="m-date" type="date" value="${today()}"/>`)}
    </div>
    ${field('Food name', `<input id="m-name" placeholder="chicken breast / رز / بيض"/>`)}
    <div class="grid cols-4">
      ${field('Grams', `<input id="m-grams" type="number" value="100"/>`)}
      ${field('kcal', `<input id="m-kcal" type="number"/>`)}
      ${field('P', `<input id="m-p" type="number"/>`)}
      ${field('C', `<input id="m-c" type="number"/>`)}
    </div>
    <div class="grid cols-2">
      ${field('F', `<input id="m-f" type="number"/>`)}
      ${field('Fiber', `<input id="m-fiber" type="number"/>`)}
    </div>
    <p class="muted small">Values are estimates from your own entry or a food database; they are not lab measurements.</p>
    <div class="row" style="justify-content:flex-end"><button class="btn" data-close>${t('common.cancel')}</button>
      <button class="btn primary" id="save-meal">${t('common.save')}</button></div>`, {
    onMount: (root, close) => root.querySelector('#save-meal').addEventListener('click', async () => {
      const name = root.querySelector('#m-name').value.trim();
      if (!name) return toast('Name required', 'err');
      await store.put('nutrition_entries', {
        id: uid('nut'), date: root.querySelector('#m-date').value, meal: root.querySelector('#m-meal').value,
        name, grams: +root.querySelector('#m-grams').value || 0, calories: +root.querySelector('#m-kcal').value || 0,
        protein: +root.querySelector('#m-p').value || 0, carbs: +root.querySelector('#m-c').value || 0,
        fat: +root.querySelector('#m-f').value || 0, fiber: +root.querySelector('#m-fiber').value || 0, source: 'manual',
      });
      close(); render();
    }),
  });
}

/* ============================================================ ACTIVITY */
async function viewActivity() {
  const rows = (await liveActivity()).sort((a, b) => (a.date < b.date ? 1 : -1));
  const recent = last(rows, 14).reverse();
  const t0 = rows.find((r) => r.date === today()) || {};
  const hcBar = hcSupported() ? `<div class="card" style="margin-bottom:14px"><div class="row"><div><b>Health Connect</b><div class="muted small" id="hc-status">${state.lang === 'ar' ? 'الخطوات والسعرات من تليفونك' : 'Steps and active calories from your phone'}${localStorage.getItem('fos_hc_last') ? ' · ' + new Date(+localStorage.getItem('fos_hc_last')).toLocaleString() : ''}</div></div><span class="spacer"></span><button class="btn primary small" id="hc-sync">${state.lang === 'ar' ? 'مزامنة الآن' : 'Sync now'}</button></div></div>` : '';
  return hcBar + `<div class="grid cols-4">
      ${statCard(t('dash.steps'), num(t0.steps))}
      ${statCard(t('dash.distance'), `${num(t0.distance_km, 2)} km`)}
      ${statCard(t('dash.active'), num(t0.active_minutes))}
      ${statCard(t('dash.kcalOut'), num(t0.active_energy_kcal))}
    </div>
    <div class="card" style="margin-top:14px"><div class="card-head"><h2>Steps · 14 days</h2><span class="spacer"></span>
      <button class="btn primary small" id="add-activity">+ ${t('common.add')}</button></div>
      ${lineChart(recent.map((r) => ({ label: fmtDateShort(r.date), v: r.steps })), { height: 200 })}</div>
    <div class="card" style="margin-top:14px"><div class="card-head"><h2>${t('nav.activity')}</h2></div>
      <table><thead><tr><th>Date</th><th class="num">Steps</th><th class="num">km</th><th class="num">Active</th><th>Source</th><th></th></tr></thead>
      <tbody>${rows.slice(0, 20).map((r) => `<tr><td>${fmtDateShort(r.date)}</td><td class="num">${num(r.steps)}</td>
        <td class="num">${num(r.distance_km, 2)}</td><td class="num">${num(r.active_minutes)}</td>
        <td class="muted small">${escapeHtml(r.source || 'manual')}</td>
        <td><button class="btn small ghost" data-del-act="${r.id}">✕</button></td></tr>`).join('') || `<tr><td colspan="6" class="muted">${t('common.none')}</td></tr>`}</tbody></table>
    </div>`;
}

function openActivityForm() {
  modal(`<h2>+ ${t('nav.activity')}</h2>
    <div class="grid cols-2">${field('Date', `<input id="a-date" type="date" value="${today()}"/>`)}${field('Steps', `<input id="a-steps" type="number"/>`)}</div>
    <div class="grid cols-3">${field('Distance km', `<input id="a-km" type="number" step="0.1"/>`)}${field('Active min', `<input id="a-active" type="number"/>`)}${field('Active kcal', `<input id="a-kcal" type="number"/>`)}</div>
    <div class="row" style="justify-content:flex-end"><button class="btn" data-close>${t('common.cancel')}</button><button class="btn primary" id="save-act">${t('common.save')}</button></div>`, {
    onMount: (root, close) => root.querySelector('#save-act').addEventListener('click', async () => {
      const dsel = root.querySelector('#a-date').value;
      const hasHc = (await store.all('daily_activity')).some((r) => r.id === 'hc_' + dsel);
      await store.put('daily_activity', {
        superseded_by: hasHc ? 'hc_' + dsel : undefined,
        id: uid('act'), date: root.querySelector('#a-date').value, steps: +root.querySelector('#a-steps').value || 0,
        distance_km: +root.querySelector('#a-km').value || 0, active_minutes: +root.querySelector('#a-active').value || 0,
        active_energy_kcal: +root.querySelector('#a-kcal').value || 0, source: 'manual',
      });
      close(); render();
    }),
  });
}

/* ============================================================ SLEEP */
async function viewSleep() {
  const rows = (await store.all('sleep_records')).sort((a, b) => (a.date < b.date ? 1 : -1));
  const recent = last(rows, 14).reverse();
  const avgH = avg(last(rows, 30), (r) => r.duration_min) / 60;
  return `<div class="grid cols-3">
      ${statCard(t('dash.sleep') + ' (30d avg)', `${num(avgH, 1)} h`)}
      ${statCard('Resting HR', rows.find((r) => r.resting_hr) ? num(rows.find((r) => r.resting_hr).resting_hr) : '—')}
      ${statCard('HRV', rows.find((r) => r.hrv) ? num(rows.find((r) => r.hrv).hrv) : '—')}
    </div>
    <div class="card" style="margin-top:14px"><div class="card-head"><h2>Sleep duration · 14 days</h2><span class="spacer"></span>
      <button class="btn primary small" id="add-sleep">+ ${t('common.add')}</button></div>
      ${lineChart(recent.map((r) => ({ label: fmtDateShort(r.date), v: round(r.duration_min / 60, 1) })), { height: 200 })}</div>
    <div class="card" style="margin-top:14px"><table><thead><tr><th>Date</th><th>Bed</th><th>Wake</th><th class="num">Hours</th><th class="num">Quality</th><th></th></tr></thead>
      <tbody>${rows.slice(0, 20).map((r) => `<tr><td>${fmtDateShort(r.date)}</td><td>${r.bedtime || ''}</td><td>${r.wake_time || ''}</td>
      <td class="num">${num(r.duration_min / 60, 1)}</td><td class="num">${r.quality ?? ''}</td>
      <td><button class="btn small ghost" data-del-sleep="${r.id}">✕</button></td></tr>`).join('') || `<tr><td colspan="6" class="muted">${t('common.none')}</td></tr>`}</tbody></table></div>`;
}

function openSleepForm() {
  modal(`<h2>+ ${t('nav.sleep')}</h2>
    <div class="grid cols-2">${field('Date', `<input id="s-date" type="date" value="${today()}"/>`)}${field('Quality 1-5', `<input id="s-q" type="number" min="1" max="5"/>`)}</div>
    <div class="grid cols-2">${field('Bedtime', `<input id="s-bed" type="time"/>`)}${field('Wake', `<input id="s-wake" type="time"/>`)}</div>
    <div class="grid cols-2">${field('Resting HR', `<input id="s-rhr" type="number"/>`)}${field('HRV', `<input id="s-hrv" type="number"/>`)}</div>
    <div class="row" style="justify-content:flex-end"><button class="btn" data-close>${t('common.cancel')}</button><button class="btn primary" id="save-sleep">${t('common.save')}</button></div>`, {
    onMount: (root, close) => root.querySelector('#save-sleep').addEventListener('click', async () => {
      const bed = root.querySelector('#s-bed').value, wake = root.querySelector('#s-wake').value;
      const dur = bed && wake ? (() => { const [h1, m1] = bed.split(':').map(Number), [h2, m2] = wake.split(':').map(Number); let d = h2 * 60 + m2 - (h1 * 60 + m1); if (d < 0) d += 1440; return d; })() : 0;
      await store.put('sleep_records', {
        id: uid('slp'), date: root.querySelector('#s-date').value, bedtime: bed, wake_time: wake, duration_min: dur,
        quality: +root.querySelector('#s-q').value || null, resting_hr: +root.querySelector('#s-rhr').value || null,
        hrv: +root.querySelector('#s-hrv').value || null, source: 'manual',
      });
      close(); render();
    }),
  });
}

/* ============================================================ BODY */
async function viewBody() {
  const rows = (await store.all('body_measurements')).sort((a, b) => (a.date < b.date ? 1 : -1));
  const weights = [...rows].filter((r) => r.weight_kg).reverse();
  const latest = rows[0] || {};
  const first = weights[0], lastW = weights[weights.length - 1];
  const delta = first && lastW ? round(lastW.weight_kg - first.weight_kg, 1) : null;
  return `<div class="grid cols-4">
      ${statCard(t('dash.weight'), latest.weight_kg ? `${num(latest.weight_kg, 1)} kg` : '—', delta)}
      ${statCard('Waist', latest.waist_cm ? `${num(latest.waist_cm, 1)} cm` : '—')}
      ${statCard('Chest', latest.chest_cm ? `${num(latest.chest_cm, 1)} cm` : '—')}
      ${statCard('Arm', latest.arm_cm ? `${num(latest.arm_cm, 1)} cm` : '—')}
    </div>
    <div class="card" style="margin-top:14px"><div class="card-head"><h2>${t('dash.weight')} trend</h2><span class="spacer"></span>
      <button class="btn primary small" id="add-body">+ ${t('common.add')}</button></div>
      ${lineChart(weights.map((r) => ({ label: fmtDateShort(r.date), v: r.weight_kg })), { height: 200 })}</div>
    <div class="card" style="margin-top:14px"><table><thead><tr><th>Date</th><th class="num">kg</th><th class="num">Waist</th><th class="num">Chest</th><th class="num">Arm</th><th class="num">Thigh</th><th class="num">Hip</th><th></th></tr></thead>
      <tbody>${rows.slice(0, 20).map((r) => `<tr><td>${fmtDateShort(r.date)}</td><td class="num">${num(r.weight_kg, 1)}</td>
      <td class="num">${num(r.waist_cm, 1)}</td><td class="num">${num(r.chest_cm, 1)}</td><td class="num">${num(r.arm_cm, 1)}</td>
      <td class="num">${num(r.thigh_cm, 1)}</td><td class="num">${num(r.hip_cm, 1)}</td>
      <td><button class="btn small ghost" data-del-body="${r.id}">✕</button></td></tr>`).join('') || `<tr><td colspan="8" class="muted">${t('common.none')}</td></tr>`}</tbody></table>
      <p class="muted small" style="margin-top:8px">These are your own measurements, not appearance goals. Nothing here judges your body.</p></div>`;
}

function openBodyForm() {
  modal(`<h2>+ ${t('nav.body')}</h2>
    ${field('Date', `<input id="b-date" type="date" value="${today()}"/>`)}
    <div class="grid cols-3">
      ${field('Weight kg', `<input id="b-w" type="number" step="0.1"/>`)}
      ${field('Waist cm', `<input id="b-waist" type="number" step="0.1"/>`)}
      ${field('Chest cm', `<input id="b-chest" type="number" step="0.1"/>`)}
    </div>
    <div class="grid cols-3">
      ${field('Arm cm', `<input id="b-arm" type="number" step="0.1"/>`)}
      ${field('Thigh cm', `<input id="b-thigh" type="number" step="0.1"/>`)}
      ${field('Hip cm', `<input id="b-hip" type="number" step="0.1"/>`)}
    </div>
    <div class="row" style="justify-content:flex-end"><button class="btn" data-close>${t('common.cancel')}</button><button class="btn primary" id="save-body">${t('common.save')}</button></div>`, {
    onMount: (root, close) => root.querySelector('#save-body').addEventListener('click', async () => {
      const g = (id) => +root.querySelector(id).value || null;
      await store.put('body_measurements', {
        id: uid('bm'), date: root.querySelector('#b-date').value, weight_kg: g('#b-w'), waist_cm: g('#b-waist'),
        chest_cm: g('#b-chest'), arm_cm: g('#b-arm'), thigh_cm: g('#b-thigh'), hip_cm: g('#b-hip'),
      });
      close(); render();
    }),
  });
}

/* ============================================================ HEALTH */
async function viewHealth() {
  const rows = (await store.all('health_records')).sort((a, b) => (a.date < b.date ? 1 : -1));
  const flagged = rows.filter((r) => r.flag);
  return `<div class="card"><div class="card-head"><h2>${t('nav.health')}</h2><span class="spacer"></span>
      <button class="btn primary small" id="add-health">+ ${t('common.add')}</button></div>
      ${flagged.length ? `<div class="card tight" style="border-color:var(--warn);margin-bottom:10px">
        <strong>${flagged.length} reading(s) outside the lab's reference range.</strong>
        <div class="muted small">This is not a diagnosis. Take these to a doctor for review.</div></div>` : ''}
      <table><thead><tr><th>Date</th><th>Test</th><th class="num">Result</th><th>Unit</th><th>Ref range</th><th>Source</th><th></th></tr></thead>
      <tbody>${rows.map((r) => `<tr><td>${fmtDateShort(r.date)}</td><td>${escapeHtml(r.test_name)}</td>
        <td class="num" style="${r.flag ? 'color:var(--warn)' : ''}">${escapeHtml(String(r.result))}</td>
        <td>${escapeHtml(r.unit || '')}</td><td class="muted small">${escapeHtml(r.ref_range || '')}</td>
        <td class="muted small">${escapeHtml(r.source || 'manual')}</td>
        <td><button class="btn small ghost" data-del-health="${r.id}">✕</button></td></tr>`).join('') || `<tr><td colspan="7" class="muted">${t('common.none')}</td></tr>`}</tbody></table>
      <p class="muted small" style="margin-top:10px">Values are exactly what you entered, kept with the laboratory's own reference range. The app never diagnoses or suggests medication.</p>
    </div>
    ${rows.length ? `<div class="card" style="margin-top:14px"><div class="card-head"><h2>Trend</h2></div>
      ${lineChart([...rows].reverse().map((r) => ({ label: fmtDateShort(r.date), v: r.result })), { height: 180 })}</div>` : ''}`;
}

function openHealthForm() {
  const tests = ['HbA1c', 'Blood glucose', 'Fasting glucose', 'Post-meal glucose', 'Blood pressure', 'Cholesterol (LDL)', 'Cholesterol (HDL)', 'Triglycerides', 'Vitamin D', 'Creatinine'];
  modal(`<h2>+ ${t('nav.health')}</h2>
    <div class="grid cols-2">
      ${field('Test', `<select id="h-test">${tests.map((x) => `<option>${x}</option>`).join('')}<option>Other</option></select>`)}
      ${field('Date', `<input id="h-date" type="date" value="${today()}"/>`)}
    </div>
    <div class="grid cols-3">
      ${field('Result', `<input id="h-result" step="any"/>`)}
      ${field('Unit', `<input id="h-unit" placeholder="mg/dL, %, mmHg"/>`)}
      ${field('Reference range', `<input id="h-ref" placeholder="4.0 - 5.6"/>`)}
    </div>
    <div class="grid cols-2">
      ${field('Laboratory (optional)', `<input id="h-lab"/>`)}
      ${field('Source', `<select id="h-source"><option value="manual">manually entered</option><option value="device">device measured</option></select>`)}
    </div>
    ${field('Notes', `<textarea id="h-notes" rows="2"></textarea>`)}
    <p class="muted small">Enter the lab's own reference range. The app flags values outside it for discussion with a doctor; it does not diagnose.</p>
    <div class="row" style="justify-content:flex-end"><button class="btn" data-close>${t('common.cancel')}</button><button class="btn primary" id="save-health">${t('common.save')}</button></div>`, {
    onMount: (root, close) => root.querySelector('#save-health').addEventListener('click', async () => {
      const resultRaw = root.querySelector('#h-result').value;
      const ref = root.querySelector('#h-ref').value;
      const flag = flagOutside(resultRaw, ref);
      await store.put('health_records', {
        id: uid('hr'), test_name: root.querySelector('#h-test').value, date: root.querySelector('#h-date').value,
        result: resultRaw, unit: root.querySelector('#h-unit').value, ref_range: ref,
        lab_name: root.querySelector('#h-lab').value, source: root.querySelector('#h-source').value,
        notes: root.querySelector('#h-notes').value, flag,
      });
      close(); render();
    }),
  });
}

function flagOutside(result, ref) {
  const v = parseFloat(result);
  if (!Number.isFinite(v) || !ref) return false;
  const nums = (ref.match(/-?\d+(\.\d+)?/g) || []).map(Number);
  if (nums.length >= 2) return v < Math.min(nums[0], nums[1]) || v > Math.max(nums[0], nums[1]);
  if (nums.length === 1) return v < nums[0] ? true : false;
  return false;
}

/* ============================================================ ANALYTICS */
async function viewAnalytics() {
  const [workouts, sets, exercises] = await Promise.all([store.all('workouts'), store.all('workout_sets'), store.all('exercises')]);
  const exById = Object.fromEntries(exercises.map((e) => [e.id, e]));
  const byEx = groupBy(sets, (s) => s.exercise_id);
  const wById = Object.fromEntries(workouts.map((w) => [w.id, w]));

  // personal records + e1RM trend per exercise
  const exStats = Object.entries(byEx).map(([exId, list]) => {
    const sorted = [...list].sort((a, b) => ((wById[a.workout_id]?.date || '') < (wById[b.workout_id]?.date || '') ? -1 : 1));
    const bestWeight = Math.max(...list.map((s) => +s.weight || 0));
    const bestE1 = Math.max(...list.map((s) => epley(s.weight, s.reps)));
    const sessions = uniq(sorted.map((s) => wById[s.workout_id]?.date)).filter(Boolean);
    const trend = sessions.map((d) => {
      const daySets = sorted.filter((s) => wById[s.workout_id]?.date === d);
      return { label: fmtDateShort(d), v: Math.max(...daySets.map((s) => epley(s.weight, s.reps))) };
    });
    const last3 = trend.slice(-3).map((x) => x.v);
    const plateau = last3.length === 3 && Math.max(...last3) - Math.min(...last3) < 0.5;
    return { exId, name: exById[exId]?.name || exId, bestWeight, bestE1, sessions: sessions.length, trend, plateau, volume: sum(list, setVolume) };
  }).sort((a, b) => b.volume - a.volume);

  const muscleVol = {};
  for (const s of sets) {
    const w = wById[s.workout_id];
    if (!w) continue;
    const ex = exById[s.exercise_id];
    const m = ex?.primary_muscle || 'other';
    muscleVol[m] = (muscleVol[m] || 0) + setVolume(s);
  }
  const weeks = [];
  for (let i = 11; i >= 0; i--) {
    const start = startOfWeek(addDays(new Date(), -i * 7));
    const end = addDays(start, 6);
    const ids = new Set(workouts.filter((w) => w.date >= dayKey(start) && w.date <= dayKey(end)).map((w) => w.id));
    weeks.push({ label: fmtDateShort(start), v: sum(sets.filter((s) => ids.has(s.workout_id)), setVolume) });
  }
  const consistency = weeks.map((w) => (w.v > 0 ? 1 : 0));
  const consistencyPct = Math.round((sum(consistency) / consistency.length) * 100);

  return `<div class="grid cols-4">
      ${statCard('Sessions logged', num(workouts.length))}
      ${statCard('Total volume', `${num(sum(sets, setVolume) / 1000, 1)} t`)}
      ${statCard('Consistency (12 wk)', `${consistencyPct}%`)}
      ${statCard('Exercises tracked', num(exStats.length))}
    </div>
    <div class="grid cols-2" style="margin-top:14px">
      ${card('Monthly volume (12 weeks)', barChart(weeks, { height: 200 }))}
      ${card('Volume by muscle group', barChart(Object.entries(muscleVol).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => ({ label: mgName(k).slice(0, 9), v: Math.round(v) })), { horizontal: true, height: 200 }))}
    </div>
    <div class="card" style="margin-top:14px"><div class="card-head"><h2>Exercise progress</h2>
      <span class="muted small">e1RM = Epley (weight × (1 + reps/30)); actual lifted weight shown separately</span></div>
      ${exStats.slice(0, 12).map((e) => `<div style="margin-bottom:14px">
        <div class="row between"><strong>${escapeHtml(e.name)}</strong>
        <span class="muted small">best ${num(e.bestWeight, 1)} kg · e1RM ${num(e.bestE1, 1)} kg ${e.plateau ? '<span class="chip">plateau?</span>' : ''}</span></div>
        ${lineChart(e.trend, { height: 120 })}
      </div>`).join('') || `<p class="muted">${t('common.none')}</p>`}
    </div>`;
}

/* ============================================================ AI ASSISTANT (grounded, rule-based) */
async function viewAI() {
  const threads = await store.all('ai_threads');
  const thread = threads[0] || { id: 'default', title: 'Assistant' };
  const msgs = (await store.all('ai_messages')).filter((m) => m.thread_id === thread.id).sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
  return `<div class="card">
      <div class="card-head"><h2>${t('nav.ai')}</h2><span class="spacer"></span>
        <span class="muted small">answers computed from your own records only</span></div>
      <div class="list" id="ai-log" style="max-height:52vh;overflow:auto">
        ${msgs.map((m) => `<div class="list-item" style="align-items:flex-start">
          <div class="main"><div class="title">${m.role === 'user' ? 'You' : 'FITNESS OS'}</div>
          <div style="white-space:pre-wrap">${escapeHtml(m.content)}</div>
          ${m.meta ? `<div class="muted small" style="margin-top:4px">${escapeHtml(m.meta)}</div>` : ''}</div></div>`).join('')
        || `<p class="muted small">Ask about strength, nutrition, steps, sleep or your lab history.</p>`}
      </div>
      <div class="row" style="margin-top:10px">
        <input id="ai-input" placeholder="${state.lang === 'ar' ? 'اسأل عن تمرينك أو تغذيتك…' : 'Ask about your training or nutrition…'}" style="flex:1"/>
        <button class="btn primary" id="ai-send">➤</button>
      </div>
      <div class="row" style="margin-top:8px;gap:6px">
        ${['Am I getting stronger?', 'How consistent is my training?', 'Average daily calories this week?', 'How is my sleep?', 'Show my HbA1c history']
          .map((q) => `<button class="chip" data-ai-q="${escapeHtml(q)}">${escapeHtml(q)}</button>`).join('')}
      </div>
    </div>`;
}

async function answer(question) {
  const q = question.toLowerCase();
  const [workouts, sets, exercises, nutrition, activity, sleep, health, body] = await Promise.all([
    store.all('workouts'), store.all('workout_sets'), store.all('exercises'), store.all('nutrition_entries'),
    liveActivity(), store.all('sleep_records'), store.all('health_records'), store.all('body_measurements'),
  ]);
  const wById = Object.fromEntries(workouts.map((w) => [w.id, w]));
  const exById = Object.fromEntries(exercises.map((e) => [e.id, e]));
  const period = (n) => `${fmtDate(addDays(new Date(), -n + 1))} – ${fmtDate(new Date())}`;

  if (/stronger|قوة|أقوى|اقوى|تقدم/.test(q)) {
    const exStats = Object.entries(groupBy(sets, (s) => s.exercise_id)).map(([exId, list]) => {
      const sorted = [...list].sort((a, b) => ((wById[a.workout_id]?.date || '') < (wById[b.workout_id]?.date || '') ? -1 : 1));
      const sessions = uniq(sorted.map((s) => wById[s.workout_id]?.date)).filter(Boolean);
      const firstE = sessions.length ? Math.max(...sorted.filter((s) => wById[s.workout_id]?.date === sessions[0]).map((s) => epley(s.weight, s.reps))) : 0;
      const lastE = sessions.length ? Math.max(...sorted.filter((s) => wById[s.workout_id]?.date === sessions[sessions.length - 1]).map((s) => epley(s.weight, s.reps))) : 0;
      return { name: exById[exId]?.name || exId, delta: lastE - firstE, firstE, lastE, n: sessions.length };
    }).filter((x) => x.n >= 2).sort((a, b) => b.delta - a.delta);
    if (!exStats.length) return { text: `Not enough repeated sessions yet to compare. ${sets.length} sets are recorded; an exercise needs at least two sessions.`, meta: `Data: workout_sets, ${period(180)}. Method: e1RM per session (Epley), first vs latest session.` };
    const up = exStats.filter((x) => x.delta > 0.5), flat = exStats.filter((x) => Math.abs(x.delta) <= 0.5);
    return {
      text: `${up.length} of ${exStats.length} exercises improved. Biggest gains:\n` +
        up.slice(0, 4).map((x) => `• ${x.name}: e1RM ${num(x.firstE, 1)} → ${num(x.lastE, 1)} kg (+${num(x.delta, 1)})`).join('\n') +
        (flat.length ? `\nNo change: ${flat.slice(0, 3).map((x) => x.name).join(', ')}.` : '') +
        `\n\nEstimated 1RM (Epley) is an estimate, not a tested max.`,
      meta: `Data: ${sets.length} sets across ${uniq(sets.map((s) => s.workout_id)).length} workouts (${period(365)}). Method: e1RM = weight × (1 + reps/30), first vs latest session per exercise.`,
    };
  }
  if (/consistent|انتظام|منتظم/.test(q)) {
    const weeks = [];
    for (let i = 11; i >= 0; i--) {
      const start = startOfWeek(addDays(new Date(), -i * 7)), end = addDays(start, 6);
      weeks.push(workouts.filter((w) => w.date >= dayKey(start) && w.date <= dayKey(end)).length);
    }
    const activeWeeks = weeks.filter((n) => n > 0).length;
    return {
      text: `You trained in ${activeWeeks} of the last 12 weeks. Weekly session counts: ${weeks.join(', ')}.`,
      meta: `Data: workouts (${period(84)}). Method: workouts per calendar week, weeks starting Monday.`,
    };
  }
  if (/calorie|سعرات|أكل|اكل|protein|بروتين/.test(q)) {
    const week = nutrition.filter((n) => n.date >= dayKey(addDays(new Date(), -6)));
    const days = uniq(week.map((n) => n.date)).length || 1;
    const kcal = sum(week, (n) => n.calories), protein = sum(week, (n) => n.protein);
    return {
      text: `Last 7 days: ${num(kcal)} kcal recorded over ${days} logged day(s), about ${num(kcal / days)} kcal/day and ${num(protein / days)} g protein/day.\n${days < 5 ? 'Only part of the week is logged, so treat the daily average as partial.' : ''}`,
      meta: `Data: nutrition_entries (${period(7)}), ${week.length} entries. Method: sum of recorded values ÷ number of days with at least one entry.`,
    };
  }
  if (/sleep|نوم/.test(q)) {
    const s30 = sleep.filter((r) => r.date >= dayKey(addDays(new Date(), -29)));
    const h = avg(s30, (r) => r.duration_min) / 60;
    return {
      text: s30.length ? `Average sleep over ${s30.length} recorded nights: ${num(h, 1)} h.` : 'No sleep records yet.',
      meta: `Data: sleep_records (${period(30)}). Method: mean of recorded durations; unrecorded nights are excluded, not counted as zero.`,
    };
  }
  if (/hba1c|glucose|سكر|تحاليل|lab/.test(q)) {
    const rows = health.sort((a, b) => (a.date < b.date ? 1 : -1));
    if (!rows.length) return { text: 'No lab records stored yet.', meta: 'Data: health_records.' };
    return {
      text: rows.slice(0, 6).map((r) => `• ${fmtDate(r.date)} ${r.test_name}: ${r.result} ${r.unit || ''}${r.ref_range ? ` (ref ${r.ref_range})` : ''}${r.flag ? ' — outside the lab range' : ''}`).join('\n') +
        '\n\nThese are your recorded values only; this is not a diagnosis or medical advice.',
      meta: `Data: health_records (${rows.length} records). Method: latest first, values shown exactly as entered with the lab's own reference range.`,
    };
  }
  if (/steps|خطوات|مشي/.test(q)) {
    const a = activity.filter((r) => r.date >= dayKey(addDays(new Date(), -29)));
    return { text: a.length ? `Average ${num(avg(a, (r) => r.steps))} steps/day over ${a.length} recorded days.` : 'No activity records yet.', meta: `Data: daily_activity (${period(30)}).` };
  }
  return {
    text: `I can answer from your recorded data about: strength progress, training consistency, nutrition, sleep, steps and lab results. I will not guess anything that is not in your records.`,
    meta: 'No matching data query for this question.',
  };
}

async function askAI(question) {
  if (!question?.trim()) return;
  await store.put('ai_threads', { id: 'default', title: 'Assistant' });
  await store.put('ai_messages', { id: uid('msg'), thread_id: 'default', role: 'user', content: question });
  const a = await answer(question);
  await store.put('ai_messages', { id: uid('msg'), thread_id: 'default', role: 'assistant', content: a.text, meta: a.meta });
  render();
}

/* ============================================================ GOALS */
async function viewGoals() {
  const goals = await store.all('goals');
  const [workouts, activity, nutrition, sleep] = await Promise.all([store.all('workouts'), liveActivity(), store.all('nutrition_entries'), store.all('sleep_records')]);
  const progressFor = (g) => {
    const from = dayKey(addDays(new Date(), -29));
    if (g.metric === 'workouts_week') return { cur: workouts.filter((w) => w.date >= dayKey(startOfWeek(new Date()))).length, target: g.target };
    if (g.metric === 'steps_day') return { cur: avg(activity.filter((a) => a.date >= from), (a) => a.steps), target: g.target };
    if (g.metric === 'sleep_hours') return { cur: avg(sleep.filter((s) => s.date >= from), (s) => s.duration_min) / 60, target: g.target };
    if (g.metric === 'log_days') return { cur: uniq(nutrition.filter((n) => n.date >= from).map((n) => n.date)).length, target: g.target };
    if (g.metric === 'water') return { cur: avg(activity.filter((a) => a.date >= from), (a) => a.water_ml), target: g.target };
    return { cur: 0, target: g.target || 1 };
  };
  return `<div class="row between" style="margin-bottom:12px"><h2 style="margin:0">${t('nav.goals')}</h2>
      <button class="btn primary" id="add-goal">+ ${t('common.add')}</button></div>
    <div class="grid cols-2">${goals.map((g) => {
      const { cur, target } = progressFor(g);
      const p = Math.min(100, Math.round((cur / (target || 1)) * 100));
      return `<div class="card"><div class="row between"><strong>${escapeHtml(g.title)}</strong><span class="chip">${p}%</span></div>
        <div class="muted small">${num(cur, 1)} / ${num(target, 1)}</div>
        <div class="progress" style="margin-top:8px"><i style="width:${p}%"></i></div>
        <div class="row" style="margin-top:8px"><button class="btn small ghost" data-del-goal="${g.id}">${t('common.delete')}</button></div></div>`;
    }).join('') || `<p class="muted">${t('common.none')}</p>`}</div>`;
}

/* ============================================================ PLANNER */
async function viewPlanner() {
  const programs = await store.all('programs');
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const plan = programs[0]?.days || {};
  return `<div class="card"><div class="card-head"><h2>${t('nav.planner')}</h2><span class="spacer"></span>
      <button class="btn primary small" id="edit-plan">${t('common.edit')}</button></div>
      <div class="grid cols-2">${days.map((d) => `<div class="list-item"><div class="main">
        <div class="title">${d}</div><div class="sub">${escapeHtml(plan[d]?.label || 'Rest')}${plan[d]?.muscles?.length ? ' · ' + plan[d].muscles.map(mgName).join(', ') : ''}</div>
      </div></div>`).join('')}</div>
      <p class="muted small" style="margin-top:10px">Suggestions never raise intensity on their own; you approve any change.</p>
    </div>`;
}

/* ============================================================ REPORTS */
async function viewReports() {
  return `<div class="card"><div class="card-head"><h2>${t('nav.reports')}</h2></div>
      <div class="row">
        <button class="btn" data-report="daily">Daily</button>
        <button class="btn" data-report="weekly">Weekly</button>
        <button class="btn" data-report="monthly">Monthly</button>
        <button class="btn" data-report="csv">Export CSV</button>
        <button class="btn" data-report="print">Print / PDF</button>
      </div>
      <div id="report-out" style="margin-top:14px"></div>
    </div>`;
}

async function buildReport(kind) {
  const [workouts, sets, nutrition, activity, sleep, body, health] = await Promise.all([
    store.all('workouts'), store.all('workout_sets'), store.all('nutrition_entries'), liveActivity(),
    store.all('sleep_records'), store.all('body_measurements'), store.all('health_records'),
  ]);
  const days = kind === 'daily' ? 1 : kind === 'weekly' ? 7 : 30;
  const from = dayKey(addDays(new Date(), -days + 1));
  const w = workouts.filter((x) => x.date >= from);
  const ids = new Set(w.map((x) => x.id));
  const s = sets.filter((x) => ids.has(x.workout_id));
  const n = nutrition.filter((x) => x.date >= from);
  const a = activity.filter((x) => x.date >= from);
  const sl = sleep.filter((x) => x.date >= from);
  const b = body.filter((x) => x.date >= from);
  return `<h3>${kind} report · ${periodLabel(days)}</h3>
    <table><tbody>
      <tr><td>Workouts</td><td class="num">${w.length}</td></tr>
      <tr><td>Sets</td><td class="num">${s.length}</td></tr>
      <tr><td>Volume</td><td class="num">${num(sum(s, setVolume))} kg</td></tr>
      <tr><td>Calories recorded</td><td class="num">${num(sum(n, (x) => x.calories))} kcal</td></tr>
      <tr><td>Avg steps</td><td class="num">${num(avg(a, (x) => x.steps))}</td></tr>
      <tr><td>Avg sleep</td><td class="num">${num(avg(sl, (x) => x.duration_min) / 60, 1)} h</td></tr>
      <tr><td>Measurements</td><td class="num">${b.length}</td></tr>
      <tr><td>Lab records</td><td class="num">${health.filter((x) => x.date >= from).length}</td></tr>
    </tbody></table>`;
}
const periodLabel = (d) => `${fmtDate(addDays(new Date(), -d + 1))} – ${fmtDate(new Date())}`;

async function exportCsv() {
  const [workouts, sets] = await Promise.all([store.all('workouts'), store.all('workout_sets')]);
  const rows = [['workout_date', 'workout', 'exercise', 'weight', 'reps', 'rpe', 'volume']];
  const wById = Object.fromEntries(workouts.map((w) => [w.id, w]));
  for (const s of sets) rows.push([wById[s.workout_id]?.date || '', wById[s.workout_id]?.name || '', s.exercise_id, s.weight ?? '', s.reps ?? '', s.rpe ?? '', setVolume(s)]);
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `fitness-os-workouts-${today()}.csv`;
  a.click();
}

/* ============================================================ SETTINGS */
async function viewSettings() {
  const [profile, settings] = await Promise.all([store.get('profile', 'me'), store.get('settings', 'app')]);
  const counts = {};
  for (const c of ['workouts', 'workout_sets', 'nutrition_entries', 'daily_activity', 'sleep_records', 'body_measurements', 'health_records']) counts[c] = (await store.all(c)).length;
  return `<div class="grid cols-2">
    ${card('Profile', `
      ${field('Name', `<input id="p-name" value="${escapeHtml(profile?.display_name || '')}"/>`)}
      <div class="grid cols-2">
        ${field('Height cm', `<input id="p-height" type="number" value="${profile?.height_cm ?? ''}"/>`)}
        ${field('Units', `<select id="p-units"><option value="metric" ${profile?.units === 'metric' ? 'selected' : ''}>metric (kg, cm, km)</option><option value="imperial" ${profile?.units === 'imperial' ? 'selected' : ''}>imperial</option></select>`)}
      </div>
      ${field('Water goal (ml)', `<input id="p-water" type="number" value="${profile?.water_goal_ml ?? 2500}"/>`)}
      <button class="btn primary" id="save-profile">${t('common.save')}</button>`)}
    ${card('Preferences', `
      <div class="row between"><span>${state.lang === 'ar' ? 'اللغة' : 'Language'}</span><button class="btn small" id="set-lang">${state.lang === 'ar' ? 'العربية' : 'English'}</button></div>
      <div class="row between" style="margin-top:8px"><span>Theme</span><button class="btn small" id="set-theme">${state.theme}</button></div>
      <div class="row between" style="margin-top:8px"><span>Sync</span><button class="btn small" id="force-sync">Sync now</button></div>
      <p class="muted small" style="margin-top:10px">Data stays on this device and syncs to your account when a connection is available.</p>`)}
    ${card('Your data', `<table><tbody>${Object.entries(counts).map(([k, v]) => `<tr><td>${k}</td><td class="num">${v}</td></tr>`).join('')}</tbody></table>
      <div class="row" style="margin-top:10px"><button class="btn" id="export-all">Export JSON</button>
      <button class="btn danger" id="delete-all">${t('common.delete')} all</button></div>`)}
    ${card('Connected devices', `<p class="muted small">No device connected. Phone step, sleep and heart-rate data needs a native bridge (Android Health Connect or Apple HealthKit) and cannot be read by a web page; enter or import those numbers manually for now.</p>
      <button class="btn small" id="add-device">+ Add a device manually</button>`)}
  </div>`;
}

/* ============================================================ events */
document.addEventListener('click', async (e) => {
  const el = e.target;
  const del = (attr) => el.closest(`[${attr}]`)?.getAttribute(attr);
  if (el.id === 'add-meal') openMealForm();
  if (el.id === 'add-activity') openActivityForm();
  if (el.id === 'hc-sync') {
    const ar = state.lang === 'ar'; el.disabled = true;
    const r = await syncHC({ days: 30, ask: true }); el.disabled = false;
    const msg = r.ok ? (ar ? `تمت المزامنة (${r.days} يوم)` : `Synced ${r.days} days`)
      : r.reason === 'NotInstalled' ? (ar ? 'ثبّت تطبيق Health Connect من متجر جوجل (مجاني) ثم جرّب' : 'Install the Health Connect app (free) then retry')
      : r.reason === 'NotSupported' ? (ar ? 'جهازك لا يدعم Health Connect' : 'This device does not support Health Connect')
      : r.reason === 'denied' ? (ar ? 'لم تُمنح الصلاحية' : 'Permission not granted') : (ar ? 'تعذرت المزامنة: ' : 'Sync failed: ') + (r.error || r.reason);
    toast(msg); if (r.ok) render();
  }
  if (el.id === 'add-sleep') openSleepForm();
  if (el.id === 'add-body') openBodyForm();
  if (el.id === 'add-health') openHealthForm();
  if (el.id === 'add-goal') openGoalForm();
  if (el.id === 'ai-send') { const v = document.getElementById('ai-input')?.value; document.getElementById('ai-input').value = ''; askAI(v); }
  if (el.dataset.aiQ) askAI(el.dataset.aiQ);
  if (el.id === 'save-profile') {
    const p = (await store.get('profile', 'me')) || { id: 'me' };
    await store.put('profile', {
      ...p, display_name: document.getElementById('p-name').value, height_cm: +document.getElementById('p-height').value || null,
      units: document.getElementById('p-units').value, water_goal_ml: +document.getElementById('p-water').value || 2500,
    });
    save();
  }
  if (el.id === 'set-lang') document.getElementById('lang-toggle')?.click();
  if (el.id === 'set-theme') document.getElementById('theme-toggle')?.click();
  if (el.id === 'force-sync') { const { syncNow } = await import('./core.js'); await syncNow(); save('Sync attempted'); }
  if (el.id === 'export-all') {
    const dump = {};
    for (const c of ['profile', 'settings', 'exercises', 'workouts', 'workout_sets', 'nutrition_entries', 'daily_activity', 'sleep_records', 'body_measurements', 'health_records', 'goals']) dump[c] = await store.all(c);
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `fitness-os-export-${today()}.json`; a.click();
  }
  if (el.id === 'delete-all') confirmDialog('Delete all local data?', async () => { await store.clearAll(); location.reload(); });
  if (el.dataset.report) {
    const kind = el.dataset.report;
    if (kind === 'csv') return exportCsv();
    if (kind === 'print') return window.print();
    document.getElementById('report-out').innerHTML = await buildReport(kind);
  }
  if (el.dataset.delNut) { await store.remove('nutrition_entries', el.dataset.delNut); render(); }
  if (el.dataset.delAct) { await store.remove('daily_activity', el.dataset.delAct); render(); }
  if (el.dataset.delSleep) { await store.remove('sleep_records', el.dataset.delSleep); render(); }
  if (el.dataset.delBody) { await store.remove('body_measurements', el.dataset.delBody); render(); }
  if (el.dataset.delHealth) { await store.remove('health_records', el.dataset.delHealth); render(); }
  if (el.dataset.delGoal) { await store.remove('goals', el.dataset.delGoal); render(); }
  if (el.id === 'edit-plan') openPlanForm();
  if (el.id === 'add-device') toast('Manual device entry: record its numbers under Activity / Sleep.');
});

function openGoalForm() {
  modal(`<h2>+ ${t('nav.goals')}</h2>
    ${field('Title', `<input id="g-title" placeholder="Train 4x per week"/>`)}
    <div class="grid cols-2">
      ${field('Metric', `<select id="g-metric">
        <option value="workouts_week">workouts per week</option>
        <option value="steps_day">daily steps</option>
        <option value="sleep_hours">sleep hours</option>
        <option value="log_days">nutrition days logged / month</option>
        <option value="water">water ml / day</option></select>`)}
      ${field('Target', `<input id="g-target" type="number" step="any"/>`)}
    </div>
    <div class="row" style="justify-content:flex-end"><button class="btn" data-close>${t('common.cancel')}</button><button class="btn primary" id="save-goal">${t('common.save')}</button></div>`, {
    onMount: (root, close) => root.querySelector('#save-goal').addEventListener('click', async () => {
      await store.put('goals', { id: uid('goal'), title: root.querySelector('#g-title').value || 'Goal', metric: root.querySelector('#g-metric').value, target: +root.querySelector('#g-target').value || 0 });
      close(); render();
    }),
  });
}

function openPlanForm() {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  modal(`<h2>${t('nav.planner')}</h2>
    ${days.map((d) => `<div class="row" style="margin-bottom:6px"><span style="width:44px">${d}</span>
      <input data-day="${d}" placeholder="Push / Pull / Legs / Rest" style="flex:1"/></div>`).join('')}
    <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn" data-close>${t('common.cancel')}</button><button class="btn primary" id="save-plan">${t('common.save')}</button></div>`, {
    onMount: (root, close) => root.querySelector('#save-plan').addEventListener('click', async () => {
      const plan = {};
      root.querySelectorAll('[data-day]').forEach((i) => { if (i.value.trim()) plan[i.dataset.day] = { label: i.value.trim(), muscles: [] }; });
      await store.put('programs', { id: 'week', name: 'Weekly plan', days: plan });
      close(); render();
    }),
  });
}

/* ============================================================ register */
route('nutrition', viewNutrition);
route('activity', viewActivity);
route('sleep', viewSleep);
route('body', viewBody);
route('health', viewHealth);
route('analytics', viewAnalytics);
route('ai', viewAI);
route('goals', viewGoals);
route('planner', viewPlanner);
route('reports', viewReports);
route('settings', viewSettings);
