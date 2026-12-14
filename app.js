'use strict';
/* OverloadLog — a private, offline-first progressive overload tracker.
   Every element is built with h()/svg() and text nodes, so user text is never
   parsed as HTML. */

const KEY = 'overloadlog:v1';
const THEME_KEY = 'overloadlog:theme';
const BASE_TITLE = 'OverloadLog — Progressive Overload Tracker';
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const SUGGEST = ['Bench Press', 'Squat', 'Deadlift', 'Overhead Press', 'Barbell Row',
  'Pull-up', 'Lat Pulldown', 'Bicep Curl', 'Tricep Pushdown', 'Leg Press'];
const PLATES = { kg: [25, 20, 15, 10, 5, 2.5, 1.25], lb: [45, 35, 25, 10, 5, 2.5] };

/* Starter routines. Weights start at 0 on purpose: the first set is yours to choose. */
const TEMPLATES = [
  {
    id: 'ppl', name: 'Push / Pull / Legs', desc: '3-day cycle · great for 3–6 days a week', type: 'cycle',
    days: [
      { name: 'Push', ex: [['Bench Press', 4, 6, 10], ['Overhead Press', 3, 6, 10], ['Lateral Raise', 3, 10, 15], ['Tricep Pushdown', 3, 8, 12]] },
      { name: 'Pull', ex: [['Deadlift', 3, 4, 6], ['Barbell Row', 4, 6, 10], ['Pull-up', 3, 6, 12], ['Bicep Curl', 3, 8, 12]] },
      { name: 'Legs', ex: [['Squat', 4, 5, 8], ['Romanian Deadlift', 3, 8, 12], ['Leg Press', 3, 10, 15], ['Calf Raise', 3, 12, 20]] }
    ]
  },
  {
    id: 'upperlower', name: 'Upper / Lower', desc: '4-day cycle · balanced and simple', type: 'cycle',
    days: [
      { name: 'Upper A', ex: [['Bench Press', 4, 6, 10], ['Barbell Row', 4, 6, 10], ['Overhead Press', 3, 8, 12], ['Bicep Curl', 2, 10, 15]] },
      { name: 'Lower A', ex: [['Squat', 4, 5, 8], ['Romanian Deadlift', 3, 8, 12], ['Leg Press', 3, 10, 15], ['Calf Raise', 3, 12, 20]] },
      { name: 'Upper B', ex: [['Incline Dumbbell Press', 4, 8, 12], ['Lat Pulldown', 4, 8, 12], ['Lateral Raise', 3, 12, 15], ['Tricep Pushdown', 3, 10, 15]] },
      { name: 'Lower B', ex: [['Deadlift', 3, 3, 5], ['Leg Press', 3, 12, 15], ['Leg Extension', 3, 12, 15], ['Calf Raise', 4, 12, 20]] }
    ]
  },
  {
    id: 'fullbody', name: 'Full Body × 3', desc: 'Mon / Wed / Fri · perfect for beginners', type: 'weekly',
    days: [
      { name: 'Full Body A', weekday: 0, ex: [['Squat', 3, 6, 10], ['Bench Press', 3, 6, 10], ['Barbell Row', 3, 8, 12]] },
      { name: 'Full Body B', weekday: 2, ex: [['Deadlift', 3, 4, 6], ['Overhead Press', 3, 6, 10], ['Lat Pulldown', 3, 8, 12]] },
      { name: 'Full Body C', weekday: 4, ex: [['Leg Press', 3, 10, 15], ['Incline Dumbbell Press', 3, 8, 12], ['Bicep Curl', 2, 10, 15]] }
    ]
  }
];

const ICONS = {
  dumbbell: ['M6.5 6.5v11', 'M17.5 6.5v11', 'M3.5 9v6', 'M20.5 9v6', 'M6.5 12h11'],
  calendar: ['M8 2v4', 'M16 2v4', 'M3 9h18', 'M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', 'm9 15 2 2 4-4'],
  list: ['M8 6h13', 'M8 12h13', 'M8 18h13', 'M3 6h.01', 'M3 12h.01', 'M3 18h.01'],
  trend: ['m3 17 6-6 4 4 8-8', 'M15 7h6v6'],
  pie: ['M21.2 15.9A10 10 0 1 1 8.1 2.8', 'M22 12A10 10 0 0 0 12 2v10z'],
  trophy: ['M8 21h8', 'M12 17v4', 'M7 4h10v5a5 5 0 0 1-10 0z', 'M7 6H4v1a3 3 0 0 0 3 3', 'M17 6h3v1a3 3 0 0 1-3 3'],
  chart: ['M3 3v18h18', 'm7 14 4-4 3 3 5-6'],
  flame: ['M12 22c4 0 7-2.7 7-6.5 0-3.5-2.5-5.5-4-8.5-.3 3-1 4.5-2.5 5.5C12.5 9 11 6 9 3c.5 4-4 7-4 12.5C5 19.3 8 22 12 22z'],
  target: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12z', 'M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'],
  settings: ['M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', 'M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.9 19.3a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.7 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.7 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.7a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.3 9a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1z'],
  sun: ['M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z', 'M12 1v2', 'M12 21v2', 'M4.2 4.2l1.4 1.4', 'M18.4 18.4l1.4 1.4', 'M1 12h2', 'M21 12h2', 'M4.2 19.8l1.4-1.4', 'M18.4 5.6l1.4-1.4'],
  moon: ['M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z'],
  monitor: ['M3 4h18a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z', 'M8 21h8', 'M12 17v4'],
  clock: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 6v6l4 2'],
  plus: ['M12 5v14', 'M5 12h14'],
  x: ['M18 6 6 18', 'M6 6l12 12'],
  download: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'm7 10 5 5 5-5', 'M12 15V3'],
  upload: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'm17 8-5-5-5 5', 'M12 3v12'],
  check: ['M20 6 9 17l-5-5'],
  spark: ['m12 3 1.9 5.8 5.8 1.9-5.8 1.9L12 18.4l-1.9-5.8-5.8-1.9 5.8-1.9z'],
  disc: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'],
  grid: ['M4 4h6v6H4z', 'M14 4h6v6h-6z', 'M4 14h6v6H4z', 'M14 14h6v6h-6z'],
  search: ['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'm21 21-4.35-4.35'],
  trash: ['M3 6h18', 'M8 6V4h8v2', 'M19 6l-1 14H6L5 6', 'M10 11v6', 'M14 11v6'],
  info: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 16v-4', 'M12 8h.01'],
  arrowLeft: ['M19 12H5', 'm12 19-7-7 7-7'],
  history: ['M3 12a9 9 0 1 0 2.6-6.4', 'M3 3v5h5', 'M12 7v5l3 2'],
  edit: ['M12 20h9', 'M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z']
};

/* ---------- small helpers ---------- */
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.round(Number(v)) || lo));
const wt = v => Math.min(1000, Math.max(0, Math.round((Number(v) || 0) * 100) / 100));
const fmt = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const addDays = (ds, n) => { const d = new Date(ds + 'T00:00:00'); d.setDate(d.getDate() + n); return fmt(d); };
const weekdayOf = ds => (new Date(ds + 'T00:00:00').getDay() + 6) % 7;
const fmtTime = sec => { const m = Math.floor(sec / 60), s = Math.floor(sec % 60); return m + ':' + String(s).padStart(2, '0'); };
/* Exercise identity: case, punctuation, spacing and simple plurals collapse
   so "Tricep Pushdown", "TRICEP PUSHDOWN" and "tricep pushdowns" are one lift. */
function exKey(name) {
  const raw = String(name || '').trim().toLowerCase();
  if (!raw) return '';
  let s = raw;
  if (s.normalize) s = s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  s = s.replace(/['’]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
  if (!s) return raw.replace(/\s+/g, ' ');
  return s.split(' ').map(w => {
    if (w.length < 3) return w;
    if (/(ss|us|is)$/.test(w)) return w;
    if (/ies$/.test(w)) return w.slice(0, -3) + 'y';
    if (/(sses|ches|shes|xes|zes)$/.test(w)) return w.slice(0, -2);
    if (/s$/.test(w)) w = w.slice(0, -1);
    return w === 'flye' ? 'fly' : w;
  }).join('');
}
const ago = ds => {
  const days = Math.max(0, Math.round((new Date(today() + 'T00:00:00') - new Date(ds + 'T00:00:00')) / 864e5));
  return days === 0 ? 'today' : days === 1 ? 'yesterday' : days + 'd ago';
};
const weekStart = () => { const d = new Date(today() + 'T00:00:00'); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return fmt(d); };

function h(tag, p = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(p)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k !== 'value' && v != null && v !== false) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat());
  if (p.value !== undefined) el.value = p.value;
  return el;
}
const empty = msg => h('p', { class: 'empty' }, msg);

const NS = 'http://www.w3.org/2000/svg';
function svg(tag, p = {}, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(p)) el.setAttribute(k, v);
  el.append(...kids.flat());
  return el;
}
function icon(name, size = 18) {
  const paths = ICONS[name] || ICONS.info;
  const el = svg('svg', {
    viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor',
    'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true'
  }, paths.map(d => svg('path', { d })));
  return el;
}
function setIcon(el, name, size = 18) { if (el) el.replaceChildren(icon(name, size)); }

/* ---------- storage ---------- */
const fresh = () => ({
  v: 1, unit: 'kg', routine: null, log: [], targets: [], sessions: [], work: [], groups: {},
  lastBackup: null, settings: { rest: 90, bar: { kg: 20, lb: 45 } }
});
function norm(s) {
  s.unit = s.unit === 'lb' ? 'lb' : 'kg';
  s.sessions = Array.isArray(s.sessions) ? s.sessions : [];
  s.work = Array.isArray(s.work) ? s.work : [];
  s.groups = s.groups && typeof s.groups === 'object' ? s.groups : {};
  const st = s.settings && typeof s.settings === 'object' ? s.settings : {};
  const bar = st.bar && typeof st.bar === 'object' ? st.bar : {};
  s.settings = {
    rest: Number.isFinite(Number(st.rest)) ? Math.min(600, Math.max(15, Math.round(Number(st.rest)))) : 90,
    bar: {
      kg: Number.isFinite(Number(bar.kg)) ? Math.min(100, Math.max(0, Number(bar.kg))) : 20,
      lb: Number.isFinite(Number(bar.lb)) ? Math.min(300, Math.max(0, Number(bar.lb))) : 45
    }
  };
  if (s.routine && s.routine.type === 'cycle') s.routine.pos = Number.isInteger(s.routine.pos) ? s.routine.pos : 0;
  if (s.routine && Array.isArray(s.routine.days)) {
    s.routine.days.forEach((d, i) => { if (!Number.isInteger(d.weekday)) d.weekday = i; });
  }
  // Re-bind saved sets and overloads by normalized name so older custom entries
  // (which each had a random id) and name variants collapse into one exercise.
  const routineIds = new Set();
  const routineKey = new Map();
  if (s.routine && Array.isArray(s.routine.days)) {
    for (const d of s.routine.days) for (const e of d.exercises) {
      routineIds.add(e.id);
      const k = exKey(e.name);
      if (k && !routineKey.has(k)) routineKey.set(k, e.id);
    }
  }
  const bind = item => {
    if (!item || typeof item.name !== 'string') return;
    if (item.exId && routineIds.has(item.exId)) return;
    const k = exKey(item.name);
    if (!k) return;
    item.exId = routineKey.get(k) || ('custom:' + k);
  };
  s.work.forEach(bind);
  s.log.forEach(bind);
  s.targets.forEach(t => {
    if (!t || typeof t.exId !== 'string' || !t.exId.startsWith('custom:')) return;
    const id = routineKey.get(t.exId.slice(7));
    if (id) t.exId = id;
  });
  const groups = {};
  for (const [k, v] of Object.entries(s.groups)) {
    const nk = exKey(k);
    if (nk) groups[nk] = v;
  }
  s.groups = groups;
  return s;
}
function valid(s) {
  if (!s || typeof s !== 'object' || s.v !== 1) return false;
  if (!Array.isArray(s.log) || !Array.isArray(s.targets)) return false;
  const r = s.routine;
  if (r === null) return true;
  if (!r || !['weekly', 'cycle'].includes(r.type) || !Array.isArray(r.days)) return false;
  return r.days.every(d => typeof d.name === 'string' && Array.isArray(d.exercises) &&
    d.exercises.every(e => typeof e.id === 'string' && typeof e.name === 'string' &&
      [e.sets, e.repMin, e.repMax, e.weight].every(Number.isFinite)));
}
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (valid(s)) return norm(s); }
  catch (e) { console.error('Load failed', e); }
  return fresh();
}
let state = load();
let tab = state.routine ? 'today' : 'routine';
let animate = true;
let saveTimer;

function save() {
  norm(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch (e) { alert('Could not save. Storage may be full or blocked. Export a backup if you can.'); }
  const el = document.getElementById('saveStatus');
  if (el) {
    el.textContent = 'Saved';
    el.classList.add('show');
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => el.classList.remove('show'), 1500);
  }
}

const allExercises = () => (state.routine ? state.routine.days.flatMap(d => d.exercises) : []);
const findEx = id => allExercises().find(e => e.id === id);
const findExByName = name => {
  const n = exKey(name);
  if (!n) return null;
  const d = todayDay();
  const todayMatch = d && d.exercises.find(e => exKey(e.name) === n);
  return todayMatch || allExercises().find(e => exKey(e.name) === n);
};
const customExId = key => 'custom:' + key;
function resolveExercise(name) {
  const linked = findExByName(name);
  const key = exKey(name);
  return { linked, exId: linked ? linked.id : (key ? customExId(key) : 'custom-' + uid()) };
}
/* Ad-hoc exercises grouped by normalized name. Weight follows the most recent
   logged set or overload, so variants share one current weight and history. */
function customExercises() {
  const routineKeys = new Set(allExercises().map(e => exKey(e.name)));
  const map = new Map();
  const ensure = name => {
    const k = exKey(name);
    if (!k || routineKeys.has(k)) return null;
    let c = map.get(k);
    if (!c) {
      c = { id: customExId(k), key: k, name, weight: 0, lastWeight: 0, lastDate: '', sets: 0, reps: 0 };
      map.set(k, c);
    }
    return c;
  };
  for (const w of state.work) {
    const c = ensure(w.name);
    if (!c) continue;
    if (!c.lastDate || w.date >= c.lastDate) {
      c.lastDate = w.date; c.lastWeight = w.weight;
      c.sets = w.sets; c.reps = w.reps; c.weight = w.weight;
      c.name = w.name;
    }
  }
  for (const l of state.log) {
    const c = ensure(l.name);
    if (!c || !(l.to > 0)) continue;
    if (!c.name) c.name = l.name;
    if (l.date > c.lastDate) { c.lastDate = l.date; c.weight = l.to; }
    else if (l.date === c.lastDate) c.weight = Math.max(c.weight, l.to);
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
}
const exerciseCatalog = () => allExercises()
  .map(e => ({ id: e.id, name: e.name, weight: e.weight }))
  .concat(customExercises());
function exerciseById(id) {
  const direct = findEx(id);
  if (direct) return direct;
  const custom = customExercises().find(e => e.id === id);
  if (custom) return custom;
  // A custom exercise that was later added to the routine keeps its old
  // custom:<key> target id working by matching the normalized name.
  if (typeof id === 'string' && id.startsWith('custom:')) {
    const key = id.slice(7);
    return allExercises().find(e => exKey(e.name) === key) || null;
  }
  return null;
}
function weightSeries(ex) {
  if (!ex) return [];
  const map = new Map();
  for (const l of state.log) {
    if (l.exId !== ex.id || !(l.to > 0)) continue;
    map.set(l.date, Math.max(map.get(l.date) || 0, l.to));
  }
  for (const w of state.work) {
    if (w.exId !== ex.id || !(w.weight > 0)) continue;
    map.set(w.date, Math.max(map.get(w.date) || 0, w.weight));
  }
  const out = [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  // Keep the pre-overload baseline so a single overload still reads as a jump.
  if (out.length) {
    const base = state.log
      .filter(l => l.exId === ex.id && l.date === out[0][0] && l.from > 0)
      .reduce((a, l) => (a === null || l.from < a ? l.from : a), null);
    if (base !== null && base < out[0][1]) out.unshift([addDays(out[0][0], -1), base]);
  }
  return out.map(([date, v]) => ({ date, v }));
}
const sessionOn = ds => state.sessions.find(x => x.date === ds);
const workOn = ds => state.work.filter(x => x.date === ds);
const isOverload = l => l.from > 0;

/* ---------- theme ---------- */
function themeMode() { return window.OverloadTheme ? window.OverloadTheme.get() : 'system'; }
function applyThemeUI() {
  const mode = themeMode();
  const resolved = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  const btn = document.getElementById('themeBtn');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', resolved === 'dark' ? '#171110' : '#fdf7ef');
  if (btn) {
    const next = mode === 'system' ? 'light' : mode === 'light' ? 'dark' : 'system';
    const ic = mode === 'system' ? 'monitor' : mode === 'light' ? 'sun' : 'moon';
    setIcon(document.getElementById('themeIcon'), ic, 19);
    btn.title = 'Theme: ' + mode + '. Switch to ' + next + '.';
    btn.setAttribute('aria-label', btn.title);
  }
}
function cycleTheme() {
  const mode = themeMode();
  window.OverloadTheme && window.OverloadTheme.set(mode === 'system' ? 'light' : mode === 'light' ? 'dark' : 'system');
  applyThemeUI();
}

/* ---------- install (PWA) ---------- */
let deferredInstall = null;
const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isiOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
function updateInstallButton() {
  const btn = document.getElementById('installBtn');
  if (!btn) return;
  btn.hidden = standalone() || (!deferredInstall && !isiOS());
}
function promptInstall() {
  if (deferredInstall) {
    deferredInstall.prompt();
    deferredInstall.userChoice.then(choice => {
      if (choice.outcome === 'accepted') {
        deferredInstall = null;
        updateInstallButton();
        toast('Installed', 'OverloadLog is now on your home screen.', 'ok', 'check');
      }
    });
  } else if (isiOS()) {
    toast('Add to Home Screen', 'In Safari: Share → Add to Home Screen.', 'accent', 'info');
  }
}

/* ---------- toasts & celebration ---------- */
function toast(title, sub = '', tone = 'accent', iconName = 'spark') {
  const region = document.getElementById('toastRegion');
  if (!region) return;
  const el = h('div', { class: 'toast ' + tone, role: 'status' },
    h('span', { class: 'toast-icon' }, icon(iconName, 18)),
    h('div', { class: 'toast-copy' }, h('b', {}, title), sub ? h('span', {}, sub) : ''));
  region.append(el);
  while (region.children.length > 3) region.firstElementChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, 3400);
}
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function celebrate(title, sub = '') {
  toast(title, sub, 'accent', 'spark');
  if (reducedMotion()) return;
  for (let i = 0; i < 28; i++) {
    const c = h('i', { class: 'confetti' });
    c.style.setProperty('--dx', (Math.random() - 0.5) * 360 + 'px');
    c.style.setProperty('--dy', -80 - Math.random() * 200 + 'px');
    c.style.setProperty('--r', Math.random() * 720 + 'deg');
    c.style.background = 'hsl(' + Math.random() * 360 + ' 85% 60%)';
    document.body.append(c);
    setTimeout(() => c.remove(), 1800);
  }
}

/* ---------- rest timer (survives re-renders, lives outside #app) ---------- */
const timerState = { total: 0, endAt: 0, leftMs: 0, running: false, done: false, interval: null };
let audioCtx = null;
let timerEls = null;

function ensureAudio() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch (e) { /* audio is a bonus */ }
}
function beep() {
  ensureAudio();
  if (!audioCtx) return;
  const t0 = audioCtx.currentTime;
  [[0, 880], [0.2, 1174], [0.4, 880]].forEach(([off, freq]) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t0 + off);
    gain.gain.exponentialRampToValueAtTime(0.22, t0 + off + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + off + 0.16);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(t0 + off);
    osc.stop(t0 + off + 0.18);
  });
  try { navigator.vibrate && navigator.vibrate([180, 90, 180]); } catch (e) { /* optional */ }
}
function updateTimerDock() {
  if (!timerEls) return;
  const secs = Math.ceil(timerState.leftMs / 1000);
  timerEls.time.textContent = timerState.done ? 'Done' : fmtTime(secs);
  timerEls.label.textContent = timerState.done ? 'Rest complete' : timerState.running ? 'Resting' : 'Paused';
  timerEls.fill.style.width = Math.max(0, Math.min(100, timerState.total ? timerState.leftMs / timerState.total * 100 : 0)) + '%';
  timerEls.pause.textContent = timerState.running ? 'Pause' : 'Resume';
  timerEls.pause.disabled = timerState.done;
  document.title = (!timerState.done && timerState.leftMs > 0) ? '⏱ ' + fmtTime(secs) + ' · Rest — OverloadLog' : BASE_TITLE;
}
function tickTimer() {
  if (!timerState.running) return;
  timerState.leftMs = Math.max(0, timerState.endAt - Date.now());
  if (timerState.leftMs <= 0) { completeRest(); return; }
  updateTimerDock();
}
function startRest(sec = 90) {
  const ms = Math.max(10, Math.round(sec)) * 1000;
  timerState.total = ms;
  timerState.leftMs = ms;
  timerState.endAt = Date.now() + ms;
  timerState.running = true;
  timerState.done = false;
  ensureAudio();
  if (!timerState.interval) timerState.interval = setInterval(tickTimer, 250);
  if (timerEls) { timerEls.dock.hidden = false; timerEls.dock.classList.remove('td-done'); }
  updateTimerDock();
  toast('Rest started', fmtTime(Math.round(sec)) + ' on the clock.', 'accent', 'clock');
}
function pauseRest() {
  timerState.leftMs = Math.max(0, timerState.endAt - Date.now());
  timerState.running = false;
  clearInterval(timerState.interval);
  timerState.interval = null;
  updateTimerDock();
}
function resumeRest() {
  if (timerState.done || timerState.leftMs <= 0) { startRest(state.settings.rest); return; }
  timerState.endAt = Date.now() + timerState.leftMs;
  timerState.running = true;
  if (!timerState.interval) timerState.interval = setInterval(tickTimer, 250);
  updateTimerDock();
}
function togglePause() { timerState.running ? pauseRest() : resumeRest(); }
function addRest(sec = 30) {
  if (timerState.done) { startRest(sec); return; }
  timerState.total += sec * 1000;
  timerState.leftMs += sec * 1000;
  if (timerState.running) timerState.endAt += sec * 1000;
  updateTimerDock();
}
function completeRest() {
  timerState.leftMs = 0;
  timerState.running = false;
  timerState.done = true;
  clearInterval(timerState.interval);
  timerState.interval = null;
  if (timerEls) timerEls.dock.classList.add('td-done');
  beep();
  updateTimerDock();
  toast('Rest complete', 'Time for the next set.', 'ok', 'check');
}
function stopRest() {
  timerState.running = false;
  timerState.done = false;
  timerState.leftMs = 0;
  clearInterval(timerState.interval);
  timerState.interval = null;
  if (timerEls) timerEls.dock.hidden = true;
  document.title = BASE_TITLE;
}
function buildTimerDock() {
  const time = h('span', { class: 'td-time', id: 'tdTime' }, '0:00');
  const label = h('span', { class: 'td-label', id: 'tdLabel' }, 'Rest');
  const fill = h('i', { id: 'tdFill' });
  const pause = h('button', { class: 'btn-soft', type: 'button', id: 'tdPause', onclick: togglePause }, 'Pause');
  const dock = h('div', { class: 'timer-dock', id: 'timerDock', hidden: true, 'aria-label': 'Rest timer' },
    h('div', { class: 'td-head' }, label, time,
      h('button', { class: 'td-close', type: 'button', 'aria-label': 'Close rest timer', onclick: stopRest }, icon('x', 14))),
    h('div', { class: 'td-bar' }, fill),
    h('div', { class: 'td-actions' },
      h('button', { class: 'btn-soft', type: 'button', onclick: () => addRest(30) }, '+30s'), pause));
  document.body.append(dock);
  timerEls = { dock, time, label, fill, pause };
}

/* ---------- plate calculator ---------- */
let plateDialog = null, plateTarget = null, plateBar = null, plateUnit = null, plateResult = null;

function computePlates() {
  if (!plateResult) return;
  const unit = state.unit;
  const bar = Math.max(0, Number(plateBar.value) || 0);
  const target = Math.max(0, Number(plateTarget.value) || 0);
  plateUnit.textContent = unit;

  if (!target) {
    plateResult.replaceChildren(h('p', { class: 'plate-empty' }, 'Enter a target weight to see the plates.'));
    return;
  }
  if (target < bar) {
    plateResult.replaceChildren(h('p', { class: 'warn' }, 'Target is below the ' + bar + ' ' + unit + ' bar.'));
    return;
  }

  const perSide = (target - bar) / 2;
  let rem = Math.round(perSide * 100) / 100;
  const used = [];
  for (const p of PLATES[unit]) {
    const n = Math.floor((rem + 1e-9) / p);
    if (n > 0) {
      used.push([p, n]);
      rem = Math.round((rem - n * p) * 100) / 100;
    }
  }
  const loaded = Math.round((target - rem * 2) * 100) / 100;
  const parts = [
    h('p', { class: 'eyebrow' }, 'Per side'),
    used.length
      ? h('div', { class: 'plate-line' }, used.map(([p, n]) =>
        h('span', { class: 'plate-chip' }, p + ' ' + unit, h('small', {}, '×' + n))))
      : h('p', { class: 'plate-empty' }, 'Just the bar — no plates needed.'),
    h('p', {}, 'Total: ', h('b', { class: 'plate-total' }, loaded + ' ' + unit))
  ];
  if (rem > 0.01) parts.push(h('p', { class: 'warn' }, 'Closest loadable is ' + loaded + ' ' + unit + ' — ' + Math.round(rem * 100) / 100 + ' ' + unit + ' short per side.'));
  plateResult.replaceChildren(...parts);
}
function openPlates() {
  if (!plateDialog) return;
  const unit = state.unit;
  plateUnit.textContent = unit;
  plateBar.value = state.settings.bar[unit];
  if (!plateTarget.value) plateTarget.value = unit === 'kg' ? 100 : 225;
  computePlates();
  plateDialog.showModal();
  plateTarget.focus();
  plateTarget.select();
}
function buildPlateDialog() {
  plateTarget = h('input', { type: 'number', min: 0, step: 'any', value: '', placeholder: 'e.g. 100', oninput: computePlates, 'aria-label': 'Target weight' });
  plateBar = h('input', { type: 'number', min: 0, step: 'any', value: state.settings.bar[state.unit], oninput: computePlates, onchange: ev => {
    const v = Math.max(0, Number(ev.target.value) || 0);
    state.settings.bar[state.unit] = v;
    ev.target.value = v;
    save();
  }, 'aria-label': 'Bar weight' });
  plateUnit = h('span', { class: 'pill accent' }, state.unit);
  plateResult = h('div', { class: 'section-gap', id: 'plateResult' });
  plateDialog = h('dialog', { class: 'modal', 'aria-labelledby': 'plateTitle' },
    h('div', { class: 'sheet-head' },
      h('div', {}, h('h2', { id: 'plateTitle' }, 'Plate calculator'),
        h('p', { class: 'muted small' }, 'What goes on each side of the bar.')),
      h('button', { class: 'modal-close', type: 'button', 'aria-label': 'Close', onclick: () => plateDialog.close() }, icon('x', 16))),
    h('div', { class: 'sheet-body' },
      h('label', {}, 'Target weight', plateTarget),
      h('label', {}, 'Bar weight', plateBar),
      h('div', { class: 'settings-box' }, h('h3', {}, 'Available plates'), h('p', {}, PLATES[state.unit].join(' · ') + ' ' + state.unit), plateResult)
    ));
  plateDialog.addEventListener('close', () => { plateTarget.value = ''; });
  document.body.append(plateDialog);
}

/* ---------- routine ---------- */
function templateRoutine(tpl) {
  return {
    type: tpl.type,
    pos: 0,
    days: tpl.days.map((d, i) => ({
      name: d.name,
      weekday: d.weekday != null ? d.weekday : i,
      exercises: d.ex.map(([name, sets, repMin, repMax]) => ({ id: uid(), name, sets, repMin, repMax, weight: 0 }))
    }))
  };
}
function applyTemplate(tpl) {
  state.routine = templateRoutine(tpl);
  state.targets = [];
  state.sessions = [];
  save();
  tab = 'today';
  animate = true;
  render();
  toast('Routine created', 'Tap Log on any exercise to record your first set.', 'ok', 'check');
}
function viewSetup() {
  const num = h('input', { type: 'number', min: 1, max: 7, value: 4, 'aria-label': 'Training days per week' });
  const type = h('select', { 'aria-label': 'Routine type' },
    h('option', { value: 'weekly' }, 'Weekly — workouts on specific weekdays'),
    h('option', { value: 'cycle' }, 'Cycle — Push, Pull, Legs, Rest, repeat'));
  return h('div', {},
    h('section', { class: 'card' },
      h('p', { class: 'eyebrow' }, 'Welcome'),
      h('h2', {}, 'Create your routine'),
      h('p', { class: 'muted' }, 'Pick a starter template or build one from scratch. You can rename, add, and reorder everything later.'),
      h('p', { class: 'muted' }, 'Starter routines'),
      h('div', { class: 'template-grid' }, TEMPLATES.map(t =>
        h('button', { class: 'template', type: 'button', onclick: () => applyTemplate(t) },
          h('b', {}, t.name), h('span', {}, t.desc)))),
    ),
    h('section', { class: 'card' },
      h('h2', {}, 'Build your own'),
      h('label', {}, 'How many training days per week?', num),
      h('label', {}, 'Routine type', type),
      h('button', { type: 'button', onclick: () => {
        const n = clamp(num.value, 1, 7);
        state.routine = {
          type: type.value,
          pos: 0,
          days: Array.from({ length: n }, (_, i) => ({ name: 'Day ' + (i + 1), weekday: i, exercises: [] }))
        };
        save(); render();
      } }, 'Create routine')));
}

function exRow(e, d) {
  const num = (k, lo, hi) => h('input', {
    type: 'number', min: lo, max: hi, value: e[k], 'aria-label': k, class: 'plain',
    onchange: ev => {
      e[k] = clamp(ev.target.value, lo, hi); ev.target.value = e[k];
      if (e.repMax < e.repMin) e.repMax = e.repMin;
      save(); render();
    }
  });
  const name = h('input', {
    class: 'exname', value: e.name, maxlength: 40, 'aria-label': 'Exercise name',
    onchange: ev => {
      const v = ev.target.value.trim().slice(0, 40);
      if (!v) { ev.target.value = e.name; return; }
      e.name = v; ev.target.value = v; save();
    }
  });
  const weight = h('input', {
    type: 'number', min: 0, max: 1000, step: 'any', value: e.weight, class: 'plain wide',
    'aria-label': 'Working weight', onchange: ev => {
      e.weight = wt(ev.target.value); ev.target.value = e.weight; save();
    }
  });
  return h('div', { class: 'row' }, name, h('div', { class: 'vals' },
    h('span', { class: 'fg' }, 'Sets', num('sets', 1, 20)),
    h('span', { class: 'fg' }, 'Reps', num('repMin', 1, 100), 'to', num('repMax', 1, 100)),
    h('span', { class: 'fg' }, 'Weight', weight, state.unit),
    h('button', { class: 'ghost', type: 'button', title: 'Remove exercise', onclick: () => {
      d.exercises = d.exercises.filter(x => x !== e); save(); render();
    } }, icon('x', 14))));
}

function addForm(d) {
  const name = h('input', { placeholder: 'Exercise name', list: 'suggest', maxlength: 40, 'aria-label': 'New exercise name' });
  const sets = h('input', { type: 'number', value: 3, min: 1, max: 20, 'aria-label': 'Sets' });
  const min = h('input', { type: 'number', value: 8, min: 1, max: 100, 'aria-label': 'Minimum reps' });
  const max = h('input', { type: 'number', value: 12, min: 1, max: 100, 'aria-label': 'Maximum reps' });
  const w = h('input', { type: 'number', value: 0, min: 0, step: 'any', 'aria-label': 'Starting weight' });
  const add = () => {
    const n = name.value.trim().slice(0, 40);
    if (!n) return name.focus();
    const lo = clamp(min.value, 1, 100);
    d.exercises.push({
      id: uid(), name: n, sets: clamp(sets.value, 1, 20), repMin: lo,
      repMax: Math.max(lo, clamp(max.value, 1, 100)), weight: wt(w.value)
    });
    save(); render();
  };
  name.addEventListener('keydown', ev => ev.key === 'Enter' && add());
  return h('div', { class: 'add-row' }, name, h('div', { class: 'vals' },
    h('span', { class: 'fg' }, 'Sets', sets),
    h('span', { class: 'fg' }, 'Reps', min, 'to', max),
    h('span', { class: 'fg' }, 'Weight', w, state.unit),
    h('button', { type: 'button', onclick: add }, icon('plus', 15), ' Add')));
}

function dayCard(d) {
  const r = state.routine;
  const name = h('input', {
    value: d.name, maxlength: 30, 'aria-label': 'Day name', class: 'exname',
    onchange: ev => { d.name = ev.target.value.trim().slice(0, 30) || d.name; ev.target.value = d.name; save(); }
  });
  const head = [name];
  if (r.type === 'weekly') {
    head.push(h('select', { value: d.weekday ?? 0, 'aria-label': 'Weekday', onchange: ev => { d.weekday = +ev.target.value; save(); } },
      WEEK.map((w, i) => h('option', { value: i }, w))));
  }
  if (r.days.length > 1) {
    head.push(h('button', { class: 'ghost', type: 'button', onclick: () => {
      if (confirm('Remove this day and its exercises?')) { r.days = r.days.filter(x => x !== d); save(); render(); }
    } }, 'Remove day'));
  }
  return h('section', { class: 'card' },
    h('div', { class: 'row' }, head),
    d.exercises.length ? d.exercises.map(e => exRow(e, d)) : empty('Rest day or no exercises yet.'),
    addForm(d));
}

function viewRoutine() {
  const r = state.routine;
  if (!r) return viewSetup();
  const totalEx = r.days.reduce((a, d) => a + d.exercises.length, 0);
  const totalSets = r.days.reduce((a, d) => a + d.exercises.reduce((x, e) => x + e.sets, 0), 0);
  return h('div', {},
    h('p', { class: 'muted' }, r.type === 'cycle'
      ? `Cycle routine: days repeat in order. ${r.days.length} days · ${totalEx} exercises · ${totalSets} planned sets.`
      : `Weekly routine: pick a weekday for each day. ${r.days.length} days · ${totalEx} exercises · ${totalSets} planned sets.`),
    h('div', { class: 'add-row' },
      h('button', { type: 'button', onclick: () => go('today') }, icon('calendar', 15), ' Go to today\'s workout'),
      h('span', { class: 'muted small' }, 'This page edits the template. Logging happens on Today.')),
    r.days.map(dayCard),
    h('div', { class: 'add-row' },
      h('button', { type: 'button', onclick: () => { r.days.push({ name: 'Rest', weekday: r.days.length % 7, exercises: [] }); save(); render(); } }, icon('plus', 15), ' Add day'),
      h('button', { class: 'ghost', type: 'button', onclick: () => {
        if (confirm('Start over? This deletes your routine and targets (your overload history stays).')) {
          state.routine = null; state.targets = []; state.sessions = []; save(); render();
        }
      } }, 'Start over')));
}

/* ---------- overload ---------- */
function overloadRow(e, custom) {
  const step = state.unit === 'kg' ? 2.5 : 5;
  const inp = h('input', { type: 'number', min: 0, step: 'any', placeholder: 'New weight', 'aria-label': 'New weight for ' + e.name });
  const go = w => {
    w = wt(w);
    if (w <= e.weight) return alert('New weight must be higher than ' + e.weight + ' ' + state.unit + '.');
    const before = earned(), old = e.weight;
    const open = state.targets.filter(t => t.exId === e.id && e.weight < t.goal);
    state.log.push({ id: uid(), exId: e.id, name: e.name, from: old, to: w, date: today(), initial: old === 0 });
    if (!custom) e.weight = w;
    save(); render();
    const fresh = earned().filter(n => !before.includes(n));
    const gain = '+' + +(w - old).toFixed(2) + ' ' + state.unit + ' on ' + e.name;
    if (open.some(t => w >= t.goal)) celebrate('Target hit!', gain);
    else if (fresh.length) celebrate('Badge unlocked: ' + fresh[0], gain);
    else celebrate('Overload!', gain);
  };
  inp.addEventListener('keydown', ev => ev.key === 'Enter' && go(inp.value));
  return h('div', { class: 'row' }, h('b', {}, e.name),
    h('span', { class: 'pill' }, custom
      ? (e.sets
        ? 'Last: ' + e.sets + ' × ' + e.reps + ' @ ' + e.lastWeight + ' ' + state.unit + ' · ' + ago(e.lastDate)
        : 'Current: ' + e.weight + ' ' + state.unit)
      : e.sets + ' × ' + e.repMin + '–' + e.repMax + ' @ ' + e.weight + ' ' + state.unit),
    custom && e.lastWeight > 0 && e.weight > e.lastWeight ? h('span', { class: 'pill accent' }, 'Now: ' + e.weight + ' ' + state.unit) : '',
    h('div', { class: 'vals' }, inp,
      h('button', { type: 'button', onclick: () => go(inp.value) }, 'Overload'),
      h('button', { class: 'btn-soft', type: 'button', onclick: () => go(e.weight + step) }, '+' + step)));
}

function viewOverload() {
  const days = state.routine ? state.routine.days.filter(d => d.exercises.length) : [];
  const custom = customExercises();
  if (!days.length && !custom.length) return empty('Add exercises in the Routine tab or log one today first.');
  return h('div', {},
    h('p', { class: 'muted' }, 'Bump a working weight when you beat your rep target. Every increase is written to your overload history.'),
    days.map(d => h('section', { class: 'card' }, h('h2', {}, d.name),
      d.exercises.map(e => overloadRow(e, false)))),
    custom.length ? h('section', { class: 'card' }, h('h2', {}, 'Session exercises'),
      h('p', { class: 'muted' }, 'Logged in Today but not in your routine. Bump these here too — your routine stays untouched.'),
      custom.map(e => overloadRow(e, true))) : '');
}

/* ---------- sessions, streak, today ---------- */
const sess = () => state.sessions.find(x => x.date === today());

function current() {
  const r = state.routine; if (!r) return null;
  if (r.type === 'cycle') return r.days.length ? r.days[(r.pos || 0) % r.days.length] : null;
  return r.days.find(d => d.weekday === weekdayOf(today())) || null;
}
const todayDay = () => {
  const s = sess(), r = state.routine;
  return s && r && r.days[s.di] ? r.days[s.di] : current();
};
function logSession(kind, d = current()) {
  const r = state.routine;
  if (!r || state.sessions.some(x => x.date === today())) return;
  const before = earned();
  state.sessions.push({
    date: today(), day: d ? d.name : 'Rest',
    di: d ? r.days.indexOf(d) : -1, kind, work: !!(d && d.exercises.length)
  });
  if (r.type === 'cycle' && kind !== 'push' && r.days.length) r.pos = ((r.pos || 0) + 1) % r.days.length;
  save(); render();
  if (kind !== 'done') return;
  const fresh = earned().filter(n => !before.includes(n));
  celebrate(fresh.length ? 'Badge unlocked: ' + fresh[0] : 'Workout done!', 'Streak: ' + streakInfo().cur);
}
function streakInfo() {
  const r = state.routine, out = [];
  if (r && r.type === 'cycle') {
    for (const x of state.sessions) {
      if (x.kind === 'skip') out.push(0);
      else if (x.kind === 'done' && x.work) out.push(1);
    }
  } else if (r) {
    const done = new Set(state.sessions.filter(x => x.kind === 'done').map(x => x.date));
    const first = [...done].sort()[0];
    if (first) for (let d = first; d <= today(); d = addDays(d, 1)) {
      const planned = r.days.some(x => x.weekday === weekdayOf(d) && x.exercises.length);
      if (done.has(d)) out.push(1);
      else if (planned && d < today()) out.push(0);
    }
  }
  let run = 0, best = 0;
  for (const o of out) { run = o ? run + 1 : 0; best = Math.max(best, run); }
  return { cur: run, best };
}

function logWork(e, sets, reps, w) {
  const d = todayDay();
  if (!d) return;
  const first = !sess();
  sets = clamp(sets, 1, 50); reps = clamp(reps, 1, 200); w = wt(w);
  const up = w > e.weight;
  if (up) state.log.push({ id: uid(), exId: e.id, name: e.name, from: e.weight, to: w, date: today(), initial: e.weight === 0 });
  e.weight = w;
  state.work.push({ id: uid(), date: today(), exId: e.id, name: e.name, sets, reps, weight: w });
  if (first) {
    logSession('done', d);
    const s = sess();
    if (s) { s.auto = true; save(); }
  } else {
    save(); render();
    if (up) celebrate('Overload!', e.name + ' up to ' + w + ' ' + state.unit);
    else toast('Set logged', e.name + ' · ' + sets + ' × ' + reps + ' @ ' + w + ' ' + state.unit, 'ok', 'check');
  }
}

/* Session edits touch state.work only — never the routine template. */
function ensureSessionForWork(d = todayDay()) {
  const r = state.routine;
  const s = sess();
  if (s) {
    const wasPush = s.kind === 'push';
    if (s.kind !== 'done') s.kind = 'done';
    s.work = true;
    if (wasPush) {
      s.wasPush = true;
      if (r && r.type === 'cycle' && r.days.length) r.pos = ((r.pos || 0) + 1) % r.days.length;
    }
    if (!s.day || s.day === 'Rest') s.day = d ? d.name : 'Freestyle';
    return;
  }
  state.sessions.push({
    date: today(), day: d ? d.name : 'Freestyle',
    di: (r && d) ? r.days.indexOf(d) : -1, kind: 'done', work: true, auto: true
  });
  if (r && r.type === 'cycle' && r.days.length) r.pos = ((r.pos || 0) + 1) % r.days.length;
}

function addWorkEntry(data) {
  const name = String(data.name || '').trim().slice(0, 40);
  if (!name) return false;
  const sets = clamp(data.sets, 1, 50);
  const reps = clamp(data.reps, 1, 200);
  const weight = wt(data.weight);
  const { linked, exId } = resolveExercise(name);
  state.work.push({
    id: uid(), date: today(), exId,
    name, sets, reps, weight, custom: !linked
  });
  ensureSessionForWork();
  save(); render();
  toast('Added to today', name + ' · ' + sets + ' × ' + reps + ' @ ' + weight + ' ' + state.unit, 'ok', 'check');
  return true;
}

function updateWorkEntry(id, data) {
  const w = state.work.find(x => x.id === id);
  if (!w) return;
  const name = String(data.name || '').trim().slice(0, 40);
  if (name) {
    w.name = name;
    const { linked, exId } = resolveExercise(name);
    w.exId = exId;
    w.custom = !linked;
  }
  w.sets = clamp(data.sets, 1, 50);
  w.reps = clamp(data.reps, 1, 200);
  w.weight = wt(data.weight);
  save(); render();
  toast('Session updated', w.name + ' · ' + w.sets + ' × ' + w.reps + ' @ ' + w.weight + ' ' + state.unit, 'ok', 'check');
}

function removeWorkEntry(id) {
  const i = state.work.findIndex(x => x.id === id);
  if (i < 0) return;
  const [w] = state.work.splice(i, 1);
  // If the session editor created today's session and the last entry is gone,
  // put the day back exactly how it was (including the routine position).
  if (w.date === today() && !workOn(today()).length) {
    const s = sess();
    if (s && s.auto) {
      if (state.routine && state.routine.type === 'cycle' && s.di >= 0) state.routine.pos = s.di;
      state.sessions = state.sessions.filter(x => x !== s);
    } else if (s) {
      s.work = false;
      if (s.wasPush) {
        s.kind = 'push';
        delete s.wasPush;
        if (state.routine && state.routine.type === 'cycle' && s.di >= 0) state.routine.pos = s.di;
      }
    }
  }
  save(); render();
  toast('Removed from session', w.name + ' no longer counts today.', 'ok', 'trash');
}

/* Add/edit dialog for the actual session log. */
let workDialog = null, workForm = null, workTitle = null, workSub = null;
let workName = null, workSets = null, workReps = null, workWeight = null, workUnit = null, workDelete = null;
let workEditId = null;

function buildWorkDialog() {
  workName = h('input', { type: 'text', maxlength: 40, placeholder: 'e.g. Incline Dumbbell Press', 'aria-label': 'Exercise name', list: 'suggest' });
  workSets = h('input', { type: 'number', min: 1, max: 50, value: 3, 'aria-label': 'Sets' });
  workReps = h('input', { type: 'number', min: 1, max: 200, value: 10, 'aria-label': 'Reps' });
  workWeight = h('input', { type: 'number', min: 0, step: 'any', value: 0, 'aria-label': 'Weight' });
  workUnit = h('span', {}, ' (' + state.unit + ')');
  workTitle = h('h2', { id: 'workTitle' }, 'Add exercise');
  workSub = h('p', { class: 'muted small' }, '');
  workDelete = h('button', { class: 'ghost', type: 'button', onclick: deleteWorkFromDialog }, icon('trash', 15), ' Delete');
  workForm = h('form', { class: 'sheet-body', onsubmit: ev => { ev.preventDefault(); submitWorkDialog(); } },
    h('label', {}, 'Exercise name', workName),
    h('div', { class: 'form-grid' },
      h('label', {}, 'Sets', workSets),
      h('label', {}, 'Reps', workReps),
      h('label', {}, 'Weight', workUnit, workWeight)),
    h('p', { class: 'muted small' }, 'Changes today\'s session only. Your routine, exercise order and overload history stay untouched.'),
    h('div', { class: 'dialog-actions' }, workDelete, h('span', { class: 'spacer' }),
      h('button', { class: 'btn-soft', type: 'button', onclick: () => workDialog.close() }, 'Cancel'),
      h('button', { type: 'submit' }, 'Save')));
  workDialog = h('dialog', { class: 'modal', 'aria-labelledby': 'workTitle' },
    h('div', { class: 'sheet-head' }, h('div', {}, workTitle, workSub),
      h('button', { class: 'modal-close', type: 'button', 'aria-label': 'Close', onclick: () => workDialog.close() }, icon('x', 16))),
    workForm);
  workDialog.addEventListener('close', () => { workEditId = null; });
  document.body.append(workDialog);
}

function openWorkDialog(id = null) {
  if (!workDialog) buildWorkDialog();
  workEditId = id || null;
  const w = id ? state.work.find(x => x.id === id) : null;
  workTitle.textContent = w ? 'Edit session entry' : 'Add exercise';
  workSub.textContent = w ? 'Correct what you actually did. Your routine stays the same.' : 'Record something you did today, even if it is not in the plan.';
  workName.value = w ? w.name : '';
  workSets.value = w ? w.sets : 3;
  workReps.value = w ? w.reps : 10;
  workWeight.value = w ? w.weight : 0;
  workUnit.textContent = ' (' + state.unit + ')';
  workDelete.hidden = !w;
  workDialog.showModal();
  workName.focus();
  workName.select();
}

function submitWorkDialog() {
  const name = workName.value.trim();
  if (!name) {
    workName.focus();
    toast('Name needed', 'Give the exercise a name first.', 'warn', 'info');
    return;
  }
  const data = { name, sets: workSets.value, reps: workReps.value, weight: workWeight.value };
  const editing = workEditId;
  workDialog.close();
  if (editing) updateWorkEntry(editing, data);
  else addWorkEntry(data);
}

function deleteWorkFromDialog() {
  const id = workEditId;
  const w = state.work.find(x => x.id === id);
  if (!w) return;
  if (!confirm('Remove "' + w.name + '" from your session log? Your routine will not change.')) return;
  workDialog.close();
  removeWorkEntry(id);
}

function sessionCard() {
  const entries = workOn(today());
  const total = entries.reduce((a, x) => a + x.sets, 0);
  return h('section', { class: 'card' },
    h('div', { class: 'card-head' },
      h('div', {},
        h('h2', {}, 'Today\'s session'),
        h('p', { class: 'muted' }, entries.length
          ? total + ' sets logged. Edit anything that does not match what you actually did.'
          : 'Add exercises you did, even if they are not in the plan.')),
      h('button', { class: 'btn btn-sm', type: 'button', onclick: () => openWorkDialog() }, icon('plus', 16), ' Add exercise')),
    entries.length
      ? entries.map(w => h('div', { class: 'row session-row' },
          h('div', { class: 'session-name' },
            h('b', {}, w.name),
            h('span', { class: 'muted small' }, w.sets + ' × ' + w.reps + ' @ ' + w.weight + ' ' + state.unit)),
          h('span', { class: 'pill accent' }, (w.sets * w.reps) + ' reps'),
          h('button', { class: 'btn-soft btn-sm', type: 'button', 'aria-label': 'Edit ' + w.name, onclick: () => openWorkDialog(w.id) }, icon('edit', 15), ' Edit')))
      : empty('Nothing logged yet today.'),
    h('p', { class: 'muted small section-gap' }, 'Edits here update today\'s log only — your routine and past overload history stay unchanged.'));
}

function exLogRow(e) {
  const sets = h('input', { type: 'number', min: 1, max: 50, value: e.sets, 'aria-label': 'Sets for ' + e.name });
  const reps = h('input', { type: 'number', min: 1, max: 200, value: e.repMax, 'aria-label': 'Reps for ' + e.name });
  const w = h('input', { type: 'number', min: 0, step: 'any', value: e.weight, 'aria-label': 'Weight for ' + e.name });
  const did = state.work.filter(x => x.exId === e.id && x.date === today()).reduce((a, x) => a + x.sets, 0);
  const prior = state.work.filter(x => x.exId === e.id && x.date < today()).at(-1);
  const hint = did
    ? h('span', { class: 'pill ok' }, did + ' / ' + e.sets + ' sets today')
    : prior
      ? h('span', { class: 'pill' }, 'Last: ' + prior.weight + ' ' + state.unit + ' × ' + prior.reps + ' · ' + ago(prior.date))
      : h('span', { class: 'pill' }, 'No history yet');
  return h('div', { class: 'row' }, h('b', {}, e.name), hint,
    h('div', { class: 'vals' },
      h('span', { class: 'fg' }, 'Sets', sets),
      h('span', { class: 'fg' }, 'Reps', reps),
      h('span', { class: 'fg' }, 'Weight', w, state.unit),
      h('button', { type: 'button', onclick: () => logWork(e, sets.value, reps.value, w.value) }, 'Log')));
}

function statTile(ico, label, value, hint) {
  return h('div', { class: 'stat' },
    h('span', { class: 'stat-ico' }, icon(ico, 17)),
    h('span', { class: 'stat-val' }, String(value)),
    h('span', { class: 'stat-label' }, label),
    hint ? h('span', { class: 'stat-hint' }, hint) : '');
}

function timerCard() {
  const presets = [60, 90, 120, 180];
  return h('section', { class: 'card' },
    h('div', { class: 'card-head' },
      h('div', {}, h('h2', {}, 'Rest timer'), h('p', { class: 'muted' }, 'Counts down in the background, even when you switch tabs.')),
      h('span', { class: 'pill accent' }, icon('clock', 13), ' default ' + fmtTime(state.settings.rest))),
    h('div', { class: 'row timer-row' },
      h('div', { class: 'timer-presets' }, presets.map(sec =>
        h('button', { class: 'chip' + (sec === state.settings.rest ? ' active' : ''), type: 'button', onclick: () => {
          state.settings.rest = sec; save(); startRest(sec);
        } }, sec + 's'))),
      h('button', { class: 'btn-soft', type: 'button', onclick: () => startRest(state.settings.rest) },
        icon('clock', 15), ' Start ' + fmtTime(state.settings.rest))));
}

function viewToday() {
  const r = state.routine;
  if (!r) return empty('Create a routine first.');
  const s = sess(), d = todayDay(), work = !!(d && d.exercises.length);
  const ws = weekStart();
  const sessionsWeek = state.sessions.filter(x => x.kind === 'done' && x.work && x.date >= ws).length;
  const setsWeek = state.work.filter(x => x.date >= ws).reduce((a, x) => a + x.sets, 0);
  const upsWeek = state.log.filter(x => x.date >= ws && isOverload(x)).length;
  const planned = d ? d.exercises.reduce((a, e) => a + e.sets, 0) : 0;
  const doneSets = state.work.filter(x => x.date === today()).reduce((a, x) => a + x.sets, 0);
  const pct = planned ? Math.min(100, Math.round(doneSets / planned * 100)) : 0;
  const dateLabel = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  const next = r.type === 'cycle' && r.days.length ? r.days[(r.pos || 0) % r.days.length].name : '';

  const ring = h('div', { class: 'mini-ring' },
    h('div', { class: 'ring-copy' }, h('b', {}, doneSets + '/' + planned), h('small', {}, 'sets')));
  ring.style.setProperty('--p', pct);

  const extra = [];
  if (s) {
    const msg = s.kind === 'done'
      ? 'Day complete.' + (next ? ' Next up: ' + next + '.' : '')
      : s.kind === 'push'
        ? 'Pushed to the next day. Same workout waits for you.' + (next ? ' Next up: ' + next + '.' : '')
        : 'Skipped today.' + (next ? ' Next up: ' + next + '.' : '');
    extra.push(h('p', { class: s.kind === 'done' ? 'done' : s.kind === 'skip' ? 'miss' : 'muted' }, msg));
  } else if (r.type === 'cycle') {
    extra.push(h('div', { class: 'row' },
      work ? '' : h('button', { class: 'btn-soft', type: 'button', onclick: () => logSession('done', d) }, 'Rest day done'),
      h('button', { class: 'btn-soft', type: 'button', onclick: () => logSession('push', d) }, 'Push to next day'),
      h('button', { class: 'ghost', type: 'button', onclick: () => logSession('skip', d) }, 'Skip day')));
  } else if (!d) {
    extra.push(empty('Nothing scheduled today. In weekly routines, missed days are simply skipped.'));
  } else if (!work) {
    extra.push(h('div', { class: 'row' },
      h('button', { class: 'btn-soft', type: 'button', onclick: () => logSession('done', d) }, 'Mark rest day')));
  }

  const show = work && (!s || s.kind === 'done');
  return h('div', {},
    h('div', { class: 'stats' },
      statTile('flame', 'Current streak', streakInfo().cur, 'best ' + streakInfo().best),
      statTile('dumbbell', 'Sets this week', setsWeek, 'since Monday'),
      statTile('trend', 'Overloads', upsWeek, 'this week'),
      statTile('check', 'Workouts', sessionsWeek, 'this week')),
    h('section', { class: 'card' },
      h('div', { class: 'today-head' },
        h('div', {},
          h('p', { class: 'eyebrow' }, dateLabel),
          h('h2', {}, d ? d.name : 'Rest day'),
          h('p', { class: 'muted' }, work
            ? 'Log any exercise and the day counts as done. Weight can go down too.'
            : 'No exercises planned. Recover well.')),
        work ? ring : h('span', { class: 'pill accent' }, icon('check', 13), 'Recovery')),
      show ? d.exercises.map(exLogRow) : '',
      extra,
      work ? h('p', { class: 'muted small section-gap' }, 'Tap a number to adjust it before logging. Your last set is shown as a hint.') : ''),
    sessionCard(),
    work ? timerCard() : '');
}

/* ---------- milestones ---------- */
const LEVELS = ['Amateur', 'Rookie', 'Intermediate', 'Advanced', 'Elite', 'Legend'];
const lvl = (v, th) => th.filter(t => v >= t).length - 1;
const EXTH = [1, 5, 10, 20, 40, 80];
const CATS = [
  { id: 'Overloads', unit: 'overloads', th: [1, 10, 25, 50, 100, 250], val: () => state.log.filter(isOverload).length, inside: true },
  { id: 'Training days', unit: 'days', th: [1, 5, 15, 30, 60, 100], val: () => new Set(state.work.map(w => w.date)).size },
  { id: 'Weight gained', unit: '#', th: [5, 25, 50, 100, 250, 500], val: () => Math.round(state.log.filter(isOverload).reduce((a, l) => a + (l.to - l.from), 0) * 10) / 10 },
  { id: 'Workout streak', unit: 'in a row', th: [3, 7, 15, 30, 60, 100], val: () => streakInfo().best },
  { id: 'Targets hit', unit: 'targets', th: [1, 3, 5, 10, 20, 40], val: () => state.targets.filter(t => { const e = exerciseById(t.exId); return e && e.weight >= t.goal; }).length },
  { id: 'Workouts done', unit: 'workouts', th: [1, 10, 25, 50, 100, 200], val: () => state.sessions.filter(x => x.kind === 'done' && x.work).length }
];
const uni = c => (c.unit === '#' ? state.unit : c.unit);
const earned = () => CATS.map(c => [c, lvl(c.val(), c.th)]).filter(([, l]) => l >= 0).map(([c, l]) => c.id + ': ' + LEVELS[l]);

function exGroups() {
  const m = new Map();
  for (const l of state.log) {
    if (!isOverload(l)) continue;
    const k = exKey(l.name);
    if (!k) continue;
    const g = m.get(k) || { key: k, name: l.name, rows: [] };
    g.name = l.name; g.rows.push(l); m.set(k, g);
  }
  return [...m.values()].sort((a, b) => b.rows.length - a.rows.length);
}
function mBadge(title, value, th, sub, onclick) {
  const l = lvl(value, th);
  return h('button', { type: 'button', class: 'mb ' + (l < 0 ? 'lvx' : 'lv' + l), onclick },
    h('small', {}, title), h('span', { class: 'mnum' }, String(value)),
    h('span', { class: 'mlv' }, l < 0 ? 'Locked' : LEVELS[l]), sub ? h('small', {}, sub) : '');
}
function ladder(value, th, unit) {
  const l = lvl(value, th), nxt = th[l + 1], base = l < 0 ? 0 : th[l];
  const fill = h('i');
  fill.style.width = (nxt === undefined ? 100 : Math.max(0, Math.min(100, Math.round((value - base) / (nxt - base) * 100)))) + '%';
  return h('div', {},
    nxt === undefined
      ? h('p', { class: 'done' }, 'Max level reached')
      : h('p', {}, 'Next: ' + LEVELS[l + 1] + ' at ' + nxt + ' ' + unit + ' (' + +(nxt - value).toFixed(2) + ' to go)'),
    h('div', { class: 'bar2' }, fill),
    LEVELS.map((n, i) => h('div', { class: 'row' },
      h('span', { class: 'dotl lv' + i }), h('b', {}, n),
      h('span', {}, th[i] + ' ' + unit),
      l >= i ? h('span', { class: 'done' }, 'reached') : '')));
}

let mOpen = null;
function viewMilestones() {
  const open = id => () => { mOpen = id; animate = false; render(); };
  const out = [h('div', { class: 'mgrid' }, CATS.map(c => mBadge(c.id, c.val(), c.th, '', open(c.id))))];
  const cat = CATS.find(c => c.id === mOpen), groups = exGroups();
  if (cat) {
    out.push(h('section', { class: 'card' }, h('h2', {}, cat.id), ladder(cat.val(), cat.th, uni(cat))));
    if (cat.inside) {
      out.push(h('section', { class: 'card' }, h('h2', {}, 'Inside: each exercise'),
        groups.length
          ? h('div', { class: 'mgrid' }, groups.map(g => mBadge(g.name, g.rows.length, EXTH,
            allExercises().some(e => exKey(e.name) === g.key) ? '' : 'not in routine', open('ex:' + g.key))))
          : empty('No overloads yet.')));
      out.push(h('section', { class: 'card' }, h('h2', {}, 'Recent overloads'),
        state.log.filter(isOverload).length
          ? [...state.log].filter(isOverload).reverse().slice(0, 15).map(l => h('div', { class: 'row' },
            h('span', { class: 'muted' }, l.date), h('b', {}, l.name),
            h('span', { class: 'plus' }, l.from + ' → ' + l.to + ' ' + state.unit)))
          : empty('Nothing yet.')));
    }
  } else if (mOpen && mOpen.startsWith('ex:')) {
    const g = groups.find(x => 'ex:' + x.key === mOpen);
    if (g) out.push(h('section', { class: 'card' },
      h('button', { class: 'btn-soft', type: 'button', onclick: open('Overloads') }, icon('arrowLeft', 15), ' Back to Overloads'),
      h('h2', { class: 'section-gap' }, g.name),
      h('p', { class: 'muted' }, 'Total gained: ' + +g.rows.reduce((a, l) => a + (l.to - l.from), 0).toFixed(2) + ' ' + state.unit + '. History is kept even if you remove this exercise.'),
      ladder(g.rows.length, EXTH, 'overloads'),
      h('h2', {}, 'History'),
      [...g.rows].reverse().map(l => h('div', { class: 'row' },
        h('span', { class: 'muted' }, l.date),
        h('span', {}, l.from + ' → ' + l.to + ' ' + state.unit),
        h('span', { class: 'plus' }, '+' + +(l.to - l.from).toFixed(2))))));
  } else {
    out.push(empty('Tap a badge to see its next level. Open Overloads to go inside each exercise.'));
  }
  return h('div', {}, out);
}

/* ---------- graphs ---------- */
function barChart(data, suffix = '') {
  const W = 600, row = 30, L = 150, R = 70, max = Math.max(...data.map(d => d.value), 1);
  return svg('svg', { viewBox: '0 0 ' + W + ' ' + (data.length * row + 10), class: 'chart', role: 'img', 'aria-label': 'Bar chart' },
    data.map((d, i) => {
      const y = i * row + 5, w = Math.max((W - L - R) * d.value / max, 2);
      return svg('g', {},
        svg('text', { x: L - 8, y: y + 15, class: 'lbl', 'text-anchor': 'end' }, d.label.slice(0, 22)),
        svg('rect', { x: L, y, width: w, height: row - 10, rx: 4, class: 'bar' }),
        svg('text', { x: L + w + 6, y: y + 15, class: 'val' }, d.value + suffix));
    }));
}
function lineChart(pts) {
  const W = 600, H = 260, L = 48, R = 16, T = 14, B = 30;
  const vs = pts.map(p => p.v), lo = Math.min(...vs), span = (Math.max(...vs) - lo) || 1;
  const t0 = pts[0].t, tr = (pts[pts.length - 1].t - t0) || 1;
  const X = p => L + (p.t - t0) / tr * (W - L - R), Y = p => T + (1 - (p.v - lo) / span) * (H - T - B);
  const grid = [0, 1, 2, 3].map(i => {
    const y = T + (1 - i / 3) * (H - T - B);
    return svg('g', {},
      svg('line', { x1: L, x2: W - R, y1: y, y2: y, class: 'grid' }),
      svg('text', { x: L - 6, y: y + 4, class: 'lbl', 'text-anchor': 'end' }, String(+(lo + span * i / 3).toFixed(1))));
  });
  return svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img', 'aria-label': 'Line chart' }, grid,
    svg('polyline', { points: pts.map(p => X(p) + ',' + Y(p)).join(' '), class: 'line', pathLength: 1 }),
    pts.map(p => svg('circle', { cx: X(p), cy: Y(p), r: 4, class: 'dot' }, svg('title', {}, p.label + ': ' + p.v + ' ' + state.unit))),
    svg('text', { x: L, y: H - 8, class: 'lbl' }, pts[0].label),
    svg('text', { x: W - R, y: H - 8, class: 'lbl', 'text-anchor': 'end' }, pts[pts.length - 1].label));
}

let gKind = 'progress', gEx = null;
const GRAPHS = {
  progress: 'Weight over time (one exercise)',
  count: 'Overloads per exercise',
  recent: 'Days since last overload',
  strongest: 'Strongest lifts (current weight)'
};
function viewGraphs() {
  const exs = exerciseCatalog();
  if (!exs.length) return empty('Add exercises in the Routine tab or log one today first.');
  if (!exs.some(e => e.id === gEx)) gEx = exs[0].id;
  const controls = [h('select', { value: gKind, 'aria-label': 'Graph type', onchange: ev => { gKind = ev.target.value; render(); } },
    Object.entries(GRAPHS).map(([k, v]) => h('option', { value: k }, v)))];
  const overloadsOf = e => state.log.filter(l => l.exId === e.id && isOverload(l));
  let chart, note = '';
  if (gKind === 'progress') {
    controls.push(h('select', { value: gEx, 'aria-label': 'Exercise', onchange: ev => { gEx = ev.target.value; render(); } },
      exs.map(e => h('option', { value: e.id }, e.name))));
    const series = weightSeries(exs.find(e => e.id === gEx));
    if (series.length) {
      const t = d => new Date(d + 'T00:00:00').getTime();
      const pts = series.map(s => ({ t: t(s.date), v: s.v, label: s.date }));
      if (pts.length === 1) pts.unshift({ t: pts[0].t - 864e5, v: pts[0].v, label: 'Start' });
      chart = lineChart(pts);
    }
  } else if (gKind === 'count') {
    chart = barChart(exs.map(e => ({ label: e.name, value: overloadsOf(e).length })).sort((a, b) => b.value - a.value), '×');
  } else if (gKind === 'recent') {
    const data = exs.filter(e => overloadsOf(e).length).map(e => ({
      label: e.name,
      value: Math.round((new Date(today()) - new Date(overloadsOf(e).at(-1).date)) / 864e5)
    })).sort((a, b) => b.value - a.value);
    if (data.length) chart = barChart(data, 'd');
    note = 'Longer bar = longer since you last overloaded it. Exercises never overloaded are left out.';
  } else {
    chart = barChart(exs.map(e => ({ label: e.name, value: e.weight })).sort((a, b) => b.value - a.value), ' ' + state.unit);
  }
  return h('section', { class: 'card' }, h('h2', {}, GRAPHS[gKind]), h('div', { class: 'row' }, controls),
    chart || empty('No overload data for this graph yet.'), note ? empty(note) : '');
}

/* ---------- progress by muscle group ---------- */
const GROUPS = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Core', 'Forearms'];
const PAL = ['#ff5a36', '#ff9f1c', '#ffd166', '#2dd4bf', '#0ea5e9', '#7c5cff', '#ec4899', '#84cc16', '#14b8a6', '#f59e0b', '#a855f7', '#f43f5e', '#38bdf8', '#fbbf24'];
const GDICT = [
  [/forearm|wrist|grip/, 'Forearms'],
  [/romanian|rdl|stiff.?leg|leg curl|hamstring/, 'Hamstrings'], [/hip thrust|glute/, 'Glutes'],
  [/squat|lunge|leg press|leg extension/, 'Quads'], [/calf/, 'Calves'], [/deadlift/, 'Back'], [/curl/, 'Biceps'],
  [/incline|bench|chest|push.?up|fly|flye|pec/, 'Chest'], [/dip|tricep|pushdown|skull|extension/, 'Triceps'],
  [/shoulder|overhead press|military|lateral|front raise|face pull|rear delt|shrug/, 'Shoulders'],
  [/pull.?up|chin.?up|pulldown|row|\blat\b/, 'Back'], [/crunch|sit.?up|plank|leg raise|\bab/, 'Core']
];
function normGroup(v) {
  const t = String(v || '').trim().replace(/\s+/g, ' ');
  if (!t) return '';
  const known = GROUPS.find(g => g.toLowerCase() === t.toLowerCase());
  return known || t.replace(/(^|\s)\S/g, s => s.toUpperCase());
}
function guessOf(name) {
  const m = GDICT.find(d => d[0].test(name.trim().toLowerCase()));
  return m ? m[1] : null;
}
function groupOf(name) {
  return normGroup(state.groups[exKey(name)]) || guessOf(name);
}
function groupColor(name) {
  if (name === 'Unassigned') return '#94a3b8';
  const i = GROUPS.indexOf(name);
  if (i >= 0) return PAL[i % PAL.length];
  let x = 0;
  for (const c of name) x = (x * 31 + c.charCodeAt(0)) % 997;
  const extra = PAL.length - GROUPS.length;
  return extra > 0 ? PAL[GROUPS.length + (x % extra)] : PAL[x % PAL.length];
}
function groupOptions() {
  const custom = [...new Set(Object.values(state.groups).map(normGroup).filter(g => g && !GROUPS.includes(g)))].sort();
  return GROUPS.concat(custom);
}
function doughnut(items, total) {
  const R = 70, C = 2 * Math.PI * R; let off = 0;
  return svg('svg', { viewBox: '0 0 200 200', class: 'donut', role: 'img', 'aria-label': 'Sets per muscle group' },
    svg('circle', { cx: 100, cy: 100, r: R, class: 'ring' }),
    items.map(it => {
      const len = C * it.sets / total;
      const el = svg('circle', {
        cx: 100, cy: 100, r: R, class: 'seg', stroke: it.color,
        'stroke-dasharray': len + ' ' + (C - len), 'stroke-dashoffset': -off,
        transform: 'rotate(-90 100 100)'
      }, svg('title', {}, it.name + ': ' + it.sets + ' sets'));
      off += len;
      return el;
    }),
    svg('text', { x: 100, y: 102, class: 'dnum', 'text-anchor': 'middle' }, String(total)),
    svg('text', { x: 100, y: 122, class: 'dlbl', 'text-anchor': 'middle' }, 'sets'));
}
let pRange = 'week';
function viewProgress() {
  const from = pRange === 'total' ? '' : addDays(today(), pRange === 'week' ? -6 : -29);
  const rows = state.work.filter(x => x.date >= from), by = {};
  for (const x of rows) {
    const g = groupOf(x.name);
    by[g || 'Unassigned'] = (by[g || 'Unassigned'] || 0) + x.sets;
  }
  const total = Object.values(by).reduce((a, b) => a + b, 0);
  const items = Object.entries(by).sort((a, b) => b[1] - a[1]).map(([name, sets]) =>
    ({ name, sets, color: groupColor(name) }));
  const days = new Set(rows.map(x => x.date)).size, ups = state.log.filter(l => l.date >= from && isOverload(l)).length;
  const periods = h('div', { class: 'row' },
    [['week', 'Weekly'], ['month', 'Monthly'], ['total', 'All time']].map(([k, n]) =>
      h('button', { class: 'chip' + (k === pRange ? ' active' : ''), type: 'button', onclick: () => { pRange = k; animate = false; render(); } }, n)));
  const legend = items.map(it => {
    const sw = h('i', { class: 'sw' }); sw.style.background = it.color;
    return h('div', { class: 'row' }, sw, h('b', {}, it.name), h('span', {}, it.sets + ' sets'),
      h('span', { class: 'muted' }, Math.round(it.sets / total * 100) + '%'));
  });
  return h('div', {}, periods,
    h('div', { class: 'stats' },
      statTile('list', 'Sets logged', total, pRange === 'week' ? 'last 7 days' : pRange === 'month' ? 'last 30 days' : 'all time'),
      statTile('calendar', 'Training days', days, 'with logged sets'),
      statTile('trend', 'Overloads', ups, 'in this period')),
    h('section', { class: 'card' },
      h('h2', {}, 'Sets per muscle group'),
      total ? h('div', { class: 'dwrap' }, doughnut(items, total), h('div', { class: 'dleg' }, legend))
        : empty('No sets logged in this period. Log exercises in the Today tab.')),
    muscleEditor());
}
function muscleEditor() {
  const names = new Map();
  for (const x of state.work) { const k = exKey(x.name); if (k) names.set(k, x.name); }
  for (const l of state.log) { const k = exKey(l.name); if (k && !names.has(k)) names.set(k, l.name); }
  for (const e of allExercises()) { const k = exKey(e.name); if (k) names.set(k, e.name); }
  if (!names.size) return '';
  const opts = groupOptions();
  const list = h('datalist', { id: 'mgList' }, opts.map(g => h('option', { value: g })));
  const rows = [...names].sort((a, b) => a[1].localeCompare(b[1])).map(([k, n]) => {
    const own = normGroup(state.groups[k]), guess = guessOf(n), eff = own || guess || '';
    return h('div', { class: 'row mgrow' },
      h('b', {}, n),
      h('span', { class: 'pill ' + (own ? 'accent' : guess ? '' : 'bad') }, own ? 'Custom' : guess ? 'Guessed' : 'Unassigned'),
      h('input', {
        type: 'text', class: 'mginput', value: eff, list: 'mgList', placeholder: 'Type a group',
        'aria-label': 'Muscle group for ' + n, onchange: ev => {
          const v = normGroup(ev.target.value);
          if (!v || v === guessOf(n)) delete state.groups[k];
          else state.groups[k] = v;
          save(); render();
        }
      }),
      own ? h('button', { class: 'chip', type: 'button', title: 'Use the automatic guess again', onclick: () => {
        delete state.groups[k]; save(); render();
      } }, 'Reset') : '');
  });
  return h('section', { class: 'card' }, h('h2', {}, 'Muscle groups'),
    h('p', { class: 'muted' }, 'Fix a wrong guess or type your own group (e.g. Forearms). Clear the field to reset.'),
    list, rows);
}

/* ---------- targets ---------- */
function status(t) {
  const e = exerciseById(t.exId);
  if (!e) return ['', 'Exercise removed'];
  if (e.weight >= t.goal) return ['done', 'Achieved'];
  const left = Math.round((new Date(t.date) - new Date(today())) / 864e5);
  const gap = +(t.goal - e.weight).toFixed(2);
  return left < 0
    ? ['miss', 'Missed by ' + -left + ' days, ' + gap + ' ' + state.unit + ' short']
    : ['', gap + ' ' + state.unit + ' to go, ' + left + ' days left'];
}
function viewTargets() {
  const exs = exerciseCatalog();
  if (!exs.length) return empty('Add exercises in the Routine tab or log one today first.');
  const sel = h('select', { 'aria-label': 'Exercise' }, exs.map(e => h('option', { value: e.id }, e.name)));
  const goal = h('input', { type: 'number', min: 0, step: 'any', placeholder: 'Goal weight', 'aria-label': 'Goal weight' });
  const date = h('input', { type: 'date', value: today(), 'aria-label': 'Target date' });
  return h('div', {},
    h('section', { class: 'card' }, h('h2', {}, 'New target'),
      h('div', { class: 'row' }, sel, goal, date,
        h('button', { type: 'button', onclick: () => {
          const g = wt(goal.value);
          if (!g || !date.value) return alert('Enter a goal weight and a date.');
          state.targets.push({ id: uid(), exId: sel.value, goal: g, date: date.value });
          save(); render();
        } }, 'Add target'))),
    state.targets.length
      ? h('section', { class: 'card' }, h('h2', {}, 'Your targets'), state.targets.map(t => {
        const [cls, text] = status(t), e = exerciseById(t.exId);
        return h('div', { class: 'row' },
          h('b', {}, e ? e.name : '(removed)'),
          h('span', { class: 'pill' }, t.goal + ' ' + state.unit + ' by ' + t.date),
          h('span', { class: cls }, text),
          h('button', { class: 'ghost', type: 'button', title: 'Remove target', onclick: () => {
            state.targets = state.targets.filter(x => x !== t); save(); render();
          } }, icon('x', 14)));
      }))
      : empty('No targets yet. Set a goal weight and a date.'));
}

/* ---------- settings, backup, export ---------- */
function hasWeightData() {
  return state.log.length > 0 || state.work.length > 0 || state.targets.length > 0 ||
    (state.routine && allExercises().some(e => e.weight > 0));
}
function convertUnit(next) {
  const f = next === 'lb' ? 2.2046226218 : 1 / 2.2046226218;
  const r = x => Math.round(x * f * 10) / 10;
  if (state.routine) state.routine.days.forEach(d => d.exercises.forEach(e => { e.weight = r(e.weight); }));
  state.log.forEach(l => { l.from = r(l.from); l.to = r(l.to); });
  state.work.forEach(w => { w.weight = r(w.weight); });
  state.targets.forEach(t => { t.goal = r(t.goal); });
  state.unit = next;
}
function exportBackup() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: 'overloadlog-' + today() + '.json' });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  state.lastBackup = today();
  save(); render();
  toast('Backup exported', 'Keep the JSON file somewhere safe.', 'ok', 'download');
}
function exportCsv() {
  if (!state.work.length) return alert('No logged sets to export yet.');
  const esc = v => '"' + String(v).replace(/"/g, '""') + '"';
  const lines = [['Date', 'Exercise', 'Sets', 'Reps', 'Weight', 'Unit'].map(esc).join(',')]
    .concat([...state.work].sort((a, b) => a.date.localeCompare(b.date))
      .map(x => [x.date, x.name, x.sets, x.reps, x.weight, state.unit].map(esc).join(',')));
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = h('a', { href: URL.createObjectURL(blob), download: 'overloadlog-sets-' + today() + '.csv' });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('CSV exported', state.work.length + ' set entries downloaded.', 'ok', 'download');
}
function viewBackup() {
  const file = h('input', { type: 'file', accept: '.json,application/json' });
  file.addEventListener('change', () => {
    const f = file.files[0]; if (!f) return;
    if (f.size > 1e6) return alert('File too large to be an OverloadLog backup.');
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const obj = JSON.parse(rd.result);
        if (!valid(obj)) throw new Error('bad shape');
        if (confirm('Replace ALL current data with this backup?')) {
          state = norm(obj); save(); render();
          toast('Backup restored', 'Your log is back in place.', 'ok', 'check');
        }
      } catch (e) { alert('That file is not a valid OverloadLog backup.'); }
    };
    rd.readAsText(f);
  });

  const unitSel = h('select', { value: state.unit, 'aria-label': 'Weight unit', onchange: ev => {
    const next = ev.target.value;
    if (next === state.unit) return;
    const known = hasWeightData();
    if (known && !confirm('Convert every saved weight from ' + state.unit + ' to ' + next + '?')) {
      ev.target.value = state.unit;
      return;
    }
    convertUnit(next);
    save(); render();
    toast('Unit changed', 'Now using ' + next + '.', 'ok', 'check');
  } }, h('option', { value: 'kg' }, 'Kilograms (kg)'), h('option', { value: 'lb' }, 'Pounds (lb)'));

  const themeSel = h('select', { value: themeMode(), 'aria-label': 'Theme', onchange: ev => {
    window.OverloadTheme && window.OverloadTheme.set(ev.target.value);
    applyThemeUI();
  } }, h('option', { value: 'system' }, 'System'), h('option', { value: 'light' }, 'Light'), h('option', { value: 'dark' }, 'Dark'));

  return h('div', {},
    h('section', { class: 'card' },
      h('h2', {}, 'Preferences'),
      h('div', { class: 'theme-row' },
        h('div', { class: 'grow' }, h('b', {}, 'Weight unit'), h('p', { class: 'muted small' }, 'Changing this offers to convert all stored weights.')),
        h('div', {}, unitSel)),
      h('div', { class: 'theme-row' },
        h('div', { class: 'grow' }, h('b', {}, 'Appearance'), h('p', { class: 'muted small' }, 'System follows your device setting.')),
        h('div', {}, themeSel))),
    h('section', { class: 'card' },
      h('h2', {}, 'Backup & export'),
      h('p', { class: 'muted' }, 'Data lives only in this browser. Clearing site data erases it, so export regularly.'),
      h('p', { class: 'pill ' + (state.lastBackup ? 'ok' : '') },
        icon('info', 13), state.lastBackup ? 'Last backup: ' + state.lastBackup : 'No backup yet'),
      h('div', { class: 'add-row' },
        h('button', { type: 'button', onclick: exportBackup }, icon('download', 15), ' Export backup'),
        h('button', { class: 'btn-soft', type: 'button', onclick: exportCsv }, icon('download', 15), ' Export sets CSV')),
      h('label', {}, 'Import backup (replaces all data)', file)),
    h('section', { class: 'card' },
      h('h2', {}, 'Install the app'),
      h('p', { class: 'muted' }, 'Add OverloadLog to your home screen or dock. It opens full screen and works offline.'),
      h('button', { class: 'btn-soft', type: 'button', onclick: promptInstall }, icon('download', 15), ' Install OverloadLog')),
    h('section', { class: 'card' },
      h('h2', {}, 'Storage'),
      h('p', { class: 'muted' }, state.log.filter(isOverload).length + ' overloads · ' + state.work.length + ' set entries · ' + state.sessions.length + ' sessions recorded.'),
      h('button', { class: 'ghost', type: 'button', onclick: () => {
        if (confirm('Erase ALL data permanently? This cannot be undone.')) {
          state = fresh(); save(); tab = 'routine'; render();
          toast('Data erased', 'A clean slate.', 'warn', 'trash');
        }
      } }, icon('trash', 15), ' Erase all data')));
}

/* ---------- history ---------- */
function viewHistory() {
  const days = [...new Set(state.work.map(x => x.date))].sort().reverse();
  const totalSets = state.work.reduce((a, x) => a + x.sets, 0);
  const volume = state.work.reduce((a, x) => a + x.sets * x.reps * x.weight, 0);
  return h('div', {},
    h('div', { class: 'stats' },
      statTile('check', 'Workout days', days.length, 'with logged sets'),
      statTile('dumbbell', 'Total sets', totalSets, 'all time'),
      statTile('trend', 'Volume', Math.round(volume).toLocaleString(), state.unit + ' lifted')),
    h('section', { class: 'card' },
      h('div', { class: 'card-head' },
        h('div', {},
          h('h2', {}, 'Workout history'),
          h('p', { class: 'muted' }, 'Every exercise and set you actually logged, newest first.')),
        h('span', { class: 'pill accent' }, days.length + (days.length === 1 ? ' day' : ' days'))),
      days.length ? '' : empty('Nothing logged yet. Start with today\'s workout.')),
    ...days.map(ds => {
      const entries = workOn(ds);
      const s = sessionOn(ds);
      const sets = entries.reduce((a, x) => a + x.sets, 0);
      const dateLabel = new Date(ds + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' });
      return h('section', { class: 'card history-day' },
        h('div', { class: 'card-head' },
          h('div', {},
            h('h2', {}, dateLabel),
            h('p', { class: 'muted' }, (s ? s.day : 'Freestyle') + (ds === today() ? ' · today' : ''))),
          h('span', { class: 'pill' }, sets + ' sets')),
        entries.map(w => h('div', { class: 'row' },
          h('b', {}, w.name),
          h('span', { class: 'muted' }, w.sets + ' × ' + w.reps + ' @ ' + w.weight + ' ' + state.unit),
          h('span', { class: 'pill accent' }, (w.sets * w.reps) + ' reps'))));
    }));
}

/* ---------- navigation & shell ---------- */
const TABS = {
  today: { label: 'Today', icon: 'calendar', view: viewToday, primary: true, group: 'Train' },
  routine: { label: 'Routine', icon: 'list', view: viewRoutine, primary: true, group: 'Train' },
  overload: { label: 'Overload', icon: 'trend', view: viewOverload, primary: true, group: 'Train' },
  history: { label: 'History', icon: 'history', view: viewHistory, group: 'Train' },
  progress: { label: 'Progress', icon: 'pie', view: viewProgress, primary: true, group: 'Insights' },
  log: { label: 'Milestones', icon: 'trophy', view: viewMilestones, group: 'Insights' },
  graphs: { label: 'Graphs', icon: 'chart', view: viewGraphs, group: 'Insights' },
  streaks: { label: 'Streaks', icon: 'flame', view: viewStreaks, group: 'Insights' },
  targets: { label: 'Targets', icon: 'target', view: viewTargets, group: 'Insights' },
  backup: { label: 'Backup & settings', icon: 'settings', view: viewBackup, group: 'System' }
};
const PRIMARY = Object.keys(TABS).filter(k => TABS[k].primary);
let moreDialog = null, moreList = null, moreTitle = null;

function go(k) {
  if (!TABS[k]) return;
  tab = k;
  animate = true;
  render();
  requestAnimationFrame(() => {
    const app = document.getElementById('app');
    if (app) app.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
  });
}
function navButton(k, cls = '') {
  const t = TABS[k];
  return h('button', {
    class: 'tab' + (k === tab ? ' active' : '') + cls, type: 'button',
    'aria-current': k === tab ? 'page' : null, onclick: () => go(k)
  }, icon(t.icon, 18), h('span', {}, t.label));
}
function buildMoreDialog() {
  moreTitle = h('h2', { id: 'moreTitle' }, 'More');
  moreList = h('div', { class: 'more-list' });
  moreDialog = h('dialog', { class: 'sheet more-sheet', 'aria-labelledby': 'moreTitle' },
    h('div', { class: 'sheet-head' }, moreTitle,
      h('button', { class: 'modal-close', type: 'button', 'aria-label': 'Close', onclick: () => moreDialog.close() }, icon('x', 16))),
    h('div', { class: 'sheet-body' }, moreList));
  document.body.append(moreDialog);
}
function openMore() {
  if (!moreDialog) return;
  const items = Object.keys(TABS).filter(k => !PRIMARY.includes(k));
  moreList.replaceChildren(...items.map(k => {
    const btn = navButton(k);
    btn.addEventListener('click', () => { if (moreDialog.open) moreDialog.close(); });
    return btn;
  }));
  moreDialog.showModal();
}

/* ---------- streaks (uses sessions & weekly misses) ---------- */
function viewStreaks() {
  const { cur, best } = streakInfo();
  const hist = [...state.sessions].reverse().slice(0, 30);
  const todayStr = today();
  const start = addDays(weekStart(), -28);
  const cells = [];
  for (let i = 0; i < 35; i++) {
    const ds = addDays(start, i);
    const s = state.sessions.find(x => x.date === ds);
    let st = 'none';
    if (ds > todayStr) st = 'future';
    else if (s) st = s.kind === 'done' ? (s.work ? 'done' : 'rest') : s.kind === 'skip' ? 'skip' : 'push';
    else if (state.routine && state.routine.type === 'weekly' && ds < todayStr &&
      state.routine.days.some(d => d.weekday === weekdayOf(ds) && d.exercises.length)) st = 'missed';
    const label = ds + ': ' + (st === 'none' ? 'no session' : st === 'future' ? 'upcoming' : st);
    cells.push(h('span', { class: 'heat ' + st, title: label, 'aria-label': label }));
  }
  return h('div', {},
    h('section', { class: 'card' },
      h('h2', {}, 'Workout streak'), h('div', { class: 'big' }, String(cur)),
      h('p', { class: 'muted' }, 'Best: ' + best + '. In a cycle, a skipped day breaks the streak; pushing does not. In a weekly routine a missed planned day breaks it.')),
    h('section', { class: 'card' },
      h('h2', {}, 'Last five weeks'),
      h('div', { class: 'heat-wrap' },
        h('div', { class: 'heat-days' }, ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => h('span', {}, d))),
        h('div', { class: 'heat-grid' }, cells)),
      h('div', { class: 'heat-legend' },
        h('span', {}, h('i', { class: 'heat done' }), 'done'),
        h('span', {}, h('i', { class: 'heat rest' }), 'rest'),
        h('span', {}, h('i', { class: 'heat skip' }), 'skipped'),
        h('span', {}, h('i', { class: 'heat missed' }), 'missed'))),
    h('section', { class: 'card' }, h('h2', {}, 'Session history'),
      hist.length ? hist.map(x => h('div', { class: 'row' },
        h('span', { class: 'muted' }, x.date), h('b', {}, x.day),
        h('span', { class: x.kind === 'done' ? 'done' : x.kind === 'skip' ? 'miss' : 'muted' }, x.kind))) : empty('Nothing logged yet.')));
}

/* ---------- shell ---------- */
function backupNote() {
  return h('div', { class: 'note' },
    h('div', {}, h('b', {}, 'Back up your data'),
      h('span', {}, 'It lives only in this browser. Export a copy every few weeks.')),
    h('button', { class: 'btn-soft', type: 'button', onclick: () => go('backup') }, 'Open Backup'));
}
function render() {
  if (!TABS[tab]) tab = state.routine ? 'today' : 'routine';
  const groups = ['Train', 'Insights', 'System'];
  const nav = h('nav', { class: 'nav', 'aria-label': 'Sections' }, groups.map(g =>
    h('div', { class: 'nav-group' },
      h('span', { class: 'nav-label' }, g),
      Object.keys(TABS).filter(k => TABS[k].group === g).map(k => navButton(k)))));
  const moreActive = !PRIMARY.includes(tab);
  const mobileNav = h('nav', { class: 'mobile-nav', 'aria-label': 'Sections' },
    PRIMARY.map(k => navButton(k)),
    h('button', { class: 'tab' + (moreActive ? ' active' : ''), type: 'button', 'aria-current': moreActive ? 'page' : null, onclick: openMore },
      icon('grid', 18), h('span', {}, 'More')));
  const old = state.log.length && (!state.lastBackup || (Date.now() - new Date(state.lastBackup)) / 864e5 > 30);
  const d = current(), pending = d && d.exercises.length && !sess();
  const app = document.getElementById('app');
  if (!app) return;
  app.replaceChildren(h('div', { class: 'layout' }, nav, h('div', { class: 'content' },
    pending ? h('p', { class: 'reminder' }, 'Reminder: today is ' + d.name + '. Log it in the Today tab.') : '',
    h('div', { class: 'view' + (animate ? ' anim' : '') }, TABS[tab].view()),
    old ? backupNote() : '')), mobileNav);
  animate = false;
  applyThemeUI();
}

/* ---------- boot ---------- */
document.getElementById('suggest').append(...SUGGEST.map(s => h('option', { value: s })));
setIcon(document.getElementById('logo'), 'dumbbell', 22);
setIcon(document.getElementById('platesIcon'), 'disc', 18);
setIcon(document.getElementById('installIcon'), 'download', 18);
buildTimerDock();
buildPlateDialog();
buildMoreDialog();

document.getElementById('themeBtn').addEventListener('click', cycleTheme);
document.getElementById('platesBtn').addEventListener('click', openPlates);
document.getElementById('installBtn').addEventListener('click', promptInstall);
document.getElementById('brand').addEventListener('click', ev => {
  ev.preventDefault();
  go(state.routine ? 'today' : 'routine');
});

window.addEventListener('beforeinstallprompt', ev => {
  ev.preventDefault();
  deferredInstall = ev;
  updateInstallButton();
});
window.addEventListener('appinstalled', () => {
  deferredInstall = null;
  updateInstallButton();
  toast('Installed', 'OverloadLog is now on your home screen.', 'ok', 'check');
});
const themeMedia = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
if (themeMedia && themeMedia.addEventListener) themeMedia.addEventListener('change', () => {
  if (themeMode() === 'system') applyThemeUI();
});

try {
  const q = new URLSearchParams(location.search).get('tab');
  if (q && TABS[q]) tab = q;
} catch (e) { /* ignore malformed query */ }

updateInstallButton();
applyThemeUI();
render();

if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(err => console.warn('Service worker registration failed', err));
  });
}
