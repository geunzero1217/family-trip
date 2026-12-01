/* 저장소 : 이 기기(localStorage, IndexedDB) + 가족 공유 서버(Apps Script) 동기화 */
(function () {
  'use strict';
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { console.warn('저장 공간 부족', e); } },
  };
  const isLocalHost = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const forceServer = /[?&]server=1/.test(location.search);
  // localhost에서 ?server=1 : 실제 서버 말고 dev-server.js의 가짜 서버(/api) 사용
  const SERVER = isLocalHost ? (forceServer ? '/api' : '') : (window.CONFIG.API_URL || '');

  function uid(p) { return (p || 'x') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  const Store = {
    items: LS.get('kmj.items', {}),
    pending: LS.get('kmj.pending', {}),
    srv: LS.get('kmj.srv', 0),
    me: LS.get('kmj.me', ''),
    pin: LS.get('kmj.pin', ''),
    server: SERVER,
    isLocalHost,
    listeners: [],
    on(fn) { this.listeners.push(fn); },
    emit(src) { this.listeners.forEach(f => { try { f(src); } catch (e) { console.error(e); } }); },
    persist() { LS.set('kmj.items', this.items); LS.set('kmj.pending', this.pending); LS.set('kmj.srv', this.srv); },
    get(id) { const it = this.items[id]; return it && !it.deleted ? it : null; },
    list(type) { return Object.values(this.items).filter(i => i.type === type && !i.deleted); },
    put(item, quiet) {
      const prev = this.items[item.id];
      item.updatedAt = Math.max(Date.now(), (prev && prev.updatedAt || 0) + 1);
      item.by = this.me;
      this.items[item.id] = item;
      this.pending[item.id] = item.updatedAt;
      this.persist();
      if (!quiet) this.emit('local');
      Sync.schedule();
      return item;
    },
    putMany(arr) { arr.forEach(it => this.put(it, true)); this.emit('local'); },
    /* 처음 예시 데이터 : 시각을 1로 넣어서 서버나 다른 기기의 실제 데이터를 절대 덮어쓰지 않음, 이미 있는 항목은 건너뜀 */
    seedMany(arr) {
      arr.forEach(it => { if (this.items[it.id]) return; it.updatedAt = 1; it.by = ''; this.items[it.id] = it; this.pending[it.id] = 1; });
      this.persist(); this.emit('local'); Sync.schedule();
    },
    remove(id) { const it = this.items[id]; if (it) this.put(Object.assign({}, it, { deleted: true })); },
    setMe(id) { this.me = id; LS.set('kmj.me', id); },
    setPin(p) { this.pin = p; LS.set('kmj.pin', p); },
    pendingCount() { return Object.keys(this.pending).length + Files.upq.length; },
    exportJSON() { return JSON.stringify(Object.values(this.items).filter(i => !i.deleted), null, 2); },
  };

  /* 사진 : IndexedDB에 보관 → 인터넷 없어도 QR 열림 */
  const Files = {
    db: null, mem: {}, upq: LS.get('kmj.upq', []), loading: {},
    open() {
      if (this.db) return Promise.resolve(this.db);
      return new Promise((res, rej) => {
        const r = indexedDB.open('kmj-files', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('f');
        r.onsuccess = () => { this.db = r.result; res(this.db); };
        r.onerror = () => rej(r.error);
      });
    },
    async get(id) {
      if (this.mem[id]) return this.mem[id];
      try {
        const db = await this.open();
        const v = await new Promise(res => { const q = db.transaction('f').objectStore('f').get(id); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); });
        if (v) this.mem[id] = v;
        return v;
      } catch (e) { return null; }
    },
    async set(id, data) {
      this.mem[id] = data;
      try {
        const db = await this.open();
        await new Promise(res => { const tx = db.transaction('f', 'readwrite'); tx.objectStore('f').put(data, id); tx.oncomplete = () => res(); tx.onerror = () => res(); });
      } catch (e) { /* 메모리에만 */ }
    },
    async add(data) {
      const id = uid('f');
      await this.set(id, data);
      if (SERVER) { this.upq.push(id); LS.set('kmj.upq', this.upq); Sync.schedule(); }
      return id;
    },
    async load(id) {
      const d = await this.get(id);
      if (d || !SERVER || !Store.pin) return d;
      if (this.loading[id]) return this.loading[id];
      this.loading[id] = (async () => {
        try {
          const r = await Sync.call('file', { id }, 40000);
          if (r.ok && r.data) { await this.set(id, r.data); return r.data; }
        } catch (e) { /* 다음에 */ }
        return null;
      })();
      const out = await this.loading[id];
      delete this.loading[id];
      return out;
    },
    allIds() {
      const ids = [];
      Object.values(Store.items).forEach(it => { if (!it.deleted && Array.isArray(it.files)) it.files.forEach(f => ids.push(f.id)); });
      return ids;
    },
    prefetching: false,
    async prefetch() {
      if (this.prefetching || !SERVER) return;
      this.prefetching = true;
      try { for (const id of this.allIds()) { if (!(await this.get(id))) await this.load(id); } }
      finally { this.prefetching = false; }
    },
  };

  const Sync = {
    state: SERVER ? 'idle' : 'local',
    timer: null, busy: false, again: false, lastOk: 0,
    async call(action, payload, timeout) {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), timeout || 20000);
      try {
        const res = await fetch(SERVER, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(Object.assign({ action, pin: Store.pin }, payload || {})),
          signal: ctrl.signal, redirect: 'follow',
        });
        return await res.json();
      } finally { clearTimeout(t); }
    },
    setState(s) { if (this.state !== s) { this.state = s; Store.emit('sync'); } },
    schedule(ms) {
      if (!SERVER || !Store.pin) return;
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.run(), ms == null ? 700 : ms);
    },
    async run() {
      if (!SERVER || !Store.pin) return false;
      if (this.busy) { this.again = true; return false; }
      this.busy = true; this.setState('busy');
      let ok = false;
      try {
        while (Files.upq.length) {
          const id = Files.upq[0];
          const data = await Files.get(id);
          if (data) { const r = await this.call('upload', { id, data }, 90000); check(r); }
          Files.upq.shift(); LS.set('kmj.upq', Files.upq);
        }
        const ids = Object.keys(Store.pending);
        if (ids.length) {
          const items = ids.map(id => Store.items[id]).filter(Boolean);
          const r = await this.call('push', { items }); check(r);
          ids.forEach(id => { if (Store.items[id] && Store.pending[id] === Store.items[id].updatedAt) delete Store.pending[id]; });
          Store.persist();
        }
        const r = await this.call('pull', { since: Store.srv }); check(r);
        let changed = false;
        (r.items || []).forEach(it => {
          const loc = Store.items[it.id];
          if (loc && Store.pending[it.id] && loc.updatedAt > it.updatedAt) return;
          if (!loc || it.updatedAt >= loc.updatedAt) {
            if (!loc || JSON.stringify(loc) !== JSON.stringify(it)) changed = true;
            Store.items[it.id] = it;
            if (Store.pending[it.id] && Store.pending[it.id] <= it.updatedAt) delete Store.pending[it.id];
          }
        });
        Store.srv = Math.max(Store.srv, r.srv || 0);
        Store.persist();
        this.lastOk = Date.now(); ok = true;
        this.setState(Store.pendingCount() ? 'idle' : 'ok');
        if (changed) Store.emit('remote');
        Files.prefetch();
      } catch (e) {
        if (e.code === 'pin') { Store.setPin(''); Store.emit('pin'); }
        this.setState(navigator.onLine === false ? 'offline' : 'error');
        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.run(), 15000);
      } finally {
        this.busy = false;
        if (this.again) { this.again = false; this.schedule(300); }
      }
      return ok;
    },
  };
  function check(r) {
    if (!r || !r.ok) { const e = new Error((r && r.error) || '서버 오류'); e.code = r && r.code; throw e; }
  }

  window.uid = uid; window.Store = Store; window.Files = Files; window.Sync = Sync; window.LS = LS;
})();
