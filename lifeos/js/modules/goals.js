// goals.js — Goals: big outcomes with milestones, an optional measurable metric and linked tasks.
import { h, clear, dates, fmt, icon, toast, sheet, confirm, prompt, formSheet, segmented, empty, fab, stat, listItem } from '../ui.js';
import { uid } from '../db.js';

const STORE = 'goals';
const TASKS = 'tasks'; // owned by the tasks module; read here, and written only when the user adds a task for a goal
const STALE_DAYS = 14;
const DAY = 86400000;

const CATEGORIES = [
  { value: 'health', label: 'Health', chip: 'good' },
  { value: 'money', label: 'Money', chip: 'warn' },
  { value: 'career', label: 'Career', chip: 'accent' },
  { value: 'mind', label: 'Mind', chip: '' },
  { value: 'relationships', label: 'People', chip: 'bad' },
  { value: 'other', label: 'Other', chip: '' },
];
const STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'done', label: 'Done' },
];
const catOf = (v) => CATEGORIES.find((c) => c.value === v) || CATEGORIES[CATEGORIES.length - 1];

// ---------- record helpers ----------
const num = (v, d = 0) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const trunc = (s, n) => { s = String(s ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const isDateKey = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(dates.parse(s).getTime()) && dates.key(dates.parse(s)) === s;
const tsKey = (ts) => (typeof ts === 'number' && Number.isFinite(ts) ? dates.key(new Date(ts)) : '');

/** Fill defaults so old/partial records never break the UI. */
function norm(g) {
  const o = { ...(g || {}) };
  o.title = String(o.title ?? '');
  o.why = String(o.why ?? '');
  o.category = CATEGORIES.some((c) => c.value === o.category) ? o.category : 'other';
  o.targetDate = isDateKey(o.targetDate) ? o.targetDate : '';
  o.status = STATUSES.some((s) => s.value === o.status) ? o.status : 'active';
  o.milestones = Array.isArray(o.milestones)
    ? o.milestones.filter(Boolean).map((m) => ({ id: m.id || uid(), title: String(m.title ?? ''), done: !!m.done, doneAt: typeof m.doneAt === 'number' && Number.isFinite(m.doneAt) ? m.doneAt : null }))
    : [];
  const m = o.metric;
  o.metric = m && typeof m === 'object' && m.target !== null && m.target !== '' && Number.isFinite(Number(m.target))
    ? { name: String(m.name || 'Progress'), start: num(m.start, 0), target: Number(m.target), current: num(m.current, num(m.start, 0)), unit: String(m.unit ?? '') }
    : null;
  o.completedAt = typeof o.completedAt === 'number' && Number.isFinite(o.completedAt) ? o.completedAt : null;
  const lp = o.lastProgressAt ?? o.updatedAt ?? o.createdAt ?? null;
  o.lastProgressAt = typeof lp === 'number' && Number.isFinite(lp) ? lp : null;
  return o;
}

/** 0..1 — metric-based when a metric exists, otherwise milestone completion. */
function progress(g) {
  if (g.metric) {
    const span = g.metric.target - g.metric.start;
    if (!span) return g.metric.current === g.metric.target ? 1 : 0;
    return clamp01((g.metric.current - g.metric.start) / span);
  }
  const total = g.milestones.length;
  if (!total) return 0;
  return g.milestones.filter((m) => m.done).length / total;
}
const pctOf = (g) => Math.round(progress(g) * 100);
const milestonesDone = (g) => g.milestones.filter((m) => m.done).length;

function deadline(g) {
  if (!g.targetDate) return { text: 'No deadline', cls: 'muted', days: null };
  const n = dates.daysBetween(dates.today(), g.targetDate);
  if (g.status === 'done') return { text: `Due ${dates.label(g.targetDate)}`, cls: 'muted', days: n };
  if (n < 0) return { text: `Overdue by ${-n} day${n === -1 ? '' : 's'}`, cls: 'bad', days: n };
  if (n === 0) return { text: 'Due today', cls: 'warn', days: 0 };
  return { text: `${n} day${n === 1 ? '' : 's'} left`, cls: n <= 7 ? 'warn' : 'muted', days: n };
}

const metricText = (m, digits = 2) => `${fmt.num(m.current, digits)} / ${fmt.num(m.target, digits)}${m.unit ? ' ' + m.unit : ''}`;

function daysSinceProgress(g) {
  const last = g.lastProgressAt || g.createdAt || 0;
  return last ? Math.floor((Date.now() - last) / DAY) : Infinity;
}
const isStale = (g) => g.status === 'active' && daysSinceProgress(g) >= STALE_DAYS;

function sortGoals(list, status) {
  const arr = [...list];
  if (status === 'done') return arr.sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0));
  if (status === 'paused') return arr.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  return arr.sort((a, b) => (a.targetDate || '9999-99-99').localeCompare(b.targetDate || '9999-99-99') || (b.createdAt || 0) - (a.createdAt || 0));
}

// ---------- tasks (read-only view of the tasks store) ----------
const hasTasksStore = (db) => { try { return !!db.db?.objectStoreNames?.contains(TASKS); } catch { return false; } };
async function loadTasks(db) {
  if (!hasTasksStore(db)) return [];
  try { return (await db.all(TASKS)).filter(Boolean); } catch { return []; }
}
const openTasksFor = (tasks, goalId) => tasks.filter((t) => t.goalId === goalId && !t.done);
/** One-pass Map<goalId, openTaskCount> to avoid scanning all tasks for every goal card. */
function openTaskCounts(tasks) {
  const m = new Map();
  for (const t of tasks || []) if (t && t.goalId && !t.done) m.set(t.goalId, (m.get(t.goalId) || 0) + 1);
  return m;
}

// ---------- persistence ----------
/** Re-read the goal so a mutation starts from the newest record, not the snapshot the sheet was drawn from. */
async function fresh(ctx, g) {
  if (!g?.id) return g;
  try { const raw = await ctx.db.get(STORE, g.id); return raw ? norm(raw) : g; } catch { return g; }
}
const chains = new Map(); // goalId -> pending write; serialises quick successive taps so they compose instead of overwriting
/**
 * Apply `patch` (object, or fn(freshRecord) → patch | null) to the newest copy of the goal, one write at a time per goal.
 * `progressed` stamps lastProgressAt (anything that moves the goal forward). Resolves with the saved record.
 */
function mutateGoal(ctx, g, patch, progressed = true) {
  const key = g?.id || g;
  const run = async () => {
    const cur = await fresh(ctx, g);
    const p = typeof patch === 'function' ? patch(cur) : patch;
    if (!p) return cur;
    return ctx.db.put(STORE, { ...cur, ...p, ...(progressed ? { lastProgressAt: Date.now() } : {}) });
  };
  const prev = chains.get(key) || Promise.resolve();
  const next = prev.then(run, run);
  chains.set(key, next);
  next.finally(() => { if (chains.get(key) === next) chains.delete(key); }).catch(() => {});
  return next;
}
/** Save a static patch on the freshest copy of the record. */
const saveGoal = (ctx, g, patch, progressed = true) => mutateGoal(ctx, g, patch, progressed);

async function markDone(ctx, g) {
  await saveGoal(ctx, g, { status: 'done', completedAt: Date.now() });
  toast('Goal completed', {
    ms: 5000, action: 'Undo',
    onAction: () => saveGoal(ctx, g, { status: 'active', completedAt: null }, false).catch((e) => { console.error(e); toast('Could not undo'); }),
  });
}

// ---------- add / edit form ----------
function goalFields(editing) {
  const f = [
    { name: 'title', label: 'Goal', type: 'text', required: true, autofocus: true, placeholder: 'e.g. Run a 10k' },
    { name: 'why', label: 'Why it matters', type: 'textarea', rows: 2, placeholder: 'The reason you will remember on hard days' },
    { name: 'category', label: 'Category', type: 'segment', options: CATEGORIES.map((c) => ({ value: c.value, label: c.label })), value: 'other' },
    { name: 'targetDate', label: 'Target date', type: 'date', hint: 'Optional — leave empty for no deadline' },
    { name: 'metricName', label: 'Measure (optional)', type: 'text', placeholder: 'e.g. Weight, Savings, Books read', hint: 'Track a number instead of ticking milestones. Needs a name and a target; leave all measure fields blank to skip.' },
    { name: 'metricStart', label: 'Start value', type: 'number', step: 'any', placeholder: '0' },
  ];
  if (editing) f.push({ name: 'metricCurrent', label: 'Current value', type: 'number', step: 'any' });
  f.push(
    { name: 'metricTarget', label: 'Target value', type: 'number', step: 'any', placeholder: 'Required when a measure is set' },
    { name: 'metricUnit', label: 'Unit', type: 'text', placeholder: 'kg, EUR, books, km' },
  );
  return f;
}

function toFormValues(g) {
  return {
    title: g.title, why: g.why, category: g.category, targetDate: g.targetDate,
    metricName: g.metric?.name ?? '', metricStart: g.metric?.start ?? '', metricCurrent: g.metric?.current ?? '',
    metricTarget: g.metric?.target ?? '', metricUnit: g.metric?.unit ?? '',
  };
}

function fromFormValues(v, existing) {
  const name = String(v.metricName || '').trim();
  const unit = String(v.metricUnit || '').trim();
  // Any filled measure field means the user wants a metric; then name + target are both required.
  const hasMetric = !!name || !!unit || v.metricStart != null || v.metricTarget != null || v.metricCurrent != null;
  if (hasMetric && !name) return { error: 'Name the measure (e.g. Weight) or clear all measure fields' };
  if (hasMetric && v.metricTarget == null) return { error: 'Enter a target value for the measure (or clear all measure fields)' };
  const start = v.metricStart ?? 0;
  const metric = hasMetric
    ? { name, start, target: v.metricTarget, current: existing?.metric ? (v.metricCurrent ?? existing.metric.current) : (v.metricCurrent ?? start), unit }
    : null;
  return {
    data: {
      title: String(v.title || '').trim(),
      why: String(v.why || '').trim(),
      category: CATEGORIES.some((c) => c.value === v.category) ? v.category : 'other',
      targetDate: v.targetDate || '',
      metric,
    },
  };
}

/** Opens the add (goal=null) or edit form. Resolves with the saved record, or null. */
async function openGoalForm(ctx, { goal = null, prefill = {} } = {}) {
  const editing = !!goal;
  let values = editing ? toFormValues(goal) : { category: 'other', ...prefill };
  for (;;) {
    const vals = await formSheet({
      title: editing ? 'Edit goal' : 'New goal',
      fields: goalFields(editing),
      values,
      saveLabel: editing ? 'Save' : 'Add goal',
      onDelete: editing ? async () => {
        try { await ctx.db.delete(STORE, goal.id); toast('Goal deleted'); }
        catch (e) { console.error(e); toast('Could not delete goal'); }
      } : undefined,
    });
    if (!vals) return null;
    const r = fromFormValues(vals, goal);
    if (r.error) { toast(r.error); values = vals; continue; }
    const now = Date.now();
    try {
      let saved;
      if (editing) {
        const metricMoved = JSON.stringify(r.data.metric) !== JSON.stringify(goal.metric);
        saved = await mutateGoal(ctx, goal, (cur) => ({ ...r.data, lastProgressAt: metricMoved ? now : cur.lastProgressAt }), false);
      } else {
        saved = await ctx.db.put(STORE, { ...r.data, status: 'active', milestones: [], completedAt: null, lastProgressAt: now });
      }
      toast(editing ? 'Goal updated' : 'Goal added');
      return saved;
    } catch (e) { console.error(e); toast('Could not save goal'); return null; }
  }
}

const templates = (ctx) => [
  // Every template carries a complete measure (name + start + target) so it saves in one tap.
  { label: `Lose 5 ${ctx.settings.get('units', 'kg')}`, values: { title: `Lose 5 ${ctx.settings.get('units', 'kg')}`, category: 'health', metricName: 'Weight lost', metricStart: 0, metricTarget: 5, metricUnit: ctx.settings.get('units', 'kg') } },
  { label: 'Save 3000', values: { title: 'Save 3000', category: 'money', metricName: 'Saved', metricStart: 0, metricTarget: 3000, metricUnit: ctx.settings.get('currency', 'USD') } },
  { label: 'Read 12 books', values: { title: 'Read 12 books', category: 'mind', metricName: 'Books read', metricStart: 0, metricTarget: 12, metricUnit: 'books' } },
  { label: 'Run a 10k', values: { title: 'Run a 10k', category: 'health', metricName: 'Longest run', metricStart: 0, metricTarget: 10, metricUnit: 'km' } },
];

// ---------- milestones ----------
async function addMilestone(ctx, g, title) {
  title = String(title || '').trim();
  if (!title) return false;
  await mutateGoal(ctx, g, (cur) => ({ milestones: [...cur.milestones, { id: uid(), title, done: false, doneAt: null }] }));
  return true;
}
async function toggleMilestone(ctx, g, id) {
  const saved = norm(await mutateGoal(ctx, g, (cur) => ({ milestones: cur.milestones.map((m) => (m.id === id ? { ...m, done: !m.done, doneAt: !m.done ? Date.now() : null } : m)) })));
  const ms = saved.milestones;
  const all = ms.length && ms.every((m) => m.done);
  if (all && !saved.metric && saved.status === 'active') {
    toast('All milestones done!', { ms: 5000, action: 'Mark goal done', onAction: () => markDone(ctx, saved).catch((e) => { console.error(e); toast('Could not update goal'); }) });
  }
}
async function editMilestone(ctx, g, m) {
  const vals = await formSheet({
    title: 'Edit milestone',
    fields: [{ name: 'title', label: 'Milestone', type: 'text', required: true, autofocus: true }, { name: 'done', label: 'Done', type: 'toggle' }],
    values: { title: m.title, done: m.done },
    onDelete: async () => {
      try { await mutateGoal(ctx, g, (cur) => ({ milestones: cur.milestones.filter((x) => x.id !== m.id) })); toast('Milestone removed'); }
      catch (e) { console.error(e); toast('Could not remove milestone'); }
    },
  });
  if (!vals) return;
  try {
    await mutateGoal(ctx, g, (cur) => ({ milestones: cur.milestones.map((x) => (x.id === m.id ? { ...x, title: vals.title.trim(), done: !!vals.done, doneAt: vals.done ? (x.doneAt || Date.now()) : null } : x)) }));
  } catch (e) { console.error(e); toast('Could not save milestone'); }
}

/** Quick numeric entry: number keyboard on Android, old value pre-selected so typing replaces it. Resolves with a finite number or null. */
function promptNumber(message, { title = '', value = '', placeholder = '0', okLabel = 'Save' } = {}) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (v) => { if (!settled) { settled = true; resolve(v); } };
    const input = h('input.input', { type: 'number', step: 'any', inputmode: 'decimal', enterkeyhint: 'done', placeholder });
    input.value = value == null ? '' : String(value);
    const submit = () => {
      const raw = String(input.value).trim();
      const n = Number(raw.replace(',', '.'));
      if (raw === '' || !Number.isFinite(n)) { toast('Enter a number'); input.focus(); return false; }
      finish(n);
      return true;
    };
    const s = sheet({
      title, content: [message ? h('p.muted', message) : null, input],
      onClose: () => finish(null),
      actions: [{ label: 'Cancel', onClick: () => finish(null) }, { label: okLabel, primary: true, onClick: () => submit() }],
    });
    input.addEventListener('focus', () => setTimeout(() => { if (input.isConnected) try { input.select(); } catch {} }, 0));
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (submit()) s.close(); } });
    setTimeout(() => { if (input.isConnected) input.focus(); }, 250);
  });
}

async function updateMetric(ctx, g) {
  const m = g.metric;
  if (!m) return;
  const n = await promptNumber(`Current ${m.name.toLowerCase()}${m.unit ? ` (${m.unit})` : ''}`, { title: 'Update progress', value: m.current, okLabel: 'Update' });
  if (n == null) return;
  try {
    const next = norm(await mutateGoal(ctx, g, (cur) => (cur.metric ? { metric: { ...cur.metric, current: n } } : null)));
    if (next.metric && progress(next) >= 1 && next.status === 'active') {
      toast('Target reached!', { ms: 5000, action: 'Mark done', onAction: () => markDone(ctx, next).catch((e) => { console.error(e); toast('Could not update goal'); }) });
    } else toast('Progress updated');
  } catch (e) { console.error(e); toast('Could not update progress'); }
}

async function addTaskForGoal(ctx, g) {
  if (!hasTasksStore(ctx.db)) { toast('Tasks module is not available'); return; }
  const title = await prompt('', { title: `Task for “${trunc(g.title, 30)}”`, placeholder: 'What is the next small step?', okLabel: 'Add task' });
  if (title == null || !title.trim()) return;
  try {
    await ctx.db.put(TASKS, { title: title.trim(), date: '', time: '', priority: 'med', done: false, doneAt: null, goalId: g.id, repeat: 'none', notes: '' });
    toast('Task added', { action: 'Open tasks', onAction: () => ctx.nav('plan/tasks') });
  } catch (e) { console.error(e); toast('Could not add task'); }
}

// ---------- detail sheet ----------
function openDetail(ctx, goalId, registry) {
  if (registry.has(goalId)) return; // a fast double-tap must not stack two sheets for the same goal
  const offs = [];
  const state = { focusMilestone: false, current: null, focusTimer: null };
  // The milestone input is created once per sheet (not in buildDetail) so a half-typed milestone survives redraws.
  state.msInput = h('input.input', { type: 'text', placeholder: 'Add a milestone…', enterkeyhint: 'done' });
  state.submitMs = async () => {
    const title = state.msInput.value.trim();
    if (!title || !state.current) { state.msInput.focus(); return; }
    state.focusMilestone = true;
    state.msInput.value = ''; // clear before the write so a double-tap on Add cannot add it twice
    let ok = false;
    try { ok = await addMilestone(ctx, state.current, title); } catch (e) { console.error(e); }
    if (!ok) { state.msInput.value = title; state.focusMilestone = false; toast('Could not add milestone'); }
  };
  state.msInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); state.submitMs(); } });
  let seq = 0, closed = false, rafId = 0;
  const s = sheet({
    title: '', full: true,
    onClose: () => {
      closed = true; seq++;
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      if (state.focusTimer) { clearTimeout(state.focusTimer); state.focusTimer = null; }
      offs.forEach((f) => f());
      registry.delete(goalId);
    },
  });
  registry.set(goalId, s);
  const redraw = async () => {
    const my = ++seq;
    const raw = await ctx.db.get(STORE, goalId);
    if (closed || my !== seq) return;
    if (!raw) { s.close(); return; }
    const g = norm(raw);
    const tasks = await loadTasks(ctx.db);
    if (closed || my !== seq || !s.body.isConnected) return;
    state.current = g;
    const titleEl = s.el.querySelector('.sheet-title'); if (titleEl) titleEl.textContent = g.title;
    clear(s.body);
    s.body.append(...buildDetail(ctx, g, tasks, s, state));
  };
  const scheduleRedraw = () => {
    if (closed || rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      if (!closed) redraw().catch((e) => console.error('goals detail draw', e));
    });
  };
  offs.push(ctx.db.onChange(STORE, scheduleRedraw), ctx.db.onChange(TASKS, scheduleRedraw));
  redraw().catch((e) => console.error('goals detail draw', e));
}

function barStyle(pct) {
  return pct >= 100 ? { width: '100%', background: 'var(--good)' } : { width: pct + '%' };
}

function buildDetail(ctx, g, tasks, s, state) {
  const cat = catOf(g.category);
  const dl = deadline(g);
  const pct = pctOf(g);
  const open = openTasksFor(tasks, g.id);
  const nodes = [];

  // header chips
  nodes.push(h('div.row.wrap', { style: { marginBottom: '10px' } },
    h('span.chip', { class: cat.chip }, cat.label),
    g.status === 'paused' ? h('span.chip.warn', 'Paused') : null,
    g.status === 'done' ? h('span.chip.good', `Completed${g.completedAt ? ' ' + dates.label(tsKey(g.completedAt)) : ''}`) : null,
    isStale(g) ? h('span.chip.bad', `No progress for ${daysSinceProgress(g)} days`) : null,
    h('span.small.grow', { class: dl.cls, style: { textAlign: 'right' } }, dl.text)));
  if (g.why) nodes.push(h('p.muted', { style: { whiteSpace: 'pre-wrap' } }, g.why));

  // progress
  nodes.push(h('div.row.between', { style: { marginBottom: '6px' } },
    h('span', { style: { fontWeight: 700, fontSize: '20px' } }, `${pct}%`),
    h('span.small.muted', g.metric ? metricText(g.metric) : `${milestonesDone(g)}/${g.milestones.length} milestones`)));
  nodes.push(h('div.progress', h('div', { style: barStyle(pct) })));

  // metric
  if (g.metric) {
    const m = g.metric;
    nodes.push(h('div.section-title', m.name));
    nodes.push(h('div.stats.mb',
      stat('Start', fmt.num(m.start, 2), m.unit || null),
      stat('Current', fmt.num(m.current, 2), m.unit || null),
      stat('Target', fmt.num(m.target, 2), m.unit || null)));
    nodes.push(h('button.btn.block.primary', { onclick: () => updateMetric(ctx, g).catch((e) => { console.error(e); toast('Could not update progress'); }) }, icon('refresh', 20), 'Update current value'));
  }

  // milestones
  nodes.push(h('div.section-title', `Milestones ${milestonesDone(g)}/${g.milestones.length}`));
  if (!g.milestones.length) nodes.push(h('p.small.muted', g.metric ? 'Optional: add steps on the way to the target.' : 'Break it down: add the first concrete step below. Tap a milestone to tick it off.'));
  const list = h('div.list');
  for (const m of g.milestones) {
    list.append(listItem({
      title: m.title,
      sub: m.done && m.doneAt ? `Done ${dates.label(tsKey(m.doneAt))}` : null,
      done: m.done,
      leading: h('span.checkbox', { class: m.done ? 'checked' : '' }, icon('check')),
      right: h('button.icon-btn', { 'aria-label': 'Edit milestone', onclick: (e) => { e.stopPropagation(); editMilestone(ctx, g, m).catch((err) => { console.error(err); toast('Could not open milestone'); }); } }, icon('edit', 20)),
      onClick: () => toggleMilestone(ctx, g, m.id).catch((err) => { console.error(err); toast('Could not update milestone'); }),
    }));
  }
  nodes.push(list);
  // Re-attach the sheet's persistent milestone input (see openDetail) so its text is kept across redraws.
  nodes.push(h('div.row', { style: { marginTop: '8px' } }, h('div.grow', state.msInput), h('button.btn', { onclick: state.submitMs }, icon('plus', 20), 'Add')));
  if (state.focusMilestone) {
    state.focusMilestone = false;
    if (state.focusTimer) clearTimeout(state.focusTimer);
    state.focusTimer = setTimeout(() => { state.focusTimer = null; if (state.msInput.isConnected) state.msInput.focus(); }, 50);
  }

  // tasks
  nodes.push(h('div.section-title', `Open tasks · ${open.length}`));
  if (open.length) {
    const tl = h('div.list');
    for (const t of open.slice(0, 5)) {
      tl.append(listItem({
        title: String(t.title || 'Untitled task'),
        sub: isDateKey(t.date) ? dates.label(t.date) : null,
        leading: h('span.priority-dot', { class: t.priority === 'high' ? 'p-high' : t.priority === 'low' ? 'p-low' : 'p-med' }),
        right: icon('chevron', 18),
        onClick: () => { s.close(); ctx.nav('plan/tasks'); },
      }));
    }
    if (open.length > 5) tl.append(h('p.small.muted', { style: { padding: '8px 0 0' } }, `+${open.length - 5} more in Tasks`));
    nodes.push(tl);
  } else nodes.push(h('p.small.muted', 'No open tasks linked to this goal yet.'));
  nodes.push(h('button.btn.block', { onclick: () => addTaskForGoal(ctx, g).catch((e) => { console.error(e); toast('Could not add task'); }) }, icon('task', 20), 'Add task for this goal'));

  // actions
  nodes.push(h('div.divider'));
  const isDone = g.status === 'done';
  nodes.push(h('div.grid-2',
    h('button.btn', { onclick: () => openGoalForm(ctx, { goal: g }).catch((e) => { console.error(e); toast('Could not open goal form'); }) }, icon('edit', 20), 'Edit'),
    isDone
      ? h('button.btn', { onclick: () => saveGoal(ctx, g, { status: 'active', completedAt: null }).catch((e) => { console.error(e); toast('Could not reopen goal'); }) }, icon('refresh', 20), 'Reopen')
      : h('button.btn', { onclick: () => saveGoal(ctx, g, { status: g.status === 'paused' ? 'active' : 'paused' }).catch((e) => { console.error(e); toast('Could not update goal'); }) }, icon(g.status === 'paused' ? 'arrowUp' : 'moon', 20), g.status === 'paused' ? 'Resume' : 'Pause'),
    isDone
      ? h('span')
      : h('button.btn.primary', { onclick: async () => { try { await markDone(ctx, g); s.close(); } catch (e) { console.error(e); toast('Could not complete goal'); } } }, icon('check', 20), 'Mark done'),
    h('button.btn.danger', {
      onclick: async () => {
        try {
          if (!(await confirm(`Delete “${trunc(g.title, 40)}” and its milestones? Linked tasks stay in Tasks.`))) return;
          await ctx.db.delete(STORE, g.id);
          s.close();
          toast('Goal deleted');
        } catch (e) { console.error(e); toast('Could not delete goal'); }
      },
    }, icon('trash', 20), 'Delete')));
  nodes.push(h('div', { style: { height: '12px' } }));
  return nodes;
}

// ---------- list screen ----------
function goalCard(ctx, g, openCounts, registry) {
  const cat = catOf(g.category);
  const dl = deadline(g);
  const pct = pctOf(g);
  const open = openCounts.get(g.id) || 0;
  return h('div.card.tappable', { onclick: () => openDetail(ctx, g.id, registry) },
    h('div.row.between', { style: { marginBottom: '8px' } },
      h('div.row', { style: { gap: '6px' } }, h('span.chip', { class: cat.chip }, cat.label), isStale(g) ? h('span.chip.bad', 'Stale') : null),
      h('span.small', { class: dl.cls }, dl.text)),
    h('h3', { style: { marginBottom: g.why ? '2px' : '10px' } }, g.title),
    g.why ? h('p.muted.small', { style: { marginBottom: '10px' } }, trunc(g.why, 140)) : null,
    h('div.progress', h('div', { style: barStyle(pct) })),
    // .wrap: when both strings do not fit on one line the second drops to its own row instead of both wrapping mid-text.
    h('div.row.between.wrap.small.muted', { style: { marginTop: '6px', rowGap: '2px' } },
      h('span', `${pct}%${g.metric ? ' · ' + metricText(g.metric, 1) : ''}`),
      h('span', `${milestonesDone(g)}/${g.milestones.length} milestones · ${open} open task${open === 1 ? '' : 's'}`)));
}

function emptyFor(ctx, filter, total) {
  if (total === 0) {
    return h('div',
      empty('No goals yet', 'A goal is a big outcome you can break into milestones or measure with a number. Tap + or start from a template.', 'goal'),
      h('div.chips', { style: { justifyContent: 'center' } },
        templates(ctx).map((t) => h('button.chip.accent', { style: { padding: '9px 14px', fontSize: '13px' }, onclick: () => openGoalForm(ctx, { prefill: t.values }).catch((e) => { console.error(e); toast('Could not open goal form'); }) }, t.label))));
  }
  if (filter === 'active') return empty('No active goals', 'Resume a paused goal or tap + to add a new one.', 'goal');
  if (filter === 'paused') return empty('Nothing paused', 'Goals you pause will wait here until you resume them.', 'moon');
  return empty('No completed goals yet', 'Mark a goal done and it lands here.', 'check');
}

// ---------- AI assistant actions (private helpers) ----------
const LIST_FILTERS = ['active', 'paused', 'done', 'all'];
const catValues = CATEGORIES.map((c) => c.value);
const aiCap = (s, n = 1500) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
/** '' for empty, else a validated 'YYYY-MM-DD' string; throws a plain message otherwise. */
function aiDate(v, field) {
  if (v == null || v === '') return '';
  const s = String(v).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || dates.key(dates.parse(s)) !== s) throw new Error(`${field} must be a real date in YYYY-MM-DD format`);
  return s;
}
/** null for empty, else a finite number; throws a plain message otherwise. */
function aiNumber(v, field) {
  if (v == null || v === '') return null;
  const n = Number(String(v).trim().replace(',', '.'));
  if (!Number.isFinite(n)) throw new Error(`${field} must be a number`);
  return n;
}
/** Load + normalise one goal by id, or throw. */
async function aiGoal(ctx, id) {
  const key = String(id ?? '').trim();
  if (!key) throw new Error('goal_id is required (use goals_list to find it)');
  const raw = await ctx.db.get(STORE, key);
  if (!raw) throw new Error(`No goal with id ${key} (use goals_list to find ids)`);
  return norm(raw);
}
/** Find a milestone by id, exact title or unique title fragment, or throw. */
function aiMilestone(g, ref) {
  const key = String(ref ?? '').trim();
  const byId = g.milestones.find((m) => m.id === key);
  if (byId) return byId;
  const q = key.toLowerCase();
  const exact = g.milestones.filter((m) => m.title.toLowerCase() === q);
  const found = exact.length ? exact : g.milestones.filter((m) => m.title.toLowerCase().includes(q));
  if (!found.length) throw new Error(`No milestone matching "${key}" on goal "${trunc(g.title, 40)}" — use goals_list with detail=true for milestone ids`);
  if (found.length > 1) throw new Error(`"${key}" matches ${found.length} milestones (${found.slice(0, 5).map((m) => `${m.id} "${trunc(m.title, 30)}"`).join(', ')}) — give the milestone id`);
  return found[0];
}
function aiLine(g, taskCounts) {
  const dl = deadline(g);
  const parts = [`${g.id} · "${trunc(g.title, 60)}" [${g.category}] ${g.status} · ${pctOf(g)}%`, dl.text + (g.targetDate ? ` (${g.targetDate})` : '')];
  if (g.metric) parts.push(`${g.metric.name} ${metricText(g.metric)}`);
  if (g.milestones.length) parts.push(`milestones ${milestonesDone(g)}/${g.milestones.length}`);
  const open = taskCounts instanceof Map ? (taskCounts.get(g.id) || 0) : openTasksFor(taskCounts || [], g.id).length;
  if (open) parts.push(`${open} open task${open === 1 ? '' : 's'}`);
  if (isStale(g)) parts.push(`STALE ${daysSinceProgress(g)}d`);
  return parts.join(' · ');
}
function aiDetail(g, taskCounts) {
  const L = [aiLine(g, taskCounts)];
  if (g.why) L.push(`  why: ${trunc(g.why, 200)}`);
  if (g.completedAt) L.push(`  completed ${tsKey(g.completedAt)}`);
  if (g.milestones.length) {
    L.push('  milestones:');
    for (const m of g.milestones.slice(0, 20)) L.push(`   ${m.done ? '[x]' : '[ ]'} ${m.id} "${trunc(m.title, 60)}"${m.done && m.doneAt ? ' done ' + tsKey(m.doneAt) : ''}`);
    if (g.milestones.length > 20) L.push(`   … ${g.milestones.length - 20} more milestones`);
  }
  return L.join('\n');
}
/** Preview-only helpers: never throw, so a confirmation card always renders. */
async function aiPeek(ctx, id) {
  try { const raw = await ctx?.db?.get(STORE, String(id ?? '').trim()); return raw ? norm(raw) : null; } catch { return null; }
}
function aiDateLabel(d) {
  const s = String(d ?? '').trim();
  if (!s) return '';
  try { return /^\d{4}-\d{2}-\d{2}$/.test(s) && dates.key(dates.parse(s)) === s ? dates.label(s) : s; } catch { return s; }
}
const aiName = (g) => `"${trunc(g.title, 50)}"`;
const aiDue = (g) => (g.targetDate ? ` (due ${aiDateLabel(g.targetDate)})` : '');

export default {
  id: 'goals',
  title: 'Goals',
  subtitle: 'Big outcomes & milestones',
  icon: 'goal',
  tab: 'plan',
  stores: { goals: { indexes: ['status'] } },

  async render(container, ctx) {
    let filter = ctx.settings.get('goals:filter', 'active');
    if (!STATUSES.some((s) => s.value === filter)) filter = 'active';
    const PAGE = 50;
    let listLimit = PAGE;
    const openSheets = new Map(); // goalId -> detail sheet
    const head = h('div.mb');
    const listEl = h('div');
    // The category segment has 6 options, too wide for a 343px sheet: wrap it into two rows of three so every
    // option (and the active one) stays visible, instead of a hidden-scrollbar horizontal scroll.
    const style = h('style', '.sheet .form .segmented{flex-wrap:wrap}.sheet .form .segmented .seg{flex:1 1 30%}');
    container.append(style, head, listEl, fab(() => openGoalForm(ctx).catch((e) => { console.error(e); toast('Could not open goal form'); }), 'Add goal'));

    let seq = 0, disposed = false, rafId = 0;
    const draw = async () => {
      const my = ++seq;
      const [raw, tasks] = await Promise.all([ctx.db.all(STORE), loadTasks(ctx.db)]);
      if (disposed || my !== seq || !container.isConnected) return;
      const all = raw.filter(Boolean).map(norm);
      const openCounts = openTaskCounts(tasks);
      const counts = { active: 0, paused: 0, done: 0 };
      for (const g of all) counts[g.status]++;
      clear(head);
      head.append(segmented(
        STATUSES.map((st) => ({ value: st.value, label: counts[st.value] ? `${st.label} · ${counts[st.value]}` : st.label })),
        filter,
        (v) => { filter = v; listLimit = PAGE; ctx.settings.set('goals:filter', v); scheduleDraw(); }));
      const rows = sortGoals(all.filter((g) => g.status === filter), filter);
      clear(listEl);
      if (!rows.length) { listEl.append(emptyFor(ctx, filter, all.length)); return; }
      if (filter === 'active') {
        const stale = rows.filter(isStale).length;
        if (stale) listEl.append(h('div.notice.mb', `${stale} goal${stale === 1 ? '' : 's'} had no progress for ${STALE_DAYS}+ days. Tap one and move something.`));
      }
      const shown = rows.slice(0, listLimit);
      for (const g of shown) listEl.append(goalCard(ctx, g, openCounts, openSheets));
      if (rows.length > shown.length) {
        listEl.append(h('button.btn.block.ghost', { type: 'button', onclick: () => { listLimit += PAGE; scheduleDraw(); } }, `Show more (${rows.length - shown.length} left)`));
      }
    };
    const scheduleDraw = () => {
      if (disposed || rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        if (!disposed) draw().catch((e) => console.error('goals draw', e));
      });
    };
    await draw();
    const offs = [ctx.db.onChange(STORE, scheduleDraw), ctx.db.onChange(TASKS, scheduleDraw)];
    if (ctx.params?.add === '1') openGoalForm(ctx).catch((e) => { console.error(e); toast('Could not open goal form'); });
    return () => {
      disposed = true;
      seq++;
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      offs.forEach((f) => f());
      for (const s of [...openSheets.values()]) { try { s.close(); } catch {} }
    };
  },

  quickActions: [],

  async todayCard(ctx) {
    const active = (await ctx.db.all(STORE)).map(norm).filter((g) => g.status === 'active');
    if (!active.length) return null;
    const top = sortGoals(active, 'active').slice(0, 3);
    return h('div.card.tappable', { onclick: () => ctx.nav('plan/goals') },
      h('div.card-title', h('h3', 'Goals'), h('span.link', `${active.length} active`)),
      h('div.stack', { style: { gap: '10px' } }, top.map((g) => {
        const pct = pctOf(g); const dl = deadline(g);
        return h('div',
          h('div.row.between.small', { style: { marginBottom: '4px' } },
            h('span.grow.ellipsis', { style: { fontWeight: 600 } }, g.title),
            h('span', { class: dl.cls, style: { flex: '0 0 auto' } }, `${pct}% · ${dl.text}`)),
          h('div.progress', h('div', { style: barStyle(pct) })));
      })));
  },

  async exportForAI(ctx, { since, days } = {}) {
    const all = (await ctx.db.all(STORE)).map(norm);
    if (!all.length) return '';
    const tasks = await loadTasks(ctx.db);
    const from = since || dates.addDays(dates.today(), -(days || 30));
    const active = sortGoals(all.filter((g) => g.status === 'active'), 'active');
    const paused = sortGoals(all.filter((g) => g.status === 'paused'), 'paused');
    const done = sortGoals(all.filter((g) => g.status === 'done'), 'done');
    const recentDone = done.filter((g) => g.completedAt && tsKey(g.completedAt) >= from);
    const stale = active.filter(isStale);
    const openCounts = openTaskCounts(tasks);
    const goalIds = new Set(all.map((g) => g.id));
    const openLinked = tasks.filter((t) => t.goalId && !t.done && goalIds.has(t.goalId)).length;

    const line = (g) => {
      const parts = [`**${trunc(g.title, 80)}** [${g.category}]`, `${pctOf(g)}%`];
      const dl = deadline(g);
      parts.push(dl.text + (g.targetDate ? ` (${g.targetDate})` : ''));
      if (g.milestones.length) {
        const next = g.milestones.find((m) => !m.done);
        parts.push(`milestones ${milestonesDone(g)}/${g.milestones.length}${next ? `, next: "${trunc(next.title, 80)}"` : ''}`);
      }
      if (g.metric) parts.push(`${g.metric.name}: ${fmt.num(g.metric.current, 2)}${g.metric.unit ? ' ' + g.metric.unit : ''} (start ${fmt.num(g.metric.start, 2)}, target ${fmt.num(g.metric.target, 2)})`);
      const open = openCounts.get(g.id) || 0;
      parts.push(`${open} open task${open === 1 ? '' : 's'}`);
      if (isStale(g)) parts.push(`STALE: no progress for ${daysSinceProgress(g)} days`);
      let out = '- ' + parts.join(' · ');
      if (g.why) out += `\n  why: ${trunc(g.why, 300)}`;
      return out;
    };

    const L = [];
    L.push('## Goals');
    L.push(`Active: ${active.length} · Paused: ${paused.length} · Done: ${done.length} (${recentDone.length} completed since ${from}) · Open linked tasks: ${openLinked}${stale.length ? ` · Stale (no progress ${STALE_DAYS}+ days): ${stale.length}` : ''}`);
    if (active.length) { L.push('', '### Active goals'); active.forEach((g) => L.push(line(g))); }
    if (paused.length) { L.push('', '### Paused'); paused.forEach((g) => L.push(line(g))); }
    if (recentDone.length) {
      L.push('', '### Recently completed');
      recentDone.forEach((g) => L.push(`- **${trunc(g.title, 80)}** [${g.category}] — done ${tsKey(g.completedAt)}${g.targetDate ? ` (target was ${g.targetDate})` : ''}${g.metric ? ` · ${g.metric.name} ${fmt.num(g.metric.current, 2)}${g.metric.unit ? ' ' + g.metric.unit : ''}` : ''}`));
    }
    let text = L.join('\n');
    if (text.length > 7500) text = text.slice(0, 7490) + '\n…';
    return text;
  },

  actions: [
    {
      name: 'add',
      description: 'Create a new goal. Give metric_name + metric_target to track a number (e.g. "Weight" → 75 kg); otherwise progress comes from ticking milestones. Dates are YYYY-MM-DD; omit target_date for no deadline.',
      params: {
        title: { type: 'string', description: 'Short goal title, e.g. "Run a 10k"' },
        why: { type: 'string', description: 'Why it matters to the user (optional)' },
        category: { type: 'string', enum: catValues, description: 'Life area; default other' },
        target_date: { type: 'string', description: 'Deadline YYYY-MM-DD (optional)' },
        metric_name: { type: 'string', description: 'Name of the number to track, e.g. "Weight", "Saved", "Books read" (optional; needs metric_target)' },
        metric_start: { type: 'number', description: 'Starting value of the metric (default 0)' },
        metric_target: { type: 'number', description: 'Target value of the metric (required when metric_name is set)' },
        metric_unit: { type: 'string', description: 'Unit of the metric, e.g. kg, EUR, km, books (optional)' },
        milestones: { type: 'string', description: 'Initial milestones separated by ";" (optional)' },
      },
      required: ['title'],
      write: true,
      preview: (a = {}) => `Add goal "${a.title}"${a.target_date ? ' due ' + aiDateLabel(a.target_date) : ''}${a.metric_name ? ` tracking ${a.metric_name} → ${a.metric_target}${a.metric_unit ? ' ' + a.metric_unit : ''}` : ''}`,
      async run(ctx, a = {}) {
        const title = String(a.title ?? '').trim();
        if (!title) throw new Error('title is required');
        if (a.category != null && a.category !== '' && !catValues.includes(a.category)) throw new Error(`category must be one of: ${catValues.join(', ')}`);
        const r = fromFormValues({
          title, why: a.why, category: a.category || 'other', targetDate: aiDate(a.target_date, 'target_date'),
          metricName: a.metric_name, metricStart: aiNumber(a.metric_start, 'metric_start'), metricTarget: aiNumber(a.metric_target, 'metric_target'), metricUnit: a.metric_unit,
        }, null);
        if (r.error) throw new Error(r.error);
        const milestones = (Array.isArray(a.milestones) ? a.milestones : String(a.milestones ?? '').split(';')).map((s) => String(s ?? '').trim()).filter(Boolean).map((t) => ({ id: uid(), title: t, done: false, doneAt: null }));
        const saved = norm(await ctx.db.put(STORE, { ...r.data, status: 'active', milestones, completedAt: null, lastProgressAt: Date.now() }));
        return `Added goal ${saved.id} "${trunc(saved.title, 60)}" [${saved.category}]${saved.targetDate ? ' due ' + saved.targetDate : ''}${saved.metric ? ` · ${saved.metric.name} ${metricText(saved.metric)}` : ''}${milestones.length ? ` · ${milestones.length} milestone${milestones.length === 1 ? '' : 's'}` : ''}`;
      },
    },
    {
      name: 'list',
      description: 'List goals with ids, progress %, deadline, metric and milestone counts. Pass goal_id (or detail=true) to also get the why text and each milestone with its id, needed for goals_update_progress.',
      params: {
        status: { type: 'string', enum: LIST_FILTERS, description: 'Filter by status; default active' },
        query: { type: 'string', description: 'Only goals whose title or why contains this text (optional)' },
        goal_id: { type: 'string', description: 'Show one goal in full detail (optional)' },
        detail: { type: 'boolean', description: 'Include why text and milestones with ids (fewer goals shown)' },
      },
      write: false,
      async run(ctx, a = {}) {
        const taskCounts = openTaskCounts(await loadTasks(ctx.db));
        if (a.goal_id) return aiCap(aiDetail(await aiGoal(ctx, a.goal_id), taskCounts));
        const status = a.status || 'active';
        if (!LIST_FILTERS.includes(status)) throw new Error(`status must be one of: ${LIST_FILTERS.join(', ')}`);
        let all = (await ctx.db.all(STORE)).filter(Boolean).map(norm);
        const q = String(a.query ?? '').trim().toLowerCase();
        if (q) all = all.filter((g) => g.title.toLowerCase().includes(q) || g.why.toLowerCase().includes(q));
        const rows = status === 'all'
          ? ['active', 'paused', 'done'].flatMap((st) => sortGoals(all.filter((g) => g.status === st), st))
          : sortGoals(all.filter((g) => g.status === status), status);
        if (!rows.length) return `No ${status === 'all' ? '' : status + ' '}goals${q ? ` matching "${q}"` : ''}.`;
        const max = a.detail ? 8 : 20;
        const L = [`${rows.length} ${status === 'all' ? '' : status + ' '}goal${rows.length === 1 ? '' : 's'}${q ? ` matching "${q}"` : ''} (id · title [category] status · progress):`];
        // Add rows while they fit the ~1,500-char budget so the "… N more" note (and every shown id) survives the cap.
        let len = L[0].length, shown = 0;
        for (const g of rows) {
          if (shown >= max) break;
          const row = a.detail ? aiDetail(g, taskCounts) : aiLine(g, taskCounts);
          if (shown && len + row.length + 1 > 1380) break;
          L.push(row); len += row.length + 1; shown++;
        }
        if (rows.length > shown) L.push(`… ${rows.length - shown} more not shown — narrow with status or query.`);
        return aiCap(L.join('\n'));
      },
    },
    {
      name: 'update_progress',
      description: 'Move a goal forward: set the metric current value, tick (or untick) a milestone, and/or add a new milestone. Milestone ids come from goals_list with detail=true; a unique title fragment also works.',
      params: {
        goal_id: { type: 'string', description: 'Goal id from goals_list' },
        metric_current: { type: 'number', description: 'New current value of the goal metric (only for goals with a metric)' },
        milestone: { type: 'string', description: 'Milestone id or (part of) its title to tick' },
        milestone_done: { type: 'boolean', description: 'true (default) marks that milestone done; false reopens it' },
        add_milestone: { type: 'string', description: 'Title of a new milestone to add' },
      },
      required: ['goal_id'],
      write: true,
      preview: async (a = {}, ctx) => {
        const g = await aiPeek(ctx, a.goal_id);
        const p = [];
        if (a.metric_current != null && a.metric_current !== '') {
          const m = g?.metric;
          p.push(m ? `set ${m.name} to ${a.metric_current}${m.unit ? ' ' + m.unit : ''} (was ${fmt.num(m.current, 2)}, target ${fmt.num(m.target, 2)})` : `set current value to ${a.metric_current}`);
        }
        if (a.milestone) {
          let title = String(a.milestone);
          if (g) { try { title = aiMilestone(g, a.milestone).title; } catch {} }
          p.push(`${a.milestone_done === false ? 'reopen' : 'tick'} milestone "${trunc(title, 40)}"`);
        }
        if (a.add_milestone) p.push(`add milestone "${trunc(a.add_milestone, 40)}"`);
        const what = p.join(', ') || 'no change';
        return g ? `Update goal ${aiName(g)}: ${what}` : `Update goal ${a.goal_id}: ${what}`;
      },
      async run(ctx, a = {}) {
        let g = await aiGoal(ctx, a.goal_id);
        const mc = aiNumber(a.metric_current, 'metric_current');
        const msRef = String(a.milestone ?? '').trim();
        const addTitle = String(a.add_milestone ?? '').trim();
        if (mc == null && !msRef && !addTitle) throw new Error('Give at least one of metric_current, milestone or add_milestone');
        const did = [];
        if (mc != null) {
          if (!g.metric) throw new Error(`Goal "${trunc(g.title, 40)}" has no metric — tick milestones instead`);
          g = norm(await mutateGoal(ctx, g, (cur) => (cur.metric ? { metric: { ...cur.metric, current: mc } } : null)));
          did.push(`${g.metric.name} now ${metricText(g.metric)}`);
        }
        if (msRef) {
          const m = aiMilestone(g, msRef);
          const want = a.milestone_done !== false;
          if (m.done === want) did.push(`milestone "${trunc(m.title, 40)}" was already ${want ? 'done' : 'open'}`);
          else { await toggleMilestone(ctx, g, m.id); g = await aiGoal(ctx, g.id); did.push(`${want ? 'ticked' : 'reopened'} milestone ${m.id} "${trunc(m.title, 40)}"`); }
        }
        if (addTitle) {
          if (!(await addMilestone(ctx, g, addTitle))) throw new Error('add_milestone title is empty');
          g = await aiGoal(ctx, g.id);
          const m = g.milestones[g.milestones.length - 1];
          did.push(`added milestone ${m.id} "${trunc(m.title, 40)}"`);
        }
        const pct = pctOf(g);
        return `Goal ${g.id} "${trunc(g.title, 50)}": ${did.join('; ')} · now ${pct}%${g.milestones.length ? ` · milestones ${milestonesDone(g)}/${g.milestones.length}` : ''}${pct >= 100 && g.status === 'active' ? ' · target reached — ask the user whether to mark it done (goals_set_status)' : ''}`;
      },
    },
    {
      name: 'set_status',
      description: 'Change a goal status: done (complete it), paused, or active (resume a paused goal / reopen a done one).',
      params: {
        goal_id: { type: 'string', description: 'Goal id from goals_list' },
        status: { type: 'string', enum: STATUSES.map((s) => s.value), description: 'New status' },
      },
      required: ['goal_id', 'status'],
      write: true,
      preview: async (a = {}, ctx) => {
        const g = await aiPeek(ctx, a.goal_id);
        if (!g) return `${a.status === 'done' ? 'Mark done' : a.status === 'paused' ? 'Pause' : 'Set active'} goal ${a.goal_id}`;
        const verb = a.status === 'done' ? 'Mark done' : a.status === 'paused' ? 'Pause' : g.status === 'done' ? 'Reopen' : g.status === 'paused' ? 'Resume' : 'Set active';
        return `${verb} goal ${aiName(g)}${aiDue(g)} · ${pctOf(g)}%, currently ${g.status}`;
      },
      async run(ctx, a = {}) {
        if (!STATUSES.some((s) => s.value === a.status)) throw new Error(`status must be one of: ${STATUSES.map((s) => s.value).join(', ')}`);
        const g = await aiGoal(ctx, a.goal_id);
        if (g.status === a.status) return `Goal ${g.id} "${trunc(g.title, 50)}" is already ${a.status}.`;
        if (a.status === 'done') await markDone(ctx, g);
        else await saveGoal(ctx, g, { status: a.status, completedAt: null });
        return `Goal ${g.id} "${trunc(g.title, 50)}" is now ${a.status}${a.status === 'done' ? ` (completed ${dates.today()})` : ''}.`;
      },
    },
    {
      name: 'delete',
      description: 'Permanently delete a goal and its milestones (linked tasks stay in Tasks). Prefer goals_set_status done or paused unless the user explicitly wants it removed.',
      params: {
        goal_id: { type: 'string', description: 'Goal id from goals_list' },
      },
      required: ['goal_id'],
      write: true,
      preview: async (a = {}, ctx) => {
        const g = await aiPeek(ctx, a.goal_id);
        if (!g) return `Delete goal ${a.goal_id} and its milestones`;
        const n = g.milestones.length;
        return `Delete goal ${aiName(g)}${aiDue(g)}${n ? ` and its ${n} milestone${n === 1 ? '' : 's'}` : ''} — linked tasks stay in Tasks`;
      },
      async run(ctx, a = {}) {
        const g = await aiGoal(ctx, a.goal_id);
        await ctx.db.delete(STORE, g.id);
        return `Deleted goal ${g.id} "${trunc(g.title, 60)}" (${g.milestones.length} milestone${g.milestones.length === 1 ? '' : 's'}). Linked tasks were kept.`;
      },
    },
  ],
};
