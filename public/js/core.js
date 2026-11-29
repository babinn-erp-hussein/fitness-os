/* FITNESS OS - core: config, i18n, local-first store, sync, router, charts, UI kit */
/* Local-first by design: every write lands in IndexedDB immediately, then a queue
   pushes it to the backend when a connection exists. Reads always come from local
   state, so the app works in a gym basement and syncs when signal returns. */

/* ------------------------------------------------------------------ config */
export const CFG = {
  // Filled by config.js (deployed separately). Empty => local-only mode.
  backend: null, // {kind:'supabase', url, anonKey} | {kind:'firebase', ...}
  version: '1.0.0',
  appName: 'FITNESS OS',
};

/* ------------------------------------------------------------------ utils */
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const uid = (p = 'id') =>
  `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
export const num = (n, d = 0) => (Number.isFinite(+n) ? +(+n).toFixed(d) : 0);
export const round = (n, d = 1) => Math.round(+n * 10 ** d) / 10 ** d;
export const sum = (arr, f = (x) => x) => arr.reduce((a, x) => a + (+f(x) || 0), 0);
export const avg = (arr, f = (x) => x) => (arr.length ? sum(arr, f) / arr.length : 0);
export const groupBy = (arr, f) => arr.reduce((m, x) => ((m[f(x)] ||= []).push(x), m), {});
export const uniq = (arr) => [...new Set(arr)];
export const escapeHtml = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const dayKey = (d = new Date()) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
export const parseDay = (s) => {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
export const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
export const startOfWeek = (d = new Date(), firstDay = 1) => {
  const x = new Date(d);
  const diff = (x.getDay() - firstDay + 7) % 7;
  x.setDate(x.getDate() - diff);
  x.setHours(0, 0, 0, 0);
  return x;
};
export const daysBetween = (a, b) =>
  Math.round((parseDay(dayKey(b)) - parseDay(dayKey(a))) / 86400000);
export const fmtDate = (d, lang = state.lang) => {
  const x = d instanceof Date ? d : parseDay(d);
  return x.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};
export const fmtDateShort = (d, lang = state.lang) => {
  const x = d instanceof Date ? d : parseDay(d);
  return x.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { day: '2-digit', month: 'short' });
};
export const fmtTime = (t) => (t ? String(t).slice(0, 5) : '');
export const minutesBetween = (start, end) => {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  let m = eh * 60 + em - (sh * 60 + sm);
  if (m < 0) m += 1440;
  return m;
};

/* Epley estimated 1RM - the one formula used everywhere, so numbers stay comparable */
export const epley = (weight, reps) =>
  !weight || !reps ? 0 : reps === 1 ? +weight : +(weight * (1 + reps / 30)).toFixed(1);
export const setVolume = (s) => (s.done === false ? 0 : (+s.weight || 0) * (+s.reps || 0));

/* ------------------------------------------------------------------ i18n */
const DICT = {
  en: {
    'nav.dashboard': 'Dashboard', 'nav.workouts': 'Workouts', 'nav.planner': 'Planner',
    'nav.exercises': 'Exercise Library', 'nav.nutrition': 'Nutrition', 'nav.activity': 'Daily Activity',
    'nav.sleep': 'Sleep & Recovery', 'nav.body': 'Body Measurements', 'nav.health': 'Health Records',
    'nav.analytics': 'Progress Analytics', 'nav.ai': 'AI Assistant', 'nav.goals': 'Goals',
    'nav.settings': 'Settings', 'nav.reports': 'Reports',
    'auth.title': 'Sign in', 'auth.sub': 'Your training, nutrition and health in one private place.',
    'auth.email': 'Email', 'auth.password': 'Password', 'auth.signin': 'Sign in',
    'auth.signup': 'Create account', 'auth.privacy': 'Private by default: your records are visible only to your account.',
    'quick.add': '+ Log',
    'dash.sessions': 'Workout sessions', 'dash.freq': 'This week', 'dash.sets': 'Total sets',
    'dash.volume': 'Training volume', 'dash.steps': 'Steps today', 'dash.distance': 'Distance',
    'dash.active': 'Active minutes', 'dash.kcalIn': 'Calories in', 'dash.kcalOut': 'Calories out',
    'dash.protein': 'Protein', 'dash.carbs': 'Carbs', 'dash.fat': 'Fat', 'dash.water': 'Water',
    'dash.sleep': 'Sleep', 'dash.weight': 'Body weight', 'dash.latestHealth': 'Latest health',
    'range.day': 'Day', 'range.week': 'Week', 'range.month': 'Month', 'range.year': 'Year',
    'common.save': 'Save', 'common.cancel': 'Cancel', 'common.delete': 'Delete', 'common.edit': 'Edit',
    'common.add': 'Add', 'common.close': 'Close', 'common.none': 'Nothing recorded yet',
    'common.today': 'Today', 'common.vsPrev': 'vs previous', 'common.all': 'All', 'common.search': 'Search',
    'dash.volumeChart': 'Training volume (8 weeks)', 'dash.muscles': 'Muscle groups trained',
    'dash.recent': 'Recent workouts', 'dash.todayNutrition': 'Today nutrition', 'dash.macros': 'Macros',
  },
  ar: {
    'nav.dashboard': 'الرئيسية', 'nav.workouts': 'التمارين', 'nav.planner': 'الخطة',
    'nav.exercises': 'مكتبة التمارين', 'nav.nutrition': 'التغذية', 'nav.activity': 'النشاط اليومي',
    'nav.sleep': 'النوم والتعافي', 'nav.body': 'قياسات الجسم', 'nav.health': 'التحاليل والسجلات',
    'nav.analytics': 'تحليل التقدم', 'nav.ai': 'المساعد الذكي', 'nav.goals': 'الأهداف',
    'nav.settings': 'الإعدادات', 'nav.reports': 'التقارير',
    'auth.title': 'تسجيل الدخول', 'auth.sub': 'تمارينك وتغذيتك وصحتك في مكان واحد خاص بك.',
    'auth.email': 'البريد الإلكتروني', 'auth.password': 'كلمة المرور', 'auth.signin': 'دخول',
    'auth.signup': 'إنشاء حساب', 'auth.privacy': 'خصوصيتك محفوظة: سجلاتك تظهر لحسابك فقط.',
    'quick.add': '+ تسجيل',
    'dash.sessions': 'عدد التمارين', 'dash.freq': 'هذا الأسبوع', 'dash.sets': 'إجمالي المجموعات',
    'dash.volume': 'حجم التدريب', 'dash.steps': 'خطوات اليوم', 'dash.distance': 'المسافة',
    'dash.active': 'دقائق النشاط', 'dash.kcalIn': 'سعرات مدخلة', 'dash.kcalOut': 'سعرات محروقة',
    'dash.protein': 'بروتين', 'dash.carbs': 'كارب', 'dash.fat': 'دهون', 'dash.water': 'مياه',
    'dash.sleep': 'النوم', 'dash.weight': 'وزن الجسم', 'dash.latestHealth': 'آخر قياسات صحية',
    'range.day': 'يوم', 'range.week': 'أسبوع', 'range.month': 'شهر', 'range.year': 'سنة',
    'common.save': 'حفظ', 'common.cancel': 'إلغاء', 'common.delete': 'حذف', 'common.edit': 'تعديل',
    'common.add': 'إضافة', 'common.close': 'إغلاق', 'common.none': 'لا يوجد سجلات بعد',
    'common.today': 'اليوم', 'common.vsPrev': 'مقارنة بالفترة السابقة', 'common.all': 'الكل', 'common.search': 'بحث',
    'dash.volumeChart': 'حجم التدريب (8 أسابيع)', 'dash.muscles': 'العضلات التي تدربت',
    'dash.recent': 'آخر التمارين', 'dash.todayNutrition': 'تغذية اليوم', 'dash.macros': 'الماكروز',
  },
};

export const state = {
  lang: localStorage.getItem('fos.lang') || 'ar',
  theme: localStorage.getItem('fos.theme') || 'dark',
  user: null,
  route: 'dashboard',
  range: 'week',
  online: navigator.onLine,
  syncState: 'idle',
};

export const t = (key) => DICT[state.lang]?.[key] ?? DICT.en[key] ?? key;

export function setLang(lang) {
  state.lang = lang;
  localStorage.setItem('fos.lang', lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.body?.classList.toggle('rtl', lang === 'ar');
  $$('[data-i18n]').forEach((el) => (el.textContent = t(el.dataset.i18n)));
  document.dispatchEvent(new CustomEvent('fos:lang'));
}

export function setTheme(theme) {
  state.theme = theme;
  localStorage.setItem('fos.theme', theme);
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme === 'dark' ? '#0b0f14' : '#f4f7fb');
}

/* ------------------------------------------------------------------ store */
const DB_NAME = 'fitness-os';
const DB_VERSION = 1;
export const COLLECTIONS = [
  'profile', 'settings', 'muscle_groups', 'exercises', 'workouts', 'workout_sets',
  'templates', 'programs', 'foods', 'nutrition_entries', 'daily_activity', 'sleep_records',
  'body_measurements', 'health_records', 'goals', 'notifications', 'ai_threads', 'ai_messages',
  'files', 'device_connections',
];

let dbp = null;
let useLs = false; // fallback when IndexedDB is unavailable (private mode, locked-down webviews)

function openDb() {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    let settled = false;
    const fail = (e) => { if (!settled) { settled = true; useLs = true; reject(e); } };
    const timer = setTimeout(() => fail(new Error('idb timeout')), 2500);
    let req;
    try { req = indexedDB.open(DB_NAME, DB_VERSION); } catch (e) { clearTimeout(timer); return fail(e); }
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const c of COLLECTIONS) {
        if (!db.objectStoreNames.contains(c)) {
          const os = db.createObjectStore(c, { keyPath: 'id' });
          os.createIndex('updated_at', 'updated_at');
          os.createIndex('user_id', 'user_id');
        }
      }
      if (!db.objectStoreNames.contains('_queue')) db.createObjectStore('_queue', { keyPath: 'seq', autoIncrement: true });
      if (!db.objectStoreNames.contains('_meta')) db.createObjectStore('_meta', { keyPath: 'k' });
    };
    req.onsuccess = () => { clearTimeout(timer); if (!settled) { settled = true; resolve(req.result); } };
    req.onerror = () => { clearTimeout(timer); fail(req.error); };
    req.onblocked = () => { clearTimeout(timer); fail(new Error('idb blocked')); };
  });
  return dbp;
}

async function tx(store, mode, fn) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const os = t.objectStore(store);
    let out;
    try { out = fn(os); } catch (e) { reject(e); return; }
    t.oncomplete = () => resolve(out?.result ?? out);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

const reqP = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

/* localStorage fallback: same shape as the IndexedDB path */
const ls = {
  key: (c) => `fos.${c}`,
  read(c) { try { return JSON.parse(localStorage.getItem(this.key(c)) || '[]'); } catch { return []; } },
  write(c, rows) { try { localStorage.setItem(this.key(c), JSON.stringify(rows)); } catch {} },
  put(c, doc) { const rows = this.read(c); const i = rows.findIndex((r) => r.id === doc.id); if (i >= 0) rows[i] = doc; else rows.push(doc); this.write(c, rows); },
  all(c) { return this.read(c); },
  get(c, id) { return this.read(c).find((r) => r.id === id); },
  clear(c) { localStorage.removeItem(this.key(c)); },
  queue() { return this.read('_queue'); },
  enqueue(op) { const rows = this.read('_queue'); rows.push({ ...op, seq: rows.length + 1, at: Date.now() }); this.write('_queue', rows); },
  clearQueue() { this.write('_queue', []); },
  meta(k, v) { const m = JSON.parse(localStorage.getItem('fos.meta') || '{}'); if (v === undefined) return m[k]; m[k] = v; localStorage.setItem('fos.meta', JSON.stringify(m)); },
};

async function safe(fn, fallback) {
  if (useLs) return fallback();
  try { return await fn(); } catch { useLs = true; return fallback(); }
}

export const store = {
  async put(col, rec, { queue = true } = {}) {
    const now = new Date().toISOString();
    const doc = { ...rec, id: rec.id || uid(col.slice(0, 3)), updated_at: now, created_at: rec.created_at || now, user_id: rec.user_id || state.user?.id || 'local' };
    await safe(() => tx(col, 'readwrite', (os) => os.put(doc)), () => ls.put(col, doc));
    if (queue) await enqueue({ op: 'put', col, doc });
    document.dispatchEvent(new CustomEvent('fos:data', { detail: { col } }));
    return doc;
  },
  async bulkPut(col, recs) {
    const now = new Date().toISOString();
    const docs = recs.map((r) => ({ ...r, id: r.id || uid(col.slice(0, 3)), updated_at: now, created_at: r.created_at || now, user_id: r.user_id || state.user?.id || 'local' }));
    await safe(() => tx(col, 'readwrite', (os) => { docs.forEach((d) => os.put(d)); }), () => docs.forEach((d) => ls.put(col, d)));
    for (const doc of docs) await enqueue({ op: 'put', col, doc });
    document.dispatchEvent(new CustomEvent('fos:data', { detail: { col } }));
    return docs;
  },
  async get(col, id) { return safe(() => tx(col, 'readonly', (os) => reqP(os.get(id))), () => ls.get(col, id)); },
  async all(col) {
    const rows = await safe(() => tx(col, 'readonly', (os) => reqP(os.getAll())), () => ls.all(col));
    return (rows || []).filter((r) => !r.deleted);
  },
  async remove(col, id) {
    const rec = await this.get(col, id);
    if (!rec) return;
    const doc = { ...rec, deleted: true, updated_at: new Date().toISOString() };
    await safe(() => tx(col, 'readwrite', (os) => os.put(doc)), () => ls.put(col, doc));
    await enqueue({ op: 'delete', col, id });
    document.dispatchEvent(new CustomEvent('fos:data', { detail: { col } }));
  },
  async clearAll() {
    for (const c of COLLECTIONS) await safe(() => tx(c, 'readwrite', (os) => os.clear()), () => ls.clear(c));
    await safe(() => tx('_queue', 'readwrite', (os) => os.clear()), () => ls.clearQueue());
  },
  get storageKind() { return useLs ? 'localStorage' : 'IndexedDB'; },
};

async function enqueue(op) {
  await safe(() => tx('_queue', 'readwrite', (os) => os.add({ ...op, at: Date.now() })), () => ls.enqueue(op));
  scheduleSync();
}

export async function queueSize() {
  const rows = await safe(() => tx('_queue', 'readonly', (os) => reqP(os.getAll())), () => ls.queue());
  return (rows || []).length;
}

/* ------------------------------------------------------------------ backend adapter
   The app talks to one interface. Today: 'local' (device only) and 'supabase'
   (PostgREST + GoTrue over fetch, no SDK). Adding another backend means adding
   one adapter here; nothing else in the app changes. */
export const adapter = {
  kind: 'local',
  async signIn() { return { id: 'local', email: 'local@device' }; },
  async signUp() { return { id: 'local', email: 'local@device' }; },
  async signOut() {},
  async pull() { return { docs: [], cursor: null }; },
  async push() { return true; },
};

export function useSupabaseBackend({ url, anonKey }) {
  const base = url.replace(/\/$/, '');
  const sessionKey = 'fos.session';
  const readSession = () => JSON.parse(localStorage.getItem(sessionKey) || 'null');
  const writeSession = (s) => (s ? localStorage.setItem(sessionKey, JSON.stringify(s)) : localStorage.removeItem(sessionKey));

  async function authFetch(path, opts = {}) {
    const s = readSession();
    const res = await fetch(`${base}/auth/v1/${path}`, {
      ...opts,
      headers: { apikey: anonKey, 'Content-Type': 'application/json', ...(s?.access_token ? { Authorization: `Bearer ${s.access_token}` } : {}), ...(opts.headers || {}) },
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.msg || body.error_description || body.error || `auth ${res.status}`);
    return body;
  }

  async function restFetch(path, opts = {}) {
    let s = readSession();
    if (s?.refresh_token && Date.now() > (s.expires_at || 0) - 60000) s = await refresh(s);
    const res = await fetch(`${base}/rest/v1/${path}`, {
      ...opts,
      headers: {
        apikey: anonKey,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=representation',
        ...(s?.access_token ? { Authorization: `Bearer ${s.access_token}` } : {}),
        ...(opts.headers || {}),
      },
    });
    if (res.status === 204) return [];
    const body = await res.json().catch(() => ([]));
    if (!res.ok) throw new Error(body.message || body.hint || `rest ${res.status}`);
    return body;
  }

  async function refresh(s) {
    const body = await authFetch('token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: s.refresh_token }) });
    const next = { ...s, ...body, expires_at: Date.now() + (body.expires_in || 3600) * 1000 };
    writeSession(next);
    return next;
  }

  const setSession = (body) => {
    const s = { access_token: body.access_token, refresh_token: body.refresh_token, expires_at: Date.now() + (body.expires_in || 3600) * 1000, user: body.user };
    writeSession(s);
    state.user = { id: body.user.id, email: body.user.email };
    return state.user;
  };

  Object.assign(adapter, {
    kind: 'supabase',
    async signIn(email, password) {
      const body = await authFetch('token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) });
      return setSession(body);
    },
    async signUp(email, password) {
      const body = await authFetch('signup', { method: 'POST', body: JSON.stringify({ email, password }) });
      if (body.access_token) return setSession(body);
      return { pending: true, email };
    },
    async signOut() {
      try { await authFetch('logout', { method: 'POST' }); } catch {}
      writeSession(null);
      state.user = null;
    },
    currentUser() {
      const s = readSession();
      if (!s) return null;
      state.user = { id: s.user.id, email: s.user.email };
      return state.user;
    },
    async pull(col, since) {
      const q = `select=*${since ? `&updated_at=gt.${encodeURIComponent(since)}` : ''}&order=updated_at.asc&limit=1000`;
      const rows = await restFetch(`${col}?${q}`);
      return { docs: rows };
    },
    async push(ops) {
      if (!ops.length) return true;
      const byCol = groupBy(ops, (o) => o.col);
      for (const [col, list] of Object.entries(byCol)) {
        const upserts = list.filter((o) => o.op === 'put').map((o) => o.doc);
        if (upserts.length) await restFetch(`${col}?on_conflict=id`, { method: 'POST', body: JSON.stringify(upserts) });
        for (const del of list.filter((o) => o.op === 'delete')) {
          await restFetch(`${col}?id=eq.${encodeURIComponent(del.id)}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
        }
      }
      return true;
    },
  });
  return adapter;
}

/* ------------------------------------------------------------------ sync engine */
let syncing = false;
let syncTimer = null;
const scheduleSync = () => { clearTimeout(syncTimer); syncTimer = setTimeout(() => syncNow(), 800); };

export function setSyncState(s) {
  state.syncState = s;
  const el = document.getElementById('sync-state');
  if (el) {
    el.dataset.state = s;
    el.title = { idle: 'Idle', synced: 'Synced', pending: 'Changes waiting to sync', error: 'Sync error', offline: 'Offline - saving on device' }[s] || s;
  }
}

export async function syncNow() {
  if (syncing || adapter.kind === 'local') return;
  if (!navigator.onLine) { setSyncState('offline'); return; }
  syncing = true;
  try {
    const ops = await safe(() => tx('_queue', 'readonly', (os) => reqP(os.getAll())), () => ls.queue());
    if (ops.length) {
      setSyncState('pending');
      await adapter.push(ops);
      await safe(() => tx('_queue', 'readwrite', (os) => os.clear()), () => ls.clearQueue());
    }
    // pull deltas per collection
    const meta = await safe(() => tx('_meta', 'readonly', (os) => reqP(os.get('sync'))), () => ls.meta('sync'));
    const since = meta?.value?.lastPull ?? meta?.lastPull;
    let newest = since;
    for (const col of COLLECTIONS) {
      const { docs } = await adapter.pull(col, since);
      if (docs?.length) {
        await safe(() => tx(col, 'readwrite', (os) => { docs.forEach((d) => os.put(d)); }), () => docs.forEach((d) => ls.put(col, d)));
        newest = docs[docs.length - 1].updated_at || newest;
      }
    }
    await safe(() => tx('_meta', 'readwrite', (os) => os.put({ k: 'sync', value: { lastPull: newest || new Date().toISOString() } })), () => ls.meta('sync', { lastPull: newest || new Date().toISOString() }));
    setSyncState('synced');
    document.dispatchEvent(new CustomEvent('fos:data', { detail: { col: '*' } }));
  } catch (e) {
    console.warn('sync failed', e);
    setSyncState('error');
  } finally {
    syncing = false;
  }
}

/* ------------------------------------------------------------------ router */
const routes = new Map();
export function route(name, render) { routes.set(name, render); }
export function navigate(name) {
  if (location.hash.slice(2) !== name) location.hash = `#/${name}`;
  else render();
}
export async function render() {
  const name = (location.hash.slice(2) || 'dashboard').split('?')[0];
  state.route = name;
  const view = routes.get(name) || routes.get('dashboard');
  const main = document.getElementById('main');
  if (!main) return;
  main.innerHTML = '';
  const node = view ? await view() : '<p class="muted">Not found</p>';
  if (typeof node === 'string') main.innerHTML = node; else main.append(node);
  $$('#nav a, #tabbar a').forEach((a) => a.classList.toggle('active', a.dataset.route === name));
  const titleEl = document.getElementById('page-title');
  if (titleEl) titleEl.textContent = t(`nav.${name}`);
  window.scrollTo({ top: 0 });
  document.dispatchEvent(new CustomEvent('fos:route', { detail: { name } }));
}
window.addEventListener('hashchange', render);

/* ------------------------------------------------------------------ charts (dependency-free SVG) */
export function lineChart(points, { height = 180, pad = 28, labels = true, fill = true, series2 = null } = {}) {
  const w = 640, h = height;
  if (!points.length) return `<p class="muted small">${t('common.none')}</p>`;
  const vals = points.map((p) => +p.v || 0);
  const max = Math.max(...vals, 1), min = Math.min(...vals, 0);
  const x = (i) => pad + (i * (w - pad * 2)) / Math.max(points.length - 1, 1);
  const y = (v) => h - pad - ((v - min) / (max - min || 1)) * (h - pad * 2);
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(+p.v || 0).toFixed(1)}`).join(' ');
  const area = `${path} L${x(points.length - 1)},${h - pad} L${x(0)},${h - pad} Z`;
  const gridVals = [0, 0.25, 0.5, 0.75, 1].map((f) => min + (max - min) * f);
  const s2 = series2?.length ? series2.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(+p.v || 0).toFixed(1)}`).join(' ') : null;
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img">
    <defs><linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="var(--accent)" stop-opacity=".28"/><stop offset="100%" stop-color="var(--accent)" stop-opacity="0"/>
    </linearGradient></defs>
    ${gridVals.map((v) => `<line class="grid-line" x1="${pad}" x2="${w - pad}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/>`).join('')}
    ${fill ? `<path class="area" d="${area}"/>` : ''}
    <path class="line" d="${path}"/>
    ${s2 ? `<path class="line-2" d="${s2}"/>` : ''}
    ${labels ? points.map((p, i) => (i % Math.ceil(points.length / 6) === 0 ? `<text class="axis" x="${x(i).toFixed(1)}" y="${h - 8}" text-anchor="middle">${escapeHtml(p.label ?? '')}</text>` : '')).join('') : ''}
  </svg>`;
}

export function barChart(points, { height = 180, pad = 28, horizontal = false } = {}) {
  const w = 640, h = height;
  if (!points.length) return `<p class="muted small">${t('common.none')}</p>`;
  const max = Math.max(...points.map((p) => +p.v || 0), 1);
  if (horizontal) {
    const bh = (h - pad) / points.length;
    return `<svg class="chart" viewBox="0 0 ${w} ${h}">${points.map((p, i) => {
      const bw = ((+p.v || 0) / max) * (w - 150);
      return `<rect class="bar" x="0" y="${(i * bh + 4).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(bh - 8, 4).toFixed(1)}"/>
        <text class="axis" x="${(bw + 6).toFixed(1)}" y="${(i * bh + bh / 2 + 4).toFixed(1)}">${escapeHtml(p.label)} ${round(p.v, 0)}</text>`;
    }).join('')}</svg>`;
  }
  const bw = (w - pad * 2) / points.length;
  return `<svg class="chart" viewBox="0 0 ${w} ${h}">${points.map((p, i) => {
    const bh = ((+p.v || 0) / max) * (h - pad * 2);
    return `<rect class="bar ${p.alt ? 'alt' : ''}" x="${(pad + i * bw + bw * 0.15).toFixed(1)}" y="${(h - pad - bh).toFixed(1)}" width="${(bw * 0.7).toFixed(1)}" height="${Math.max(bh, 1).toFixed(1)}"/>
      <text class="axis" x="${(pad + i * bw + bw / 2).toFixed(1)}" y="${h - 8}" text-anchor="middle">${escapeHtml(p.label ?? '')}</text>`;
  }).join('')}</svg>`;
}

export function donut(points, { size = 160 } = {}) {
  const total = sum(points, (p) => p.v) || 1;
  const r = size / 2 - 12, c = 2 * Math.PI * r;
  let off = 0;
  const colors = ['var(--accent)', 'var(--accent-2)', '#ffb020', '#ff5d6c', '#a78bfa', '#34d399'];
  return `<svg class="chart" viewBox="0 0 ${size} ${size}" style="max-width:${size}px">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--surface-2)" stroke-width="14"/>
    ${points.map((p, i) => {
      const len = ((+p.v || 0) / total) * c;
      const el = `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${colors[i % colors.length]}" stroke-width="14"
        stroke-dasharray="${len.toFixed(1)} ${(c - len).toFixed(1)}" stroke-dashoffset="${(-off).toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>`;
      off += len;
      return el;
    }).join('')}
    <text x="50%" y="50%" text-anchor="middle" dy=".35em" style="fill:var(--text);font-weight:700;font-size:16px">${round(total, 0)}</text>
  </svg>`;
}

export function sparkline(values, { width = 120, height = 32 } = {}) {
  if (!values.length) return '';
  const max = Math.max(...values, 1), min = Math.min(...values, 0);
  const x = (i) => (i * width) / Math.max(values.length - 1, 1);
  const y = (v) => height - ((v - min) / (max - min || 1)) * (height - 4) - 2;
  return `<svg class="chart" viewBox="0 0 ${width} ${height}" style="width:${width}px"><path class="line" stroke-width="2" d="${values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(+v).toFixed(1)}`).join(' ')}"/></svg>`;
}

/* ------------------------------------------------------------------ UI kit */
export function toast(msg, kind = '') {
  const host = document.getElementById('toasts');
  if (!host) return;
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.textContent = msg;
  host.append(el);
  setTimeout(() => el.remove(), 3200);
}

export function modal(html, { onMount } = {}) {
  const root = document.getElementById('modal-root');
  const back = document.createElement('div');
  back.className = 'modal-back';
  back.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
  back.addEventListener('click', (e) => { if (e.target === back) close(); });
  const close = () => back.remove();
  root.append(back);
  back.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
  onMount?.(back, close);
  return { close, el: back };
}

export function confirmDialog(message, onYes) {
  modal(`<h2>${escapeHtml(message)}</h2><div class="row" style="justify-content:flex-end"><button class="btn" data-close>${t('common.cancel')}</button><button class="btn danger" id="yes">${t('common.delete')}</button></div>`,
    { onMount: (root, close) => root.querySelector('#yes').addEventListener('click', () => { close(); onYes(); }) });
}

export const card = (title, body, actions = '') =>
  `<section class="card"><div class="card-head"><h2>${escapeHtml(title)}</h2><span class="spacer"></span>${actions}</div>${body}</section>`;

export const statCard = (label, value, delta = null, sub = '') =>
  `<div class="stat"><div class="k">${escapeHtml(label)}</div><div class="v">${value}</div>${delta !== null ? `<div class="d ${delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat'}">${delta > 0 ? '▲' : delta < 0 ? '▼' : '•'} ${Math.abs(round(delta, 1))}% ${t('common.vsPrev')}</div>` : sub ? `<div class="d muted">${escapeHtml(sub)}</div>` : ''}</div>`;

/* ------------------------------------------------------------------ domain seeds */
export const MUSCLE_GROUPS = [
  ['chest', 'Chest', 'صدر'], ['back', 'Back', 'ظهر'], ['shoulders', 'Shoulders', 'أكتاف'],
  ['biceps', 'Biceps', 'بايسبس'], ['triceps', 'Triceps', 'ترايسبس'], ['forearms', 'Forearms', 'ساعد'],
  ['quads', 'Quadriceps', 'أمامية الفخذ'], ['hamstrings', 'Hamstrings', 'خلفية الفخذ'],
  ['glutes', 'Glutes', 'جلوت'], ['calves', 'Calves', 'سمانة'], ['abs', 'Abs', 'بطن'],
  ['full_body', 'Full Body', 'الجسم كله'],
].map(([id, en, ar]) => ({ id, name_en: en, name_ar: ar, is_custom: false }));

export const EQUIPMENT = ['barbell', 'dumbbell', 'machine', 'cable', 'bodyweight', 'kettlebell', 'band', 'other'];

export const SEED_EXERCISES = [
  ['Bench Press', 'chest', ['triceps', 'shoulders'], 'barbell', 'compound'],
  ['Incline Dumbbell Press', 'chest', ['shoulders', 'triceps'], 'dumbbell', 'compound'],
  ['Cable Fly', 'chest', [], 'cable', 'isolation'],
  ['Lat Pulldown', 'back', ['biceps'], 'machine', 'compound'],
  ['Barbell Row', 'back', ['biceps', 'forearms'], 'barbell', 'compound'],
  ['Seated Cable Row', 'back', ['biceps'], 'cable', 'compound'],
  ['Deadlift', 'back', ['hamstrings', 'glutes', 'forearms'], 'barbell', 'compound'],
  ['Overhead Press', 'shoulders', ['triceps'], 'barbell', 'compound'],
  ['Lateral Raise', 'shoulders', [], 'dumbbell', 'isolation'],
  ['Face Pull', 'shoulders', ['back'], 'cable', 'isolation'],
  ['Barbell Curl', 'biceps', ['forearms'], 'barbell', 'isolation'],
  ['Incline Dumbbell Curl', 'biceps', [], 'dumbbell', 'isolation'],
  ['Hammer Curl', 'biceps', ['forearms'], 'dumbbell', 'isolation'],
  ['Triceps Pushdown', 'triceps', [], 'cable', 'isolation'],
  ['Overhead Triceps Extension', 'triceps', [], 'dumbbell', 'isolation'],
  ['Close-Grip Bench Press', 'triceps', ['chest'], 'barbell', 'compound'],
  ['Back Squat', 'quads', ['glutes', 'hamstrings'], 'barbell', 'compound'],
  ['Front Squat', 'quads', ['glutes'], 'barbell', 'compound'],
  ['Leg Press', 'quads', ['glutes'], 'machine', 'compound'],
  ['Leg Extension', 'quads', [], 'machine', 'isolation'],
  ['Romanian Deadlift', 'hamstrings', ['glutes', 'back'], 'barbell', 'compound'],
  ['Leg Curl', 'hamstrings', [], 'machine', 'isolation'],
  ['Hip Thrust', 'glutes', ['hamstrings'], 'barbell', 'compound'],
  ['Standing Calf Raise', 'calves', [], 'machine', 'isolation'],
  ['Seated Calf Raise', 'calves', [], 'machine', 'isolation'],
  ['Plank', 'abs', [], 'bodyweight', 'isolation'],
  ['Hanging Leg Raise', 'abs', [], 'bodyweight', 'isolation'],
  ['Cable Crunch', 'abs', [], 'cable', 'isolation'],
  ['Pull-Up', 'back', ['biceps'], 'bodyweight', 'compound'],
  ['Push-Up', 'chest', ['triceps', 'shoulders'], 'bodyweight', 'compound'],
  ['Dumbbell Shoulder Press', 'shoulders', ['triceps'], 'dumbbell', 'compound'],
  ['Walking Lunge', 'quads', ['glutes'], 'dumbbell', 'compound'],
];

export function seedExercises() {
  return SEED_EXERCISES.map(([name, primary, secondary, equipment, category]) => ({
    id: `ex_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    name, primary_muscle: primary, secondary_muscles: secondary, equipment, category,
    instructions: '', is_custom: false,
  }));
}

/* daily_activity rows that count toward totals (superseded manual originals are kept but excluded) */
export const liveActivity = async () => (await store.all('daily_activity')).filter((r) => !r.superseded_by);
