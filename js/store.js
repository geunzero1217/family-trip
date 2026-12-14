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

  /* 여행 여러 개 : tp.trips = [{ id, key, title, start, nights }]
     지금 여행은 이 창 기준(sessionStorage) → 앱을 새로 켜면 여행이 2개 이상일 때 목록부터
     링크 #t=여행&k=열쇠 (t 없으면 구마모토 : 장인어른, 장모님 예전 링크)
     구마모토는 예전 저장 이름(kmj.) 그대로, 다른 여행은 tp.여행이름. */
  const SS = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { } },
  };
  let trips = LS.get('tp.trips', null);
  if (!Array.isArray(trips)) { trips = []; const old = LS.get('kmj.pin', ''); if (old) trips.push({ id: 'kumamoto', key: old }); }
  const hk = (location.hash.match(/[#&]k=([A-Za-z0-9_-]{8,})/) || [])[1];
  const ht = (location.hash.match(/[#&]t=([a-z0-9_-]{2,30})/) || [])[1];
  let cur = SS.get('tp.cur') || '';
  if (hk) {
    const id = ht || 'kumamoto', t = trips.find(x => x.id === id);
    if (t) t.key = hk; else trips.push({ id, key: hk });
    cur = id; SS.set('tp.list', null);
  }
  // 여러 여행 한 번에 : #all=kumamoto~열쇠,qingdao~열쇠 → 모두 추가하고 여행 목록부터
  const ha = (location.hash.match(/[#&]all=([A-Za-z0-9_~,-]+)/) || [])[1];
  if (ha) {
    ha.split(',').forEach(x => { const m = x.split('~'); if (m.length !== 2 || !/^[a-z0-9_-]{2,30}$/.test(m[0]) || m[1].length < 8) return; const t = trips.find(y => y.id === m[0]); if (t) t.key = m[1]; else trips.push({ id: m[0], key: m[1] }); });
    cur = ''; SS.set('tp.list', '1');
  }
  if (!SERVER) cur = 'kumamoto'; // 테스트 모드 : 이 기기에만, 여행 하나
  else {
    if (cur && !trips.find(x => x.id === cur)) cur = '';
    if (!cur && trips.length === 1 && SS.get('tp.list') !== '1') cur = trips[0].id;
    if (cur) SS.set('tp.add', null);
  }
  LS.set('tp.trips', trips); SS.set('tp.cur', cur || null);
  const P = !cur || cur === 'kumamoto' ? 'kmj.' : 'tp.' + cur + '.';
  const tripEntry = () => trips.find(x => x.id === cur) || {};

  function uid(p) { return (p || 'x') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  const Store = {
    items: LS.get(P + 'items', {}),
    pending: LS.get(P + 'pending', {}),
    srv: LS.get(P + 'srv', 0),
    // 다른 여행에서 이미 고른 사람(나, 아내)이면 그대로
    me: LS.get(P + 'me', '') || (P !== 'kmj.' && ['per-me', 'per-wife'].includes(LS.get('kmj.me', '')) ? LS.get('kmj.me', '') : ''),
    pin: SERVER ? (tripEntry().key || '') : LS.get('kmj.pin', ''),
    server: SERVER,
    tripId: cur, trips, prefix: P, addMode: SERVER && !cur && SS.get('tp.add') === '1',
    /* 여행 목록 */
    saveTrips() { LS.set('tp.trips', trips); },
    addTrips(list) {
      (list || []).forEach(n => { if (!n || !n.id || !n.key) return; const t = trips.find(x => x.id === n.id); if (t) { t.key = n.key; if (n.title) t.title = n.title; } else trips.push({ id: n.id, key: n.key, title: n.title || '' }); });
      this.saveTrips();
    },
    saveTripMeta(m) {
      const t = tripEntry(); if (!t.id) return;
      if (t.title !== m.title || t.start !== m.start || t.nights !== m.nights) { Object.assign(t, { title: m.title, start: m.start, nights: m.nights }); this.saveTrips(); }
    },
    openTrip(id) { SS.set('tp.cur', id); SS.set('tp.list', null); SS.set('tp.add', null); location.replace(location.pathname + location.search); },
    showList() { SS.set('tp.cur', null); SS.set('tp.list', '1'); SS.set('tp.add', null); location.replace(location.pathname + location.search); },
    showAdd() { SS.set('tp.cur', null); SS.set('tp.list', '1'); SS.set('tp.add', '1'); location.replace(location.pathname + location.search); },
    isLocalHost,
    listeners: [],
    on(fn) { this.listeners.push(fn); },
    emit(src) { this.listeners.forEach(f => { try { f(src); } catch (e) { console.error(e); } }); },
    persist() { LS.set(P + 'items', this.items); LS.set(P + 'pending', this.pending); LS.set(P + 'srv', this.srv); },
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
    setMe(id) { this.me = id; LS.set(P + 'me', id); },
    setPin(p) {
      this.pin = p;
      if (!SERVER) { LS.set('kmj.pin', p); return; }
      const i = trips.findIndex(x => x.id === cur);
      if (p) { if (i >= 0) trips[i].key = p; } else if (i >= 0) { trips.splice(i, 1); SS.set('tp.cur', null); } // 열쇠가 막힌 여행은 목록에서 뺌
      this.saveTrips();
    },
    pendingCount() { return Object.keys(this.pending).length + Files.upq.length; },
    exportJSON() { return JSON.stringify(Object.values(this.items).filter(i => !i.deleted), null, 2); },
  };

  /* 사진 : IndexedDB에 보관 → 인터넷 없어도 QR 열림 */
  const Files = {
    db: null, mem: {}, upq: LS.get(P + 'upq', []), loading: {},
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
      if (SERVER) { this.upq.push(id); LS.set(P + 'upq', this.upq); Sync.schedule(); }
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
          Files.upq.shift(); LS.set(P + 'upq', Files.upq);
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
