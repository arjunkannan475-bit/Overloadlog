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
const fresh = () => ({ v: 1, unit: 'kg', routine: null, log: [], targets: [], lastBackup: null });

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
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (valid(s)) return s; }
  catch (e) { console.error('Load failed', e); }
  return fresh();
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch (e) { alert('Could not save. Storage may be full or blocked. Export a backup if you can.'); }
}
let state = load();
let tab = 'routine';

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
    type: 'number', min: lo, max: hi, value: e[k], 'aria-label': k,
    onchange: ev => {
      e[k] = clamp(ev.target.value, lo, hi); ev.target.value = e[k];
      if (e.repMax < e.repMin) { e.repMax = e.repMin; save(); render(); } else save();
    }
  });
  return h('div', { class: 'row' }, h('b', {}, e.name),
    num('sets', 1, 20), 'sets', num('repMin', 1, 100), 'to', num('repMax', 1, 100), 'reps',
    h('span', { class: 'muted' }, `@ ${e.weight} ${state.unit}`),
    h('button', { class: 'ghost', onclick: () => { d.exercises = d.exercises.filter(x => x !== e); save(); render(); } }, 'x'));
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
  return h('div', { class: 'row' }, name, sets, 'sets', min, 'to', max, 'reps @', w, state.unit,
    h('button', { onclick: add }, 'Add'));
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
        state.routine = null; state.targets = []; save(); render();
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
        state.log.push({ id: uid(), exId: e.id, name: e.name, from: e.weight, to: w, date: today() });
        e.weight = w; save(); render();
      };
      inp.addEventListener('keydown', ev => ev.key === 'Enter' && go(inp.value));
      return h('div', { class: 'row' }, h('b', {}, e.name),
        h('span', {}, `${e.sets} x ${e.repMin}-${e.repMax} @ ${e.weight} ${state.unit}`),
        inp, h('button', { onclick: () => go(inp.value) }, 'Overload'),
        h('button', { onclick: () => go(e.weight + step) }, `+${step}`));
    }))));
}

/* ---------- achievement log ---------- */
function viewLog() {
  if (!state.log.length) return empty('No overloads yet. Hit "Overload" on the Overload tab.');
  const days = new Set(state.log.map(l => l.date)).size;
  return h('section', { class: 'card' },
    h('h2', {}, `${state.log.length} overloads on ${days} days`),
    [...state.log].reverse().map(l => h('div', { class: 'row' },
      h('span', { class: 'muted' }, l.date), h('b', {}, l.name),
      h('span', {}, `${l.from} -> ${l.to} ${state.unit}`),
      h('span', { class: 'plus' }, `+${+(l.to - l.from).toFixed(2)}`))));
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
        if (confirm('Replace ALL current data with this backup?')) { state = obj; save(); render(); }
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
const TABS = { routine: ['Routine', viewRoutine], overload: ['Overload', viewOverload],
  log: ['Log', viewLog], targets: ['Targets', viewTargets], backup: ['Backup', viewBackup] };

function render() {
  const nav = h('nav', {}, Object.entries(TABS).map(([k, [label]]) =>
    h('button', { class: 'tab' + (k === tab ? ' active' : ''), onclick: () => { tab = k; render(); } }, label)));
  const old = state.log.length && (!state.lastBackup || (Date.now() - new Date(state.lastBackup)) / 864e5 > 30);
  document.getElementById('app').replaceChildren(nav,
    old ? h('p', { class: 'warn' }, 'Back up your data: Backup tab, then Export.') : '',
    TABS[tab][1]());
}

document.getElementById('suggest').append(...SUGGEST.map(s => h('option', { value: s })));
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();  // ask browser not to evict data
render();
