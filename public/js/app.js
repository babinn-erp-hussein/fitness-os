/* FITNESS OS - app shell, dashboard, workouts, exercise library */
import {
  CFG, state, t, setLang, setTheme, store, syncNow, setSyncState, queueSize, route, navigate, render,
  $, $$, uid, num, round, sum, avg, groupBy, uniq, escapeHtml, dayKey, parseDay, addDays, startOfWeek,
  daysBetween, fmtDate, fmtDateShort, epley, setVolume, card, statCard, toast, modal, confirmDialog,
  lineChart, barChart, donut, sparkline, MUSCLE_GROUPS, seedExercises, COLLECTIONS,
  liveActivity,
} from './core.js';
import './views2.js';


const SVG = (d, extra = '') => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
const ICONS = {
  dashboard: SVG('<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="11" width="7" height="10" rx="1.5"/><rect x="3" y="15" width="7" height="6" rx="1.5"/>'),
  workouts: SVG('<path d="M4 7v10M20 7v10M7 12h10"/><rect x="2" y="9" width="3" height="6" rx="1"/><rect x="19" y="9" width="3" height="6" rx="1"/>'),
  planner: SVG('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 14h3M13 14h3M8 17h3"/>'),
  exercises: SVG('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v18H6.5A2.5 2.5 0 0 1 4 18.5v-13z"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v18h4.5A2.5 2.5 0 0 0 20 18.5v-13z"/>'),
  nutrition: SVG('<path d="M6 3v8a3 3 0 0 0 6 0V3M9 11v10"/><path d="M17 3c-1.5 2-2 3.5-2 6s.5 3 2 3 2-.5 2-3-.5-4-2-6zM17 12v9"/>'),
  activity: SVG('<path d="M13 3l-2 7h4l-3 11"/><path d="M5 12h2l2-3 2 6 2-4h4"/>'),
  sleep: SVG('<path d="M20 14.5A8 8 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>'),
  body: SVG('<path d="M3 8v8M21 8v8M6 5v14M18 5v14M6 12h12"/>'),
  health: SVG('<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>'),
  analytics: SVG('<path d="M4 19V5M4 19h16"/><path d="M7 15l3-4 3 3 4-6"/>'),
  ai: SVG('<path d="M12 3l1.8 4.7L18.5 9l-4.7 1.8L12 15.5l-1.8-4.7L5.5 9l4.7-1.3z"/><path d="M18 15l.9 2.3L21 18l-2.1.7L18 21l-.9-2.3L15 18l2.1-.7z"/>'),
  goals: SVG('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>'),
  reports: SVG('<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>'),
  settings: SVG('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
};
const icon = (name) => ICONS[name] || ICONS.dashboard;

const NAV = [
  ['dashboard', 'dashboard'], ['workouts', 'workouts'], ['planner', 'planner'], ['exercises', 'exercises'],
  ['nutrition', 'nutrition'], ['activity', 'activity'], ['sleep', 'sleep'], ['body', 'body'],
  ['health', 'health'], ['analytics', 'analytics'], ['ai', 'ai'], ['goals', 'goals'],
  ['reports', 'reports'], ['settings', 'settings'],
];
const TABS = [['dashboard', 'dashboard'], ['workouts', 'workouts'], ['nutrition', 'nutrition'], ['analytics', 'analytics'], ['ai', 'ai']];

const mgName = (id) => {
  const g = MUSCLE_GROUPS.find((m) => m.id === id);
  return g ? (state.lang === 'ar' ? g.name_ar : g.name_en) : id;
};

/* ------------------------------------------------------------------ boot */
export async function boot() {
  setTheme(state.theme);
  setLang(state.lang);

  // backend config, if deployed
  try {
    const mod = await import('./config.js').catch(() => null);
    if (mod?.default?.backend) {
      CFG.backend = mod.default.backend;
      if (mod.default.backend.kind === 'supabase') {
        const { useSupabaseBackend } = await import('./core.js');
        useSupabaseBackend(mod.default.backend);
      }
    }
  } catch {}

  const navEl = document.getElementById('nav');
  navEl.innerHTML = NAV.map(([r, ico]) => `<a href="#/${r}" data-route="${r}"><span class="ico">${icon(ico)}</span><span>${t('nav.' + r)}</span></a>`).join('');
  const tabEl = document.getElementById('tabbar');
  tabEl.innerHTML = TABS.map(([r, ico]) => `<a href="#/${r}" data-route="${r}"><span class="ico">${icon(ico)}</span><span>${t('nav.' + r).split(' ')[0]}</span></a>`).join('');

  wireChrome();
  await ensureSeed();
  await startSession();
}

function wireChrome() {
  document.getElementById('lang-toggle')?.addEventListener('click', () => {
    setLang(state.lang === 'ar' ? 'en' : 'ar');
    document.getElementById('nav').innerHTML = NAV.map(([r, ico]) => `<a href="#/${r}" data-route="${r}"><span class="ico">${icon(ico)}</span><span>${t('nav.' + r)}</span></a>`).join('');
    document.getElementById('tabbar').innerHTML = TABS.map(([r, ico]) => `<a href="#/${r}" data-route="${r}"><span class="ico">${icon(ico)}</span><span>${t('nav.' + r).split(' ')[0]}</span></a>`).join('');
    document.getElementById('lang-toggle').textContent = state.lang === 'ar' ? 'EN' : 'AR';
    render();
  });
  document.getElementById('theme-toggle')?.addEventListener('click', () => { setTheme(state.theme === 'dark' ? 'light' : 'dark'); });
  document.getElementById('menu-btn')?.addEventListener('click', () => document.getElementById('sidebar').classList.toggle('open'));
  document.getElementById('signout')?.addEventListener('click', async () => {
    const { adapter } = await import('./core.js');
    await adapter.signOut();
    location.reload();
  });
  window.addEventListener('online', () => { state.online = true; syncNow(); });
  window.addEventListener('offline', () => { state.online = false; setSyncState('offline'); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); });
  setInterval(() => syncNow(), 45000);
}

async function ensureSeed() {
  const ex = await store.all('exercises');
  if (!ex.length) await store.bulkPut('exercises', seedExercises());
  const p = await store.get('profile', 'me');
  if (!p) {
    await store.put('profile', {
      id: 'me', display_name: '', sex: '', birth_date: '', height_cm: null,
      units: 'metric', language: state.lang, theme: state.theme, water_goal_ml: 2500,
    });
  }
  const s = await store.get('settings', 'app');
  if (!s) {
    await store.put('settings', {
      id: 'app', widgets: ['sessions', 'volume', 'steps', 'kcal', 'sleep', 'weight'],
      notifications: { workout: true, measurements: true, meals: false, sync: true },
      connected_devices: [],
    });
  }
}

async function startSession() {
  const { adapter } = await import('./core.js');
  const user = adapter.currentUser?.();
  const authEl = document.getElementById('auth');
  const shellEl = document.getElementById('shell');
  document.getElementById('boot').classList.add('hidden');
  if (adapter.kind !== 'local' && !user) {
    authEl.classList.remove('hidden');
    wireAuth();
    return;
  }
  state.user = user || { id: 'local', email: '' };
  authEl.classList.add('hidden');
  shellEl.classList.remove('hidden');
  registerRoutes();
  render();
  syncNow();
}

function wireAuth() {
  const form = document.getElementById('auth-form');
  const err = document.getElementById('auth-error');
  const signup = document.getElementById('auth-signup');
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.textContent = '';
    const { adapter } = await import('./core.js');
    try {
      await adapter.signIn(document.getElementById('auth-email').value.trim(), document.getElementById('auth-password').value);
      location.reload();
    } catch (ex) { err.textContent = ex.message || 'Sign in failed'; }
  });
  signup?.addEventListener('click', async () => {
    err.textContent = '';
    const { adapter } = await import('./core.js');
    try {
      const r = await adapter.signUp(document.getElementById('auth-email').value.trim(), document.getElementById('auth-password').value);
      if (r?.pending) err.textContent = 'Check your email to confirm the account, then sign in.';
      else location.reload();
    } catch (ex) { err.textContent = ex.message || 'Sign up failed'; }
  });
}

/* ------------------------------------------------------------------ shared queries */
async function allWorkouts() { return (await store.all('workouts')).sort((a, b) => (a.date < b.date ? 1 : -1)); }
async function allSets() { return store.all('workout_sets'); }
async function workoutsInRange(days) {
  const from = dayKey(addDays(new Date(), -days + 1));
  return (await allWorkouts()).filter((w) => w.date >= from);
}

function inRange(rows, days, field = 'date') {
  const from = dayKey(addDays(new Date(), -days + 1));
  return rows.filter((r) => (r[field] || r.date) >= from);
}
function prevRange(rows, days, field = 'date') {
  const to = dayKey(addDays(new Date(), -days));
  const from = dayKey(addDays(new Date(), -days * 2 + 1));
  return rows.filter((r) => { const d = r[field] || r.date; return d >= from && d <= to; });
}
const pct = (cur, prev) => (prev ? ((cur - prev) / prev) * 100 : null);

/* ------------------------------------------------------------------ dashboard */
async function viewDashboard() {
  const [workouts, sets, activity, nutrition, sleep, body, health, settings] = await Promise.all([
    allWorkouts(), allSets(), liveActivity(), store.all('nutrition_entries'),
    store.all('sleep_records'), store.all('body_measurements'), store.all('health_records'), store.get('settings', 'app'),
  ]);
  const days = state.range === 'day' ? 1 : state.range === 'week' ? 7 : state.range === 'month' ? 30 : 365;
  const wIn = inRange(workouts, days), wPrev = prevRange(workouts, days);
  const setIds = new Set(wIn.map((w) => w.id));
  const setsIn = sets.filter((s) => setIds.has(s.workout_id));
  const setsPrevIds = new Set(wPrev.map((w) => w.id));
  const setsPrev = sets.filter((s) => setsPrevIds.has(s.workout_id));
  const volume = sum(setsIn, setVolume), volumePrev = sum(setsPrev, setVolume);
  const activityAll = activity; const actIn = inRange(activity.filter((a) => !a.superseded_by), days), actPrev = prevRange(activity.filter((a) => !a.superseded_by), days);
  const nutIn = inRange(nutrition, days), nutPrev = prevRange(nutrition, days);
  const sleepIn = inRange(sleep, days, 'date'), sleepPrev = prevRange(sleep, days, 'date');
  const todayAct = activity.find((a) => a.date === dayKey() && !a.superseded_by) || {};
  const todayNut = nutrition.filter((n) => n.date === dayKey());
  const lastWeight = [...body].sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  const lastHealth = [...health].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 4);

  const kcalIn = sum(todayNut, (n) => n.calories);
  const macros = { p: sum(todayNut, (n) => n.protein), c: sum(todayNut, (n) => n.carbs), f: sum(todayNut, (n) => n.fat) };
  const weekFreq = workouts.filter((w) => w.date >= dayKey(startOfWeek(new Date()))).length;

  // 8-week volume trend
  const weeks = [];
  for (let i = 7; i >= 0; i--) {
    const start = dayKey(startOfWeek(addDays(new Date(), -i * 7)));
    const end = dayKey(addDays(startOfWeek(addDays(new Date(), -i * 7)), 6));
    const ids = new Set(workouts.filter((w) => w.date >= start && w.date <= end).map((w) => w.id));
    weeks.push({ label: fmtDateShort(parseDay(start)), v: sum(sets.filter((s) => ids.has(s.workout_id)), setVolume) });
  }
  const muscleCounts = {};
  for (const w of wIn) for (const m of w.muscle_groups || []) muscleCounts[m] = (muscleCounts[m] || 0) + 1;

  const widgets = settings?.widgets || ['sessions', 'volume', 'steps', 'kcal', 'sleep', 'weight'];
  const statDefs = {
    sessions: () => statCard(t('dash.sessions'), num(wIn.length), pct(wIn.length, wPrev.length)),
    freq: () => statCard(t('dash.freq'), `<span dir="ltr">${weekFreq} / wk</span>`),
    sets: () => statCard(t('dash.sets'), num(setsIn.length), pct(setsIn.length, setsPrev.length)),
    volume: () => statCard(t('dash.volume'), `<span dir="ltr">${num(volume / 1000, 1)} t</span>`, pct(volume, volumePrev)),
    steps: () => statCard(t('dash.steps'), `<span dir="ltr">${num(todayAct.steps)}</span>`,  pct(sum(actIn, (a) => a.steps), sum(actPrev, (a) => a.steps))),
    distance: () => statCard(t('dash.distance'), `<span dir="ltr">${num(todayAct.distance_km, 1)} km</span>`),
    active: () => statCard(t('dash.active'), num(todayAct.active_minutes)),
    kcal: () => statCard(t('dash.kcalIn'), `<span dir="ltr">${num(kcalIn)}</span>`),
    sleep: () => statCard(t('dash.sleep'), `<span dir="ltr">${num(avg(sleepIn, (s) => s.duration_min) / 60, 1)} h</span>`, pct(avg(sleepIn, (s) => s.duration_min), avg(sleepPrev, (s) => s.duration_min))),
    weight: () => statCard(t('dash.weight'), lastWeight ? `<span dir="ltr">${num(lastWeight.weight_kg, 1)} kg</span>` : '—'),
  };

  return `
  <div class="row between" style="margin-bottom:14px">
    <div class="seg" id="range-seg">
      ${[['day', 'range.day'], ['week', 'range.week'], ['month', 'range.month'], ['year', 'range.year']]
        .map(([r, k]) => `<button data-range="${r}" class="${state.range === r ? 'on' : ''}">${t(k)}</button>`).join('')}
    </div>
    <div class="row">
      <button class="btn primary" id="start-workout">${t('quick.add')} ${t('nav.workouts')}</button>
    </div>
  </div>

  <div class="grid stats" style="grid-template-columns:repeat(${(() => { const n = widgets.length; if (n % 4 === 0) return 4; if (n % 3 === 0) return 3; if (n === 5) return 5; return Math.min(n, 4); })()},minmax(0,1fr))">${widgets.map((w) => statDefs[w]?.() || '').join('')}</div>

  <div class="grid cols-2" style="margin-top:14px">
    ${card(t('dash.volumeChart'), lineChart(weeks, { height: 200 }),
      `<button class="btn small ghost" id="dash-edit">⚙</button>`)}
    ${card(t('dash.muscles'), barChart(Object.entries(muscleCounts).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => ({ label: mgName(k).slice(0, 8), v })), { horizontal: true, height: 200 }))}
  </div>

  <div class="grid cols-3" style="margin-top:14px">
    ${card(t('dash.todayNutrition'), `
      <div class="row between"><span class="muted small">${t('dash.kcalIn')}</span><strong dir="ltr">${num(kcalIn)} kcal</strong></div>
      <div class="row between small"><span class="muted">${t('dash.protein')}</span><span>${num(macros.p)} g</span></div>
      <div class="row between small"><span class="muted">${t('dash.carbs')}</span><span>${num(macros.c)} g</span></div>
      <div class="row between small"><span class="muted">${t('dash.fat')}</span><span>${num(macros.f)} g</span></div>
      <div style="margin-top:8px">${donut([{ v: macros.p * 4 }, { v: macros.c * 4 }, { v: macros.f * 9 }], { size: 120 })}</div>
      <a class="btn small" href="#/nutrition">${t('common.add')}</a>`)}
    ${card(t('dash.latestHealth'), lastHealth.length ? `<div class="list">${lastHealth.map((h) => `
      <div class="list-item"><div class="main"><div class="title">${escapeHtml(h.test_name)}</div>
      <div class="sub">${fmtDateShort(h.date)} ${h.lab_name ? '· ' + escapeHtml(h.lab_name) : ''}</div></div>
      <strong>${escapeHtml(String(h.result))} ${escapeHtml(h.unit || '')}</strong></div>`).join('')}</div>`
      : `<p class="muted small">${t('common.none')}</p>`, `<a class="btn small ghost" href="#/health">${t('common.add')}</a>`)}
    ${card(t('dash.recent'), (await allWorkouts()).slice(0, 4).map((w) => `
      <div class="list-item"><div class="main"><div class="title">${escapeHtml(w.name || w.type || 'Workout')}</div>
      <div class="sub">${fmtDate(w.date)} · ${w.muscle_groups?.map(mgName).join(', ') || ''}</div></div>
      <a class="btn small ghost" href="#/workouts?id=${w.id}">›</a></div>`).join('') || `<p class="muted small">${t('common.none')}</p>`)}
  </div>`;
}

/* ------------------------------------------------------------------ workouts */
async function viewWorkouts() {
  const workouts = await allWorkouts();
  const sets = await allSets();
  const byId = groupBy(sets, (s) => s.workout_id);
  const params = new URLSearchParams(location.hash.split('?')[1] || '');
  const openId = params.get('id');
  if (openId) return viewWorkoutDetail(openId);

  return `<div class="row between" style="margin-bottom:12px">
      <div class="row"><button class="btn primary" id="new-workout">+ ${t('nav.workouts')}</button>
      <button class="btn" id="from-template">${state.lang === 'ar' ? 'من قالب' : 'From template'}</button></div>
    </div>
    <div class="list">${workouts.map((w) => {
      const ws = byId[w.id] || [];
      return `<div class="list-item"><div class="main">
        <div class="title">${escapeHtml(w.name || w.type || 'Workout')} ${w.rpe ? `<span class="chip">RPE ${w.rpe}</span>` : ''}</div>
        <div class="sub">${fmtDate(w.date)} · ${w.duration_min || 0} min · ${ws.length} sets · ${num(sum(ws, setVolume) / 1000, 1)} t</div>
      </div><a class="btn small" href="#/workouts?id=${w.id}">${t('common.edit')}</a></div>`;
    }).join('') || `<p class="muted">${t('common.none')}</p>`}</div>`;
}

async function viewWorkoutDetail(id) {
  const w = await store.get('workouts', id);
  if (!w) return `<p class="muted">${t('common.none')}</p>`;
  const sets = (await allSets()).filter((s) => s.workout_id === id).sort((a, b) => (a.order || 0) - (b.order || 0));
  const exercises = await store.all('exercises');
  const exById = Object.fromEntries(exercises.map((e) => [e.id, e]));
  const byEx = groupBy(sets, (s) => s.exercise_id);

  return `<div class="row between" style="margin-bottom:12px">
    <div><h2 style="margin:0">${escapeHtml(w.name || 'Workout')}</h2>
    <div class="muted small">${fmtDate(w.date)} · ${w.start_time || ''}${w.end_time ? '–' + w.end_time : ''} · ${w.duration_min || 0} min</div></div>
    <div class="row"><button class="btn" id="repeat-w">Repeat</button><button class="btn danger" id="del-w">${t('common.delete')}</button></div>
  </div>
  ${Object.entries(byEx).map(([exId, list]) => {
    const ex = exById[exId] || { name: exId };
    return card(escapeHtml(ex.name), `<table><thead><tr><th>#</th><th>kg</th><th>reps</th><th>RPE</th><th class="num">vol</th></tr></thead>
      <tbody>${list.map((s, i) => `<tr><td>${i + 1}</td><td>${s.weight || 0}</td><td>${s.reps || 0}</td><td>${s.rpe || ''}</td><td class="num">${num(setVolume(s))}</td></tr>`).join('')}</tbody></table>
      <div class="row" style="margin-top:8px"><span class="chip">${t('common.all')} ${num(sum(list, setVolume))} kg</span>
      <span class="chip">e1RM ${num(Math.max(...list.map((s) => epley(s.weight, s.reps))), 1)}</span></div>`);
  }).join('') || `<p class="muted">${t('common.none')}</p>`}
  <div class="row" style="margin-top:12px"><button class="btn primary" id="add-set">+ Set</button>
  <button class="btn" id="edit-meta">${t('common.edit')}</button></div>`;
}

/* workout logger modal */
export async function openWorkoutLogger(existing = null, prefill = null) {
  const exercises = await store.all('exercises');
  const w = existing || {
    id: uid('wk'), date: dayKey(), start_time: '', end_time: '', type: 'strength',
    muscle_groups: [], notes: '', rpe: null, name: '',
  };
  const sets = existing ? (await allSets()).filter((s) => s.workout_id === w.id) : [];
  let rows = prefill?.length ? prefill.map((r) => ({ ...r })) : sets.length ? [...sets] : [{ exercise_id: exercises[0]?.id, weight: 20, reps: 12, rpe: null, order: 0 }];

  const exOptions = () => exercises.map((e) => `<option value="${e.id}">${escapeHtml(e.name)}</option>`).join('');
  const renderRows = () => rows.map((r, i) => `
    <div class="row" data-row="${i}" style="gap:6px;margin-bottom:6px">
      <select data-f="exercise_id" style="flex:2;min-width:150px">${exOptions()}</select>
      <input data-f="weight" type="number" step="0.5" placeholder="kg" value="${r.weight ?? ''}" style="width:80px"/>
      <input data-f="reps" type="number" placeholder="reps" value="${r.reps ?? ''}" style="width:70px"/>
      <input data-f="rpe" type="number" step="0.5" min="1" max="10" placeholder="RPE" value="${r.rpe ?? ''}" style="width:64px"/>
      <button class="btn small icon" data-act="dup" title="duplicate">⧉</button>
      <button class="btn small icon" data-act="del" title="delete">✕</button>
    </div>`).join('');

  modal(`<h2>${existing ? t('common.edit') : '+ Workout'}</h2>
    <div class="grid cols-2">
      <label class="field"><span>${t('common.today')}</span><input id="w-date" type="date" value="${w.date}"/></label>
      <label class="field"><span>Name</span><input id="w-name" value="${escapeHtml(w.name || '')}" placeholder="Push / Pull / Legs"/></label>
      <label class="field"><span>Start</span><input id="w-start" type="time" value="${w.start_time || ''}"/></label>
      <label class="field"><span>End</span><input id="w-end" type="time" value="${w.end_time || ''}"/></label>
      <label class="field"><span>RPE (1-10)</span><input id="w-rpe" type="number" min="1" max="10" step="0.5" value="${w.rpe ?? ''}"/></label>
      <label class="field"><span>${state.lang === 'ar' ? 'العضلات' : 'Muscle groups'}</span>
        <select id="w-muscles" multiple size="4">${MUSCLE_GROUPS.map((m) => `<option value="${m.id}" ${w.muscle_groups?.includes(m.id) ? 'selected' : ''}>${state.lang === 'ar' ? m.name_ar : m.name_en}</option>`).join('')}</select></label>
    </div>
    <div id="rows">${renderRows()}</div>
    <button class="btn small" id="add-row">+ Set</button>
    <label class="field" style="margin-top:10px"><span>Notes</span><textarea id="w-notes" rows="2">${escapeHtml(w.notes || '')}</textarea></label>
    <div class="row" style="justify-content:flex-end;margin-top:10px">
      <button class="btn ghost" id="save-tpl">${state.lang === 'ar' ? 'حفظ كقالب' : 'Save as template'}</button>
      <button class="btn" data-close>${t('common.cancel')}</button>
      <button class="btn primary" id="save-w">${t('common.save')}</button>
    </div>`, {
    onMount: (root, close) => {
      const rowsEl = root.querySelector('#rows');
      const sync = () => {
        $$('.row[data-row]', rowsEl).forEach((row, i) => {
          row.querySelectorAll('[data-f]').forEach((inp) => {
            rows[i][inp.dataset.f] = inp.type === 'number' ? (inp.value === '' ? null : +inp.value) : inp.value;
          });
        });
      };
      rowsEl.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-act]');
        if (!btn) return;
        const idx = +btn.closest('[data-row]').dataset.row;
        sync();
        if (btn.dataset.act === 'del') rows.splice(idx, 1);
        if (btn.dataset.act === 'dup') rows.splice(idx + 1, 0, { ...rows[idx] });
        rowsEl.innerHTML = renderRows();
      });
      root.querySelector('#add-row').addEventListener('click', () => { sync(); rows.push({ exercise_id: exercises[0]?.id, weight: null, reps: null, rpe: null }); rowsEl.innerHTML = renderRows(); });
      root.querySelector('#save-tpl').addEventListener('click', async () => {
        sync();
        const name = prompt(state.lang === 'ar' ? 'اسم القالب' : 'Template name', root.querySelector('#w-name').value || 'Template');
        if (!name) return;
        await store.put('templates', { id: uid('tpl'), name, rows: rows.map((r) => ({ exercise_id: r.exercise_id, weight: r.weight, reps: r.reps, rpe: r.rpe })), muscles: [...root.querySelector('#w-muscles').selectedOptions].map((o) => o.value) });
        toast(state.lang === 'ar' ? 'تم حفظ القالب' : 'Template saved');
      });
      root.querySelector('#save-w').addEventListener('click', async () => {
        sync();
        const doc = {
          ...w,
          date: root.querySelector('#w-date').value,
          name: root.querySelector('#w-name').value.trim(),
          start_time: root.querySelector('#w-start').value,
          end_time: root.querySelector('#w-end').value,
          rpe: root.querySelector('#w-rpe').value ? +root.querySelector('#w-rpe').value : null,
          notes: root.querySelector('#w-notes').value,
          muscle_groups: [...root.querySelector('#w-muscles').selectedOptions].map((o) => o.value),
        };
        doc.duration_min = doc.start_time && doc.end_time ? minutes(doc.start_time, doc.end_time) : doc.duration_min || 0;
        await store.put('workouts', doc);
        for (const s of sets) await store.remove('workout_sets', s.id);
        let order = 0;
        for (const r of rows) {
          if (!r.exercise_id) continue;
          await store.put('workout_sets', { ...r, id: s_id(r), workout_id: doc.id, order: order++, date: doc.date });
        }
        toast(t('common.save'));
        close();
        render();
      });
    },
  });
}
const s_id = (r) => r.id || uid('set');
function minutes(a, b) {
  const [h1, m1] = a.split(':').map(Number), [h2, m2] = b.split(':').map(Number);
  let d = h2 * 60 + m2 - (h1 * 60 + m1);
  if (d < 0) d += 1440;
  return d;
}

/* ------------------------------------------------------------------ exercise library */
async function viewExercises() {
  const exercises = await store.all('exercises');
  const q = (state.exQuery || '').toLowerCase();
  const list = exercises.filter((e) => !q || e.name.toLowerCase().includes(q) || mgName(e.primary_muscle).toLowerCase().includes(q));
  return `<div class="row" style="margin-bottom:12px">
      <input id="ex-search" placeholder="${t('common.search')}" value="${escapeHtml(state.exQuery || '')}" style="max-width:320px"/>
      <button class="btn primary" id="new-ex">+ ${state.lang === 'ar' ? 'تمرين' : 'Exercise'}</button>
    </div>
    <div class="grid cols-3">${list.map((e) => `<div class="card tight">
      <div class="row between"><strong>${escapeHtml(e.name)}</strong><span class="chip">${escapeHtml(e.equipment || '')}</span></div>
      <div class="muted small">${mgName(e.primary_muscle)}${e.secondary_muscles?.length ? ' · ' + e.secondary_muscles.map(mgName).join(', ') : ''}</div>
      <div class="row" style="margin-top:8px"><span class="chip">${escapeHtml(e.category || '')}</span>
      ${e.is_custom ? `<button class="btn small ghost" data-del-ex="${e.id}">✕</button>` : ''}</div>
    </div>`).join('')}</div>`;
}

/* ------------------------------------------------------------------ route registration */
function registerRoutes() {
  route('dashboard', viewDashboard);
  route('workouts', viewWorkouts);
  route('exercises', viewExercises);
}

/* ------------------------------------------------------------------ delegated events */
document.addEventListener('click', async (e) => {
  const target = e.target;
  if (target.id === 'range-seg' || target.closest('#range-seg button')) {
    const btn = target.closest('[data-range]');
    if (btn) { state.range = btn.dataset.range; render(); }
  }
  if (target.id === 'new-workout' || target.id === 'start-workout') openWorkoutLogger();
  if (target.id === 'from-template') openTemplatePicker();
  if (target.id === 'repeat-w' || target.id === 'add-set' || target.id === 'edit-meta') {
    const id = new URLSearchParams(location.hash.split('?')[1] || '').get('id');
    const w = await store.get('workouts', id);
    const sets = (await allSets()).filter((s) => s.workout_id === id).sort((a, b) => (a.order || 0) - (b.order || 0));
    if (target.id === 'repeat-w') openWorkoutLogger(null, sets.map((s) => ({ exercise_id: s.exercise_id, weight: s.weight, reps: s.reps, rpe: s.rpe })));
    else openWorkoutLogger(w);
  }
  if (target.id === 'del-w') {
    const id = new URLSearchParams(location.hash.split('?')[1] || '').get('id');
    confirmDialog(t('common.delete') + '?', async () => {
      for (const s of (await allSets()).filter((x) => x.workout_id === id)) await store.remove('workout_sets', s.id);
      await store.remove('workouts', id);
      location.hash = '#/workouts';
      render();
    });
  }
  if (target.id === 'dash-edit') openWidgetPicker();
  if (target.closest('[data-del-ex]')) {
    const id = target.closest('[data-del-ex]').dataset.delEx;
    confirmDialog(t('common.delete') + '?', async () => { await store.remove('exercises', id); render(); });
  }
  if (target.id === 'new-ex') openExerciseForm();
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'ex-search') { state.exQuery = e.target.value; const v = e.target.value; render(); document.getElementById('ex-search')?.focus(); }
});

async function openTemplatePicker() {
  const tpls = await store.all('templates');
  modal(`<h2>${state.lang === 'ar' ? 'ابدأ من قالب' : 'Start from a template'}</h2>
    <div class="list">${tpls.map((x) => `<div class="list-item"><div class="main">
      <div class="title">${escapeHtml(x.name)}</div><div class="sub">${x.rows?.length || 0} sets</div></div>
      <button class="btn small primary" data-use-tpl="${x.id}">${state.lang === 'ar' ? 'ابدأ' : 'Start'}</button>
      <button class="btn small ghost" data-del-tpl="${x.id}">✕</button></div>`).join('') || `<p class="muted">${t('common.none')}</p>`}</div>
    <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn" data-close>${t('common.close')}</button></div>`,
  { onMount: (root, close) => {
    root.addEventListener('click', async (e) => {
      const use = e.target.closest('[data-use-tpl]');
      const del = e.target.closest('[data-del-tpl]');
      if (use) {
        const tpl = await store.get('templates', use.dataset.useTpl);
        close();
        openWorkoutLogger(null, tpl.rows || []);
      }
      if (del) { await store.remove('templates', del.dataset.delTpl); close(); openTemplatePicker(); }
    });
  } });
}

async function openWidgetPicker() {
  const s = await store.get('settings', 'app');
  const all = ['sessions', 'freq', 'sets', 'volume', 'steps', 'distance', 'active', 'kcal', 'sleep', 'weight'];
  modal(`<h2>Dashboard widgets</h2><div class="grid cols-2">${all.map((w) => `
    <label class="row" style="gap:8px"><input type="checkbox" value="${w}" ${s.widgets?.includes(w) ? 'checked' : ''}/> ${w}</label>`).join('')}</div>
    <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-close>${t('common.cancel')}</button>
    <button class="btn primary" id="save-widgets">${t('common.save')}</button></div>`, {
    onMount: (root, close) => root.querySelector('#save-widgets').addEventListener('click', async () => {
      const widgets = $$('input[type=checkbox]:checked', root).map((i) => i.value);
      await store.put('settings', { ...s, widgets });
      close(); render();
    }),
  });
}

function openExerciseForm() {
  modal(`<h2>+ ${state.lang === 'ar' ? 'تمرين' : 'Exercise'}</h2>
    <label class="field"><span>Name</span><input id="e-name" required/></label>
    <div class="grid cols-2">
      <label class="field"><span>Primary</span><select id="e-primary">${MUSCLE_GROUPS.map((m) => `<option value="${m.id}">${state.lang === 'ar' ? m.name_ar : m.name_en}</option>`).join('')}</select></label>
      <label class="field"><span>Equipment</span><select id="e-equip">${['barbell', 'dumbbell', 'machine', 'cable', 'bodyweight', 'kettlebell', 'band', 'other'].map((x) => `<option>${x}</option>`).join('')}</select></label>
    </div>
    <label class="field"><span>Instructions</span><textarea id="e-instr" rows="3"></textarea></label>
    <div class="row" style="justify-content:flex-end"><button class="btn" data-close>${t('common.cancel')}</button>
    <button class="btn primary" id="save-ex">${t('common.save')}</button></div>`, {
    onMount: (root, close) => root.querySelector('#save-ex').addEventListener('click', async () => {
      const name = root.querySelector('#e-name').value.trim();
      if (!name) return toast('Name required', 'err');
      await store.put('exercises', {
        id: uid('ex'), name, primary_muscle: root.querySelector('#e-primary').value,
        equipment: root.querySelector('#e-equip').value, category: 'custom',
        instructions: root.querySelector('#e-instr').value, secondary_muscles: [], is_custom: true,
      });
      close(); render();
    }),
  });
}

boot();

/* Android app: pull steps and calories from Health Connect on launch (silent, only if already permitted) */
import('./hc.js').then(async (m) => {
  if (!m.hcSupported()) return;
  const r = await m.syncHC({ days: 7, ask: false });
  if (r.ok) { try { render(); } catch (e) { /* ignore */ } }
}).catch(() => {});
