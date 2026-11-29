'use strict';
/* OverloadLog. Every element is built with h() + textContent-style appends,
   so user text is never parsed as HTML (prevents XSS). */

const KEY = 'overloadlog:v1';
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const SUGGEST = ['Bench Press', 'Squat', 'Deadlift', 'Overhead Press', 'Barbell Row',
  'Pull-up', 'Lat Pulldown', 'Bicep Curl', 'Tricep Pushdown', 'Leg Press'];

/* ---------- helpers ---------- */
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.round(Number(v)) || lo));
const wt = v => Math.min(1000, Math.max(0, Math.round((Number(v) || 0) * 100) / 100));

function h(tag, p = {}, ...kids) {            // tiny element builder
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(p)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k !== 'value' && v != null && v !== false) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat());                  // strings become text nodes (safe)
  if (p.value !== undefined) el.value = p.value;
  return el;
}
const empty = msg => h('p', { class: 'muted' }, msg);

/* ---------- storage ---------- */
const fresh = () => ({ v: 1, unit: 'kg', routine: null, log: [], targets: [], sessions: [], work: [], groups: {}, lastBackup: null });
function norm(s) {                           // fills in fields older saves/backups don't have
  s.sessions = Array.isArray(s.sessions) ? s.sessions : [];
  s.work = Array.isArray(s.work) ? s.work : [];
  s.groups = s.groups && typeof s.groups === 'object' ? s.groups : {};
  if (s.routine && s.routine.type === 'cycle') s.routine.pos = Number.isInteger(s.routine.pos) ? s.routine.pos : 0;
  return s;
}

function valid(s) {                           // shape check, used for loading AND importing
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
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch (e) { alert('Could not save. Storage may be full or blocked. Export a backup if you can.'); }
}
let state = load();
let tab = state.routine ? 'today' : 'routine';
let animate = true; // only play slide-in when switching tabs, not on every edit

const allExercises = () => (state.routine ? state.routine.days.flatMap(d => d.exercises) : []);
const findEx = id => allExercises().find(e => e.id === id);

/* ---------- routine tab ---------- */
function viewSetup() {
  const num = h('input', { type: 'number', min: 1, max: 7, value: 4 });
  const type = h('select', {},
    h('option', { value: 'weekly' }, 'Weekly (workouts on specific weekdays)'),
    h('option', { value: 'cycle' }, 'Cycle (e.g. Push, Pull, Legs, Rest, repeat)'));
  return h('section', { class: 'card' }, h('h2', {}, 'Create your routine'),
    h('label', {}, 'How many training days per week?', num),
    h('label', {}, 'Routine type', type),
    h('button', {
      onclick: () => {
        const n = clamp(num.value, 1, 7);
        state.routine = { type: type.value,
          days: Array.from({ length: n }, (_, i) => ({ name: 'Day ' + (i + 1), weekday: i, exercises: [] })) };
        save(); render();
      }
    }, 'Create routine'));
}

function exRow(e, d) {
  const num = (k, lo, hi) => h('input', {
    type: 'number', min: lo, max: hi, value: e[k], 'aria-label': k, class: 'plain',
    onchange: ev => {
      e[k] = clamp(ev.target.value, lo, hi); ev.target.value = e[k];
      if (e.repMax < e.repMin) { e.repMax = e.repMin; save(); render(); } else save();
    }
  });
  return h('div', { class: 'row' }, h('b', {}, e.name), h('div', { class: 'vals' },
    h('span', { class: 'fg' }, 'Sets', num('sets', 1, 20)),
    h('span', { class: 'fg' }, 'Reps', num('repMin', 1, 100), 'to', num('repMax', 1, 100)),
    h('span', { class: 'fg' }, 'Weight', h('span', { class: 'wv' }, `${e.weight} ${state.unit}`)),
    h('button', { class: 'ghost', onclick: () => { d.exercises = d.exercises.filter(x => x !== e); save(); render(); } }, 'x')));
}

function addForm(d) {
  const name = h('input', { placeholder: 'Exercise name', list: 'suggest', maxlength: 40 });
  const sets = h('input', { type: 'number', value: 3, min: 1, max: 20 });
  const min = h('input', { type: 'number', value: 8, min: 1, max: 100 });
  const max = h('input', { type: 'number', value: 12, min: 1, max: 100 });
  const w = h('input', { type: 'number', value: 0, min: 0, step: 'any' });
  const add = () => {
    const n = name.value.trim().slice(0, 40);
    if (!n) return name.focus();
    const lo = clamp(min.value, 1, 100);
    d.exercises.push({ id: uid(), name: n, sets: clamp(sets.value, 1, 20), repMin: lo,
      repMax: Math.max(lo, clamp(max.value, 1, 100)), weight: wt(w.value) });
    save(); render();
  };
  name.addEventListener('keydown', ev => ev.key === 'Enter' && add());
  return h('div', { class: 'row' }, name, h('div', { class: 'vals' },
    h('span', { class: 'fg' }, 'Sets', sets),
    h('span', { class: 'fg' }, 'Reps', min, 'to', max),
    h('span', { class: 'fg' }, 'Weight', w, state.unit),
    h('button', { onclick: add }, 'Add')));
}

function dayCard(d) {
  const r = state.routine;
  const name = h('input', { value: d.name, maxlength: 30, 'aria-label': 'Day name',
    onchange: ev => { d.name = ev.target.value.trim().slice(0, 30) || d.name; ev.target.value = d.name; save(); } });
  const head = [name];
  if (r.type === 'weekly') {
    head.push(h('select', { value: d.weekday ?? 0, onchange: ev => { d.weekday = +ev.target.value; save(); } },
      WEEK.map((w, i) => h('option', { value: i }, w))));
  }
  if (r.days.length > 1) {
    head.push(h('button', { class: 'ghost', onclick: () => {
      if (confirm('Remove this day and its exercises?')) { r.days = r.days.filter(x => x !== d); save(); render(); }
    } }, 'Remove day'));
  }
  return h('section', { class: 'card' }, h('div', { class: 'row' }, head),
    d.exercises.length ? d.exercises.map(e => exRow(e, d)) : empty('Rest day or no exercises yet.'),
    addForm(d));
}

function viewRoutine() {
  const r = state.routine;
  if (!r) return viewSetup();
  return h('div', {},
    h('p', { class: 'muted' }, r.type === 'cycle' ? 'Cycle routine: days repeat in order.' : 'Weekly routine: pick a weekday for each day.'),
    r.days.map(dayCard),
    h('button', { onclick: () => { r.days.push({ name: 'Rest', weekday: 0, exercises: [] }); save(); render(); } }, '+ Add day'),
    ' ',
    h('button', { class: 'ghost', onclick: () => {
      if (confirm('Start over? This deletes your routine and targets (your overload log stays).')) {
        state.routine = null; state.targets = []; state.sessions = []; save(); render();
      }
    } }, 'Start over'));
}

/* ---------- overload tab ---------- */
function viewOverload() {
  const days = state.routine ? state.routine.days.filter(d => d.exercises.length) : [];
  if (!days.length) return empty('Add exercises in the Routine tab first.');
  const step = state.unit === 'kg' ? 2.5 : 5;
  return h('div', {}, days.map(d => h('section', { class: 'card' }, h('h2', {}, d.name),
    d.exercises.map(e => {
      const inp = h('input', { type: 'number', min: 0, step: 'any', placeholder: 'New weight' });
      const go = w => {
        w = wt(w);
        if (w <= e.weight) return alert(`New weight must be higher than ${e.weight} ${state.unit}.`);
        const before = earned(), old = e.weight;
        const open = state.targets.filter(t => t.exId === e.id && e.weight < t.goal);
        state.log.push({ id: uid(), exId: e.id, name: e.name, from: old, to: w, date: today() });
        e.weight = w; save(); render();
        const fresh = earned().filter(n => !before.includes(n));
        const gain = `+${+(w - old).toFixed(2)} ${state.unit} on ${e.name}`;
        if (open.some(t => w >= t.goal)) celebrate('Target hit!', gain);
        else if (fresh.length) celebrate('Badge unlocked: ' + fresh[0], gain);
        else celebrate('Overload!', gain);
      };
      inp.addEventListener('keydown', ev => ev.key === 'Enter' && go(inp.value));
      return h('div', { class: 'row' }, h('b', {}, e.name),
        h('span', {}, `${e.sets} x ${e.repMin}-${e.repMax} @ ${e.weight} ${state.unit}`),
        inp, h('button', { onclick: () => go(inp.value) }, 'Overload'),
        h('button', { onclick: () => go(e.weight + step) }, `+${step}`));
    }))));
}

/* ---------- achievement log ---------- */
/* ---------- today, sessions, streaks ---------- */
// A "session" is one logged action for a calendar day: done, skip or push.
const fmt = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const addDays = (ds, n) => { const d = new Date(ds + 'T00:00:00'); d.setDate(d.getDate() + n); return fmt(d); };
const weekdayOf = ds => (new Date(ds + 'T00:00:00').getDay() + 6) % 7;      // Mon=0 ... Sun=6
const sess = () => state.sessions.find(x => x.date === today());

function current() {                          // the workout scheduled for today
  const r = state.routine; if (!r) return null;
  if (r.type === 'cycle') return r.days[r.pos % r.days.length];
  return r.days.find(d => d.weekday === weekdayOf(today())) || null;       // weekly: missed days just lapse
}

function logSession(kind, d = current()) {
  const r = state.routine, before = earned();
  state.sessions.push({ date: today(), day: d ? d.name : 'Rest', di: d ? r.days.indexOf(d) : -1, kind, work: !!(d && d.exercises.length) });
  if (r.type === 'cycle' && kind !== 'push') r.pos = (r.pos + 1) % r.days.length;   // push keeps today's day for tomorrow
  save(); render();
  if (kind !== 'done') return;
  const fresh = earned().filter(n => !before.includes(n));
  celebrate(fresh.length ? 'Badge unlocked: ' + fresh[0] : 'Workout done!', 'Streak: ' + streakInfo().cur);
}

function streakInfo() {                       // build a list of 1 (done) / 0 (missed), then read runs off it
  const r = state.routine, out = [];
  if (r && r.type === 'cycle') {
    for (const x of state.sessions) { if (x.kind === 'skip') out.push(0); else if (x.kind === 'done' && x.work) out.push(1); }
  } else if (r) {
    const done = new Set(state.sessions.filter(x => x.kind === 'done').map(x => x.date));
    const first = [...done].sort()[0];
    if (first) for (let d = first; d <= today(); d = addDays(d, 1)) {
      const planned = r.days.some(x => x.weekday === weekdayOf(d) && x.exercises.length);
      if (done.has(d)) out.push(1); else if (planned && d < today()) out.push(0);
    }
  }
  let run = 0, best = 0;
  for (const o of out) { run = o ? run + 1 : 0; best = Math.max(best, run); }
  return { cur: run, best };
}

const todayDay = () => { const s = sess(), r = state.routine; return s && r.days[s.di] ? r.days[s.di] : current(); };

function logWork(e, sets, reps, w) {          // one check-in for one exercise
  const d = todayDay(), first = !sess();
  sets = clamp(sets, 1, 50); reps = clamp(reps, 1, 200); w = wt(w);
  const up = w > e.weight;
  if (up) state.log.push({ id: uid(), exId: e.id, name: e.name, from: e.weight, to: w, date: today() });
  e.weight = w;                               // the weight may also go DOWN; it just becomes your current weight
  state.work.push({ id: uid(), date: today(), exId: e.id, name: e.name, sets, reps, weight: w });
  if (first) logSession('done', d);           // logging any exercise marks the day done and feeds the streak
  else { save(); render(); if (up) celebrate('Overload!', `${e.name} up to ${w} ${state.unit}`); }
}

function exLogRow(e) {
  const sets = h('input', { type: 'number', min: 1, max: 50, value: e.sets });
  const reps = h('input', { type: 'number', min: 1, max: 200, value: e.repMax });
  const w = h('input', { type: 'number', min: 0, step: 'any', value: e.weight });
  const did = state.work.filter(x => x.exId === e.id && x.date === today()).reduce((a, x) => a + x.sets, 0);
  return h('div', { class: 'row' }, h('b', {}, e.name),
    h('div', { class: 'vals' }, did ? h('span', { class: 'done' }, `${did} sets logged`) : '',
      h('span', { class: 'fg' }, 'Sets', sets), h('span', { class: 'fg' }, 'Reps', reps),
      h('span', { class: 'fg' }, 'Weight', w, state.unit),
      h('button', { onclick: () => logWork(e, sets.value, reps.value, w.value) }, 'Log')));
}

function viewToday() {
  const r = state.routine;
  if (!r) return empty('Create a routine first.');
  const s = sess(), d = todayDay(), work = d && d.exercises.length;
  const next = r.type === 'cycle' ? ` Next up: ${r.days[r.pos % r.days.length].name}.` : '';
  const extra = [];
  if (s) extra.push(h('p', { class: 'done' }, s.kind === 'done' ? `Day done.${next}` : `Logged today: ${s.kind}.${next}`));
  else if (r.type === 'cycle') extra.push(h('div', { class: 'row' },
    work ? '' : h('button', { onclick: () => logSession('done', d) }, 'Rest day done'),
    h('button', { onclick: () => logSession('push', d) }, 'Push to next day'),
    h('button', { class: 'ghost', onclick: () => logSession('skip', d) }, 'Skip day')));
  else if (!d) extra.push(empty('Nothing scheduled today. In weekly routines, missed days are simply skipped.'));
  const show = work && (!s || s.kind === 'done');
  return h('section', { class: 'card' }, h('h2', {}, `Today: ${d ? d.name : 'Rest day'}`),
    h('p', { class: 'muted' }, `Streak: ${streakInfo().cur}. Log any exercise and the day counts as done. Weight can go down too.`),
    show ? d.exercises.map(exLogRow) : '', extra);
}

function viewStreaks() {
  const { cur, best } = streakInfo();
  const hist = [...state.sessions].reverse().slice(0, 30);
  return h('div', {},
    h('section', { class: 'card' }, h('h2', {}, 'Workout streak'), h('div', { class: 'big' }, String(cur)),
      h('p', { class: 'muted' }, `Best: ${best}. Cycle: a skipped day breaks it, pushing does not. Weekly: a missed planned day breaks it.`)),
    h('section', { class: 'card' }, h('h2', {}, 'Session history'),
      hist.length ? hist.map(x => h('div', { class: 'row' }, h('span', { class: 'muted' }, x.date), h('b', {}, x.day),
        h('span', { class: x.kind === 'done' ? 'done' : x.kind === 'skip' ? 'miss' : '' }, x.kind))) : empty('Nothing logged yet.')));
}

/* ---------- milestones: badges with 6 levels ---------- */
// A badge's level is computed from your data each time (never stored), so it always matches your history.
const LEVELS = ['Amateur', 'Rookie', 'Intermediate', 'Advanced', 'Elite', 'Legend'];
const lvl = (v, th) => th.filter(t => v >= t).length - 1;          // -1 = locked
const EXTH = [1, 5, 10, 20, 40, 80];                               // thresholds for a single exercise
const CATS = [
  { id: 'Overloads', unit: 'overloads', th: [1, 10, 25, 50, 100, 250], val: () => state.log.length, inside: true },
  { id: 'Training days', unit: 'days', th: [1, 5, 15, 30, 60, 100], val: () => new Set(state.log.map(l => l.date)).size },
  { id: 'Weight gained', unit: '#', th: [5, 25, 50, 100, 250, 500], val: () => Math.round(state.log.reduce((a, l) => a + (l.to - l.from), 0) * 10) / 10 },
  { id: 'Workout streak', unit: 'in a row', th: [3, 7, 15, 30, 60, 100], val: () => streakInfo().best },
  { id: 'Targets hit', unit: 'targets', th: [1, 3, 5, 10, 20, 40], val: () => state.targets.filter(t => { const e = findEx(t.exId); return e && e.weight >= t.goal; }).length },
  { id: 'Workouts done', unit: 'workouts', th: [1, 10, 25, 50, 100, 200], val: () => state.sessions.filter(x => x.kind === 'done' && x.work).length },
];
const uni = c => (c.unit === '#' ? state.unit : c.unit);
const earned = () => CATS.map(c => [c, lvl(c.val(), c.th)]).filter(([, l]) => l >= 0).map(([c, l]) => `${c.id}: ${LEVELS[l]}`);

function exGroups() {   // overload history grouped by exercise NAME, read from the log, so it survives routine edits
  const m = new Map();
  for (const l of state.log) {
    const k = l.name.trim().toLowerCase(), g = m.get(k) || { key: k, name: l.name, rows: [] };
    g.name = l.name; g.rows.push(l); m.set(k, g);
  }
  return [...m.values()].sort((a, b) => b.rows.length - a.rows.length);
}

function mBadge(title, value, th, unit, onclick, sub = '') {
  const l = lvl(value, th);
  return h('button', { type: 'button', class: 'mb ' + (l < 0 ? 'lvx' : 'lv' + l), onclick },
    h('small', {}, title), h('span', { class: 'mnum' }, String(value)),
    h('span', { class: 'mlv' }, l < 0 ? 'Locked' : LEVELS[l]), sub ? h('small', {}, sub) : '');
}

function ladder(value, th, unit) {
  const l = lvl(value, th), nxt = th[l + 1], base = l < 0 ? 0 : th[l];
  const fill = h('i'); fill.style.width = (nxt === undefined ? 100 : Math.round((value - base) / (nxt - base) * 100)) + '%';
  return h('div', {},
    nxt === undefined ? h('p', { class: 'done' }, 'Max level reached') :
      h('p', {}, `Next: ${LEVELS[l + 1]} at ${nxt} ${unit} (${+(nxt - value).toFixed(2)} to go)`),
    h('div', { class: 'bar2' }, fill),
    LEVELS.map((n, i) => h('div', { class: 'row' }, h('span', { class: 'dotl lv' + i }), h('b', {}, n),
      h('span', {}, `${th[i]} ${unit}`), l >= i ? h('span', { class: 'done' }, 'reached') : '')));
}

let mOpen = null;
function viewMilestones() {
  const open = id => () => { mOpen = id; animate = false; render(); };
  const out = [h('div', { class: 'mgrid' }, CATS.map(c => mBadge(c.id, c.val(), c.th, uni(c), open(c.id))))];
  const cat = CATS.find(c => c.id === mOpen), groups = exGroups();
  if (cat) {
    out.push(h('section', { class: 'card' }, h('h2', {}, cat.id), ladder(cat.val(), cat.th, uni(cat))));
    if (cat.inside) {
      out.push(h('section', { class: 'card' }, h('h2', {}, 'Inside: each exercise'),
        groups.length ? h('div', { class: 'mgrid' }, groups.map(g => mBadge(g.name, g.rows.length, EXTH, 'overloads', open('ex:' + g.key),
          allExercises().some(e => e.name.trim().toLowerCase() === g.key) ? '' : 'not in routine'))) : empty('No overloads yet.')));
      out.push(h('section', { class: 'card' }, h('h2', {}, 'Recent overloads'),
        state.log.length ? [...state.log].reverse().slice(0, 15).map(l => h('div', { class: 'row' }, h('span', { class: 'muted' }, l.date),
          h('b', {}, l.name), h('span', {}, `${l.from} -> ${l.to} ${state.unit}`))) : empty('Nothing yet.')));
    }
  } else if (mOpen && mOpen.startsWith('ex:')) {
    const g = groups.find(x => 'ex:' + x.key === mOpen);
    if (g) out.push(h('section', { class: 'card' },
      h('button', { class: 'ghost', onclick: open('Overloads') }, 'Back to Overloads'), h('h2', {}, g.name),
      h('p', { class: 'muted' }, `Total gained: ${+g.rows.reduce((a, l) => a + (l.to - l.from), 0).toFixed(2)} ${state.unit}. History is kept even if you remove this exercise from your routine.`),
      ladder(g.rows.length, EXTH, 'overloads'),
      h('h2', {}, 'History'), [...g.rows].reverse().map(l => h('div', { class: 'row' }, h('span', { class: 'muted' }, l.date),
        h('span', {}, `${l.from} -> ${l.to} ${state.unit}`), h('span', { class: 'plus' }, `+${+(l.to - l.from).toFixed(2)}`)))));
  } else out.push(empty('Tap a badge to see its next level. Open Overloads to go inside each exercise.'));
  return h('div', {}, out);
}

function celebrate(title, sub = '') {
  document.body.append(h('div', { class: 'toast', role: 'status' }, h('b', {}, title), sub ? h('span', {}, sub) : ''));
  setTimeout(() => document.querySelector('.toast')?.remove(), 3200);
  for (let i = 0; i < 28; i++) {
    const c = h('i', { class: 'confetti' });
    c.style.setProperty('--dx', (Math.random() - 0.5) * 360 + 'px');   // CSS variables drive the keyframes
    c.style.setProperty('--dy', -80 - Math.random() * 200 + 'px');
    c.style.setProperty('--r', Math.random() * 720 + 'deg');
    c.style.background = `hsl(${Math.random() * 360} 85% 60%)`;
    document.body.append(c);
    setTimeout(() => c.remove(), 1800);
  }
}

/* ---------- graphs (plain SVG, no libraries) ---------- */
const NS = 'http://www.w3.org/2000/svg';
function svg(tag, p = {}, ...kids) {          // like h(), but for SVG elements
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(p)) el.setAttribute(k, v);
  el.append(...kids.flat());
  return el;
}
function barChart(data, suffix = '') {        // horizontal bars so long exercise names fit
  const W = 600, row = 30, L = 150, R = 70, max = Math.max(...data.map(d => d.value), 1);
  return svg('svg', { viewBox: `0 0 ${W} ${data.length * row + 10}`, class: 'chart', role: 'img' }, data.map((d, i) => {
    const y = i * row + 5, w = Math.max((W - L - R) * d.value / max, 2);
    return svg('g', {}, svg('text', { x: L - 8, y: y + 15, class: 'lbl', 'text-anchor': 'end' }, d.label.slice(0, 22)),
      svg('rect', { x: L, y, width: w, height: row - 10, rx: 4, class: 'bar' }),
      svg('text', { x: L + w + 6, y: y + 15, class: 'val' }, d.value + suffix));
  }));
}
function lineChart(pts) {                     // pts: [{t: ms, v: number, label: string}]
  const W = 600, H = 260, L = 48, R = 16, T = 14, B = 30;
  const vs = pts.map(p => p.v), lo = Math.min(...vs), span = (Math.max(...vs) - lo) || 1;
  const t0 = pts[0].t, tr = (pts[pts.length - 1].t - t0) || 1;
  const X = p => L + (p.t - t0) / tr * (W - L - R), Y = p => T + (1 - (p.v - lo) / span) * (H - T - B);
  const grid = [0, 1, 2, 3].map(i => { const y = T + (1 - i / 3) * (H - T - B);
    return svg('g', {}, svg('line', { x1: L, x2: W - R, y1: y, y2: y, class: 'grid' }),
      svg('text', { x: L - 6, y: y + 4, class: 'lbl', 'text-anchor': 'end' }, String(+(lo + span * i / 3).toFixed(1)))); });
  return svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img' }, grid,
    svg('polyline', { points: pts.map(p => `${X(p)},${Y(p)}`).join(' '), class: 'line', pathLength: 1 }),
    pts.map(p => svg('circle', { cx: X(p), cy: Y(p), r: 4, class: 'dot' }, svg('title', {}, `${p.label}: ${p.v} ${state.unit}`))),
    svg('text', { x: L, y: H - 8, class: 'lbl' }, pts[0].label),
    svg('text', { x: W - R, y: H - 8, class: 'lbl', 'text-anchor': 'end' }, pts[pts.length - 1].label));
}

let gKind = 'progress', gEx = null;
const GRAPHS = { progress: 'Weight over time (one exercise)', count: 'Overloads per exercise',
  recent: 'Days since last overload', strongest: 'Strongest lifts (current weight)' };

function viewGraphs() {
  const exs = allExercises();
  if (!exs.length) return empty('Add exercises in the Routine tab first.');
  if (!exs.some(e => e.id === gEx)) gEx = exs[0].id;
  const controls = [h('select', { value: gKind, 'aria-label': 'Graph type',
    onchange: ev => { gKind = ev.target.value; render(); } }, Object.entries(GRAPHS).map(([k, v]) => h('option', { value: k }, v)))];
  const logOf = e => state.log.filter(l => l.exId === e.id);
  let chart, note = '';
  if (gKind === 'progress') {
    controls.push(h('select', { value: gEx, 'aria-label': 'Exercise',
      onchange: ev => { gEx = ev.target.value; render(); } }, exs.map(e => h('option', { value: e.id }, e.name))));
    const rows = logOf(findEx(gEx));
    if (rows.length) {
      const t = d => new Date(d + 'T00:00:00').getTime();
      chart = lineChart([{ t: t(rows[0].date) - 864e5, v: rows[0].from, label: 'Start' },
        ...rows.map(l => ({ t: t(l.date), v: l.to, label: l.date }))]);
    }
  } else if (gKind === 'count') {
    chart = barChart(exs.map(e => ({ label: e.name, value: logOf(e).length })).sort((a, b) => b.value - a.value), ' x');
  } else if (gKind === 'recent') {
    const data = exs.filter(e => logOf(e).length).map(e => ({ label: e.name,
      value: Math.round((new Date(today()) - new Date(logOf(e).at(-1).date)) / 864e5) })).sort((a, b) => b.value - a.value);
    if (data.length) chart = barChart(data, ' d');
    note = 'Longer bar = longer since you last overloaded it. Exercises never overloaded are left out.';
  } else {
    chart = barChart(exs.map(e => ({ label: e.name, value: e.weight })).sort((a, b) => b.value - a.value), ' ' + state.unit);
  }
  return h('section', { class: 'card' }, h('h2', {}, GRAPHS[gKind]), h('div', { class: 'row' }, controls),
    chart || empty('No overload data for this graph yet.'), note ? empty(note) : '');
}

/* ---------- progress: sets per muscle group ---------- */
const GROUPS = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Core'];
const PAL = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#8b5cf6', '#ec4899', '#84cc16', '#06b6d4'];
const GDICT = [   // name pattern -> muscle group; first match wins
  [/romanian|rdl|stiff.?leg|leg curl|hamstring/, 'Hamstrings'], [/hip thrust|glute/, 'Glutes'],
  [/squat|lunge|leg press|leg extension/, 'Quads'], [/calf/, 'Calves'], [/deadlift/, 'Back'], [/curl/, 'Biceps'],
  [/incline|bench|chest|push.?up|fly|flye|pec/, 'Chest'], [/dip|tricep|pushdown|skull|extension/, 'Triceps'],
  [/shoulder|overhead press|military|lateral|front raise|face pull|rear delt|shrug/, 'Shoulders'],
  [/pull.?up|chin.?up|pulldown|row|\blat\b/, 'Back'], [/crunch|sit.?up|plank|leg raise|\bab/, 'Core']];
function groupOf(name) {                      // your choice wins, then the keyword guess, else null (ask the user)
  const k = name.trim().toLowerCase(), o = state.groups[k];
  if (GROUPS.includes(o)) return o;
  const m = GDICT.find(d => d[0].test(k));
  return m ? m[1] : null;
}
function doughnut(items, total) {             // a ring made of circles; stroke-dasharray sets each slice's length
  const R = 70, C = 2 * Math.PI * R; let off = 0;
  return svg('svg', { viewBox: '0 0 200 200', class: 'donut', role: 'img' }, svg('circle', { cx: 100, cy: 100, r: R, class: 'ring' }),
    items.map(it => { const len = C * it.sets / total;
      const el = svg('circle', { cx: 100, cy: 100, r: R, class: 'seg', stroke: it.color, 'stroke-dasharray': `${len} ${C - len}`,
        'stroke-dashoffset': -off, transform: 'rotate(-90 100 100)' }, svg('title', {}, `${it.name}: ${it.sets} sets`));
      off += len; return el; }),
    svg('text', { x: 100, y: 102, class: 'dnum', 'text-anchor': 'middle' }, String(total)),
    svg('text', { x: 100, y: 120, class: 'lbl', 'text-anchor': 'middle' }, 'sets'));
}
let pRange = 'week';
function viewProgress() {
  const from = pRange === 'total' ? '' : addDays(today(), pRange === 'week' ? -6 : -29);
  const rows = state.work.filter(x => x.date >= from), by = {}, un = new Map();
  for (const x of rows) {
    const g = groupOf(x.name), k = x.name.trim().toLowerCase();
    if (!g) un.set(k, x.name);
    by[g || 'Unassigned'] = (by[g || 'Unassigned'] || 0) + x.sets;
  }
  const total = Object.values(by).reduce((a, b) => a + b, 0);
  const items = Object.entries(by).sort((a, b) => b[1] - a[1]).map(([name, sets]) =>
    ({ name, sets, color: name === 'Unassigned' ? '#94a3b8' : PAL[GROUPS.indexOf(name)] }));
  const days = new Set(rows.map(x => x.date)).size, ups = state.log.filter(l => l.date >= from).length;
  const tabs = h('div', { class: 'row' }, [['week', 'Weekly'], ['month', 'Monthly'], ['total', 'Total']].map(([k, n]) =>
    h('button', { class: 'tab' + (k === pRange ? ' active' : ''), onclick: () => { pRange = k; animate = false; render(); } }, n)));
  const legend = items.map(it => { const sw = h('i', { class: 'sw' }); sw.style.background = it.color;
    return h('div', { class: 'row' }, sw, h('b', {}, it.name), h('span', {}, `${it.sets} sets`), h('span', { class: 'muted' }, Math.round(it.sets / total * 100) + '%')); });
  return h('div', {}, tabs, h('section', { class: 'card' },
    h('h2', {}, `${total} sets, ${days} training days, ${ups} overloads`),
    total ? h('div', { class: 'dwrap' }, doughnut(items, total), h('div', { class: 'dleg' }, legend))
          : empty('No sets logged in this period. Log exercises in the Today tab.')),
    un.size ? h('section', { class: 'card' }, h('h2', {}, 'Which muscle group?'),
      h('p', { class: 'muted' }, 'I could not guess these. Pick one and they will be counted from now on.'),
      [...un].map(([k, n]) => h('div', { class: 'row' }, h('b', {}, n),
        h('select', { value: '', onchange: ev => { state.groups[k] = ev.target.value; save(); render(); } },
          h('option', { value: '', disabled: true }, 'Choose group'), GROUPS.map(g => h('option', { value: g }, g)))))) : '');
}

/* ---------- targets ---------- */
function status(t) {
  const e = findEx(t.exId);
  if (!e) return ['', 'Exercise removed'];
  if (e.weight >= t.goal) return ['done', 'Achieved'];
  const left = Math.round((new Date(t.date) - new Date(today())) / 864e5);
  const gap = +(t.goal - e.weight).toFixed(2);
  return left < 0 ? ['miss', `Missed by ${-left} days, ${gap} ${state.unit} short`]
                  : ['', `${gap} ${state.unit} to go, ${left} days left`];
}
function viewTargets() {
  const exs = allExercises();
  if (!exs.length) return empty('Add exercises in the Routine tab first.');
  const sel = h('select', {}, exs.map(e => h('option', { value: e.id }, e.name)));
  const goal = h('input', { type: 'number', min: 0, step: 'any', placeholder: 'Goal weight' });
  const date = h('input', { type: 'date', value: today() });
  return h('div', {},
    h('section', { class: 'card' }, h('h2', {}, 'New target'),
      h('div', { class: 'row' }, sel, goal, date, h('button', { onclick: () => {
        const g = wt(goal.value);
        if (!g || !date.value) return alert('Enter a goal weight and a date.');
        state.targets.push({ id: uid(), exId: sel.value, goal: g, date: date.value });
        save(); render();
      } }, 'Add'))),
    state.targets.length ? h('section', { class: 'card' }, state.targets.map(t => {
      const [cls, text] = status(t), e = findEx(t.exId);
      return h('div', { class: 'row' }, h('b', {}, e ? e.name : '(removed)'),
        h('span', {}, `${t.goal} ${state.unit} by ${t.date}`), h('span', { class: cls }, text),
        h('button', { class: 'ghost', onclick: () => { state.targets = state.targets.filter(x => x !== t); save(); render(); } }, 'x'));
    })) : empty('No targets yet.'));
}

/* ---------- backup ---------- */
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
        if (confirm('Replace ALL current data with this backup?')) { state = norm(obj); save(); render(); }
      } catch (e) { alert('That file is not a valid OverloadLog backup.'); }
    };
    rd.readAsText(f);
  });
  return h('section', { class: 'card' }, h('h2', {}, 'Settings and backup'),
    h('label', {}, 'Weight unit', h('select', { value: state.unit, onchange: ev => { state.unit = ev.target.value; save(); } },
      h('option', { value: 'kg' }, 'kg'), h('option', { value: 'lb' }, 'lb'))),
    h('p', { class: 'muted' }, 'Clearing browser data erases everything here. Export regularly.'),
    h('button', { onclick: () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const a = h('a', { href: URL.createObjectURL(blob), download: `overloadlog-${today()}.json` });
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      state.lastBackup = today(); save(); render();
    } }, 'Export backup'),
    h('label', {}, 'Import backup', file),
    h('button', { class: 'ghost', onclick: () => {
      if (confirm('Erase ALL data permanently?')) { state = fresh(); save(); render(); }
    } }, 'Erase all data'));
}

/* ---------- shell ---------- */
const TABS = { routine: ['Routine', viewRoutine], today: ['Today', viewToday], overload: ['Overload', viewOverload],
  log: ['Milestones', viewMilestones], progress: ['Progress', viewProgress], graphs: ['Graphs', viewGraphs], streaks: ['Streaks', viewStreaks], targets: ['Targets', viewTargets], backup: ['Backup', viewBackup] };

function backupNote() {                       // shown at the bottom, only when your last backup is old
  return h('div', { class: 'note' },
    h('div', {}, h('b', {}, 'Back up your data'),
      h('span', {}, 'It lives only in this browser. Export a copy every few weeks.')),
    h('button', { onclick: () => { tab = 'backup'; animate = true; render(); } }, 'Open Backup'));
}

function render() {
  const nav = h('nav', {}, Object.entries(TABS).map(([k, [label]]) =>
    h('button', { class: 'tab' + (k === tab ? ' active' : ''), onclick: () => { tab = k; animate = true; render(); } }, label)));
  const old = state.log.length && (!state.lastBackup || (Date.now() - new Date(state.lastBackup)) / 864e5 > 30);
  const d = current(), pending = d && d.exercises.length && !sess();
  document.getElementById('app').replaceChildren(h('div', { class: 'layout' }, nav, h('div', { class: 'content' },
    pending ? h('p', { class: 'reminder' }, `Reminder: today is ${d.name}. Log it in the Today tab.`) : '',
    h('div', { class: 'view' + (animate ? ' anim' : '') }, TABS[tab][1]()),
    old ? backupNote() : '')));
  animate = false;
}

document.getElementById('suggest').append(...SUGGEST.map(s => h('option', { value: s })));
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();  // ask browser not to evict data
render();
