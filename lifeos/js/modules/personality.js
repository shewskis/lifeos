// personality.js — Big Five personality test (IPIP-NEO-120), a daily quiz from your coach that re-measures you and shows
// how you change, and a digital-twin profile built from your answers. Item pool, norms and texts: js/data/personality.js.
//
// Measurement model. Scores come only from complete sittings ("occasions"): a finished test, or a daily cycle in which all
// 120 test statements have been answered (or skipped) again. Single daily answers never move the profile; they build up
// until the cycle closes (about every 6 weeks at 5 statements a day). Only raw answers are stored; scores and percentiles
// are computed when shown, so a corrected answer or a different comparison group re-scores all of history the same way.
// Percentiles: normal approximation against Kajonius & Johnson (2018) means/SDs. Error bands: Johnson (2014) alphas.
// "Likely changed": reliable change index at 90% (Jacobson & Truax 1991) with IPIP retest reliabilities (Gnambs 2014).
import { h, clear, dates, icon, toast, sheet, confirm, formSheet, segmented, empty, card, listItem, fab, ring, copyText, shareText } from '../ui.js';
import { SCALE, DOMAINS, FACETS, FACET_TEXT, POLES, BALANCED, ITEMS, NORMS, ALPHA, RETEST, TWIN_AREAS, TWIN_QUESTIONS } from '../data/personality.js';

const ANS = 'traitAnswers'; // one record per statement answer: { date, time, ts, item, value (1-5; 0 = skipped), src, run, ms }
const TWIN = 'twinAnswers'; // answers in the user's own words: { date, time, ts, area, qid, question, answer, src }
const META = 'persona';     // test runs (kind 'run'), daily plans ('day'), AI portraits ('summary')
const CORE_N = 120;
const MIN_GAP = 14;          // days before a statement can come back in the daily quiz
const AREA_TARGET = 10;      // open answers per area for that area to count as covered
const PER_DAY = [3, 5, 10];
const SEC_PER_ITEM = 7, SEC_PER_OPEN = 45;
const Z90 = 1.645;
const OCEAN = ['O', 'C', 'E', 'A', 'N']; // display order
const SLOAN = ['E', 'N', 'C', 'A', 'O']; // type-code order (SLOAN notation)
const COLOR = { O: 'var(--accent-2)', C: 'var(--good)', E: 'var(--warn)', A: 'var(--accent)', N: 'var(--bad)' };
const VIEWS = [{ value: 'profile', label: 'Profile' }, { value: 'trends', label: 'Trends' }, { value: 'twin', label: 'Twin' }];
const GROUPS = [{ value: 'all', label: 'Everyone' }, { value: 'men', label: 'Men' }, { value: 'women', label: 'Women' }];
const GROUP_TEXT = { all: 'people', men: 'men', women: 'women' };
const QUESTION_MODEL = 'claude-haiku-5-5'; // a one-line question: fast and cheap
const DRAFT_KEY = 'lifeos:personality:draft';
const FRAMING = 'As you generally are now, not as you wish to be.';
const TOOL_BUDGET = 3400; // chat tool results are cut at 4,000 characters (ai.js runAction)

// ---------- item tables ----------
const ITEM = new Map();
for (const [id, facet, key, text, t120] of ITEMS) ITEM.set(id, { id, facet, domain: facet[0], key, text, t120 });
const ALL = [...ITEM.values()];
const CORE = ALL.filter((i) => i.t120).sort((a, b) => a.t120 - b.t120); // the 120-item test, in Johnson's order
const BY_FACET = {};
for (const i of ALL) (BY_FACET[i.facet] ||= []).push(i);
const FACET_CODES = Object.keys(FACETS);
const facetsOf = (d) => FACET_CODES.filter((c) => c[0] === d);
const AREA = new Map(TWIN_AREAS.map((a) => [a.key, a]));
const SCALE_LABEL = Object.fromEntries(SCALE.map((s) => [s.value, s.label]));
const SCALE_DOWN = [...SCALE].sort((a, b) => b.value - a.value); // "Very accurate" on top
const LABEL_VALUE = Object.fromEntries(SCALE.map((s) => [s.label.toLowerCase(), s.value]));
const NORMED = !!NORMS?.groups?.all;

// Loud check of the item bank (any mistake here would silently skew every score).
(function checkBank() {
  const problems = [];
  if (FACET_CODES.length !== 30) problems.push(`${FACET_CODES.length} facets`);
  for (const c of FACET_CODES) {
    const its = BY_FACET[c] || [];
    if (its.length !== 10) problems.push(`${c}: ${its.length} items`);
    if (its.filter((i) => i.t120).length !== 4) problems.push(`${c}: ${its.filter((i) => i.t120).length} test items`);
    if (!its.some((i) => i.key > 0) || !its.some((i) => i.key < 0)) problems.push(`${c}: one key direction only`);
  }
  if (CORE.length !== CORE_N || CORE.some((it, i) => it.t120 !== i + 1)) problems.push('test order');
  for (let b = 0; b < CORE_N; b += 30) if (new Set(CORE.slice(b, b + 30).map((i) => i.facet)).size !== 30) problems.push(`block ${b / 30 + 1} does not cover all facets`);
  if (problems.length) console.error('Personality item bank check failed:', problems);
})();

// ---------- small helpers ----------
const pad2 = (n) => String(n).padStart(2, '0');
function nowHM() { const d = new Date(); return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`; }
const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** Element.append() would print null/false as text; skip them like h() does. */
const add = (el, ...kids) => { el.append(...kids.flat(Infinity).filter((k) => k != null && k !== false)); return el; };
const isDateKey = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
function snippet(text, n = 120) { const t = String(text ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; }
function hash(s) { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
function ordinal(n) { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
const minutes = (sec) => Math.max(1, Math.round(sec / 60));
const signed = (n) => (n > 0 ? '+' + n : String(n));
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const tint = (d) => `--c:${COLOR[d]}`;
/** IPIP statements have no subject ("Worry about things"); show them as sentences ("I worry about things"). */
const sentence = (text) => (/^(Willing|Interested)\b/.test(text) ? 'I am ' : 'I ') + text.charAt(0).toLowerCase() + text.slice(1);
const stamp = (r) => r.ts || r.createdAt || 0;
const byTs = (a, b) => stamp(a) - stamp(b) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const dayNumber = (date) => Math.round(dates.parse(date).getTime() / 86400000);
const validValue = (v) => Number.isInteger(v) && v >= 1 && v <= 5;
/** "today", "yesterday" or "on Mon 12 Mar"; reads correctly after a verb ("taken today", "measured on Mon 12 Mar"). */
function whenText(date) { const t = dates.today(); return date === t ? 'today' : date === dates.addDays(t, -1) ? 'yesterday' : 'on ' + dates.label(date); }
const kindText = (o) => (o.kind === 'test' ? 'your test' : 'your daily answers');
const kindAI = (o) => (o.kind === 'test' ? 'the full test' : 'the daily quiz (all 120 test statements answered again)');
const firstText = (st) => (st.first?.kind === 'test' ? 'your first test' : 'your first measurement');
const changeText = (c) => (!c.dPct ? 'no change' : c.likely === true ? 'likely a real change' : c.likely === false ? 'within measurement noise' : 'change');

/** Standard normal CDF (Abramowitz & Stegun 26.2.17, |error| < 7.5e-8). */
function phi(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989422804014327 * Math.exp((-z * z) / 2);
  const p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? 1 - p : p;
}

// ---------- scoring ----------
function normGroup(settings) { const g = settings.get('personality:norms', 'all'); return NORMS?.groups?.[g] ? g : 'all'; }
function normFor(scale, group) { return NORMS?.groups?.[group]?.[scale] || NORMS?.groups?.all?.[scale] || null; }
const toPct = (mean, norm) => clamp(Math.round(phi((mean - norm[0]) / norm[1]) * 100), 1, 99);
/** A scale mean (1-5) as a percentile (1-99) with its 90% band (from the scale's alpha). Without norms: 0-100 position. */
function scaleScore(scale, mean, n, group) {
  const norm = normFor(scale, group);
  if (!norm) return { mean, n, pct: Math.round(((mean - 1) / 4) * 100), lo: null, hi: null, normed: false };
  const a = ALPHA?.[scale];
  const sem = typeof a === 'number' && a > 0 && a < 1 ? norm[1] * Math.sqrt(1 - a) : null;
  return { mean, n, pct: toPct(mean, norm), lo: sem ? toPct(mean - Z90 * sem, norm) : null, hi: sem ? toPct(mean + Z90 * sem, norm) : null, normed: true };
}
/** A clear lean: outside the 30-70 "average" band. One rule for the level words, the descriptions and the type letters. */
const clearPct = (p) => p > 70 || p < 30;
/** Level words; "very" only when the whole error band agrees. */
function levelOf(s) {
  if (!s) return '';
  const p = s.pct;
  if (p > 90 && (s.lo == null || s.lo > 70)) return 'Very high';
  if (p > 70) return 'High';
  if (p < 10 && (s.hi == null || s.hi < 30)) return 'Very low';
  if (p < 30) return 'Low';
  return 'Average';
}
const keyed = (it, v) => (it.key > 0 ? v : 6 - v);
/** values: Map item -> answer (1-5, may be a mean of several). Facet = mean of its test statements (reverse-keyed ones
 *  flipped); domain = mean of its facets. Only the 120 test statements are scored: they are what the norms describe. */
function scoreValues(values, group) {
  const facets = {}, domains = {};
  for (const code of FACET_CODES) {
    const vals = [];
    for (const it of BY_FACET[code]) { if (!it.t120) continue; const v = values.get(it.id); if (v != null && v >= 1 && v <= 5) vals.push(keyed(it, v)); }
    if (vals.length) facets[code] = scaleScore(code, avg(vals), vals.length, group);
  }
  for (const d of OCEAN) {
    const fs = facetsOf(d).map((c) => facets[c]).filter(Boolean);
    if (fs.length) domains[d] = scaleScore(d, avg(fs.map((f) => f.mean)), fs.length, group);
  }
  return { facets, domains };
}

/** Type code in SLOAN notation plus an archetype name. A letter is uppercase for a clear lean (outside the 30-70 band),
 *  lowercase otherwise. Against the previous occasion, a letter only flips sides once the score is 5+ points past the
 *  middle, and a clear lean stays clear until the score is 3+ points back inside the band, so noise does not flip it. */
function typeOf(domains, prev) {
  if (!SLOAN.every((d) => domains[d])) return null;
  const sides = {}, clearLean = {};
  for (const d of SLOAN) {
    const p = domains[d].pct;
    let side = p >= 50 ? 'high' : 'low';
    if (prev?.sides?.[d] && prev.sides[d] !== side && Math.abs(p - 50) < 5) side = prev.sides[d];
    let isClear = clearPct(p);
    if (!isClear && prev?.clear?.[d] && prev.sides[d] === side && Math.abs(p - 50) >= 18) isClear = true;
    sides[d] = side;
    clearLean[d] = isClear;
  }
  const pole = (d) => POLES[d][sides[d]];
  const code = SLOAN.map((d) => (clearLean[d] ? pole(d).letter : pole(d).letter.toLowerCase())).join('');
  const strong = SLOAN.filter((d) => clearLean[d]).map((d, i) => ({ d, i, dev: Math.abs(domains[d].pct - 50) })).sort((a, b) => b.dev - a.dev || a.i - b.i);
  const name = !strong.length ? BALANCED.name : strong.length === 1 ? `The ${pole(strong[0].d).noun}` : `The ${pole(strong[1].d).adj} ${pole(strong[0].d).noun}`;
  const words = SLOAN.map((d) => (clearLean[d] ? pole(d).word : 'slightly ' + pole(d).word.toLowerCase()));
  return { code, name, sides, clear: clearLean, words, balanced: !strong.length };
}

/** Occasions from raw answers: every finished test, and every daily cycle that covered all 120 test statements again
 *  (answered or skipped; an item answered twice in one cycle counts as the mean). A finished test restarts the cycle.
 *  The cycle starts open, so daily measurements stand on their own (discarding a test keeps the ones after it).
 *  Each occasion keeps the answer records it was scored from (`recs`), so the facet sheet can show and fix them. */
function buildOccasions(answers, doneRuns, group) {
  const events = [];
  for (const r of doneRuns) events.push({ at: r.finishedAt || 0, run: r });
  for (const a of answers) if (!a.run && ITEM.get(a.item)?.t120 && (validValue(a.value) || a.value === 0)) events.push({ at: stamp(a), a });
  events.sort((x, y) => x.at - y.at || (x.run ? -1 : 0) - (y.run ? -1 : 0));
  const occasions = [];
  let cycle = new Map(), covered = new Set(), cycleFrom = null;
  for (const e of events) {
    if (e.run) {
      const values = new Map(), recs = new Map();
      for (const a of answers) if (a.run === e.run.id && validValue(a.value)) { values.set(a.item, a.value); recs.set(a.item, [a]); }
      const date = e.run.finishedDate || e.run.date;
      occasions.push({ kind: 'test', run: e.run, at: e.at, date, from: e.run.date, values, recs });
      cycle = new Map(); covered = new Set(); cycleFrom = date;
    } else {
      if (cycleFrom == null) cycleFrom = e.a.date;
      covered.add(e.a.item);
      if (validValue(e.a.value)) { const list = cycle.get(e.a.item) || []; list.push(e.a); cycle.set(e.a.item, list); }
      if (covered.size === CORE_N) {
        const values = new Map([...cycle].map(([k, list]) => [k, avg(list.map((r) => r.value))]));
        occasions.push({ kind: 'cycle', at: e.at, date: e.a.date, from: cycleFrom, values, recs: new Map(cycle) });
        cycle = new Map(); covered = new Set(); cycleFrom = e.a.date;
      }
    }
  }
  let prev = null;
  for (const o of occasions) { o.scores = scoreValues(o.values, group); o.type = typeOf(o.scores.domains, prev); prev = o.type || prev; }
  return { occasions, covered };
}
/** Domain changes between two occasions; `likely` = reliable change index beyond 1.645 (90%). */
function compare(from, to, group) {
  const out = [];
  for (const d of OCEAN) {
    const a = from?.scores?.domains[d], b = to?.scores?.domains[d];
    if (!a || !b) continue;
    const norm = normFor(d, group), r = RETEST?.[d];
    const dMean = b.mean - a.mean;
    const likely = norm && typeof r === 'number' && r > 0 && r < 1 ? Math.abs(dMean) > Z90 * norm[1] * Math.sqrt(2 * (1 - r)) : null;
    out.push({ d, from: a.pct, to: b.pct, dPct: b.pct - a.pct, dMean, likely });
  }
  return out;
}

// ---------- full-screen sheets ----------
// While the test or quiz sheet covers the page, every answer is a db write that used to rebuild the whole page (and
// recompute every score) behind the sheet — the main cause of lag while answering. The page now waits and redraws
// once when the sheet closes.
let overlayOpen = 0;
function overlayDone() { overlayOpen = Math.max(0, overlayOpen - 1); if (!overlayOpen) window.dispatchEvent(new Event('pers:portrait')); }

// ---------- state ----------
async function loadState(ctx) {
  const { db } = ctx;
  const [raw, twinAll, meta] = await Promise.all([db.all(ANS), db.all(TWIN), db.all(META)]);
  const runs = meta.filter((r) => r.kind === 'run').sort((a, b) => (a.startedAt || 0) - (b.startedAt || 0));
  const doneRuns = runs.filter((r) => r.status === 'done').sort((a, b) => (a.finishedAt || 0) - (b.finishedAt || 0));
  const doneIds = new Set(doneRuns.map((r) => r.id));
  const active = runs.filter((r) => r.status === 'active').pop() || null;
  // The user's answers: daily, chat and corrected ones, plus finished tests. An unfinished or discarded test does not count.
  const answers = raw.filter((a) => ITEM.has(a.item) && (!a.run || doneIds.has(a.run))).sort(byTs);
  const twin = twinAll.filter((t) => String(t.answer ?? '').trim()).sort(byTs);
  const days = new Map(meta.filter((r) => r.kind === 'day' && isDateKey(r.date)).map((r) => [r.date, r]));
  const portraits = meta.filter((r) => r.kind === 'summary' && r.text).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  const group = normGroup(ctx.settings);
  const { occasions, covered } = buildOccasions(answers, doneRuns, group);
  const latest = new Map();
  for (const a of answers) if (validValue(a.value)) latest.set(a.item, a);
  const byDate = new Map(); // date -> statements answered or skipped outside a test that day
  for (const a of answers) if (!a.run) { if (!byDate.has(a.date)) byDate.set(a.date, new Set()); byDate.get(a.date).add(a.item); }
  const doneDates = new Set(doneRuns.map((r) => r.finishedDate || r.date)); // days a test that still counts was finished
  // Days spent on a test (10+ test answers, finished or still in progress) count for the streak: the quiz is blocked then.
  const testCounts = new Map();
  const dayOf = (a) => (a.ts ? dates.key(new Date(a.ts)) : a.date); // first-answer day: changing an answer later does not move it
  for (const a of raw) if (a.run && (doneIds.has(a.run) || a.run === active?.id)) { const d = dayOf(a); testCounts.set(d, (testCounts.get(d) || 0) + 1); }
  const testDates = new Set([...testCounts].filter(([, n]) => n >= 10).map(([d]) => d));
  const last = occasions[occasions.length - 1] || null;
  const answered = answers.filter((a) => validValue(a.value)); // real answers (skips left out)
  return { raw, answers, answered, twin, runs, doneRuns, active, days, portraits, group, occasions, cycle: covered, latest, byDate, doneDates, testDates, last, first: occasions[0] || null, baseline: doneRuns[0] || null };
}
const runAnswers = (st, run) => { const m = new Map(); for (const a of st.raw) if (a.run === run.id) m.set(a.item, a); return m; };
function coverage(twin) { const c = {}; for (const t of twin) c[t.area] = (c[t.area] || 0) + 1; return c; }
/** How much the twin knows: 40% statements answered (of 300), 60% open-answer coverage across the areas. */
function twinScore(st) {
  const asked = new Set(st.answers.filter((a) => validValue(a.value)).map((a) => a.item)).size;
  const cov = coverage(st.twin);
  const areaPart = TWIN_AREAS.length ? avg(TWIN_AREAS.map((a) => Math.min(1, (cov[a.key] || 0) / AREA_TARGET))) : 0;
  return { pct: Math.round((0.4 * (asked / ALL.length) + 0.6 * areaPart) * 100), asked, cov, total: st.twin.length };
}

// ---------- daily quiz plan ----------
const perDay = (settings) => { const n = Number(settings.get('personality:perDay', 5)); return PER_DAY.includes(n) ? n : 5; };
const coreShare = (n) => Math.ceil(n * 0.6); // 5 a day: 3 test statements (a new measurement about every 6 weeks) + 2 others
const cycleWeeks = (settings) => Math.round(Math.ceil(CORE_N / coreShare(perDay(settings))) / 7);
const twinDaily = (settings) => settings.get('personality:twinDaily', true) !== false;
const autoAIQuestion = (settings) => settings.get('personality:aiQuestions', false) === true;
const dailyOnToday = (settings) => settings.get('personality:todayCard', true) !== false;
const hasKey = (ctx) => !!String(ctx.settings.get('ai:apiKey') || '').trim();
const aiMod = (ctx) => (ctx.modules || []).find((m) => m.id === 'ai' && typeof m.complete === 'function') || null;
const canUseAI = (ctx) => hasKey(ctx) && !!aiMod(ctx);
/** A "test day" plan (no quiz) only stands while the test finished that day still counts (not discarded). */
const isTestDay = (st, day) => !!(day?.testDay && st.doneDates.has(day.date));
/** The statements planned for a day: { items, extra, test }. A test day keeps only what was answered before the test, and
 *  only while its test counts. Once that test is discarded the day falls back to the quiz planned before it ("planned"),
 *  or to a fresh plan made the first time it is needed ("replan"; items null until then). The flag itself is never
 *  cleared, so undoing the discard turns the day back into a test day. */
function planOf(st, day) {
  if (!day) return null;
  const extra = day.extra || [];
  if (!day.testDay || st.doneDates.has(day.date)) return { items: day.items || [], extra, test: !!day.testDay };
  return { items: day.planned || day.replan || null, extra, test: false };
}
const planIds = (plan) => [...((plan && plan.items) || []), ...((plan && plan.extra) || [])];

/** Statements for a day, spread over the five domains in a rotating order. About 60% are test statements not yet
 *  answered (or skipped) in the current cycle, stalest first; the rest come from the other 180 (never-answered first).
 *  Nothing answered or skipped in the last MIN_GAP days comes back. */
function pickItems(st, date, n, exclude = new Set()) {
  const last = new Map();
  for (const a of st.answers) { const p = last.get(a.item); if (!p || a.date > p) last.set(a.item, a.date); }
  const age = (id) => { const l = last.get(id); return l ? dates.daysBetween(l, date) : Infinity; };
  const dn = dayNumber(date);
  const order = OCEAN.map((_, i) => OCEAN[(i + dn) % OCEAN.length]);
  const pool = (core) => {
    const p = {};
    for (const d of OCEAN) {
      p[d] = ALL.filter((it) => it.domain === d && !!it.t120 === core && !exclude.has(it.id) && !(core && st.cycle.has(it.id)))
        .map((it) => ({ id: it.id, age: age(it.id), tie: hash(date + it.id) }))
        .filter((x) => x.age >= MIN_GAP)
        .sort((a, b) => (b.age === a.age ? a.tie - b.tie : b.age - a.age));
    }
    return p;
  };
  const corePool = pool(true), extPool = pool(false);
  const out = [];
  let k = dn; // the rotation continues across both passes, so the domains spread evenly
  const take = (p, count) => {
    let got = 0, misses = 0;
    while (got < count && misses < OCEAN.length) {
      const x = p[order[k++ % OCEAN.length]].shift();
      if (x) { out.push(x.id); got++; misses = 0; } else misses++;
    }
    return got;
  };
  const core = take(corePool, coreShare(n));
  take(extPool, n - core);
  if (out.length < n) take(corePool, n - out.length);
  return out.sort((a, b) => hash(date + ':' + a) - hash(date + ':' + b));
}
async function saveDay(ctx, st, day) { const saved = await ctx.db.put(META, day); st.days.set(saved.date, saved); return saved; }
function newDay(ctx, st, date) {
  return { id: 'day-' + date, kind: 'day', date, items: pickItems(st, date, perDay(ctx.settings)), extra: [], skippedItems: [], twin: null, twinState: 'pending', shown: [], shownText: [], skipped: [] };
}
async function ensureDay(ctx, st, date = dates.today()) {
  const have = st.days.get(date);
  if (have && Array.isArray(have.items)) {
    // a test day whose test was discarded and that had no quiz planned before it: plan one now (kept apart, see planOf)
    if (have.testDay && !st.doneDates.has(date) && !have.planned && !have.replan) return saveDay(ctx, st, { ...have, replan: pickItems(st, date, perDay(ctx.settings)) });
    return have;
  }
  return saveDay(ctx, st, newDay(ctx, st, date));
}
/** Statements decide whether a day is done (and the streak); the open question is a bonus that never breaks it. */
function dayStatus(st, settings, date = dates.today()) {
  const twinOn = twinDaily(settings);
  const day = st.days.get(date);
  const plan = planOf(st, day);
  if (!plan || !plan.items) {
    const n = perDay(settings);
    return { day: day || null, total: n, left: n, twinLeft: twinOn && (!day || day.twinState === 'pending') ? 1 : 0, complete: false };
  }
  const got = st.byDate.get(date) || new Set();
  const skipped = new Set(day.skippedItems || []);
  const left = plan.items.filter((id) => !got.has(id) && !skipped.has(id)).length;
  const twinLeft = twinOn && !plan.test && day.twinState === 'pending' ? 1 : 0;
  return { day, total: plan.items.length, left, twinLeft, complete: left === 0 };
}
const dayDone = (st, settings, d) => (st.days.has(d) && dayStatus(st, settings, d).complete) || st.testDates.has(d);
function streakOf(st, settings) {
  let d = dates.today();
  if (!dayDone(st, settings, d)) d = dates.addDays(d, -1);
  let n = 0;
  while (dayDone(st, settings, d)) { n++; d = dates.addDays(d, -1); }
  return n;
}
function daysDone(st, settings, span = 30) {
  let n = 0;
  for (let i = 0; i < span; i++) if (dayDone(st, settings, dates.addDays(dates.today(), -i))) n++;
  return n;
}
const quizSeconds = (s) => s.left * SEC_PER_ITEM + s.twinLeft * SEC_PER_OPEN;
/** Cycle progress toward the next profile update. Right after a test, its statements cannot come back for MIN_GAP days. */
function cycleInfo(st, settings) {
  const done = st.cycle.size, left = CORE_N - done;
  const perDayCore = coreShare(perDay(settings));
  const wait = st.last?.kind === 'test' && !done ? Math.max(0, MIN_GAP - dates.daysBetween(st.last.date, dates.today())) : 0;
  return { done, left, wait, back: wait ? dates.addDays(st.last.date, MIN_GAP) : null, days: wait + Math.ceil(left / perDayCore) };
}

/** Built-in question: the least-covered area first, lighter questions before deeper ones; never one already answered,
 *  nor one skipped in the last 60 days. */
function pickBank(st, date, exclude = new Set(), avoidArea = null) {
  const used = new Set(st.twin.map((t) => t.qid).filter(Boolean));
  for (const d of st.days.values()) if (Math.abs(dates.daysBetween(d.date, date)) < 60) for (const q of d.skipped || []) used.add(q);
  const cov = coverage(st.twin);
  const dn = dayNumber(date);
  const areas = TWIN_AREAS.map((a, i) => ({ key: a.key, n: cov[a.key] || 0, rot: (i + dn) % TWIN_AREAS.length }))
    .filter((a) => a.key !== avoidArea)
    .sort((a, b) => a.n - b.n || a.rot - b.rot);
  for (const a of areas) {
    const q = TWIN_QUESTIONS.filter((x) => x.area === a.key && !used.has(x.id) && !exclude.has(x.id))
      .sort((x, y) => x.depth - y.depth || hash(date + x.id) - hash(date + y.id))[0];
    if (q) return { qid: q.id, area: q.area, question: q.text, kind: q.kind, options: q.kind === 'choice' && Array.isArray(q.options) ? q.options : null, src: 'bank' };
  }
  return null;
}
function leastCoveredArea(st) {
  const cov = coverage(st.twin);
  return [...TWIN_AREAS].sort((a, b) => (cov[a.key] || 0) - (cov[b.key] || 0))[0]?.key || null;
}

// ---------- AI ----------
const AI_SENDS = 'your type, your earlier answers in this area and the questions you were already asked';
const TWIN_Q_SYSTEM = [
  "You are the user's personal AI coach inside their private LifeOS app. You ask them one question so the app can build a digital twin of them: an AI that can answer, decide and talk like them.",
  'Write in second person, warm and natural. It must be answerable on a phone in 1-3 sentences, and concrete: ask for a real example or story, a preference with its reason, or what they would do in a specific situation. Never a yes/no question.',
  'A natural follow-up to something they already said is welcome; never repeat or rephrase a question they already answered or were offered today.',
  'Never ask about sexual matters, medical or mental-health diagnoses, or details of traumatic events. Stay neutral on religion and politics.',
  'Reply with the question only: one line, under 200 characters, no quotes, no preamble.',
].join(' ');
async function aiTwinQuestion(ctx, st, date, area, offered, signal) {
  const ai = aiMod(ctx);
  if (!ai || !hasKey(ctx)) throw new Error('AI coach not set up');
  const a = AREA.get(area) || TWIN_AREAS[0];
  const L = [`Area: ${a.name}. ${a.why || ''}`.trim()];
  const t = st.last?.type;
  if (t) L.push(`Their Big Five profile: ${t.words.join(', ')}.`);
  const inArea = st.twin.filter((x) => x.area === a.key).slice(-12);
  if (inArea.length) { L.push('', 'What they already said in this area (oldest first):'); for (const x of inArea) L.push(`- ${snippet(x.question || '(own note)', 140)} -> ${snippet(x.answer, 200)}`); }
  // only questions that were actually asked (not topics the user typed themselves)
  const elsewhere = st.twin.filter((x) => x.area !== a.key && x.qid && x.question).slice(-25);
  if (elsewhere.length) { L.push('', 'Questions already asked in other areas (do not repeat):'); for (const x of elsewhere) L.push('- ' + snippet(x.question, 120)); }
  if (offered?.length) { L.push('', 'Already offered today (do not repeat):'); for (const s of offered) L.push('- ' + snippet(s, 140)); }
  L.push('', `Write one new question about "${a.name}".`);
  const text = await ai.complete(ctx, { system: TWIN_Q_SYSTEM, prompt: L.join('\n'), model: QUESTION_MODEL, maxTokens: 3000, effort: 'low', signal });
  const question = snippet(String(text || '').split('\n').map((s) => s.trim()).filter(Boolean)[0]?.replace(/^["'“”]+|["'“”]+$/g, ''), 300);
  if (question.length < 8) throw new Error('the AI returned no question');
  return { qid: 'ai-' + date + '-' + hash(question).toString(36), area: a.key, question, why: '', kind: 'text', options: null, src: 'ai' };
}

const PORTRAIT_SYSTEM = [
  "You are a perceptive, kind psychologist and writer. From a Big Five personality profile and a person's own answers, write the portrait at the heart of their digital twin.",
  'Every claim must rest on the data: name the score or quote the answer behind it, briefly. Where the data is thin, say so instead of guessing. Plain English, second person ("You ..."), no clinical labels, no flattery, nothing that would fit anyone.',
].join(' ');
async function writePortrait(ctx, signal) {
  const ai = aiMod(ctx);
  if (!ai || !hasKey(ctx)) throw new Error('Add your Anthropic API key in Settings first');
  const st = await loadState(ctx);
  if (!st.last) throw new Error('Take the personality test first');
  const profile = twinMarkdown(ctx, st, { forAI: true });
  const prompt = `${profile}\n\nWrite the portrait in Markdown, 350-550 words, with these short sections: "Who you are" (one paragraph), "How you think and decide", "How you are with people", "What drives you", "How you talk" (tone, humor, typical phrasing, only from evidence in their answers), "Tensions and growth edges". End with one line starting "Your twin should:" listing 3-5 concrete behaviours to imitate.`;
  const text = await ai.complete(ctx, { system: PORTRAIT_SYSTEM, prompt, maxTokens: 12000, effort: 'medium', signal });
  if (!text.trim()) throw new Error('The AI returned nothing');
  return ctx.db.put(META, { kind: 'summary', date: dates.today(), text: text.trim(), model: String(ctx.settings.get('ai:model') || ''), basis: { statements: new Set(st.answered.map((a) => a.item)).size, open: st.twin.length } });
}

/** Markdown portrait → safe nodes (headings, bullets, paragraphs; emphasis markers dropped). */
function miniMd(text) {
  const strip = (s) => s.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/(^|\s)[*_]([^*_]+)[*_](?=[\s.,;:!?]|$)/g, '$1$2').replace(/`([^`]+)`/g, '$1');
  const out = [];
  let list = null;
  for (const raw of String(text || '').split('\n')) {
    const line = raw.trim();
    if (!line) { list = null; continue; }
    const m = line.match(/^#{1,6}\s+(.*)$/);
    if (m) { list = null; out.push(h('h4', strip(m[1]))); continue; }
    const b = line.match(/^[-*•]\s+(.*)$/);
    if (b) { if (!list) { list = h('ul'); out.push(list); } list.append(h('li', strip(b[1]))); continue; }
    list = null;
    out.push(h('p', strip(line)));
  }
  return out;
}

// ---------- texts for the AI and for export ----------
function strongStatements(st, limit = 40) {
  const rows = [...st.latest.values()].filter((a) => a.value === 1 || a.value === 5).sort((a, b) => stamp(b) - stamp(a));
  return { yes: rows.filter((a) => a.value === 5).slice(0, limit), no: rows.filter((a) => a.value === 1).slice(0, limit) };
}
function profileLines(st) {
  const o = st.last, t = o.type, sc = o.scores;
  const L = [];
  if (t) L.push(`Type ${t.code} "${t.name}" (${t.words.join(', ')}). Uppercase letter = clear lean, lowercase = slight lean.`);
  L.push(`Last measured ${o.date} by ${kindAI(o)}. ${NORMED ? `Percentiles vs ${GROUP_TEXT[st.group]} who took the IPIP-NEO-120 online (Kajonius & Johnson 2018); each is an estimate, roughly ±10-20 points for traits and more for facets.` : 'Scores 0-100.'}`);
  for (const d of OCEAN) { const s = sc.domains[d]; if (s) L.push(`${DOMAINS[d].name} ${s.pct} (${levelOf(s).toLowerCase()}): ` + facetsOf(d).map((c) => `${FACETS[c]} ${sc.facets[c]?.pct ?? '-'}`).join(', ')); }
  return L;
}
function changeLines(st) {
  if (st.occasions.length < 2) return [`Only one measurement so far (${st.first.date}).`];
  const ch = compare(st.first, st.last, st.group);
  const flagged = ch.filter((c) => c.likely);
  return [
    `${st.occasions.length} measurements from ${st.first.date} to ${st.last.date}.`,
    flagged.length
      ? 'Likely changes since the first (bigger than normal retest wobble at 90% confidence; about 1 in 10 such flags is still noise): ' + flagged.map((c) => `${DOMAINS[c.d].name} ${c.from} -> ${c.to}`).join('; ') + '.'
      : 'No change bigger than measurement noise since the first.',
    'Differences not listed are too small to tell apart from noise; never present them as change.',
  ];
}
function twinMarkdown(ctx, st, { forAI = false } = {}) {
  const name = String(ctx.settings.get('name', '') || '').trim();
  const who = name || 'the user';
  const L = [];
  if (!forAI) {
    L.push(`# Digital twin profile: ${who}`, '', `Built in LifeOS on ${dates.today()} from a Big Five test (IPIP-NEO-120), ${plural(st.answered.length, 'statement answer')} and ${plural(st.twin.length, 'answer')} in their own words.`, '');
    L.push('## How to use this', `You are role-playing ${who}. Answer, decide and talk the way they would, using the profile and their own words below. Mirror their tone and phrasing. When something is not covered, infer it from their personality and values and say that you are inferring. Never invent facts about their life.`, '');
  }
  if (st.last) L.push('## Personality (Big Five)', ...profileLines(st).map((l) => '- ' + l), ...changeLines(st).map((l) => '- ' + l), '');
  const strong = strongStatements(st, forAI ? 25 : 40);
  if (strong.yes.length || strong.no.length) {
    L.push('## How they describe themselves');
    if (strong.yes.length) L.push('Very accurate: ' + strong.yes.map((a) => `"${sentence(ITEM.get(a.item).text)}"`).join('; ') + '.');
    if (strong.no.length) L.push('Very inaccurate: ' + strong.no.map((a) => `"${sentence(ITEM.get(a.item).text)}"`).join('; ') + '.');
    L.push('');
  }
  const portrait = st.portraits[st.portraits.length - 1];
  if (portrait && !forAI) L.push(`## Portrait (written by their AI coach, ${portrait.date})`, portrait.text, '');
  if (st.twin.length) {
    // Share the size budget fairly: the newest answer of every area first, then the next newest of every area, and so on.
    const budget = forAI ? 24000 : 30000;
    let used = L.join('\n').length + 30;
    const fmtLine = (t) => `- ${t.question ? 'Q: ' + snippet(t.question, 200) + ' A: ' : ''}${snippet(t.answer, forAI ? 600 : 1500)} (${t.date})`;
    const queues = [...TWIN_AREAS, { key: '__other', name: 'Other' }]
      .map((a) => ({ a, rows: st.twin.filter((t) => (a.key === '__other' ? !AREA.has(t.area) : t.area === a.key)).reverse(), lines: [] }))
      .filter((q) => q.rows.length);
    for (let i = 0, added = true; added; i++) {
      added = false;
      for (const q of queues) {
        const t = q.rows[i];
        if (!t) continue;
        const line = fmtLine(t);
        const cost = line.length + 1 + (q.lines.length ? 0 : q.a.name.length + 5);
        if (used + cost > budget) continue;
        q.lines.push(line);
        used += cost;
        added = true;
      }
    }
    const kept = queues.reduce((n, q) => n + q.lines.length, 0);
    L.push('## In their own words');
    for (const q of queues) if (q.lines.length) L.push(`### ${q.a.name}`, ...q.lines);
    if (kept < st.twin.length) L.push(`(${st.twin.length - kept} older answers left out to keep this under the size limit)`);
  }
  return L.join('\n').trim();
}

// ---------- styles (in <head>: the test and quiz sheets live outside the module container) ----------
const STYLE = `
.pers-progress{height:6px;border-radius:3px;background:var(--card-2);overflow:hidden;margin:2px 0 10px}
.pers-progress>div{height:100%;background:var(--accent);border-radius:3px;transition:width .25s}
.pers-lead{margin:14px 0 4px;font-size:13px;color:var(--muted);font-weight:600}
.pers-statement{font-size:clamp(21px,6vw,26px);font-weight:700;line-height:1.3;letter-spacing:-.01em;min-height:3.9em;display:flex;align-items:center;margin:0 0 12px}
.pers-question{font-size:clamp(18px,5vw,21px);font-weight:700;line-height:1.35;margin:12px 0 6px}
.pers-scale{display:flex;flex-direction:column;gap:8px}
.pers-opt{display:flex;align-items:center;gap:14px;width:100%;min-height:54px;padding:0 16px;border-radius:14px;background:var(--card-2);border:1.5px solid var(--border);font-weight:600;font-size:15.5px;text-align:left;color:var(--text);transition:background .12s,border-color .12s}
.pers-opt:active{transform:scale(.985)}
.pers-opt.on{background:color-mix(in srgb,var(--accent) 22%,var(--card-2));border-color:var(--accent)}
.pers-dot{flex:0 0 24px;height:24px;display:flex;align-items:center;justify-content:center;--dc:var(--accent)}
.pers-dot::before{content:'';border-radius:50%;border:2.5px solid var(--dc);box-sizing:border-box}
.pers-dot.d5::before,.pers-dot.d1::before{width:22px;height:22px}
.pers-dot.d4::before,.pers-dot.d2::before{width:16px;height:16px}
.pers-dot.d3::before{width:10px;height:10px}
.pers-dot.d1,.pers-dot.d2{--dc:var(--text-2)}
.pers-dot.d3{--dc:var(--muted)}
.pers-opt.on .pers-dot::before{background:var(--dc)}
.pers-nav{margin-top:12px;gap:8px}
.pers-coach{display:inline-flex;align-items:center;gap:6px;color:var(--accent);font-weight:700}
.pers-tip{margin-top:12px}
.pers-reveal{text-align:center;padding-top:6px}
.pers-reveal .pers-type{justify-content:center}
.pers-reveal .list,.pers-reveal .notice{text-align:left}
.pers-type{display:flex;gap:6px;margin:8px 0 10px}
.pers-letter{width:clamp(44px,13vw,56px);height:clamp(52px,15vw,64px);border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:clamp(26px,8vw,32px);font-weight:800;color:var(--c);background:color-mix(in srgb,var(--c) 16%,var(--card));border:1.5px solid color-mix(in srgb,var(--c) 45%,var(--border))}
.pers-letter.soft{font-weight:600;border-style:dashed}
.pers-letter.sm{width:36px;height:40px;font-size:20px;border-radius:10px;flex:0 0 auto}
.pers-name{font-size:22px;font-weight:800;letter-spacing:-.01em}
.pers-words{font-size:13px;color:var(--text-2);margin-top:2px}
.pers-dhead{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.pers-dhead h3{margin:0}
.pers-pct{font-size:22px;font-weight:800;color:var(--c);white-space:nowrap}
.pers-pct small{font-size:12px;font-weight:600;color:var(--muted);margin-left:3px}
.pers-bar{position:relative;height:10px;border-radius:5px;margin:10px 0 8px;background:linear-gradient(90deg,var(--card-2) 0 30%,color-mix(in srgb,var(--text) 9%,var(--card-2)) 30% 70%,var(--card-2) 70% 100%)}
.pers-bar .fill{position:absolute;left:0;top:0;bottom:0;border-radius:5px;background:color-mix(in srgb,var(--c) 70%,transparent)}
.pers-bar .band{position:absolute;top:-4px;bottom:-4px;border-radius:7px;border:1.5px solid color-mix(in srgb,var(--c) 70%,transparent);background:color-mix(in srgb,var(--c) 14%,transparent)}
.pers-bar .mark{position:absolute;top:-5px;width:4px;height:20px;margin-left:-2px;border-radius:2px;background:var(--text)}
.pers-meta{gap:6px;margin-bottom:6px}
.pers-domain p{margin:6px 0 0}
.pers-toggle{justify-content:flex-start;padding:0;min-height:44px;margin-top:4px;gap:6px}
.pers-toggle .icon{transition:transform .15s}
.pers-toggle.open .icon{transform:rotate(90deg)}
.pers-frow{display:grid;grid-template-columns:minmax(0,1fr) 34% 30px;align-items:center;gap:10px;width:100%;min-height:44px;padding:6px 0;border-top:1px solid var(--border);font-size:14px;text-align:left;color:var(--text)}
.pers-frow b{text-align:right}
.pers-mini{height:6px;border-radius:3px;background:var(--card-2);overflow:hidden}
.pers-mini>div{height:100%;border-radius:3px;background:var(--c)}
.pers-basis{margin:2px 2px 12px}
.pers-legend{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.pers-legend .chip i{width:8px;height:8px;border-radius:50%;background:var(--c);display:inline-block}
.pers-change{display:flex;align-items:center;gap:10px;min-height:48px;padding:8px 0;border-top:1px solid var(--border)}
.pers-change:first-child{border-top:0}
.pers-areas{display:grid;gap:9px;margin-top:12px}
.pers-area{display:grid;grid-template-columns:minmax(0,1fr) 30% 38px;gap:10px;align-items:center;font-size:13.5px}
.pers-area b{text-align:right;font-weight:600;color:var(--text-2)}
.pers-portrait h4{margin:12px 0 4px;font-size:14px}
.pers-portrait p{font-size:14.5px;line-height:1.55}
.pers-portrait ul{margin:4px 0 8px;padding-left:18px;font-size:14.5px}
.pers-done{text-align:center;padding:16px 2px}
.pers-done>.icon{color:var(--good)}
.pers-done h2{margin:8px 0 6px}
.pers-done .card{text-align:left}
.pers-choices{margin:6px 0 10px}
.pers-choices .chip{min-height:40px;padding:8px 14px;font-size:14px;cursor:pointer;border:1px solid var(--border)}
.pers-thinking{padding:44px 0;text-align:center;color:var(--muted)}
.pers-thinking .icon{color:var(--accent)}
.pers-list{margin:6px 0 4px;padding-left:20px;display:grid;gap:6px}
.pers-credit{margin:8px 4px 0;line-height:1.5}
.pers-intro h2{margin:0}
.pers-quizcard .btn.sm{flex:0 0 auto}
.pers-then{display:grid;gap:2px;padding:8px 0;border-top:1px solid var(--border);font-size:14px}
.pers-then:first-of-type{border-top:0}
.pers-break{text-align:center;padding:12px 0}
.pers-break h2{margin:6px 0}
.pers-mv{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:8px;align-items:center;padding:6px 0;font-size:14px}
`;
function ensureStyle() { if (!document.getElementById('pers-style')) document.head.append(h('style#pers-style', STYLE)); }

// ---------- shared UI pieces ----------
function likert(selected, onPick) {
  return h('div.pers-scale', { role: 'radiogroup', 'aria-label': 'How well this describes you' }, SCALE_DOWN.map((s) =>
    h('button.pers-opt', { type: 'button', role: 'radio', 'aria-checked': String(s.value === selected), class: s.value === selected ? 'on' : '', dataset: { v: String(s.value) }, onclick: () => onPick(s.value) },
      h('span.pers-dot.d' + s.value), h('span', s.label))));
}
function markPick(root, v) {
  root.querySelectorAll('.pers-opt').forEach((b) => { const on = Number(b.dataset.v) === v; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
}
const progressBar = (frac) => h('div.pers-progress', h('div', { style: { width: Math.round(clamp(frac, 0, 1) * 100) + '%' } }));
function pbar(s) {
  return h('div.pers-bar',
    h('div.fill', { style: { width: s.pct + '%' } }),
    s.lo != null && s.hi != null ? h('div.band', { style: { left: s.lo + '%', width: Math.max(2, s.hi - s.lo) + '%' } }) : null,
    h('div.mark', { style: { left: clamp(s.pct, 1, 99) + '%' } }));
}
const scoreText = (s) => (s.normed ? `${ordinal(s.pct)} percentile` : `${s.pct}/100`);
function pctLabel(s) { return s.normed ? h('div.pers-pct', ordinal(s.pct), h('small', 'percentile')) : h('div.pers-pct', String(s.pct), h('small', '/ 100')); }
function bandText(s) { return s.lo != null ? `likely between ${s.lo} and ${s.hi}` : ''; }
function typeTiles(type, small = false) {
  return h('div.pers-type', SLOAN.map((d) => {
    const pole = POLES[d][type.sides[d]];
    const soft = !type.clear[d];
    return h('span.pers-letter', { style: tint(d), class: (soft ? 'soft' : '') + (small ? ' sm' : ''), title: `${DOMAINS[d].name}: ${pole.word}` }, soft ? pole.letter.toLowerCase() : pole.letter);
  }));
}
/** One letter tile for a domain, in the case the type uses (lowercase = slight lean). */
function typeLetter(type, d, pct) {
  const side = type?.sides?.[d] || (pct >= 50 ? 'high' : 'low');
  const soft = type ? !type.clear[d] : !clearPct(pct);
  const L = POLES[d][side].letter;
  return h('span.pers-letter.sm', { class: soft ? 'soft' : '' }, soft ? L.toLowerCase() : L);
}
/** What each letter of a type stands for, with the trait and its score. */
function typeKey(o) {
  const t = o.type;
  return h('div.list', SLOAN.map((d) => {
    const sc = o.scores.domains[d];
    const pole = POLES[d][t.sides[d]];
    const soft = !t.clear[d];
    return listItem({ leading: h('span', { style: tint(d) }, typeLetter(t, d, sc.pct)), title: `${pole.word}${soft ? ' (slightly)' : ''}`, sub: `${DOMAINS[d].name}, ${scoreText(sc)} · ${pole.plain}${pole.sloan && pole.sloan !== pole.word ? ` · SLOAN word: ${pole.sloan}` : ''}` });
  }));
}
function domainRows(domains) {
  return h('div.stack.pers-rows', OCEAN.map((d) => {
    const s = domains[d];
    if (!s) return null;
    return h('div', { style: tint(d) }, h('div.pers-dhead', h('b', DOMAINS[d].name), h('span.small.muted', `${levelOf(s)} · ${s.normed ? ordinal(s.pct) : s.pct + '/100'}`)), pbar(s));
  }));
}
function groupPicker(ctx) {
  if (!(NORMS?.groups?.men && NORMS?.groups?.women)) return null;
  return h('div.field', h('span.field-label', 'Compare my scores with'),
    segmented(GROUPS, normGroup(ctx.settings), (v) => ctx.settings.set('personality:norms', v)),
    h('span.hint', 'The comparison group: about 320,000 people who took this test online. Men and women differ a little on some traits.'));
}

// ---------- test ----------
async function newRun(ctx) {
  const now = Date.now();
  return ctx.db.put(META, { id: 'run-' + now.toString(36), kind: 'run', date: dates.today(), status: 'active', startedAt: now, form: 'IPIP-NEO-120', flags: null });
}
/** Rushed or careless answering: long runs of the same answer, or a median under a second a statement. */
function qualityFlags(got) {
  const vals = CORE.map((it) => got.get(it.id)?.value).filter((v) => v != null);
  let run = 1, longest = 1;
  for (let i = 1; i < vals.length; i++) { if (vals[i] === vals[i - 1] && vals[i] !== 0) { run++; longest = Math.max(longest, run); } else run = 1; }
  const ms = CORE.map((it) => got.get(it.id)?.ms).filter((x) => typeof x === 'number' && x > 0).sort((a, b) => a - b);
  const median = ms.length ? ms[Math.floor(ms.length / 2)] : null;
  const skipped = CORE.filter((it) => got.get(it.id)?.value === 0).length;
  return { longest, median, skipped, rushed: longest >= 15 || (median != null && median < 1000) };
}
async function completeRun(ctx, run, got) {
  if (CORE.some((it) => !got.has(it.id))) throw new Error('Some statements are still unanswered');
  const saved = await ctx.db.put(META, { ...run, status: 'done', finishedAt: Date.now(), finishedDate: dates.today(), flags: qualityFlags(got) });
  // The test is today's personality work: the daily quiz starts tomorrow (the quiz card offers "Start early"). If today's
  // quiz was already planned, keep only what was answered: the test just covered the rest.
  const today = dates.today();
  const day = await ctx.db.get(META, 'day-' + today);
  if (!day) {
    await ctx.db.put(META, { id: 'day-' + today, kind: 'day', date: today, items: [], extra: [], skippedItems: [], twin: null, twinState: 'pending', shown: [], shownText: [], skipped: [], testDay: true });
  } else if (!day.testDay) {
    const done = new Set((await ctx.db.where(ANS, 'date', today)).filter((a) => !a.run).map((a) => a.item));
    const keep = (ids) => (ids || []).filter((id) => done.has(id));
    await ctx.db.put(META, { ...day, testDay: true, planned: day.items || [], items: keep(day.items), extra: keep(day.extra) });
  }
  return saved;
}
async function startOver(ctx, run) {
  if (!(await confirm('Throw away the answers of this unfinished test? Your earlier results stay as they are.', { okLabel: 'Throw away' }))) return;
  const rows = await ctx.db.where(ANS, 'run', run.id);
  for (const r of rows) await ctx.db.delete(ANS, r.id);
  await ctx.db.delete(META, run.id);
  toast('Unfinished test removed');
}
async function retake(ctx) {
  const st = await loadState(ctx);
  if (!st.last || st.active) return openTest(ctx);
  const since = dates.daysBetween(st.last.date, dates.today());
  const ago = since <= 0 ? 'earlier today' : since === 1 ? 'only yesterday' : `only ${since} days ago`;
  const soon = since < 28 ? ` Your last measurement was ${ago}; a retest this soon mostly measures noise.` : '';
  if (!(await confirm(`Answer all 120 statements again? Your new result becomes your profile and the earlier one stays in Trends.${soon} Every few months is plenty.`, { title: 'Retake the test', okLabel: 'Start', danger: false }))) return;
  await newRun(ctx);
  return openTest(ctx);
}

async function openTest(ctx) {
  ensureStyle();
  let st = await loadState(ctx);
  const run = st.active || await newRun(ctx);
  const got = runAnswers(st, run);
  const body = h('div.pers-test');
  let busy = false, finished = false, closed = false, shownAt = performance.now();
  const breaks = new Set([30, 60, 90].filter((b) => got.size >= b)); // milestones already passed don't interrupt again
  const nextIndex = (from) => {
    for (let i = from + 1; i < CORE.length; i++) if (!got.has(CORE[i].id)) return i;
    for (let i = 0; i <= from && i < CORE.length; i++) if (!got.has(CORE[i].id)) return i;
    return -1;
  };
  let idx = nextIndex(-1);
  const onKey = (e) => {
    if (finished || busy || idx < 0 || !body.querySelector('.pers-statement') || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return;
    if (/^[1-5]$/.test(e.key)) { e.preventDefault(); pick(Number(e.key)); }
    else if (e.key === 'ArrowLeft' || e.key === 'Backspace') { e.preventDefault(); back(); }
  };
  const s = sheet({ title: st.last ? 'Retake the test' : 'Personality test', full: true, content: body, onClose: () => { closed = true; document.removeEventListener('keydown', onKey); overlayDone(); } });
  overlayOpen++;
  document.addEventListener('keydown', onKey);

  function draw() {
    clear(body);
    const it = CORE[idx];
    const n = got.size, left = CORE_N - n;
    const prev = got.get(it.id)?.value;
    add(body,
      progressBar(n / CORE_N),
      h('div.row.between.small.muted', h('span', `Statement ${idx + 1} of ${CORE_N}`), h('span', left > 1 ? `about ${minutes(left * SEC_PER_ITEM)} min left` : 'last one')),
      h('p.pers-lead', FRAMING),
      h('div.pers-statement', sentence(it.text)),
      likert(validValue(prev) ? prev : null, pick),
      h('div.row.between.pers-nav',
        h('button.btn.ghost', { type: 'button', disabled: idx === 0, onclick: back }, icon('back', 18), 'Back'),
        validValue(prev)
          ? h('button.btn.ghost', { type: 'button', onclick: forward }, 'Next')
          : h('button.btn.ghost', { type: 'button', onclick: () => pick(0) }, prev === 0 ? 'Skipped' : 'Skip'),
        h('button.btn.ghost', { type: 'button', onclick: () => s.close() }, 'Pause')),
      n === 0 ? h('p.small.muted.pers-tip', 'Describe yourself as you generally are now, not as you wish to be in the future, compared with people you know of your sex and roughly your age. Go with your first instinct; there are no right answers. Skip a statement only if it truly does not apply to you.') : null);
    shownAt = performance.now();
  }
  async function pick(v) {
    if (busy || finished || closed || idx < 0) return;
    const it = CORE[idx];
    if (v === 0 && validValue(got.get(it.id)?.value)) return forward(); // a skip never erases a real answer
    if (v && got.get(it.id)?.value === v) return forward(); // the same answer again: nothing to save
    busy = true;
    if (v) markPick(body, v);
    const ms = Math.round(performance.now() - shownAt);
    try {
      const prev = got.get(it.id);
      // one record per statement per run (deterministic id): changing an answer overwrites it
      const rec = { ...(prev || {}), id: `t:${run.id}:${it.id}`, date: dates.today(), time: nowHM(), ts: prev?.ts || Date.now(), item: it.id, value: v, src: 'test', run: run.id, ms };
      got.set(it.id, await ctx.db.put(ANS, rec));
    } catch (e) { console.error(e); toast('Could not save that answer. Try again.'); busy = false; return; }
    await sleep(v ? 260 : 60); // keep the choice visible so a mis-tap can be seen (and double taps are ignored)
    busy = false;
    const nx = nextIndex(idx);
    if (nx === -1) return finish(); // also when the sheet was just closed: a fully answered test is always scored
    if (closed) return;
    idx = nx;
    const milestone = [30, 60, 90].find((b) => got.size >= b && !breaks.has(b));
    if (milestone) { breaks.add(milestone); return drawBreak(milestone); }
    draw();
  }
  function forward() {
    if (busy || finished || closed || idx < 0) return;
    const nx = nextIndex(idx);
    if (nx === -1) return finish();
    idx = nx;
    draw();
  }
  function back() { if (busy || finished || idx <= 0) return; idx -= 1; draw(); }
  function drawBreak(n) {
    clear(body);
    const title = n === 30 ? 'A quarter done' : n === 60 ? 'Halfway there' : 'Three quarters done';
    let preview = null;
    if (n === 60) {
      const vals = new Map();
      for (const [k, a] of got) if (validValue(a.value)) vals.set(k, a.value);
      const sc = scoreValues(vals, normGroup(ctx.settings));
      preview = h('div.card.mt', { style: { textAlign: 'left' } }, h('div.small.muted.mb', 'A first, rough look (every facet has 2 of its 4 statements so far):'), domainRows(sc.domains));
    }
    add(body,
      progressBar(got.size / CORE_N),
      h('div.pers-break', icon('check', 36), h('h2', title), h('p.muted', `${got.size} of ${CORE_N} statements. ${n === 90 ? 'The last stretch.' : 'Stretch, breathe, carry on whenever you like.'}`)),
      preview,
      h('div.stack.mt',
        h('button.btn.primary.block', { type: 'button', onclick: () => draw() }, 'Keep going'),
        h('button.btn.block', { type: 'button', onclick: () => s.close() }, 'Pause here')));
  }
  async function finish() {
    if (finished) return;
    finished = true;
    clear(body);
    add(body, h('div.pers-thinking', icon('persona', 30), h('p', 'Scoring your answers…')));
    try {
      const doneRun = await completeRun(ctx, run, got);
      st = await loadState(ctx);
      if (closed) { toast('Your personality profile is ready'); return; }
      drawReveal(body, ctx, st, doneRun, () => s.close());
    } catch (e) {
      console.error(e);
      finished = false;
      if (closed) { toast('Could not score the test. Open it again to retry.'); return; }
      clear(body);
      add(body, empty('Could not score the test', String(e?.message || e)), h('button.btn.primary.block', { type: 'button', onclick: finish }, 'Try again'));
    }
  }
  if (idx === -1) finish(); else draw();
  return s;
}
function drawReveal(body, ctx, st, run, close) {
  clear(body);
  const o = st.occasions.find((x) => x.run?.id === run.id) || st.last;
  const t = o?.type;
  if (!o || !t) { add(body, empty('Scored', 'Your profile is ready.'), h('button.btn.primary.block', { type: 'button', onclick: close }, 'See my profile')); return; }
  const f = run.flags || {};
  const cy = cycleInfo(st, ctx.settings);
  add(body, h('div.pers-reveal',
    h('div.small.muted', 'Your personality type'),
    typeTiles(t),
    h('div.pers-name', t.name),
    h('div.card.mt', typeKey(o)),
    f.rushed ? h('div.notice.mt', `Your answers came very fast or repeated the same choice many times in a row${f.longest >= 15 ? ` (${f.longest} in a row)` : ''}. If you rushed, retake the test in a few weeks for a more reliable result.`) : null,
    f.skipped >= 6 ? h('p.small.muted.mt', `You skipped ${f.skipped} statements; the affected facets are a little less precise.`) : null,
    h('p.small.muted.mt', `Starting tomorrow, your coach asks a few quick questions a day. Test statements come back after two weeks, so your first fresh measurement is in about ${Math.max(1, Math.round(cy.days / 7))} weeks, then about every ${cycleWeeks(ctx.settings)} weeks. That is how you will see yourself change, and the answers build your digital twin.`),
    h('button.btn.primary.block.mt', { type: 'button', onclick: close }, 'See my full profile')));
}

// ---------- daily quiz ----------
function draftGet(qid) { try { const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); return d && d.qid === qid ? String(d.text || '') : ''; } catch { return ''; } }
function draftSet(qid, text) { try { if (text.trim()) localStorage.setItem(DRAFT_KEY, JSON.stringify({ qid, text })); else localStorage.removeItem(DRAFT_KEY); } catch {} }
function draftClear() { try { localStorage.removeItem(DRAFT_KEY); } catch {} }
function withTimeout(promise, ms, onTimeout) {
  let t;
  return Promise.race([promise, new Promise((_, rej) => { t = setTimeout(() => { onTimeout?.(); rej(new Error('it took too long')); }, ms); })]).finally(() => clearTimeout(t));
}

/** The daily quiz in a full-screen sheet. opts.more: 5 extra statements; opts.twinOnly: just an open question. */
async function openQuiz(ctx, { more = false, twinOnly = false } = {}) {
  ensureStyle();
  let st = await loadState(ctx);
  if (!st.last || st.active) return openTest(ctx);
  const date = dates.today();
  let day = await ensureDay(ctx, st, date);
  const startOccasions = st.occasions.length;
  const planned = () => planIds(planOf(st, day));
  const openLeft = twinOnly ? dayStatus(st, ctx.settings, date).left : 0; // statements still open when only the question is answered
  const steps = [];
  const sessionAns = new Map();
  const prevAnswer = new Map(); // item -> the latest answer before today, for "then vs now"
  for (const a of st.answers) if (a.date < date && validValue(a.value)) prevAnswer.set(a.item, a);
  if (!twinOnly) {
    if (more) {
      const addIds = pickItems(st, date, 5, new Set(planned()));
      if (addIds.length) { day.extra = [...(day.extra || []), ...addIds]; day = await saveDay(ctx, st, day); }
      else toast('Every statement has been answered recently. Come back tomorrow.');
      for (const id of addIds) steps.push({ type: 'item', id });
    } else {
      const got = st.byDate.get(date) || new Set();
      const skipped = new Set(day.skippedItems || []);
      for (const id of planned()) if (ITEM.has(id) && !got.has(id) && !skipped.has(id)) steps.push({ type: 'item', id });
    }
  }
  const twinPending = twinDaily(ctx.settings) && !isTestDay(st, day) && day.twinState === 'pending';
  if (twinOnly || (!more && twinPending)) steps.push({ type: 'twin', extra: !twinPending, openLeft });

  const body = h('div.pers-quiz');
  const ctl = new AbortController();
  let pos = 0, busy = false, closed = false, token = 0, batchStart = 0; // a batch = the steps added together ("5 more")
  const frac = () => (pos - batchStart) / Math.max(1, steps.length - batchStart);
  const onKey = (e) => {
    const stp = steps[pos];
    if (busy || !stp || stp.type !== 'item' || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return;
    if (/^[1-5]$/.test(e.key)) { e.preventDefault(); answerItem(ITEM.get(stp.id), Number(e.key)); }
  };
  const title = twinOnly ? 'A question from your coach' : more ? 'More statements' : 'Today’s quiz';
  const s = sheet({ title, full: true, content: body, onClose: () => { closed = true; ctl.abort(); document.removeEventListener('keydown', onKey); overlayDone(); } });
  overlayOpen++;
  document.addEventListener('keydown', onKey);

  // Today's open question is kept on the day record. The built-in one shows at once; the AI writes one only when asked
  // ("Something more personal") or, if that setting is on: in the background while statements come first, otherwise
  // in the foreground.
  async function aiQuestion(stp) {
    const rc = new AbortController();
    const stop = () => rc.abort();
    ctl.signal.addEventListener('abort', stop, { once: true });
    try { return await withTimeout(aiTwinQuestion(ctx, st, date, stp.q?.area || leastCoveredArea(st), day.shownText || [], rc.signal), 30000, stop); }
    finally { ctl.signal.removeEventListener('abort', stop); }
  }
  async function keepQuestion(stp, q) {
    day.shown = [...new Set([...(day.shown || []), q.qid])];
    day.shownText = [...(day.shownText || []), q.question].slice(-20);
    if (!stp.extra) day.twin = q;
    try { day = await saveDay(ctx, st, day); } catch (e) { console.warn(e); }
    return (stp.q = q);
  }
  function bankQuestion(stp) {
    if (!stp.extra && day.twin) return (stp.q = day.twin);
    const q = pickBank(st, date, new Set(day.shown || []));
    if (q) keepQuestion(stp, q);
    return (stp.q = q);
  }
  const firstTwin = steps.find((x) => x.type === 'twin' && !x.extra);
  if (firstTwin && !day.twin && autoAIQuestion(ctx.settings) && canUseAI(ctx) && navigator.onLine !== false) {
    if (steps.indexOf(firstTwin) > 0) firstTwin.pending = aiQuestion(firstTwin).then((q) => { if (!firstTwin.q && !closed) return keepQuestion(firstTwin, q); }).catch((e) => console.warn('AI question failed', e));
    else firstTwin.autoAI = true;
  }

  function drawStep() {
    const my = ++token;
    if (pos >= steps.length) return drawDone(my);
    const stp = steps[pos];
    if (stp.type === 'item') drawItem(stp); else drawTwin(stp, my);
  }
  function header(left) {
    const n = steps.length - batchStart;
    return h('div.row.between.small.muted', h('span.pers-coach', icon('ai', 16), left), n > 1 ? h('span', `${pos - batchStart + 1} of ${n}`) : null);
  }
  function drawItem(stp) {
    const it = ITEM.get(stp.id);
    clear(body);
    add(body,
      progressBar(frac()),
      header('Your coach asks'),
      h('p.pers-lead', FRAMING),
      h('div.pers-statement', sentence(it.text)),
      likert(sessionAns.get(it.id)?.value, (v) => answerItem(it, v)),
      h('div.row.between.pers-nav',
        h('button.btn.ghost', { type: 'button', disabled: pos === batchStart, onclick: () => { if (busy) return; pos--; drawStep(); } }, icon('back', 18), 'Back'),
        h('button.btn.ghost', { type: 'button', onclick: () => skipItem(it) }, 'Skip')));
  }
  async function answerItem(it, v) {
    if (busy || closed) return;
    busy = true;
    markPick(body, v);
    try {
      const prev = sessionAns.get(it.id);
      // one answer per statement per day (deterministic id): Back + a new choice corrects it, and it replaces a skip
      const rec = { ...(prev || {}), id: `d:${date}:${it.id}`, date, time: nowHM(), ts: prev?.ts || Date.now(), item: it.id, value: v, src: 'daily', run: '' };
      sessionAns.set(it.id, await ctx.db.put(ANS, rec));
      if ((day.skippedItems || []).includes(it.id)) { day.skippedItems = day.skippedItems.filter((x) => x !== it.id); day = await saveDay(ctx, st, day); }
    } catch (e) { console.error(e); toast('Could not save that answer. Try again.'); busy = false; return; }
    await sleep(260);
    busy = false;
    if (closed) return;
    pos++;
    drawStep();
  }
  /** A skip is saved like the test's (value 0): it counts as covered for the current measurement and is not offered
   *  again for two weeks, but it is never scored. An answer given earlier in this session is kept. */
  async function skipItem(it) {
    if (busy || closed) return;
    if (!sessionAns.has(it.id)) {
      busy = true;
      try {
        await ctx.db.put(ANS, { id: `d:${date}:${it.id}`, date, time: nowHM(), ts: Date.now(), item: it.id, value: 0, src: 'daily', run: '' });
        if (!(day.skippedItems || []).includes(it.id)) { day.skippedItems = [...(day.skippedItems || []), it.id]; day = await saveDay(ctx, st, day); }
      } catch (e) { console.warn(e); }
      busy = false;
      if (closed) return;
    }
    pos++;
    drawStep();
  }
  async function drawTwin(stp, my) {
    clear(body);
    if (!stp.q && stp.autoAI) { stp.autoAI = false; return personal(stp); }
    if (!stp.q && stp.pending) {
      // the AI question is still being written: wait briefly, never long
      add(body, progressBar(frac()), header('Your coach asks'), h('div.pers-thinking', icon('ai', 30), h('p', 'Your coach is choosing a question…')));
      await Promise.race([stp.pending, sleep(1500)]);
      if (my !== token || closed) return;
    }
    const q = stp.q || bankQuestion(stp);
    clear(body);
    add(body, progressBar(frac()), header(q?.src === 'ai' ? 'Your coach asks' : 'Question of the day'));
    if (!q) {
      add(body, empty('No new questions right now', canUseAI(ctx) ? 'Tap "Something more personal" to have your coach write one.' : 'You have answered every built-in question. Add something about yourself in the Twin view.', 'check'),
        canUseAI(ctx) ? h('button.btn.block', { type: 'button', onclick: () => personal(stp) }, icon('ai', 18), 'Something more personal') : null,
        h('button.btn.primary.block.mt', { type: 'button', onclick: () => { pos++; drawStep(); } }, 'Continue'));
      return;
    }
    const ta = h('textarea.input', { rows: 4, placeholder: 'Your answer, in your own words…', 'aria-label': 'Your answer' });
    ta.value = draftGet(q.qid);
    ta.addEventListener('input', () => draftSet(q.qid, ta.value));
    let choice = null;
    const chipEls = [];
    const chips = q.kind === 'choice' && q.options?.length
      ? h('div.chips.pers-choices', q.options.map((o) => { const c = h('button.chip', { type: 'button', onclick: () => { choice = choice === o ? null : o; chipEls.forEach((x) => x.classList.toggle('accent', x === c && choice === o)); } }, o); chipEls.push(c); return c; }))
      : null;
    if (chips) ta.placeholder = 'Why? (optional)';
    const optional = stp.extra ? 'Optional.' : stp.openLeft ? `Optional. Your ${plural(stp.openLeft, 'statement')} for today ${stp.openLeft === 1 ? 'is' : 'are'} still open.` : 'Optional: today’s quiz already counts.';
    const privacy = canUseAI(ctx) ? 'Saved on this phone for your digital twin; your coach reads it when you use AI features.' : 'Stays on this phone and builds your digital twin.';
    add(body,
      h('div.row.wrap', { style: { marginTop: '6px' } }, h('span.chip', AREA.get(q.area)?.name || q.area)),
      h('div.pers-question', q.question),
      chips, ta,
      h('div.row.pers-nav',
        h('button.btn', { type: 'button', onclick: () => skipTwin(stp, q) }, 'Skip'),
        h('button.btn.primary.grow', { type: 'button', onclick: () => saveTwin(stp, q, ta.value, choice) }, 'Save')),
      h('div.row.wrap.pers-nav',
        h('button.btn.sm.ghost', { type: 'button', onclick: () => another(stp) }, icon('refresh', 16), 'Another question'),
        canUseAI(ctx) ? h('button.btn.sm.ghost', { type: 'button', onclick: () => personal(stp) }, icon('ai', 16), 'Something more personal') : null),
      h('p.small.muted.mt', `${optional} ${privacy}`),
      pos > batchStart ? h('button.btn.ghost', { type: 'button', onclick: () => { pos--; drawStep(); } }, icon('back', 18), 'Back') : null);
  }
  async function another(stp) {
    if (busy || closed) return;
    const seen = new Set([...(day.shown || []), stp.q?.qid].filter(Boolean));
    const q = pickBank(st, date, seen, stp.q?.area) || pickBank(st, date, seen); // prefer a different area
    if (!q) { toast('No other built-in questions left'); return; }
    await keepQuestion(stp, q);
    drawStep();
  }
  async function personal(stp) {
    if (busy || closed) return;
    busy = true;
    const my = ++token;
    clear(body);
    add(body, progressBar(frac()), header('Your coach asks'),
      h('div.pers-thinking', icon('ai', 30), h('p', 'Your coach is writing a question for you…'), h('p.small', `It sends ${AI_SENDS} to Anthropic.`)),
      h('button.btn.block', { type: 'button', onclick: () => { if (my !== token) return; busy = false; drawTwin(stp, ++token); } }, 'Use a built-in question instead'));
    try { const q = await aiQuestion(stp); if (!closed && my === token) await keepQuestion(stp, q); }
    catch (e) { if (!closed && my === token) toast('Could not get a question: ' + (e?.message || 'the AI is unavailable')); }
    if (my !== token) return; // the user moved on
    busy = false;
    if (!closed) drawStep();
  }
  async function saveTwin(stp, q, text, choice) {
    if (busy || closed) return;
    const t = String(text || '').trim();
    const answer = choice && t ? `${choice}. ${t}` : choice || t;
    if (!answer) { toast('Write a short answer, or tap Skip'); return; }
    busy = true;
    try {
      await ctx.db.put(TWIN, { date, time: nowHM(), ts: Date.now(), area: q.area, qid: q.qid, question: q.question, answer, choice: choice || '', src: q.src === 'ai' ? 'ai' : 'bank', day: day.id });
      if (!stp.extra) { day.twinState = 'answered'; day = await saveDay(ctx, st, day); }
      draftClear();
    } catch (e) { console.error(e); toast('Could not save. Try again.'); busy = false; return; }
    busy = false;
    pos++;
    drawStep();
  }
  async function skipTwin(stp, q) {
    if (busy || closed) return;
    day.skipped = [...new Set([...(day.skipped || []), q.qid])];
    if (!stp.extra) day.twinState = 'skipped';
    try { day = await saveDay(ctx, st, day); } catch (e) { console.warn(e); }
    pos++;
    drawStep();
  }
  async function drawDone(my) {
    clear(body);
    st = await loadState(ctx);
    if (my !== token || closed) return;
    const status = dayStatus(st, ctx.settings, date);
    const streak = streakOf(st, ctx.settings);
    const tw = twinScore(st);
    const cy = cycleInfo(st, ctx.settings);
    // then vs now: statements answered differently than last time
    const then = [];
    for (const [id, a] of sessionAns) { const p = prevAnswer.get(id); if (p && validValue(a.value) && p.value !== a.value) then.push({ it: ITEM.get(id), p, a }); }
    const updated = st.occasions.length > startOccasions;
    const prevOcc = updated && st.occasions.length > 1 ? st.occasions[st.occasions.length - 2] : null;
    const ch = prevOcc ? compare(prevOcc, st.last, st.group) : [];
    add(body, h('div.pers-done',
      icon('check', 44),
      h('h2', status.complete ? 'Done for today' : 'Saved'),
      streak > 0 ? h('div.streak', icon('flame', 18), `${streak}-day streak`) : null,
      updated
        ? h('div.card.mt', h('h3', 'Your profile was just updated'),
          h('p.small.muted', 'Your daily answers now cover all 120 test statements again, so they count as a new measurement.' + (prevOcc ? ` Since your last measurement (${dates.label(prevOcc.date)}):` : '')),
          ch.map((c) => h('div.pers-mv', { style: tint(c.d) }, h('span', DOMAINS[c.d].name), h('b', `${c.from} → ${c.to}`), h('span.small.muted', changeText(c)))))
        : h('div.card.mt', h('div.small.muted', 'Next profile update'), progressBar(cy.done / CORE_N),
          h('div.small', `${cy.done} of ${CORE_N} test statements answered again · about ${plural(cy.days, 'more day')}`),
          cy.wait ? h('p.small.muted', { style: { marginTop: '6px' } }, `Test statements come back from ${dates.label(cy.back)}, two weeks after your test, so you answer fresh instead of from memory. Until then your answers build your twin.`) : null),
      then.length ? h('div.card', h('div.small.muted.mb', 'Answered differently than last time'), then.map((x) => h('div.pers-then', h('b', sentence(x.it.text)), h('span.small.muted', `${SCALE_LABEL[x.p.value]} (${dates.label(x.p.date)}) → ${SCALE_LABEL[x.a.value]} (today)`)))) : null,
      h('p.muted', `Your twin knows you ${tw.pct}% · ${tw.asked} of ${ALL.length} statements`),
      h('div.stack.mt',
        h('button.btn.block', { type: 'button', onclick: () => addMore() }, icon('plus', 18), 'Answer 5 more statements'),
        twinDaily(ctx.settings) || twinOnly ? h('button.btn.block', { type: 'button', onclick: () => { batchStart = steps.length; steps.push({ type: 'twin', extra: true }); drawStep(); } }, icon('ai', 18), 'One more open question') : null,
        h('button.btn.primary.block', { type: 'button', onclick: () => s.close() }, 'Close'))));
  }
  async function addMore() {
    if (busy || closed) return;
    const addIds = pickItems(st, date, 5, new Set(planned()));
    if (!addIds.length) { toast('Every statement has been answered recently. Come back tomorrow.'); return; }
    day.extra = [...(day.extra || []), ...addIds];
    try { day = await saveDay(ctx, st, day); } catch (e) { console.warn(e); }
    batchStart = steps.length;
    for (const id of addIds) steps.push({ type: 'item', id });
    drawStep();
  }
  drawStep();
  return s;
}

// ---------- views ----------
function drawIntro(root, ctx, st) {
  const n = st.active ? runAnswers(st, st.active).size : 0;
  add(root,
    h('div.card.accent-bg.pers-intro',
      h('div.row.mb', icon('persona', 30), h('h2', n ? 'Finish your personality test' : 'Discover your personality')),
      h('p', 'The Big Five (OCEAN) is the best-researched model of personality. It measures five broad traits, Openness, Conscientiousness, Extraversion, Agreeableness and Neuroticism, and 30 finer facets.'),
      h('ul.pers-list.small',
        h('li', `${CORE_N} short statements, about 15 minutes. Pause any time; every answer is saved.`),
        h('li', 'Describe yourself as you generally are now, not as you wish to be, compared with people you know of your sex and roughly your age.'),
        h('li', NORMED ? 'You get a type, your scores on 5 traits and 30 facets, and how you compare with about 320,000 people who took the same test.' : 'You get a type and your scores on 5 traits and 30 facets.')),
      n ? h('div.mt', progressBar(n / CORE_N), h('div.small.muted', `${n} of ${CORE_N} answered`)) : null,
      h('button.btn.primary.block.mt', { type: 'button', onclick: () => openTest(ctx) }, icon('persona', 20), n ? 'Continue the test' : 'Start the test'),
      n ? h('button.btn.ghost.block', { type: 'button', onclick: () => startOver(ctx, st.active) }, 'Start over') : null),
    NORMED ? card(groupPicker(ctx)) : null,
    card(h('h3', 'After the test'),
      h('p.small.muted', `Your AI coach asks a few quick questions each day. Starting two weeks after the test, they add up to a fresh measurement about every ${cycleWeeks(ctx.settings)} weeks, so you can see how you change over the months. One open question a day about your life, values and habits builds your digital twin: a profile that helps an AI think and answer like you.`)),
    h('p.small.muted.pers-credit', 'Test: IPIP-NEO-120 by John A. Johnson (2014), from the public-domain International Personality Item Pool (ipip.ori.org). Daily statements come from the full 300-item IPIP-NEO.' + (NORMED && NORMS.source ? ` Percentiles: ${NORMS.source}.` : '')));
}

function quizCard(ctx, st) {
  if (st.active) {
    const n = runAnswers(st, st.active).size;
    return h('div.card.accent-bg.tappable.pers-quizcard', { onclick: () => openTest(ctx) },
      h('div.row', icon('refresh', 24), h('div.grow', h('h3', 'Retest in progress'), h('div.small.muted', `${n} of ${CORE_N} answered · it counts when you finish`)), h('button.btn.sm.primary', { type: 'button' }, 'Continue')),
      h('button.btn.ghost.sm', { type: 'button', onclick: (e) => { e.stopPropagation(); startOver(ctx, st.active); } }, 'Throw it away'));
  }
  const s = dayStatus(st, ctx.settings);
  const streak = streakOf(st, ctx.settings);
  if (s.complete && isTestDay(st, s.day) && !(s.day.extra || []).length) {
    return h('div.card.pers-quizcard',
      h('div.row', h('span.good', icon('check', 24)), h('div.grow', h('h3', 'Test done today'), h('div.small.muted', 'Your coach’s daily questions start tomorrow')),
        h('button.btn.sm', { type: 'button', onclick: () => openQuiz(ctx, { more: true }) }, 'Start early')));
  }
  if (s.complete) {
    return h('div.card.pers-quizcard',
      h('div.row', h('span.good', icon('check', 24)), h('div.grow', h('h3', 'Today’s quiz is done'), h('div.small.muted', streak > 1 ? `${streak}-day streak · next questions tomorrow` : 'Next questions tomorrow')),
        h('button.btn.sm', { type: 'button', onclick: () => openQuiz(ctx, { more: true }) }, 'More')),
      s.twinLeft ? h('button.btn.ghost.sm', { type: 'button', onclick: () => openQuiz(ctx, { twinOnly: true }) }, icon('ai', 16), 'Answer today’s open question') : null);
  }
  const started = s.day && s.left < s.total;
  return h('div.card.accent-bg.tappable.pers-quizcard', { onclick: () => openQuiz(ctx) },
    h('div.row', icon('ai', 26),
      h('div.grow', h('h3', started ? 'Finish today’s quiz' : 'Today’s quiz'), h('div.small.muted', `${plural(s.left, 'quick statement')}${s.twinLeft ? ' + an open question' : ''} · about ${minutes(quizSeconds(s))} min`)),
      h('button.btn.sm.primary', { type: 'button' }, started ? 'Continue' : 'Start')),
    streak > 0 ? h('div.small.muted.mt', h('span.streak', icon('flame', 14), String(streak)), ' day streak, keep it going') : null);
}

function typeInfo(st) {
  const o = st.last, t = o.type;
  sheet({
    title: 'Your type',
    content: [
      h('p', 'The Big Five measures traits on a scale, not in boxes, and most people sit near the middle on a few of them. The five letters are a shorthand (SLOAN notation): one letter per trait for the side you lean to. Uppercase means a clear lean (below the 30th or above the 70th percentile); lowercase means close to the middle. They are not the OCEAN initials: here O means Organized, C means Calm.'),
      typeKey(o),
      h('p.small.muted.mt', t.balanced ? `"${t.name}": no trait clearly leans one way. ${BALANCED.blurb}` : `"${t.name}" is named after your most distinctive traits. A letter only changes when a new measurement moves clearly past the line, so day-to-day noise does not flip your type.`),
    ],
  });
}

function drawProfile(holder, ctx, st, ui) {
  const o = st.last, t = o.type, sc = o.scores;
  if (t) {
    add(holder, h('div.card.accent-bg',
      h('div.row.between', h('div.small.muted', 'Your personality type'), h('button.icon-btn', { type: 'button', 'aria-label': 'What does my type mean?', onclick: () => typeInfo(st) }, icon('info', 20))),
      typeTiles(t),
      h('div.pers-name', t.name),
      h('div.pers-words', t.words.join(' · '))));
  }
  const cy = cycleInfo(st, ctx.settings);
  add(holder, h('p.small.muted.pers-basis',
    `Measured ${whenText(o.date)} by ${kindText(o)}. ` +
    (NORMED ? `Percentiles compare you with ${GROUP_TEXT[st.group]} who took this test (50 = the middle); the outlined band shows the likely range. ` : 'Scores run from 0 to 100. ') +
    `Next update after ${plural(cy.left, 'more test statement')} in your daily quiz.`));
  const ch = new Map(st.occasions.length > 1 ? compare(st.first, st.last, st.group).map((c) => [c.d, c]) : []);
  for (const d of OCEAN) if (sc.domains[d]) add(holder, domainCard(ctx, st, d, ui, ch.get(d)));
}
function domainCard(ctx, st, d, ui, change) {
  const sc = st.last.scores.domains[d];
  const info = DOMAINS[d];
  const text = sc.pct > 70 ? info.high : sc.pct < 30 ? info.low : info.average;
  const open = ui.open.has(d);
  const facetsBox = h('div.pers-facets', { class: open ? '' : 'hidden' }, facetsOf(d).map((c) => facetRow(ctx, st, c)));
  const label = h('span', open ? 'Hide the 6 facets' : 'Show the 6 facets');
  const toggle = h('button.btn.ghost.block.pers-toggle', { type: 'button', class: open ? 'open' : '', 'aria-expanded': String(open), onclick: () => {
    const o = !ui.open.has(d);
    if (o) ui.open.add(d); else ui.open.delete(d);
    facetsBox.classList.toggle('hidden', !o);
    toggle.classList.toggle('open', o);
    toggle.setAttribute('aria-expanded', String(o));
    label.textContent = o ? 'Hide the 6 facets' : 'Show the 6 facets';
  } }, icon('chevron', 16), label);
  const delta = change && change.likely ? h('span.chip', { class: change.dPct > 0 ? 'accent' : 'warn' }, `${signed(change.dPct)} since ${firstText(st)}`) : null;
  return h('div.card.pers-domain', { style: tint(d) },
    h('div.pers-dhead', h('h3', info.name), pctLabel(sc)),
    pbar(sc),
    h('div.row.wrap.pers-meta', h('span.chip', levelOf(sc)), sc.lo != null ? h('span.small.muted', bandText(sc)) : null, delta),
    h('div.small.muted', info.tagline),
    h('p.small', text),
    toggle, facetsBox);
}
function facetRow(ctx, st, c) {
  const f = st.last.scores.facets[c];
  return h('button.pers-frow', { type: 'button', onclick: () => openFacet(ctx, c) },
    h('span', FACETS[c]), h('span.pers-mini', h('div', { style: { width: (f?.pct ?? 0) + '%' } })), h('b', f ? String(f.pct) : '–'));
}
async function openFacet(ctx, c) {
  const box = h('div');
  const d = c[0];
  const info = FACET_TEXT[c] || {};
  // Re-rendered after a correction. Test statements show the answer the current score was computed from.
  const fill = async () => {
    const st = await loadState(ctx);
    const o = st.last;
    const f = o?.scores.facets[c];
    if (!f) return false;
    const lv = levelOf(f);
    const about = /high/i.test(lv) ? [h('p', info.high)] : /low/i.test(lv) ? [h('p', info.low)] : [h('p.small.muted', 'You are near the middle, so both sides fit you at times:'), h('ul.pers-list.small', h('li', info.high), h('li', info.low))];
    const list = h('div.list');
    const items = [...BY_FACET[c]].sort((a, b) => (b.t120 ? 1 : 0) - (a.t120 ? 1 : 0));
    for (const it of items) {
      const latest = st.latest.get(it.id);
      let rec = latest, sub;
      if (it.t120) {
        const fed = o.recs?.get(it.id) || [];
        const scored = fed[fed.length - 1] || null;
        const newer = latest && (!scored || (latest.id !== scored.id && stamp(latest) > stamp(scored))) ? latest : null;
        rec = scored || latest;
        sub = scored ? `${SCALE_LABEL[scored.value]} · ${dates.label(scored.date)}${fed.length > 1 ? ` (mean of ${fed.length})` : ''}` : 'Skipped in this measurement';
        if (newer && scored) sub += ` · since then: ${SCALE_LABEL[newer.value]}, counts at the next update`;
        else if (newer) sub += ` · latest: ${SCALE_LABEL[newer.value]} (${dates.label(newer.date)})`;
      } else sub = latest ? `${SCALE_LABEL[latest.value]} · ${dates.label(latest.date)}` : 'Not asked yet';
      list.append(listItem({ title: sentence(it.text), sub, right: it.t120 ? h('span.chip', 'test') : null, onClick: rec ? () => correct(ctx, it, rec, fill) : null }));
    }
    clear(box);
    add(box,
      h('div', { style: tint(d) }, h('div.pers-dhead', h('span.small.muted', `${DOMAINS[d].name} · ${lv}`), pctLabel(f)), pbar(f)),
      f.lo != null ? h('p.small.muted', `A 4-statement facet is a rough estimate: ${bandText(f)}.`) : null,
      info.what ? h('p.small.muted', info.what) : null,
      ...about,
      h('div.section-title', 'Your answers'),
      list,
      h('p.small.muted.mt', 'Tap an answer to fix a mis-tap or a statement you misread. "test" statements set the score; the others add detail for your twin. This describes how you see yourself, not a diagnosis.'));
    return true;
  };
  if (await fill()) sheet({ title: FACETS[c], content: box });
  else toast('No score for this facet in your latest measurement');
}
/** Fix an answer in place (a mis-tap or a misread statement). Re-scores the measurement it belongs to. */
function correct(ctx, it, rec, onSaved) {
  ensureStyle();
  const box = h('div');
  const s = sheet({ title: 'Change your answer', content: box });
  add(box,
    h('p.small.muted', `You gave this answer ${whenText(rec.date)}${rec.src === 'test' ? ' in the test' : ''}. Change it only if you mis-tapped or misread it; real change shows up when the daily quiz asks again.`),
    h('div.pers-statement', sentence(it.text)),
    likert(rec.value, async (v) => {
      markPick(box, v);
      try { await ctx.db.put(ANS, { ...rec, value: v }); toast('Answer changed'); s.close(); onSaved?.(); }
      catch (e) { console.error(e); toast('Could not save'); }
    }));
}

function trendChart(occ) {
  const W = 320, H = 190, L = 30, R = 10, T = 10, B = 24;
  const ts = occ.map((o) => dates.parse(o.date).getTime());
  let x0 = ts[0], x1 = ts[ts.length - 1];
  if (x0 === x1) { x0 -= 86400000; x1 += 86400000; }
  const sx = (x) => L + ((x - x0) / (x1 - x0)) * (W - L - R);
  const sy = (y) => T + (1 - y / 100) * (H - T - B);
  let svg = '';
  for (const g of [0, 25, 50, 75, 100]) svg += `<line x1="${L}" x2="${W - R}" y1="${sy(g)}" y2="${sy(g)}" class="grid"${g === 50 ? ' stroke-dasharray="3 3"' : ''}/><text x="${L - 6}" y="${sy(g) + 4}" text-anchor="end" class="tick">${g}</text>`;
  for (const d of OCEAN) {
    const pts = occ.map((o, i) => [sx(ts[i]), sy(o.scores.domains[d]?.pct ?? 50)]);
    svg += `<path d="${pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}" fill="none" stroke="${COLOR[d]}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
    for (const p of pts) svg += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.2" fill="${COLOR[d]}"/>`;
  }
  const fx = (ms) => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  svg += `<text x="${L}" y="${H - 6}" class="tick">${fx(ts[0])}</text><text x="${W - R}" y="${H - 6}" text-anchor="end" class="tick">${fx(ts[ts.length - 1])}</text>`;
  const wrap = h('div.chart');
  wrap.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="line-chart" role="img" aria-label="Your Big Five percentiles at each measurement">${svg}</svg>`;
  return wrap;
}
function drawTrends(holder, ctx, st) {
  const occ = st.occasions;
  const cy = cycleInfo(st, ctx.settings);
  const tests = occ.filter((o) => o.kind === 'test').length;
  if (occ.length >= 2) {
    add(holder, card(h('h3', 'Your Big Five over time'), trendChart(occ),
      h('div.pers-legend', OCEAN.map((d) => h('span.chip', { style: tint(d) }, h('i'), `${DOMAINS[d].name} ${st.last.scores.domains[d]?.pct ?? '–'}`))),
      h('p.small.muted.mt', `${occ.length} measurements: ${plural(tests, 'test')} and ${occ.length - tests} from your daily answers.`)));
  } else {
    add(holder, card(h('h3', 'Your Big Five over time'),
      h('p.small.muted', `Your first measurement is ${st.first.kind === 'test' ? 'your test' : 'from your daily answers'}, ${whenText(st.first.date)}. The daily quiz brings back each test statement after at least two weeks; once all 120 have been answered again, that is your next measurement (${cy.done} of ${CORE_N} so far, about ${plural(cy.days, 'more day')}).`),
      progressBar(cy.done / CORE_N)));
  }
  if (occ.length >= 2) {
    const ch = compare(st.first, st.last, st.group);
    add(holder, card(h('h3', `Since ${firstText(st)} (${dates.label(st.first.date)})`),
      h('div', ch.map((c) => h('div.pers-change', { style: tint(c.d) },
        typeLetter(st.last.type, c.d, c.to),
        h('div.grow', h('div', h('b', DOMAINS[c.d].name), ` ${c.from} → ${c.to}`), h('div.small.muted', changeText(c))),
        c.dPct ? h('span.chip', { class: c.likely ? (c.dPct > 0 ? 'accent' : 'warn') : '' }, signed(c.dPct)) : null))),
      h('p.small.muted.mt', 'Self-reports wobble from one measurement to the next. A change counts as likely real only when it is bigger than that wobble at 90% confidence, using retest reliabilities measured for similar IPIP scales; even then, about 1 flag in 10 is still noise. "No clear change" is the normal result over a few months: adult traits shift slowly, mostly over years. A first retest often shows slightly lower Neuroticism for measurement reasons alone.')));
  }
  const runsCard = card(h('h3', 'Full tests'));
  const testOcc = [...occ].reverse().filter((x) => x.kind === 'test');
  for (const o of testOcc) {
    runsCard.append(listItem({ title: `${o.type?.code || ''} · ${o.type?.name || ''}`, sub: `${dates.label(o.date, { year: true })}${o.run.flags?.rushed ? ' · answered very fast' : ''}`, onClick: () => showRun(ctx, st, o) }));
  }
  if (!testOcc.length) runsCard.append(h('p.small.muted', 'No full test counts right now.'));
  if (!st.active) runsCard.append(h('button.btn.block.mt', { type: 'button', onclick: () => retake(ctx) }, icon('refresh', 18), testOcc.length ? 'Retake the full test' : 'Take the full test'));
  add(holder, runsCard);
  const tw = twinScore(st);
  add(holder, card(h('h3', 'Your data'), h('div.stats',
    h('div.stat', h('div.stat-value', String(st.answered.length)), h('div.stat-label', 'Answers')),
    h('div.stat', h('div.stat-value', `${tw.asked}/${ALL.length}`), h('div.stat-label', 'Statements')),
    h('div.stat', h('div.stat-value', `${daysDone(st, ctx.settings)}/30`), h('div.stat-label', 'Quiz days')))));
}
function showRun(ctx, st, o) {
  const doneTests = st.occasions.filter((x) => x.kind === 'test');
  const s = sheet({
    title: `Test · ${dates.parse(o.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}`,
    content: [
      o.type ? typeTiles(o.type, true) : null,
      o.type ? h('div.pers-name', o.type.name) : null,
      h('div.mt', domainRows(o.scores.domains)),
      o.run.flags?.rushed ? h('div.notice.mt', 'These answers came very fast or repeated one choice many times, so this result is less reliable.') : null,
      h('p.small.muted.mt', 'Took this test for someone else, or rushed through it? Discard it and it no longer counts anywhere.'),
      h('button.btn.block.danger', { type: 'button', onclick: async () => {
        const rest = buildOccasions(st.answers.filter((a) => a.run !== o.run.id), st.doneRuns.filter((r) => r.id !== o.run.id), st.group).occasions;
        const msg = doneTests.length > 1 ? 'Discard this test? It stops counting in your profile and trends.'
          : rest.length ? `Discard your only test? Your profile then comes from your daily answers (last measured ${whenText(rest[rest.length - 1].date)}).`
          : 'Discard your only test? Your profile and the daily quiz are hidden until you take the test again. Your answers are kept, but the daily ones so far will not add up to a measurement.';
        if (!(await confirm(msg, { okLabel: 'Discard' }))) return;
        await ctx.db.put(META, { ...o.run, status: 'discarded', discardedAt: Date.now() });
        s.close();
        toast('Test discarded', { action: 'Undo', onAction: () => ctx.db.put(META, { ...o.run, status: 'done' }) });
      } }, icon('trash', 18), 'Discard this test'),
    ],
  });
}

// A portrait being written outlives its sheet and the screen; one at a time. The Twin view redraws when it starts or ends.
let portraitJob = null;
const portraitChanged = () => window.dispatchEvent(new CustomEvent('pers:portrait'));
function portraitFlow(ctx) {
  if (!portraitJob) {
    const ctl = new AbortController();
    const job = { ctl, close: null, showError: null };
    job.p = writePortrait(ctx, ctl.signal)
      .then(() => { toast('Your portrait is ready'); job.close?.(); })
      .catch((e) => { if (ctl.signal.aborted) return; console.error(e); if (job.showError) job.showError(e); else toast('Could not write the portrait: ' + (e?.message || e)); })
      .finally(() => { if (portraitJob === job) { portraitJob = null; portraitChanged(); } });
    portraitJob = job;
    portraitChanged();
  }
  const job = portraitJob;
  const box = h('div.pers-thinking', icon('ai', 32), h('p', 'Your coach is writing your portrait…'), h('p.small', 'About half a minute. You can close this; it is saved when it is ready.'));
  const s = sheet({ title: 'Your portrait', content: box, onClose: () => { job.close = null; job.showError = null; }, actions: [{ label: 'Cancel', onClick: () => job.ctl.abort() }, { label: 'Close', primary: true }] });
  job.close = () => s.close();
  job.showError = (e) => { clear(box); add(box, icon('info', 28), h('p', 'Could not write the portrait'), h('p.small', String(e?.message || e))); };
}

function drawTwinView(holder, ctx, st) {
  const tw = twinScore(st);
  add(holder, h('div.card',
    h('div.row', ring(tw.pct / 100, { size: 64, label: tw.pct + '%' }), h('div.grow', h('h3', 'Your digital twin'), h('div.small.muted', `How well it knows you: ${tw.asked} of ${ALL.length} statements and ${plural(tw.total, 'answer')} in your own words`))),
    h('div.pers-areas', TWIN_AREAS.map((a) => {
      const n = tw.cov[a.key] || 0;
      return h('div.pers-area', { title: a.why }, h('span', a.name), h('span.pers-mini', { style: '--c:var(--accent)' }, h('div', { style: { width: Math.round(Math.min(1, n / AREA_TARGET) * 100) + '%' } })), h('b', `${n}/${AREA_TARGET}`));
    })),
    h('button.btn.primary.block.mt', { type: 'button', onclick: () => openQuiz(ctx, { twinOnly: true }) }, icon('ai', 18), 'Answer a question now')));

  const last = st.portraits[st.portraits.length - 1];
  const key = canUseAI(ctx);
  const pc = h('div.card', h('div.card-title', h('h3', 'Your portrait'), last ? h('span.small.muted', dates.label(last.date)) : null));
  if (last) pc.append(h('div.pers-portrait', miniMd(last.text)));
  else pc.append(h('p.small.muted', key ? 'Your coach can write a portrait of you from your test and your answers: the heart of your digital twin. It gets better the more you answer.' : 'Add your Anthropic API key in Settings and your coach can write a portrait of you from your test and your answers.'));
  add(pc, h('div.row.wrap.mt',
    key ? h('button.btn.sm', { type: 'button', class: last && !portraitJob ? '' : 'primary', onclick: () => portraitFlow(ctx) }, icon('ai', 16), portraitJob ? 'Writing your portrait…' : last ? 'Rewrite' : 'Write my portrait') : null,
    h('button.btn.sm', { type: 'button', onclick: async () => copyText(twinMarkdown(ctx, await loadState(ctx))) }, icon('copy', 16), 'Copy twin profile'),
    h('button.btn.sm.ghost', { type: 'button', onclick: () => previewTwin(ctx) }, icon('eye', 16), 'Preview')));
  pc.append(h('p.small.muted.mt', 'The twin profile is a text you can paste into any AI so it answers more like you.'));
  add(holder, pc);

  const answered = [...st.twin].reverse();
  const list = card(h('div.card-title', h('h3', 'In your own words'), h('span.small.muted', String(answered.length))));
  if (!answered.length) list.append(h('p.small.muted', 'Your answers to the daily open question appear here. Tap + to add anything about yourself: a story, an opinion, how you like to work.'));
  const rows = answered.slice(0, 60);
  list.append(h('div.list', rows.map((t) => listItem({ title: snippet(t.answer, 140), sub: `${t.question ? snippet(t.question, 90) + ' · ' : ''}${AREA.get(t.area)?.name || t.area} · ${dates.label(t.date)}`, onClick: () => editTwin(ctx, t) }))));
  if (answered.length > rows.length) list.append(h('p.small.muted', `Showing the latest ${rows.length}. All ${answered.length} are in your twin profile.`));
  add(holder, list, fab(() => addAboutMe(ctx), 'Add something about you'));
}
const areaOptions = () => TWIN_AREAS.map((a) => ({ value: a.key, label: a.name }));
async function addAboutMe(ctx) {
  const v = await formSheet({
    title: 'Something about you',
    fields: [
      { name: 'answer', label: 'In your own words', type: 'textarea', rows: 5, required: true, autofocus: true, placeholder: 'A story, an opinion, a habit, how you decide…' },
      { name: 'question', label: 'Topic or question (optional)', type: 'text', placeholder: 'e.g. How I handle conflict' },
      { name: 'area', label: 'Area', type: 'select', options: areaOptions() },
    ],
    values: { area: TWIN_AREAS[0]?.key },
    saveLabel: 'Add to my twin',
  });
  if (!v || !String(v.answer || '').trim()) return;
  await ctx.db.put(TWIN, { date: dates.today(), time: nowHM(), ts: Date.now(), area: AREA.has(v.area) ? v.area : TWIN_AREAS[0].key, qid: '', question: String(v.question || '').trim(), answer: String(v.answer).trim(), choice: '', src: 'manual', day: '' });
  toast('Added to your twin');
}
async function editTwin(ctx, t) {
  const v = await formSheet({
    title: 'Edit answer',
    fields: [
      { name: 'question', label: 'Question', type: 'text' },
      { name: 'answer', label: 'Your answer', type: 'textarea', rows: 5, required: true },
      { name: 'area', label: 'Area', type: 'select', options: areaOptions() },
    ],
    values: { question: t.question || '', answer: t.answer || '', area: AREA.has(t.area) ? t.area : TWIN_AREAS[0]?.key },
    onDelete: async () => { await ctx.db.delete(TWIN, t.id); toast('Answer deleted'); },
  });
  if (!v) return;
  await ctx.db.put(TWIN, { ...t, question: String(v.question || '').trim(), answer: String(v.answer || '').trim(), area: AREA.has(v.area) ? v.area : t.area });
  toast('Saved');
}
async function previewTwin(ctx) {
  const text = twinMarkdown(ctx, await loadState(ctx));
  sheet({ title: 'Your twin profile', full: true, content: [
    h('p.small.muted', `${text.length.toLocaleString()} characters. Paste it into any AI chat (Claude, ChatGPT, Gemini…) and ask it to answer as you.`),
    h('div.row.mb', h('button.btn.sm', { type: 'button', onclick: () => copyText(text) }, icon('copy', 16), 'Copy'), h('button.btn.sm', { type: 'button', onclick: () => shareText('My digital twin profile', text) }, icon('share', 16), 'Share')),
    h('pre.code', { style: { whiteSpace: 'pre-wrap', wordBreak: 'break-word' } }, text),
  ] });
}

function drawMain(root, ctx, st, ui, setView) {
  add(root, quizCard(ctx, st));
  const seg = segmented(VIEWS, ui.view, setView);
  seg.classList.add('mb');
  add(root, seg);
  const holder = h('div');
  add(root, holder);
  if (ui.view === 'trends') drawTrends(holder, ctx, st);
  else if (ui.view === 'twin') drawTwinView(holder, ctx, st);
  else drawProfile(holder, ctx, st, ui);
}

// ---------- settings ----------
async function deleteAll(ctx) {
  if (!(await confirm('Delete your personality tests, every quiz answer, your twin answers and portraits, and the personality settings? This cannot be undone; export a backup first if you might want them back. Answers you gave in the AI chat stay in the chat history until you clear it.', { okLabel: 'Delete all' }))) return;
  portraitJob?.ctl.abort();
  for (const s of [ANS, TWIN, META]) await ctx.db.clear(s);
  try { Object.keys(localStorage).filter((k) => k.startsWith('lifeos:personality:')).forEach((k) => localStorage.removeItem(k)); } catch {}
  window.dispatchEvent(new CustomEvent('settings:change', { detail: { key: 'personality:reset' } }));
  toast('Personality data deleted');
}
function toggleField(ctx, key, label, def, hint) {
  const tog = h('input', { type: 'checkbox' });
  tog.checked = def ? ctx.settings.get(key, true) !== false : ctx.settings.get(key, false) === true;
  tog.addEventListener('change', () => ctx.settings.set(key, tog.checked));
  return [h('label.field.toggle-row', h('span.field-label', label), h('span.switch', tog, h('span.knob'))), hint ? h('span.hint', hint) : null];
}

// ---------- module ----------
export default {
  id: 'personality',
  title: 'Personality',
  subtitle: 'Big Five & your digital twin',
  icon: 'persona',
  tab: 'mind',
  stores: { [ANS]: { indexes: ['date', 'item', 'run'] }, [TWIN]: { indexes: ['date', 'area'] }, [META]: { indexes: ['date', 'kind'] } },

  async render(container, ctx) {
    ensureStyle();
    const root = h('div');
    container.append(root);
    const ui = { view: VIEWS.some((v) => v.value === ctx.settings.get('personality:view')) ? ctx.settings.get('personality:view') : 'profile', open: new Set() };
    let disposed = false, gen = 0, timer = 0;
    const draw = async ({ top = false } = {}) => {
      const my = ++gen;
      let st;
      try { st = await loadState(ctx); } catch (e) { console.error(e); if (!disposed && my === gen) { clear(root); add(root, empty('Could not load your personality data', String(e?.message || e))); } return; }
      if (disposed || my !== gen) return;
      const y = window.scrollY;
      clear(root);
      if (!st.last) drawIntro(root, ctx, st);
      else drawMain(root, ctx, st, ui, (v) => { ui.view = v; ctx.settings.set('personality:view', v); draw({ top: true }); });
      if (!top) window.scrollTo(0, y);
    };
    await draw({ top: true });
    if (ctx.params?.add === '1' && !disposed) {
      const st = await loadState(ctx);
      if (!st.last || st.active) openTest(ctx); else openQuiz(ctx);
    }
    const schedule = () => { clearTimeout(timer); if (overlayOpen) return; timer = setTimeout(() => draw(), 120); }; // overlayDone() re-schedules
    const offs = [ANS, TWIN, META].map((s) => ctx.db.onChange(s, schedule));
    const onSettings = (e) => { const k = String(e.detail?.key || ''); if ((k.startsWith('personality:') && k !== 'personality:view') || k === 'ai:apiKey' || k === 'name') schedule(); };
    window.addEventListener('settings:change', onSettings);
    window.addEventListener('pers:portrait', schedule);
    return () => { disposed = true; clearTimeout(timer); offs.forEach((off) => off()); window.removeEventListener('settings:change', onSettings); window.removeEventListener('pers:portrait', schedule); };
  },

  quickActions: [], // the Today card has the Start button; a 9th quick tile would break the 4-column grid

  async todayCard(ctx) {
    ensureStyle();
    const st = await loadState(ctx);
    const go = () => ctx.nav('mind/personality?add=1');
    if (!st.last) {
      const n = st.active ? runAnswers(st, st.active).size : 0;
      return h('div.card.tappable', { onclick: go },
        h('div.row', icon('persona', 26),
          h('div.grow', h('h3', n ? 'Finish your personality test' : 'Discover your personality'), h('div.small.muted', n ? `${n} of ${CORE_N} answered · about ${minutes((CORE_N - n) * SEC_PER_ITEM)} min left` : `Big Five test · ${CORE_N} quick statements · about 15 min`)),
          icon('chevron')),
        n ? h('div.mt', progressBar(n / CORE_N)) : null);
    }
    if (!dailyOnToday(ctx.settings)) return null;
    if (st.active) {
      const n = runAnswers(st, st.active).size;
      return h('div.card.tappable', { onclick: go }, h('div.row', icon('persona', 26), h('div.grow', h('h3', 'Finish your retest'), h('div.small.muted', `${n} of ${CORE_N} answered`)), icon('chevron')));
    }
    const s = dayStatus(st, ctx.settings);
    const streak = streakOf(st, ctx.settings);
    const t = st.last.type;
    const typeChip = t ? h('span.chip', `${t.code} · ${t.name}`) : null;
    if (!s.complete) {
      return h('div.card.accent-bg.tappable', { onclick: go },
        h('div.row', icon('ai', 26),
          h('div.grow', h('h3', 'Today’s personality quiz'), h('div.small.muted', `${plural(s.left, 'quick statement')}${s.twinLeft ? ' + an open question' : ''} · about ${minutes(quizSeconds(s))} min`)),
          h('button.btn.sm.primary', { type: 'button' }, s.left < s.total ? 'Continue' : 'Start')),
        h('div.chips.mt', typeChip, streak > 0 ? h('span.chip.warn', `🔥 ${streak}-day streak`) : null));
    }
    const testDay = isTestDay(st, s.day) && !(s.day.extra || []).length;
    return h('div.card.tappable', { onclick: () => ctx.nav('mind/personality') },
      h('div.card-title', h('h3', 'Personality'), h('span.link', 'Open')),
      h('div.chips', typeChip, testDay ? h('span.chip', 'Daily quiz starts tomorrow') : h('span.chip.good', 'Quiz done ✓'), streak > 1 ? h('span.chip.warn', `🔥 ${streak}`) : null, h('span.chip', `Twin ${twinScore(st).pct}%`)));
  },

  // Short on purpose: it rides along with every coach request. The model reads more with the personality tools.
  async exportForAI(ctx) {
    const st = await loadState(ctx);
    if (!st.last && !st.answers.length && !st.twin.length) return '';
    const L = ['## Personality (Big Five) and digital twin'];
    if (!st.last) {
      const n = st.active ? runAnswers(st, st.active).size : 0;
      L.push(`- The Big Five test (IPIP-NEO-120) is not finished yet: ${n} of ${CORE_N} statements answered.`);
    } else {
      const o = st.last, t = o.type;
      if (t) L.push(`- Type ${t.code} "${t.name}": ${t.words.join(', ')}.`);
      L.push(`- Last measured ${o.date} by ${kindAI(o)}. ${NORMED ? `Percentiles vs ${GROUP_TEXT[st.group]} who took the test online, each roughly ±10-20 points` : 'Scores 0-100'}: ` + OCEAN.map((d) => `${DOMAINS[d].name} ${o.scores.domains[d]?.pct} (${levelOf(o.scores.domains[d]).toLowerCase()})`).join(', ') + '.');
      const facets = FACET_CODES.map((c) => ({ c, s: o.scores.facets[c] })).filter((x) => x.s);
      const hi = [...facets].sort((a, b) => b.s.pct - a.s.pct).slice(0, 4), lo = [...facets].sort((a, b) => a.s.pct - b.s.pct).slice(0, 4);
      L.push(`- Most distinctive facets: high ${hi.map((x) => `${FACETS[x.c]} ${x.s.pct}`).join(', ')}; low ${lo.map((x) => `${FACETS[x.c]} ${x.s.pct}`).join(', ')}.`);
      L.push(...changeLines(st).map((l) => '- ' + l));
      const tw = twinScore(st);
      const cy = cycleInfo(st, ctx.settings);
      L.push(`- Daily quiz: ${streakOf(st, ctx.settings)}-day streak, next measurement after ${plural(cy.left, 'more test statement')}; ${tw.asked} of ${ALL.length} statements answered; ${plural(tw.total, 'answer')} in their own words${st.portraits.length ? ' and an AI-written portrait' : ''}. Read them with personality_twin when their own words matter.`);
    }
    return L.join('\n');
  },

  async settings(ctx) {
    const wrap = h('div.stack');
    add(wrap, h('div.field', h('span.field-label', 'Statements in the daily quiz'),
      segmented(PER_DAY.map((n) => ({ value: n, label: String(n) })), perDay(ctx.settings), (v) => ctx.settings.set('personality:perDay', Number(v))),
      h('span.hint', 'A few seconds each. More a day = a fresh measurement sooner (about every 9, 6 or 3 weeks, counted from two weeks after a test) and faster data for your twin. Applies from tomorrow.')));
    add(wrap, toggleField(ctx, 'personality:todayCard', 'Show the daily quiz on Today', true, 'Turn off to pause the daily quiz; you can still answer in the Personality tab.'));
    add(wrap, toggleField(ctx, 'personality:twinDaily', 'An open question each day (digital twin)', true));
    add(wrap, toggleField(ctx, 'personality:aiQuestions', 'Coach writes the open question automatically', false, `Needs your Anthropic key. Each time you open the quiz, ${AI_SENDS} are sent to Claude Haiku to write a personal question (a fraction of a cent). Off: built-in questions, plus a "Something more personal" button.`));
    add(wrap, groupPicker(ctx));
    add(wrap,
      h('button.btn.block', { type: 'button', onclick: async () => { ctx.nav('mind/personality'); retake(ctx); } }, icon('refresh', 18), 'Retake the full test'),
      h('button.btn.block.danger', { type: 'button', onclick: () => deleteAll(ctx) }, icon('trash', 18), 'Delete all personality data'));
    return wrap;
  },

  // ---------- AI assistant actions ----------
  actions: [
    {
      name: 'profile',
      description: "Read the user's Big Five personality profile: type, the 5 trait and 30 facet percentiles, every measurement with its date, and which changes are likely real (anything else is measurement noise). Use before discussing their personality or tailoring advice to it.",
      params: {},
      write: false,
      async run(ctx) {
        const st = await loadState(ctx);
        if (!st.last) {
          const n = st.active ? runAnswers(st, st.active).size : 0;
          return `No finished personality test yet (${n} of ${CORE_N} statements answered). The user takes it in LifeOS: Mind tab, Personality (about 15 minutes).`;
        }
        const L = [...profileLines(st), ...changeLines(st)];
        const cy = cycleInfo(st, ctx.settings);
        L.push(`Next measurement after ${plural(cy.left, 'more test statement')} in the daily quiz.`);
        const occ = [...st.occasions].reverse();
        L.push('Measurements, newest first: ' + occ.slice(0, 15).map((o) => `${o.date} ${o.kind} ${o.type?.code || ''} (` + OCEAN.map((d) => `${d}${o.scores.domains[d]?.pct}`).join(' ') + ')').join('; ') + (occ.length > 15 ? `; +${occ.length - 15} older` : ''));
        return L.join('\n');
      },
    },
    {
      name: 'quiz',
      description: "Get today's daily personality quiz: the statements still to answer (with ids) and today's open question (with a qid). Ask each statement word for word, a few at a time, and let the user pick one of the five answers exactly as listed; never infer an answer from the conversation. Save each with personality_answer. The open answer goes, in their own words, to personality_twin_add. The user can also do the quiz in the app (Mind tab, Personality).",
      params: {},
      write: false,
      async run(ctx) {
        const st = await loadState(ctx);
        if (!st.last) return 'The user has not finished the personality test yet, so there is no daily quiz. Suggest taking it: Mind tab, Personality (about 15 minutes).';
        if (st.active) return 'A full retest is in progress in the app; the daily quiz resumes when it is finished.';
        const date = dates.today();
        let day = await ensureDay(ctx, st, date);
        const got = st.byDate.get(date) || new Set();
        const skipped = new Set(day.skippedItems || []);
        const left = planIds(planOf(st, day)).filter((id) => ITEM.has(id) && !got.has(id) && !skipped.has(id));
        const L = [`Daily quiz for ${date}. Statements left: ${left.length}.`, `Answers (use exactly): ${SCALE_DOWN.map((s) => s.label).join(' | ')}. Instruction to give: "${FRAMING}"`];
        for (const id of left) L.push(`- ${id}: "${sentence(ITEM.get(id).text)}"`);
        if (twinDaily(ctx.settings) && !isTestDay(st, day) && day.twinState === 'pending') {
          if (!day.twin) { const q = pickBank(st, date, new Set(day.shown || [])); if (q) { day.twin = q; day.shown = [...(day.shown || []), q.qid]; day.shownText = [...(day.shownText || []), q.question]; day = await saveDay(ctx, st, day); } }
          if (day.twin) L.push(`Open question (qid ${day.twin.qid}, area ${day.twin.area}): "${day.twin.question}"${day.twin.options ? ' Options: ' + day.twin.options.join(' / ') : ''}`);
        }
        if (!left.length) L.push(isTestDay(st, day) ? 'The user took the full test today; the daily quiz starts tomorrow.' : "Today's statements are done.");
        return L.join('\n');
      },
    },
    {
      name: 'answer',
      description: "Save the user's answer to one statement of today's personality quiz (id from personality_quiz, e.g. \"N2c\"; other statements are rejected). choice must be the answer the user explicitly picked, one of the five labels. Never guess or infer it from what they said in passing.",
      params: {
        item: { type: 'string', description: 'Statement id from personality_quiz, e.g. "N2c"' },
        choice: { type: 'string', enum: SCALE_DOWN.map((s) => s.label), description: 'The answer the user picked' },
      },
      required: ['item', 'choice'],
      write: true,
      preview: (args) => { const it = ITEM.get(String(args.item || '').trim()); return `Personality: "${it ? sentence(it.text) : args.item}" → ${args.choice}`; },
      async run(ctx, args) {
        const id = String(args.item || '').trim();
        const it = ITEM.get(id);
        if (!it) throw new Error(`Unknown statement id "${id}". Use the ids from personality_quiz.`);
        const v = LABEL_VALUE[String(args.choice || '').trim().toLowerCase()];
        if (!validValue(v)) throw new Error(`choice must be one of: ${SCALE_DOWN.map((s) => s.label).join(', ')}`);
        const st0 = await loadState(ctx);
        if (!st0.last) throw new Error('The user has not finished the personality test yet, so there is no daily quiz.');
        if (st0.active) throw new Error('A full retest is in progress in the app; the daily quiz resumes when it is finished.');
        const date = dates.today();
        const day = await ensureDay(ctx, st0, date);
        if (!planIds(planOf(st0, day)).includes(id)) throw new Error(`"${id}" is not in today's quiz. Call personality_quiz for today's statements; earlier answers can only be changed in the app (Mind tab, Personality, tap the facet).`);
        const prev = await ctx.db.get(ANS, `d:${date}:${id}`);
        await ctx.db.put(ANS, { ...(prev || {}), id: `d:${date}:${id}`, date, time: nowHM(), ts: prev?.ts || Date.now(), item: id, value: v, src: 'chat', run: '' });
        const st = await loadState(ctx);
        const s = dayStatus(st, ctx.settings);
        return `Saved ${id} "${sentence(it.text)}" = ${SCALE_LABEL[v]}.` + (s.complete ? " Today's statements are done." : ` ${s.left} left today.`);
      },
    },
    {
      name: 'twin_add',
      description: "Save something the user said about themselves to their digital twin: the answer to today's open question (pass its qid) or a story, opinion, preference or fact they share and want remembered. Store their own words; do not paraphrase or summarize.",
      params: {
        answer: { type: 'string', description: "The user's own words" },
        question: { type: 'string', description: 'The question or topic it answers' },
        area: { type: 'string', enum: TWIN_AREAS.map((a) => a.key), description: 'Which part of their life it is about' },
        qid: { type: 'string', description: "qid of today's open question, if this answers it" },
      },
      required: ['answer', 'area'],
      write: true,
      preview: (args) => `Digital twin: ${args.question ? '"' + snippet(args.question, 60) + '" → ' : ''}"${snippet(args.answer, 90)}"`,
      async run(ctx, args) {
        const answer = String(args.answer || '').trim();
        if (!answer) throw new Error('answer is empty');
        const st = await loadState(ctx);
        const date = dates.today();
        const day = st.days.get(date);
        const qid = String(args.qid || '').trim();
        const isToday = !!(qid && day?.twin?.qid === qid);
        const area = isToday && AREA.has(day.twin.area) ? day.twin.area : AREA.has(args.area) ? args.area : TWIN_AREAS[0].key;
        const question = String(args.question || '').trim() || (isToday ? day.twin.question : '');
        await ctx.db.put(TWIN, { date, time: nowHM(), ts: Date.now(), area, qid, question, answer, choice: '', src: 'chat', day: isToday ? day.id : '' });
        if (isToday && day.twinState === 'pending') await saveDay(ctx, st, { ...day, twinState: 'answered' });
        return `Saved to the digital twin (${AREA.get(area)?.name || area})${isToday ? "; today's open question is done" : ''}.`;
      },
    },
    {
      name: 'twin',
      description: "Read the user's digital twin: their answers in their own words, newest first (optionally one area, or only answers containing a word), or their full AI-written portrait (portrait: true). Use when their values, stories, preferences or way of talking matter. Results are paged: use skip to read older answers.",
      params: {
        area: { type: 'string', enum: TWIN_AREAS.map((a) => a.key), description: 'Only this area' },
        query: { type: 'string', description: 'Only answers or questions containing this word or phrase' },
        skip: { type: 'integer', minimum: 0, description: 'How many of the newest matching answers to skip (paging)' },
        portrait: { type: 'boolean', description: 'Return the latest AI-written portrait instead of answers' },
      },
      write: false,
      async run(ctx, args) {
        const st = await loadState(ctx);
        const portrait = st.portraits[st.portraits.length - 1];
        if (args.portrait) {
          if (!portrait) return 'No portrait yet. The user can have one written in the app (Mind tab, Personality, Twin).';
          let text = `Portrait written ${portrait.date}:\n${portrait.text}`;
          if (text.length > 3800) { const cut = text.lastIndexOf('\n', 3700); text = text.slice(0, cut > 0 ? cut : 3700) + '\n(portrait cut here; the full text is in the app: Mind tab, Personality, Twin)'; }
          return text;
        }
        const q = String(args.query || '').trim().toLowerCase();
        const rows = st.twin.filter((t) => (!args.area || t.area === args.area) && (!q || `${t.question || ''} ${t.answer}`.toLowerCase().includes(q))).reverse();
        const skip = clamp(Math.floor(Number(args.skip) || 0), 0, rows.length);
        const lines = [];
        let used = 0;
        for (const t of rows.slice(skip)) {
          const line = `- ${t.date} [${AREA.get(t.area)?.name || t.area}] ${t.question ? snippet(t.question, 100) + ' -> ' : ''}${snippet(t.answer, 260)}`;
          if (used + line.length > TOOL_BUDGET - 300) break;
          lines.push(line);
          used += line.length + 1;
        }
        if (!rows.length) return `No ${q || args.area ? 'matching ' : ''}answers yet (the daily quiz asks one open question a day).`;
        const end = skip + lines.length;
        const head = `Showing answers ${skip + 1}-${end} of ${rows.length}${q || args.area ? ' matching' : ''} (newest first).` + (end < rows.length ? ` For older ones call again with skip=${end}.` : '');
        const tail = portrait && !q && !args.area && !skip ? `\nAn AI-written portrait from ${portrait.date} exists: call with portrait=true to read it.` : '';
        return [head, ...lines].join('\n') + tail;
      },
    },
  ],
};
