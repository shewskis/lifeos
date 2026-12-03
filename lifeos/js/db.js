// db.js — tiny IndexedDB wrapper. All app data lives on-device in IndexedDB.
// Stores are declared by modules (see modules/README.md). Each record is a plain
// object with an `id` (string) and usually a `date` ('YYYY-MM-DD') field.

const DB_NAME = 'lifeos';

export function uid() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

export class DB {
  constructor() {
    this.db = null;
    this.schema = {}; // storeName -> { keyPath, indexes: [names] }
  }

  /** Register stores. Call before open(). schema: { storeName: { keyPath?: 'id', indexes?: ['date', ...] } } */
  register(schema) {
    for (const [name, def] of Object.entries(schema || {})) {
      this.schema[name] = { keyPath: def.keyPath || 'id', indexes: def.indexes || ['date'] };
    }
  }

  async open() {
    // Open at current version, then bump the version if any registered store is missing.
    this.state = 'opening';
    let db = await this._open();
    const missing = Object.keys(this.schema).filter((s) => !db.objectStoreNames.contains(s));
    const missingIdx = this._missingIndexes(db);
    if (missing.length || missingIdx) {
      const v = db.version + 1;
      db.close();
      // If another LifeOS window still holds the old database open, this request waits (state 'blocked') until that
      // window closes its connection; IndexedDB queues any further open() behind it, so there is no way around it from
      // here. app.js watches `state` and tells the user what to do.
      this.state = 'upgrading';
      db = await this._open(v);
    }
    this._adopt(db);
    // A background page that Android has frozen cannot run its versionchange handler, so its open connection would
    // block the next update forever. Release the connection before the page is frozen or parked in the back/forward
    // cache, and reconnect when it comes back. Reconnecting (instead of reloading the page, as before) keeps the
    // screen, open sheets and half-typed text: a reload on every return from the background looked like a crash.
    const release = () => { if (this.state === 'open') { this.state = 'released'; try { this.db.close(); } catch {} } };
    const revive = () => { if (this.state === 'released') this.ready().catch((e) => { console.warn('reconnect failed', e); location.reload(); }); };
    document.addEventListener('freeze', release);
    document.addEventListener('resume', revive);
    window.addEventListener('pagehide', (e) => { if (e.persisted) release(); });
    window.addEventListener('pageshow', (e) => { if (e.persisted) revive(); });
    // Ask the browser not to evict LifeOS data under storage pressure (Android may otherwise clear "best effort"
    // storage, photos included). Chrome grants this silently for installed apps.
    try { navigator.storage?.persist?.().catch(() => {}); } catch {}
    return this;
  }

  _adopt(db) {
    this.db = db;
    this.version = db.version;
    this.state = 'open';
    // Another window is upgrading the database (a newer LifeOS): this page's code is outdated, so reload into it.
    db.onversionchange = () => { try { db.close(); } catch {} this.state = 'released'; location.reload(); };
    // The browser can close the connection on its own (storage cleared, disk trouble); reconnect on the next call.
    db.onclose = () => { if (this.db === db && this.state === 'open') this.state = 'released'; };
  }

  /** Resolves once the connection is usable, reconnecting after the page was frozen or the connection was closed. */
  ready() {
    if (this.state === 'open') return Promise.resolve(this);
    if (this.state !== 'released') return Promise.resolve(this); // still opening the first time: open() owns it
    if (!this._reopening) {
      this._reopening = this._open().then((db) => {
        if (db.version !== this.version) { db.close(); location.reload(); return new Promise(() => {}); } // a newer app upgraded the database meanwhile
        this._adopt(db);
        return this;
      }).finally(() => { this._reopening = null; });
    }
    return this._reopening;
  }

  _missingIndexes(db) {
    for (const [name, def] of Object.entries(this.schema)) {
      if (!db.objectStoreNames.contains(name)) continue;
      const tx = db.transaction(name, 'readonly');
      const st = tx.objectStore(name);
      for (const idx of def.indexes) if (!st.indexNames.contains(idx)) return true;
    }
    return false;
  }

  _open(version) {
    return new Promise((resolve, reject) => {
      const req = version ? indexedDB.open(DB_NAME, version) : indexedDB.open(DB_NAME);
      req.onblocked = () => { console.warn('IndexedDB open blocked — close other tabs of this app'); this.state = 'blocked'; };
      req.onupgradeneeded = (e) => {
        const db = req.result;
        for (const [name, def] of Object.entries(this.schema)) {
          let st;
          if (!db.objectStoreNames.contains(name)) st = db.createObjectStore(name, { keyPath: def.keyPath });
          else st = e.target.transaction.objectStore(name);
          for (const idx of def.indexes) if (!st.indexNames.contains(idx)) st.createIndex(idx, idx, { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  _tx(store, mode = 'readonly') {
    if (this.state !== 'open') throw Object.assign(new Error('The database is reconnecting — try again'), { name: 'InvalidStateError' });
    try { return this.db.transaction(store, mode).objectStore(store); }
    catch (e) {
      // The browser closed the connection under us (no close event yet): reconnect on the next call.
      if (e?.name === 'InvalidStateError') this.state = 'released';
      throw e;
    }
  }

  /** Object store for one request, after making sure the connection is open. */
  async _st(store, mode = 'readonly') {
    await this.ready();
    try { return this._tx(store, mode); }
    catch (e) { if (e?.name !== 'InvalidStateError') throw e; await this.ready(); return this._tx(store, mode); } // one retry after a dropped connection
  }

  _req(r) {
    return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  }

  /** Insert or update. Assigns id + createdAt if missing, sets updatedAt. Returns the saved record. */
  async put(store, obj) {
    const rec = { ...obj };
    if (!rec.id) rec.id = uid();
    if (!rec.createdAt) rec.createdAt = Date.now();
    rec.updatedAt = Date.now();
    await this._req((await this._st(store, 'readwrite')).put(rec));
    this._emit(store);
    return rec;
  }

  /** Delete many ids in one transaction and emit a single change event (N deletes would redraw N times). */
  async deleteMany(store, ids) {
    if (!ids?.length) return;
    const st = await this._st(store, 'readwrite');
    for (const id of ids) st.delete(id);
    await txDone(st.transaction);
    this._emit(store);
  }

  async putMany(store, objs) {
    const st = await this._st(store, 'readwrite');
    const out = [];
    for (const o of objs) {
      const rec = { ...o };
      if (!rec.id) rec.id = uid();
      if (!rec.createdAt) rec.createdAt = Date.now();
      rec.updatedAt = Date.now();
      st.put(rec); out.push(rec);
    }
    await txDone(st.transaction);
    this._emit(store);
    return out;
  }

  async get(store, id) { return this._req((await this._st(store)).get(id)); }

  async delete(store, id) {
    await this._req((await this._st(store, 'readwrite')).delete(id));
    this._emit(store);
  }

  async clear(store) {
    await this._req((await this._st(store, 'readwrite')).clear());
    this._emit(store);
  }

  /** All records, optionally sorted by an index. opts: { index, dir: 'asc'|'desc', limit } */
  async all(store, opts = {}) {
    let rows = await this._req((await this._st(store)).getAll());
    if (opts.index) {
      const k = opts.index;
      rows.sort((a, b) => (a[k] < b[k] ? -1 : a[k] > b[k] ? 1 : 0));
    }
    if (opts.dir === 'desc') rows.reverse();
    if (opts.limit) rows = rows.slice(0, opts.limit);
    return rows;
  }

  /** The newest `limit` records by an index (default the last ones by 'date'), returned oldest first. Walks the index
   *  backwards with a cursor, so it reads only those records instead of the whole store. */
  async latest(store, limit = 1, field = 'date') {
    const idx = (await this._st(store)).index(field);
    const out = [];
    await new Promise((res, rej) => {
      const req = idx.openCursor(null, 'prev');
      req.onsuccess = () => { const c = req.result; if (!c || out.length >= limit) return res(); out.push(c.value); c.continue(); };
      req.onerror = () => rej(req.error);
    });
    return out.reverse();
  }

  /** Every distinct value of an index (e.g. each date that has an entry), ascending, without loading the records
   *  themselves (cheap even for stores full of photos). */
  async indexKeys(store, field = 'date') {
    const idx = (await this._st(store)).index(field);
    const out = [];
    await new Promise((res, rej) => {
      const req = idx.openKeyCursor(null, 'nextunique');
      req.onsuccess = () => { const c = req.result; if (!c) return res(); out.push(c.key); c.continue(); };
      req.onerror = () => rej(req.error);
    });
    return out;
  }

  /** Records whose `field` (default 'date') is within [from, to] inclusive. Strings compare lexically, so 'YYYY-MM-DD' works. */
  async range(store, from, to, field = 'date') {
    const idx = (await this._st(store)).index(field);
    const r = from && to ? IDBKeyRange.bound(from, to) : from ? IDBKeyRange.lowerBound(from) : to ? IDBKeyRange.upperBound(to) : null;
    const rows = await this._req(r ? idx.getAll(r) : idx.getAll());
    return rows;
  }

  /** Records where field === value (field must be an index). */
  async where(store, field, value) {
    return this._req((await this._st(store)).index(field).getAll(IDBKeyRange.only(value)));
  }

  async count(store) { return this._req((await this._st(store)).count()); }

  // --- change events: modules re-render when their store changes ---
  _emit(store) { window.dispatchEvent(new CustomEvent('db:change', { detail: { store } })); }
  onChange(store, fn) {
    const h = (e) => { if (!store || e.detail.store === store) fn(e.detail.store); };
    window.addEventListener('db:change', h);
    return () => window.removeEventListener('db:change', h);
  }

  // --- whole-database export/import (blobs are base64-encoded) ---
  async exportAll() {
    const out = { app: 'lifeos', version: 1, exportedAt: new Date().toISOString(), stores: {} };
    for (const name of Object.keys(this.schema)) {
      const rows = await this.all(name);
      out.stores[name] = [];
      for (const r of rows) out.stores[name].push(await serializeBlobs(r)); // one at a time: photo stores are large
    }
    return out;
  }

  /** The same JSON as exportAll() (plus `extra` top-level keys), built as a Blob one record at a time. Each record is
   *  stringified and handed to the browser in ~2 MB pieces, so a backup full of photos never sits in page memory as one
   *  giant string next to its parsed copy and a File copy (which crashed the app on phones with many photos). */
  async exportBlob(extra = {}) {
    const parts = [];
    let chunk = [], size = 0;
    const push = (s) => { chunk.push(s); size += s.length; if (size > 2e6) flush(); };
    const flush = () => { if (chunk.length) { parts.push(new Blob(chunk)); chunk = []; size = 0; } };
    push(`{"app":"lifeos","version":1,"exportedAt":${JSON.stringify(new Date().toISOString())},"stores":{`);
    let firstStore = true;
    for (const name of Object.keys(this.schema)) {
      push(`${firstStore ? '' : ','}${JSON.stringify(name)}:[`); firstStore = false;
      const rows = await this.all(name);
      for (let i = 0; i < rows.length; i++) { push((i ? ',' : '') + JSON.stringify(await serializeBlobs(rows[i]))); rows[i] = null; }
      push(']');
    }
    push('}');
    for (const [k, v] of Object.entries(extra)) push(`,${JSON.stringify(k)}:${JSON.stringify(v)}`);
    push('}');
    flush();
    return new Blob(parts, { type: 'application/json' });
  }

  /** All or nothing: the backup is decoded first, then written in one transaction over every affected store, so a damaged
   *  file or a full disk leaves the current data untouched. Replace empties every store, including ones the backup does
   *  not have (made before a module existed). */
  async importAll(data, { merge = true } = {}) {
    if (!data || data.app !== 'lifeos' || !data.stores) throw new Error('Not a LifeOS backup file');
    const incoming = {};
    const now = Date.now();
    for (const [name, rows] of Object.entries(data.stores)) {
      if (!this.schema[name]) continue;
      if (!Array.isArray(rows)) throw new Error('Damaged backup: ' + name);
      incoming[name] = (await Promise.all(rows.map(deserializeBlobs))).map((o) => {
        const rec = { ...o };
        if (!rec.id) rec.id = uid();
        if (!rec.createdAt) rec.createdAt = now;
        rec.updatedAt = now;
        try { indexedDB.cmp(rec.id, rec.id); } catch { throw new Error('Damaged backup: ' + name + ' has an invalid id'); }
        return rec;
      });
    }
    if (!Object.keys(incoming).length) throw new Error('This backup has no LifeOS data');
    const names = merge ? Object.keys(incoming) : Object.keys(this.schema);
    await this.ready();
    await new Promise((res, rej) => {
      const tx = this.db.transaction(names, 'readwrite');
      const fail = (e) => rej((e && e.target && e.target.error) || tx.error || new Error('Import failed'));
      tx.oncomplete = res;
      tx.onerror = fail;
      tx.onabort = fail;
      try {
        for (const name of names) {
          const st = tx.objectStore(name);
          if (!merge) st.clear();
          for (const rec of incoming[name] || []) st.put(rec);
        }
      } catch (e) { try { tx.abort(); } catch {} rej(e); } // a synchronous throw must roll back the clears and puts already queued
    });
    for (const name of names) this._emit(name);
  }
}

function txDone(tx) {
  return new Promise((res, rej) => {
    // A bubbled request error reaches tx.onerror before tx.error is set, so read the request's error first.
    const fail = (e) => rej((e && e.target && e.target.error) || tx.error || new Error('IndexedDB write failed'));
    tx.oncomplete = res;
    tx.onerror = fail;
    tx.onabort = fail;
  });
}

async function serializeBlobs(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v instanceof Blob) out[k] = { __blob: true, type: v.type, data: await blobToBase64(v) };
    else out[k] = v;
  }
  return out;
}
async function deserializeBlobs(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v && v.__blob) out[k] = base64ToBlob(v.data, v.type);
    else out[k] = v;
  }
  return out;
}
export function blobToBase64(blob) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result).split(',')[1]);
    fr.onerror = rej;
    fr.readAsDataURL(blob);
  });
}
export function base64ToBlob(b64, type = 'application/octet-stream') {
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type });
}

// --- settings: small key/value in localStorage (synchronous, convenient) ---
export const settings = {
  get(key, def = null) {
    try { const v = localStorage.getItem('lifeos:' + key); return v === null ? def : JSON.parse(v); } catch { return def; }
  },
  set(key, val) {
    try { localStorage.setItem('lifeos:' + key, JSON.stringify(val)); } catch (e) { console.warn('settings.set failed', e); }
    window.dispatchEvent(new CustomEvent('settings:change', { detail: { key, val } }));
  },
  remove(key) { localStorage.removeItem('lifeos:' + key); },
};
