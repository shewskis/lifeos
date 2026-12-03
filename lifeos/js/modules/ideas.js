// ideas.js — Idea inbox: jot a thought in one line, star the good ones, mark them exploring / done / parked.
import { h, clear, dates, icon, toast, formSheet, listItem, empty, card, fab, segmented } from '../ui.js';

const STORE = 'ideas';
const PLACEHOLDER = 'Got an idea? Type it… add #tags';
const STATUS = {
  new: { label: 'New', chip: '' },
  exploring: { label: 'Exploring', chip: 'accent' },
  done: { label: 'Done', chip: 'good' },
  parked: { label: 'Parked', chip: '' },
};
const FILTERS = [
  { value: 'active', label: 'Active' },
  { value: 'starred', label: 'Starred' },
  { value: 'parked', label: 'Parked' },
  { value: 'done', label: 'Done' },
];
const PAGE = 50;

const STYLE = `
.module[data-module="ideas"] .idea-star { width: 44px; height: 44px; margin: -10px -4px -10px -8px; color: var(--muted); }
.module[data-module="ideas"] .idea-star.on { color: var(--warn); }
.module[data-module="ideas"] .idea-star.on svg { fill: currentColor; }
.module[data-module="ideas"] .list-item.done .li-sub { text-decoration: none; }
.module[data-module="ideas"] .idea-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 4px; }
.module[data-module="ideas"] .idea-meta .chip { padding: 1px 8px; font-size: 11px; }
.module[data-module="ideas"] .idea-filter { margin-bottom: 12px; }
.module[data-module="ideas"] .idea-count { display: flex; gap: 14px; margin: 2px 0 12px; font-size: 13px; color: var(--muted); }
.module[data-module="ideas"] .idea-count b { color: var(--text); font-weight: 700; }
`;

// ---------- record helpers ----------
function isDateKey(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = dates.parse(s);
  return !Number.isNaN(d.getTime()) && dates.key(d) === s;
}
/** Arrays (from the form's tags field) and strings go through the same splitter, so "#app #home", "app, home" and
 *  "app home" all store ['app', 'home'] — the same shape the quick-capture bar produces. */
function parseTags(v) {
  const parts = Array.isArray(v) ? v : typeof v === 'string' ? [v] : [];
  return uniq(parts.flatMap((s) => String(s ?? '').split(/[,\n#\s]+/)).map((s) => s.trim().toLowerCase()).filter(Boolean));
}
function uniq(arr) { return [...new Set(arr)]; }
function norm(r) {
  if (!r) return null;
  return {
    ...r,
    date: isDateKey(r.date) ? r.date : dates.today(),
    title: String(r.title ?? '').trim(),
    text: String(r.text ?? ''),
    tags: parseTags(r.tags),
    status: STATUS[r.status] ? r.status : 'new',
    starred: !!r.starred,
  };
}
function snippet(text, n = 90) { const t = String(text || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; }
function isActive(r) { return r.status === 'new' || r.status === 'exploring'; }
/** Newest first: by date, then by creation time. */
function sortDesc(rows) { return rows.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.createdAt || 0) - (a.createdAt || 0))); }
async function allIdeas(db) { return sortDesc((await db.all(STORE)).map(norm).filter(Boolean)); }

/** Quick-capture text → record fields. "#tags" anywhere become tags. Tags trailing the line are removed from the title
 *  ("Sell the bike #money" → "Sell the bike"); a tag inside the sentence keeps its word ("app for #gym buddies" → "app for
 *  gym buddies"). The first line is the title; further lines become the details. */
const TAG_RE = /#([\p{L}\p{N}_-]+)/gu;
const TRAILING_TAGS_RE = /(\s*#[\p{L}\p{N}_-]+)+\s*$/u;
function parseQuick(raw) {
  const text = String(raw || '').replace(/\r/g, '');
  const tags = uniq(Array.from(text.matchAll(TAG_RE), (m) => m[1].toLowerCase()));
  const lines = text.split('\n').map((s) => s.trim()).filter(Boolean);
  if (!lines.length) return null;
  const stripped = lines[0].replace(TRAILING_TAGS_RE, '').replace(TAG_RE, '$1').replace(/\s{2,}/g, ' ').trim();
  return { title: stripped || lines[0].replace(TAG_RE, '$1').trim(), text: lines.slice(1).join('\n'), tags };
}

function statusChip(status) {
  const s = STATUS[status] || STATUS.new;
  if (status === 'new') return null;
  return h('span.chip', { class: s.chip }, s.label);
}

// ---------- forms ----------
function fields(existing) {
  return [
    { name: 'title', label: 'Idea', type: 'text', required: true, placeholder: 'One line that captures it', autofocus: !existing },
    { name: 'text', label: 'Details', type: 'textarea', rows: 5, placeholder: 'Why it matters, how it could work, first step…' },
    { name: 'tags', label: 'Tags', type: 'tags', placeholder: 'app, business, home' },
    { name: 'status', label: 'Status', type: 'segment', options: Object.entries(STATUS).map(([value, s]) => ({ value, label: s.label })) },
    { name: 'starred', label: 'Starred', type: 'toggle', hint: 'Starred ideas float to the top' },
    { name: 'date', label: 'Captured on', type: 'date' },
  ];
}

async function openSheet(ctx, existing) {
  const { db } = ctx;
  const cur = existing ? norm(existing) : norm({ date: dates.today(), status: 'new' });
  const vals = await formSheet({
    title: existing ? 'Edit idea' : 'New idea',
    fields: fields(existing),
    values: { title: cur.title, text: cur.text, tags: cur.tags, status: cur.status, starred: cur.starred, date: cur.date },
    saveLabel: existing ? 'Save' : 'Add idea',
    onDelete: existing ? async () => {
      try { await db.delete(STORE, existing.id); toast('Idea deleted'); }
      catch (e) { console.error(e); toast('Could not delete idea'); }
    } : undefined,
  });
  if (!vals) return null;
  const title = String(vals.title ?? '').trim();
  if (!title) { toast('Write the idea first'); return null; }
  try {
    const rec = norm({ ...(existing || {}), ...vals, title, date: isDateKey(vals.date) ? vals.date : cur.date });
    const saved = await db.put(STORE, rec);
    toast(existing ? 'Saved' : 'Idea captured');
    return saved;
  } catch (e) { console.error(e); toast('Could not save idea'); return null; }
}

async function setStatus(ctx, idea, status) {
  try { await ctx.db.put(STORE, { ...idea, status }); toast(`Marked ${STATUS[status].label.toLowerCase()}`); }
  catch (e) { console.error(e); toast('Could not update idea'); }
}
async function toggleStar(ctx, idea) {
  try { await ctx.db.put(STORE, { ...idea, starred: !idea.starred }); }
  catch (e) { console.error(e); toast('Could not update idea'); }
}

// ---------- the module ----------
export default {
  id: 'ideas',
  title: 'Ideas',
  subtitle: 'Catch sparks before they fade',
  icon: 'bulb',
  tab: 'mind',
  stores: { ideas: { indexes: ['date', 'status'] } },

  async render(container, ctx) {
    const { db } = ctx;
    let filter = ctx.settings.get('ideas:filter', 'active');
    if (!FILTERS.some((f) => f.value === filter)) filter = 'active';
    let query = '';
    let listLimit = PAGE;
    let ideas = [];
    let disposed = false, loadGen = 0, rafId = 0, searchTimer = null, addTimer = null;

    container.append(h('style', STYLE));

    // quick-capture bar: kept out of draw() so typing is never interrupted by re-renders
    const input = h('input', { type: 'text', placeholder: PLACEHOLDER, enterkeyhint: 'done', autocomplete: 'off', autocapitalize: 'sentences', 'aria-label': 'New idea' });
    const submit = async () => {
      const raw = input.value;
      const parsed = parseQuick(raw);
      if (!parsed) { input.focus(); return; }
      input.value = ''; // cleared synchronously so a second Enter / "+" tap during the write cannot capture the same text twice
      try {
        await db.put(STORE, norm({ ...parsed, date: dates.today(), status: 'new', starred: false }));
        if (input.isConnected) input.focus();
        if (filter !== 'active') { filter = 'active'; ctx.settings.set('ideas:filter', filter); seg.setValue(filter); }
        toast('Idea captured');
      } catch (e) {
        console.error(e);
        if (!input.value) input.value = raw; // give the text back unless something new was typed meanwhile
        toast('Could not save idea');
      }
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
    const bar = h('div.search-bar', icon('bulb', 20), input, h('button.icon-btn.accent', { type: 'button', 'aria-label': 'Add idea', onclick: submit }, icon('plus', 26)));

    const seg = segmented(FILTERS, filter, (v) => { filter = v; listLimit = PAGE; ctx.settings.set('ideas:filter', v); draw(); });
    seg.classList.add('idea-filter');
    const countEl = h('div.idea-count');
    const searchInput = h('input', { type: 'search', placeholder: 'Search ideas and tags', 'aria-label': 'Search ideas' });
    searchInput.addEventListener('input', () => {
      query = searchInput.value;
      listLimit = PAGE;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => { searchTimer = null; if (!disposed && container.isConnected) draw(); }, 120);
    });
    // The search bar lives outside listHolder: draw() clears that holder on every keystroke, and detaching the focused
    // input would blur it and close the phone keyboard after each character.
    const search = h('div.search-bar.hidden', icon('search', 18), searchInput);
    const listHolder = h('div');
    container.append(bar, seg, countEl, search, listHolder, fab(() => openSheet(ctx, null).catch((e) => { console.error(e); toast('Could not open idea form'); }), 'New idea'));

    // Shared across rows: a long-press re-renders every row under the finger, so a per-row flag would never see the click.
    let lastLongPressAt = 0;
    function row(r) {
      const star = h('button.icon-btn.idea-star', {
        type: 'button', class: r.starred ? 'on' : '', 'aria-label': r.starred ? 'Unstar' : 'Star',
        onclick: (e) => { e.stopPropagation(); toggleStar(ctx, r); },
      }, icon('star', 20));
      const meta = [];
      const chip = statusChip(r.status);
      if (chip) meta.push(chip);
      for (const t of r.tags.slice(0, 4)) meta.push(h('span.chip', '#' + t));
      meta.push(h('span.small.muted', dates.ago(r.date)));
      const details = snippet(r.text, 90);
      return listItem({
        leading: star,
        title: r.title || 'Untitled idea',
        sub: h('div', details ? h('div', details) : null, h('div.idea-meta', meta)),
        right: isActive(r)
          ? h('button.icon-btn', { type: 'button', 'aria-label': 'Mark done', onclick: (e) => { e.stopPropagation(); setStatus(ctx, r, 'done'); } }, icon('check', 20))
          : h('button.icon-btn', { type: 'button', 'aria-label': 'Reopen', onclick: (e) => { e.stopPropagation(); setStatus(ctx, r, 'new'); } }, icon('refresh', 18)),
        done: r.status === 'done',
        onClick: () => { if (Date.now() - lastLongPressAt < 700) return; openSheet(ctx, r).catch((e) => { console.error(e); toast('Could not open idea'); }); },
        onLongPress: () => { lastLongPressAt = Date.now(); toggleStar(ctx, r); },
      });
    }

    function visible() {
      const q = query.trim().toLowerCase();
      let rows = ideas;
      if (filter === 'active') rows = rows.filter(isActive);
      else if (filter === 'starred') rows = rows.filter((r) => r.starred);
      else rows = rows.filter((r) => r.status === filter);
      if (q) rows = rows.filter((r) => `${r.title} ${r.text} ${r.tags.join(' ')} ${STATUS[r.status].label}`.toLowerCase().includes(q));
      // starred first within the filter, then newest
      return [...rows].sort((a, b) => (b.starred - a.starred) || (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.createdAt || 0) - (a.createdAt || 0)));
    }

    function drawCount() {
      clear(countEl);
      const active = ideas.filter(isActive).length, starred = ideas.filter((r) => r.starred).length, done = ideas.filter((r) => r.status === 'done').length;
      if (!ideas.length) return;
      countEl.append(h('span', h('b', String(active)), ' active'), h('span', h('b', String(starred)), ' starred'), h('span', h('b', String(done)), ' done'));
    }

    function draw() {
      drawCount();
      clear(listHolder);
      const rows = visible();
      const q = query.trim();
      search.classList.toggle('hidden', !ideas.length);
      if (!rows.length) {
        if (!ideas.length) listHolder.append(empty('No ideas yet', 'Type one in the box above and press Enter. Add #tags to group them. Star the ones worth chasing.', 'bulb'));
        else if (q) listHolder.append(empty('Nothing matches', 'Try another word or a tag.', 'search'));
        else if (filter === 'active') listHolder.append(empty('Inbox empty', 'Every idea is done or parked. Nice. Capture the next one above.', 'check'));
        else if (filter === 'starred') listHolder.append(empty('No starred ideas', 'Tap the star on an idea to keep it on top.', 'star'));
        else if (filter === 'parked') listHolder.append(empty('Nothing parked', 'Park ideas you are not ready for yet; they wait here.', 'bulb'));
        else listHolder.append(empty('Nothing done yet', 'Mark an idea done with the ✓ on its row.', 'check'));
        return;
      }
      const shown = rows.slice(0, listLimit);
      const c = card(h('div.list', shown.map(row)));
      if (rows.length > shown.length) c.append(h('button.btn.block.ghost', { type: 'button', onclick: () => { listLimit += PAGE; draw(); } }, `Show more (${rows.length - shown.length} left)`));
      listHolder.append(c);
      if (filter === 'active' && rows.length) listHolder.append(h('p.small.muted', { style: { textAlign: 'center', margin: '10px 0 0' } }, 'Tap an idea to add details or park it · long-press to star'));
    }

    async function load() {
      const gen = ++loadGen;
      const loaded = await allIdeas(db);
      if (disposed || gen !== loadGen || !container.isConnected) return;
      ideas = loaded;
      draw();
    }
    const scheduleLoad = () => {
      if (disposed || rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        if (!disposed) load().catch((e) => console.error('ideas load', e));
      });
    };

    await load();
    if (!disposed && ctx.params?.add === '1') {
      addTimer = setTimeout(() => { addTimer = null; if (!disposed && input.isConnected) input.focus(); }, 150);
    }

    const off = db.onChange(STORE, scheduleLoad);
    return () => {
      disposed = true;
      loadGen++;
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      if (searchTimer) { clearTimeout(searchTimer); searchTimer = null; }
      if (addTimer) { clearTimeout(addTimer); addTimer = null; }
      off();
    };
  },

  quickActions: [{ label: 'Idea', icon: 'bulb', run: async (ctx) => ctx.nav('mind/ideas?add=1') }],

  async todayCard(ctx) {
    const raw = await ctx.db.all(STORE);
    let total = 0, activeCount = 0, starredCount = 0;
    let bestStarred = null, bestActive = null;
    const isNewer = (a, b) => !b || a.date > b.date || (a.date === b.date && (a.createdAt || 0) > (b.createdAt || 0));
    for (const item of raw) {
      if (!item) continue;
      total++;
      const status = STATUS[item.status] ? item.status : 'new';
      if (status !== 'new' && status !== 'exploring') continue;
      activeCount++;
      const r = norm(item);
      if (r.starred) { starredCount++; if (isNewer(r, bestStarred)) bestStarred = r; }
      if (isNewer(r, bestActive)) bestActive = r;
    }
    if (!total) {
      return h('div.card.tappable', { onclick: () => ctx.nav('mind/ideas?add=1') },
        h('div.row', icon('bulb', 26), h('div.grow', h('h3', 'Got an idea?'), h('div.small.muted', 'Write it down before it fades')), icon('chevron')));
    }
    const pick = bestStarred || bestActive;
    return h('div.card.tappable', { onclick: () => ctx.nav('mind/ideas') },
      h('div.card-title', h('h3', 'Ideas'), h('span.link', 'Open')),
      h('div.chips.mb',
        h('span.chip.accent', `${activeCount} active`),
        starredCount ? h('span.chip.warn', `★ ${starredCount}`) : null,
        h('span.chip', `${total} total`)),
      pick
        ? h('p.small', { style: { margin: 0 } }, h('span.muted', starredCount ? 'Starred: ' : 'Latest: '), snippet(pick.title, 90))
        : h('p.small.muted', { style: { margin: 0 } }, 'Inbox is clear. Capture the next one.'));
  },

  async exportForAI(ctx, { since, days } = {}) {
    const today = dates.today();
    since = isDateKey(since) ? since : dates.addDays(today, -((days || 90) - 1));
    const all = await allIdeas(ctx.db);
    if (!all.length) return '';
    const recent = all.filter((r) => r.date >= since);
    const by = (s) => all.filter((r) => r.status === s).length;
    const lines = [`## Ideas (${all.length} total, ${recent.length} captured since ${since})`];
    lines.push(`- Status: ${by('new')} new, ${by('exploring')} exploring, ${by('done')} done, ${by('parked')} parked. Starred: ${all.filter((r) => r.starred).length}.`);
    const tagCount = {};
    for (const r of all) for (const t of r.tags) tagCount[t] = (tagCount[t] || 0) + 1;
    const topTags = Object.entries(tagCount).sort((a, b) => b[1] - a[1]).slice(0, 8);
    if (topTags.length) lines.push('- Top tags: ' + topTags.map(([t, c]) => `${t} (${c})`).join(', '));
    // "untouched" = not edited, starred or re-statused (updatedAt), not merely captured long ago
    const touched = (r) => (typeof r.updatedAt === 'number' && Number.isFinite(r.updatedAt) ? dates.key(new Date(r.updatedAt)) : r.date);
    const stale = all.filter((r) => isActive(r) && dates.daysBetween(touched(r), today) >= 30);
    if (stale.length) lines.push(`- ${stale.length} active idea(s) untouched for 30+ days — candidates to start, park or drop.`);

    const headerLen = lines.length; // everything after this may be trimmed by the size cap (starred lines go last)
    const line = (r) => `- [${STATUS[r.status].label}${r.starred ? ', ★' : ''}] ${r.date} ${snippet(r.title, 150)}${r.tags.length ? ' [' + r.tags.join(', ') + ']' : ''}${r.text.trim() ? ' — ' + snippet(r.text, 200) : ''}`;
    const starred = all.filter((r) => r.starred && isActive(r));
    if (starred.length) { lines.push('', '### Starred (most important to the user)'); for (const r of starred.slice(0, 10)) lines.push(line(r)); }
    const active = all.filter((r) => isActive(r) && !r.starred);
    if (active.length) { lines.push('', '### Active ideas (newest first)'); for (const r of active.slice(0, 40)) lines.push(line(r)); }
    const parked = all.filter((r) => r.status === 'parked');
    if (parked.length) { lines.push('', '### Parked'); for (const r of parked.slice(0, 15)) lines.push(line(r)); }
    const done = all.filter((r) => r.status === 'done');
    if (done.length) { lines.push('', '### Done'); for (const r of done.slice(0, 10)) lines.push(line(r)); }
    let truncated = false;
    while (lines.length > headerLen && lines.join('\n').length > 7000) { lines.pop(); truncated = true; }
    if (truncated) lines.push('…(older ideas omitted)');
    return lines.join('\n');
  },

  // ---------- AI assistant actions ----------
  actions: [
    {
      name: 'add',
      description: 'Capture a new idea. "#tags" inside the title are extracted like the quick-capture bar. Defaults: status new, not starred, date today.',
      params: {
        title: { type: 'string', description: 'One line that captures the idea (may contain #tags)' },
        text: { type: 'string', description: 'Optional details: why it matters, how it could work, first step' },
        tags: { type: 'string', description: 'Comma/space-separated tags, e.g. "app, business" (merged with #tags from the title)' },
        status: { type: 'string', enum: Object.keys(STATUS), description: 'Initial status (default new)' },
        starred: { type: 'boolean', description: 'Star the idea so it floats to the top (default false)' },
        date: { type: 'string', description: 'Captured-on date YYYY-MM-DD (default today)' },
      },
      required: ['title'],
      write: true,
      preview: (args) => {
        try {
          const parsed = parseQuick(args.title);
          const title = snippet((parsed && parsed.title) || args.title, 60) || 'Untitled idea';
          const tags = uniq([...((parsed && parsed.tags) || []), ...parseTags(args.tags)]);
          const tagStr = tags.length ? ' ' + tags.map((t) => '#' + t).join(' ') : '';
          const star = parseBoolSafe(args.starred) ? ' ★' : '';
          const status = args.status && args.status !== 'new' ? ' as ' + (STATUS[args.status] ? STATUS[args.status].label.toLowerCase() : args.status) : '';
          const date = isDateKey(args.date) && args.date !== dates.today() ? ' captured ' + dateLabel(args.date) : '';
          return `Add idea "${title}"${tagStr}${star}${status}${date}`;
        } catch { return `Add idea "${snippet(args.title, 60)}"`; }
      },
      async run(ctx, args) {
        const parsed = parseQuick(args.title);
        if (!parsed || !parsed.title) throw new Error('title is required');
        if (args.status != null && !STATUS[args.status]) throw new Error(`status must be one of: ${Object.keys(STATUS).join(', ')}`);
        if (args.date != null && args.date !== '' && !isDateKey(args.date)) throw new Error('date must be YYYY-MM-DD');
        const text = [String(args.text ?? '').trim(), parsed.text].filter(Boolean).join('\n');
        const rec = norm({
          ...parsed,
          text,
          tags: [...parsed.tags, ...parseTags(args.tags)],
          status: args.status || 'new',
          starred: parseBool(args.starred, false),
          date: isDateKey(args.date) ? args.date : dates.today(),
        });
        const saved = await ctx.db.put(STORE, rec);
        return `Added idea "${saved.title}" (id ${saved.id}) on ${saved.date}, status ${saved.status}${saved.starred ? ', starred' : ''}${saved.tags.length ? ', tags: ' + saved.tags.join(', ') : ''}.`;
      },
    },
    {
      name: 'list',
      description: 'List ideas with their ids. filter: active (new + exploring, default), starred, parked, done or all. query matches title, details and tags. Starred ideas come first, then newest.',
      params: {
        filter: { type: 'string', enum: ['active', 'starred', 'parked', 'done', 'all'], description: 'Which ideas to show (default active)' },
        query: { type: 'string', description: 'Optional search text (title, details, tags, status)' },
        limit: { type: 'integer', description: 'Max rows to return (default 20, max 20)' },
      },
      write: false,
      async run(ctx, args) {
        const filter = args.filter || 'active';
        if (!['active', 'starred', 'parked', 'done', 'all'].includes(filter)) throw new Error('filter must be active, starred, parked, done or all');
        const q = String(args.query ?? '').trim().toLowerCase();
        let rows = await allIdeas(ctx.db);
        const total = rows.length;
        if (filter === 'active') rows = rows.filter(isActive);
        else if (filter === 'starred') rows = rows.filter((r) => r.starred);
        else if (filter !== 'all') rows = rows.filter((r) => r.status === filter);
        if (q) rows = rows.filter((r) => `${r.title} ${r.text} ${r.tags.join(' ')} ${STATUS[r.status].label}`.toLowerCase().includes(q));
        rows = [...rows].sort((a, b) => (b.starred - a.starred) || (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.createdAt || 0) - (a.createdAt || 0)));
        if (!rows.length) return total ? `No ideas match (filter ${filter}${q ? `, query "${q}"` : ''}). ${total} idea(s) in total.` : 'No ideas yet.';
        const limit = Math.min(20, Math.max(1, Number(args.limit) || 20));
        const shown = rows.slice(0, limit);
        const out = [`${rows.length} idea(s) (filter ${filter}${q ? `, query "${q}"` : ''}):`];
        for (const r of shown) out.push(ideaLine(r));
        if (rows.length > shown.length) out.push(`…${rows.length - shown.length} more not shown (narrow with query or filter).`);
        return clampText(out.join('\n'));
      },
    },
    {
      name: 'update',
      description: 'Change an idea by id: status (new/exploring/done/parked — use done to complete, parked to park, new to reopen), starred, title, details, tags or date. Only the fields given are changed; tags given replace the existing tags.',
      params: {
        id: { type: 'string', description: 'Idea id from list' },
        status: { type: 'string', enum: Object.keys(STATUS), description: 'New status' },
        starred: { type: 'boolean', description: 'Star (true) or unstar (false)' },
        title: { type: 'string', description: 'New title' },
        text: { type: 'string', description: 'New details (replaces the existing details)' },
        tags: { type: 'string', description: 'New comma/space-separated tags (replaces existing tags; empty string clears them)' },
        date: { type: 'string', description: 'New captured-on date YYYY-MM-DD' },
      },
      required: ['id'],
      write: true,
      preview: async (args, ctx) => {
        const parts = [];
        const statusLabel = args.status ? (STATUS[args.status] ? STATUS[args.status].label.toLowerCase() : String(args.status)) : '';
        try {
          if (args.starred != null && args.starred !== '') parts.push(parseBoolSafe(args.starred) ? 'star it' : 'unstar it');
          if (args.title != null) parts.push(`rename to "${snippet(args.title, 40)}"`);
          if (args.text != null) parts.push(String(args.text).trim() ? `set details to "${snippet(args.text, 40)}"` : 'clear details');
          if (args.tags != null) { const tags = parseTags(args.tags); parts.push(tags.length ? `set tags to ${tags.map((t) => '#' + t).join(' ')}` : 'clear tags'); }
          if (args.date) parts.push(`set captured-on date to ${isDateKey(args.date) ? dateLabel(args.date) : args.date}`);
        } catch { /* fall through with whatever was collected */ }
        const idea = await lookupIdea(ctx, args.id);
        const name = idea ? `"${ideaName(idea)}"` : String(args.id ?? '');
        // status-only change reads like the UI's row button: Mark idea "X" done
        if (statusLabel && !parts.length) return `Mark idea ${name} ${statusLabel}`;
        if (statusLabel) parts.unshift(`mark ${statusLabel}`);
        return `Update idea ${name}: ${parts.join(', ') || 'no changes'}`;
      },
      async run(ctx, args) {
        const existing = await findIdea(ctx.db, args.id);
        const changes = {};
        if (args.status != null) {
          if (!STATUS[args.status]) throw new Error(`status must be one of: ${Object.keys(STATUS).join(', ')}`);
          changes.status = args.status;
        }
        if (args.starred != null) changes.starred = parseBool(args.starred, existing.starred);
        if (args.title != null) {
          const title = String(args.title).trim();
          if (!title) throw new Error('title cannot be empty');
          changes.title = title;
        }
        if (args.text != null) changes.text = String(args.text);
        if (args.tags != null) changes.tags = parseTags(args.tags);
        if (args.date != null && args.date !== '') {
          if (!isDateKey(args.date)) throw new Error('date must be YYYY-MM-DD');
          changes.date = args.date;
        }
        if (!Object.keys(changes).length) throw new Error('Nothing to change: give at least one of status, starred, title, text, tags, date');
        const saved = await ctx.db.put(STORE, norm({ ...existing, ...changes }));
        const what = Object.keys(changes).map((k) => `${k}=${k === 'tags' ? saved.tags.join(',') || '(none)' : k === 'text' ? '"' + snippet(saved.text, 40) + '"' : saved[k]}`).join(', ');
        return `Updated idea "${saved.title}" (id ${saved.id}): ${what}.`;
      },
    },
    {
      name: 'delete',
      description: 'Permanently delete an idea by id. Prefer update with status parked or done unless the user clearly wants it gone.',
      params: {
        id: { type: 'string', description: 'Idea id from list' },
      },
      required: ['id'],
      write: true,
      preview: async (args, ctx) => {
        const idea = await lookupIdea(ctx, args.id);
        if (!idea) return `Delete idea ${args.id}`;
        const meta = [idea.status !== 'new' ? STATUS[idea.status].label.toLowerCase() : '', idea.starred ? '★' : '', 'captured ' + dateLabel(idea.date)].filter(Boolean);
        return `Delete idea "${ideaName(idea)}" (${meta.join(', ')})`;
      },
      async run(ctx, args) {
        const existing = await findIdea(ctx.db, args.id);
        await ctx.db.delete(STORE, existing.id);
        return `Deleted idea "${existing.title}" (id ${existing.id}, ${existing.date}).`;
      },
    },
  ],
};

// ---------- action helpers (module-private) ----------
function parseBool(v, def) {
  if (v == null || v === '') return def;
  if (typeof v === 'boolean') return v;
  const s = String(v).trim().toLowerCase();
  if (['true', 'yes', '1', 'on'].includes(s)) return true;
  if (['false', 'no', '0', 'off'].includes(s)) return false;
  throw new Error('starred must be true or false');
}
/** Exact id first; otherwise a unique id prefix (≥ 4 chars) so the model may abbreviate. Throws when not found. */
async function findIdea(db, id) {
  const key = String(id ?? '').trim();
  if (!key) throw new Error('id is required');
  const exact = await db.get(STORE, key);
  if (exact) return norm(exact);
  if (key.length >= 4) {
    const hits = (await db.all(STORE)).filter((r) => String(r.id).startsWith(key));
    if (hits.length === 1) return norm(hits[0]);
    if (hits.length > 1) throw new Error(`id "${key}" is ambiguous (${hits.length} ideas match); use the full id from list`);
  }
  throw new Error(`No idea with id "${key}". Use list to find ids.`);
}
/** Preview-only helpers: never throw, so a confirmation card can always be shown. */
async function lookupIdea(ctx, id) {
  try { return ctx && ctx.db ? await findIdea(ctx.db, id) : null; } catch { return null; }
}
function ideaName(r) { return snippet(r.title, 60) || 'Untitled idea'; }
function dateLabel(key) { try { return dates.label(key); } catch { return String(key); } }
function parseBoolSafe(v) { try { return parseBool(v, false); } catch { return !!v; } }
function ideaLine(r) {
  const details = snippet(r.text, 60);
  return `- ${r.id} | ${STATUS[r.status].label}${r.starred ? ' ★' : ''} | ${r.date} | ${snippet(r.title, 80) || 'Untitled'}${r.tags.length ? ' [' + r.tags.join(', ') + ']' : ''}${details ? ' — ' + details : ''}`;
}
function clampText(s, max = 1500) {
  if (s.length <= max) return s;
  const cut = s.lastIndexOf('\n', max - 20);
  return s.slice(0, cut > 0 ? cut : max - 20) + '\n…(truncated)';
}
