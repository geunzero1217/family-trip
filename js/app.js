/* 화면 */
(function () {
  'use strict';
  const I = window.ICONS, S = window.Store, Sync = window.Sync, Files = window.Files, LS = window.LS, uid = window.uid;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => [...(el || document).querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const range = (a, b) => { const r = []; for (let i = a; i <= b; i++) r.push(i); return r; };

  const CATS = [
    { id: 'sight', name: '관광', icon: 'castle', bg: '#FFF1CC' },
    { id: 'food', name: '식당', icon: 'ramen', bg: '#FFE4D6' },
    { id: 'cafe', name: '카페', icon: 'coffee', bg: '#F3E8DF' },
    { id: 'shop', name: '쇼핑', icon: 'bag', bg: '#FFE3EE' },
    { id: 'etc', name: '기타', icon: 'pin', bg: '#EFF1F3' },
  ];
  const ECATS = [
    { id: 'food', name: '식비', icon: 'ramen', color: '#FF8A5B' },
    { id: 'move', name: '교통', icon: 'train', color: '#2EC4B6' },
    { id: 'stay', name: '숙박', icon: 'bed', color: '#8E8CF8' },
    { id: 'shop', name: '쇼핑', icon: 'bag', color: '#FF6B9A' },
    { id: 'sight', name: '관광', icon: 'castle', color: '#FFC23C' },
    { id: 'etc', name: '기타', icon: 'coin', color: '#A0A8B3' },
  ];
  const P2E = { sight: 'sight', food: 'food', cafe: 'food', onsen: 'sight', shop: 'shop', nature: 'sight', move: 'move', car: 'move', stay: 'stay', etc: 'etc' };
  const FILE_LABELS = ['비짓재팬 QR', '입국 심사 QR', '세관 QR', '여권', '기타'];
  const catOf = id => CATS.find(c => c.id === id) || CATS[CATS.length - 1]; // 예전 분류(온천, 자연 등)는 기타
  const ecatOf = id => ECATS.find(c => c.id === id) || ECATS[ECATS.length - 1];
  const TABS = [
    { id: 'plan', name: '일정', icon: 'tCal', fab: '장소 추가' },
    { id: 'book', name: '예약', icon: 'tTicket', fab: '예약 추가' },
    { id: 'money', name: '비용', icon: 'tCoin', fab: '지출 추가' },
    { id: 'people', name: '여행자', icon: 'tPeople', fab: '여행자 추가' },
    { id: 'check', name: '준비', icon: 'tBag', fab: '메모 추가' },
  ];

  const ui = { tab: LS.get('kmj.tab', 'plan'), day: null, reorder: false };

  /* ---------- 날짜, 돈 ---------- */
  const WD = '일월화수목금토';
  const trip = () => S.get('trip') || { title: '여행', start: ymd(new Date()), nights: 3, rate: 9.5 };
  /* 여행지 통화 : trip.currency (없으면 엔). unit = 환율 표시 단위 (100엔, 1위안) */
  const CURS = { JPY: { name: '엔', kname: '엔화', unit: 100, lo: 3, hi: 30, def: 9.5 }, CNY: { name: '위안', kname: '위안화', unit: 1, lo: 100, hi: 400, def: 195 } };
  const CUR = () => CURS[trip().currency] ? trip().currency : 'JPY';
  const curI = () => CURS[CUR()];
  /* 중국 여행 : 지도 앱은 고덕지도(AMAP), 택시 기사님께 보여줄 중국어 이름, 주소 */
  const isCN = () => trip().country === 'CN';
  const days = () => (Number(trip().nights) || 0) + 1;
  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function parseD(s) { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); }
  function dayDate(n) { const d = parseD(trip().start); d.setDate(d.getDate() + n - 1); return d; }
  const md = d => (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
  const mdw = d => md(d) + ' (' + WD[d.getDay()] + ')';
  const short = d => (d.getMonth() + 1) + '/' + d.getDate();
  function todayDayNo() { const t = new Date(); t.setHours(0, 0, 0, 0); return Math.round((t - parseD(trip().start)) / 864e5) + 1; }
  function ddayText() { const n = todayDayNo(); if (n < 1) return 'D-' + (1 - n); if (n <= days()) return '여행 ' + n + '일차'; return '다녀온 여행'; }
  function defaultDay() { const n = todayDayNo(); return n >= 1 && n <= days() ? n : 1; }
  const num = v => { const n = Number(String(v == null ? '' : v).replace(/[^\d.]/g, '')); return isFinite(n) ? n : 0; };
  /* 환율 : 날짜마다 하나(rate-YYYY-MM-DD). 하루 한 번 자동으로 불러오고 그날은 고정
     그 날짜 환율이 없으면 가장 가까운 이전 날짜 → 없으면 가장 최근 → 없으면 trip.rate */
  const todayStr = () => ymd(new Date());
  const rates = () => S.list('rate').sort((a, b) => a.date.localeCompare(b.date));
  function rateOn(ds) {
    const all = rates(); let best = null;
    all.forEach(x => { if (x.date <= ds) best = x; });
    if (!best && all.length) best = all[all.length - 1];
    return best ? Number(best.rate) : (Number(trip().rate) || curI().def);
  }
  const expDate = e => (e.day > 0 ? ymd(dayDate(e.day)) : ymd(new Date(e.createdAt || e.updatedAt || Date.now())));
  const toKRW = (a, cur, ds) => cur && cur !== 'KRW' ? a * rateOn(ds || todayStr()) : a;
  const per100 = r => Math.round(Number(r) * curI().unit).toLocaleString('ko-KR') + '원';
  const exKRW = e =>toKRW(num(e.amount), e.currency, expDate(e));
  let rateBusy = false;
  async function ensureTodayRate() {
    const ds = todayStr();
    if (rateBusy || S.get('rate-' + ds) || (S.server && !Sync.lastOk)) return;
    rateBusy = true;
    let r = null;
    const get = async u => { const c = new AbortController(); const t = setTimeout(() => c.abort(), 8000); try { return await (await fetch(u, { signal: c.signal })).json(); } finally { clearTimeout(t); } };
    const c = CUR(), lc = c.toLowerCase();
    try { const j = await get('https://open.er-api.com/v6/latest/' + c); r = j && j.rates && j.rates.KRW; } catch (e) { /* 다음 */ }
    if (!r) { try { const j = await get('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/' + lc + '.json'); r = j && j[lc] && j[lc].krw; } catch (e) { /* 다음 */ } }
    rateBusy = false;
    if (!(r > curI().lo && r < curI().hi) || S.get('rate-' + ds)) return;
    S.put({ id: 'rate-' + ds, type: 'rate', date: ds, rate: Math.round(r * 10000) / 10000, src: 'auto' });
  }
  const won = n => Math.round(n).toLocaleString('ko-KR') + '원';
  const yen = n => CUR() === 'CNY' ? (Math.round(n * 100) / 100).toLocaleString('ko-KR') + '위안' : '¥' + Math.round(n).toLocaleString('ko-KR');
  const money = (a, cur) => cur && cur !== 'KRW' ? yen(a) : won(a);
  function ago(t) {
    const s = (Date.now() - t) / 1000;
    if (s < 60) return '방금'; if (s < 3600) return Math.floor(s / 60) + '분 전';
    if (s < 86400) return Math.floor(s / 3600) + '시간 전';
    const d = new Date(t); return short(d);
  }
  const people = () => S.list('person').sort((a, b) => (a.order || 0) - (b.order || 0));
  const pname = id => { const p = S.get(id); return p ? p.name : ''; };
  const byOrder = (a, b) => (a.order || 0) - (b.order || 0);
  /* 고덕지도 (AMAP) : uri.amap.com 주소는 앱이 있으면 앱으로 열림(callnative=1)
     구글 좌표는 중국 안에서 고덕과 같은 좌표계(GCJ-02)라 coordinate=gaode */
  const amapName = p => p.zhName || p.title || '';
  const amapPos = p => p.lng + ',' + p.lat;
  const amapCity = () => trip().cityZh || trip().city || '';
  function amapUrl(p) {
    if (p.lat && p.lng) return 'https://uri.amap.com/marker?position=' + amapPos(p) + '&name=' + encodeURIComponent(amapName(p)) + '&coordinate=gaode&callnative=1';
    return 'https://uri.amap.com/search?keyword=' + encodeURIComponent(p.zhAddr || p.address || amapName(p)) + '&city=' + encodeURIComponent(amapCity()) + '&callnative=1';
  }
  function amapDir(p) {
    if (p.lat && p.lng) return 'https://uri.amap.com/navigation?to=' + amapPos(p) + ',' + encodeURIComponent(amapName(p)) + '&mode=car&coordinate=gaode&callnative=1';
    return amapUrl(p);
  }
  const MAPAPP = () => isCN() ? '고덕지도 앱' : '구글 지도 앱';
  function mapUrl(p) {
    if (isCN()) return amapUrl(p);
    if (p.pid) return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.title || p.addr || '') + '&query_place_id=' + encodeURIComponent(p.pid);
    const l = (p.link || '').trim();
    if (/^https?:\/\//.test(l)) return l;
    const q = l || (p.title + ' ' + (trip().city || ''));
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q.trim());
  }
  /* 지도에 쓸 검색어 : 구글 지도 긴 링크면 좌표나 장소 이름을 꺼내 쓰고, 짧은 링크나 빈칸이면 이름 + 도시 */
  function mapQuery(p) {
    const l = (p.link || '').trim();
    if (/^https?:\/\//.test(l)) {
      let m = l.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || l.match(/[?&](?:q|query|ll)=(-?\d+\.\d+),(-?\d+\.\d+)/);
      const name = (l.match(/\/place\/([^/@?]+)/) || [])[1];
      if (name) return decodeURIComponent(name.replace(/\+/g, ' ')) + (m ? '' : ' ' + (trip().city || ''));
      if (m) return m[1] + ',' + m[2];
      const q = (l.match(/[?&](?:q|query)=([^&]+)/) || [])[1];
      if (q) return decodeURIComponent(q.replace(/\+/g, ' '));
    } else if (l) return l;
    return ((p.title || '') + ' ' + (trip().city || '')).trim();
  }
  const embedUrl = q => 'https://maps.google.com/maps?q=' + encodeURIComponent(q) + '&hl=ko&z=15&output=embed';
  const mapFrame = (q, cls) => `<div class="mapbox ${cls || ''}"><iframe src="${esc(embedUrl(q))}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="지도"></iframe></div>`;
  const dirUrl = p => isCN() ? amapDir(p) : 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(p.pid ? p.title : mapQuery(p)) + (p.pid ? '&destination_place_id=' + encodeURIComponent(p.pid) : '');
  /* 고른 장소(pid)면 구글 장소 번호로 정확하게, 아니면 이름 검색 지도 */
  const placeFrame = (p, cls) => p.pid && window.GMap && GMap.ok()
    ? `<div class="mapbox ${cls || ''}"><iframe src="${esc(GMap.embed(p.pid))}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="지도"></iframe></div>`
    : mapFrame(p.lat ? p.lat + ',' + p.lng : mapQuery(p), cls);
  function routeUrl(list) {
    if (isCN()) return ''; // 고덕지도는 여러 곳 경로 링크가 없음 : 장소마다 길찾기
    if (list.length && list.every(p => p.pid)) {
      const last = list[list.length - 1], mids = list.slice(0, -1).slice(0, 9);
      let u = 'https://www.google.com/maps/dir/?api=1&travelmode=transit&destination=' + encodeURIComponent(last.title) + '&destination_place_id=' + encodeURIComponent(last.pid);
      if (mids.length) u += '&origin=' + encodeURIComponent(mids[0].title) + '&origin_place_id=' + encodeURIComponent(mids[0].pid);
      if (mids.length > 1) u += '&waypoints=' + encodeURIComponent(mids.slice(1).map(x => x.title).join('|')) + '&waypoint_place_ids=' + encodeURIComponent(mids.slice(1).map(x => x.pid).join('|'));
      return u;
    }
    const qs = list.map(x => x.lat ? x.lat + ',' + x.lng : mapQuery(x));
    if (!qs.length) return '';
    const dest = qs[qs.length - 1], mids = qs.slice(0, -1).slice(0, 9);
    return 'https://www.google.com/maps/dir/?api=1&travelmode=transit&destination=' + encodeURIComponent(dest) + (mids.length ? '&origin=' + encodeURIComponent(mids[0]) + (mids.length > 1 ? '&waypoints=' + encodeURIComponent(mids.slice(1).join('|')) : '') : '');
  }

  /* ---------- 처음 데이터 ---------- */
  const FLIGHT_NOTE = '시각은 공개된 운항 일정 기준 (현지 시각). 예약 확인 메일과 한 번 더 맞춰 보기';
  const FLIGHT_TIMES = { RF362: ['14:15', '15:30'], RF361: ['16:30', '18:10'] };
  /* 예전에 시각 없이 만든 항공편에 시각 채우기 (한 번만) */
  function fillFlightTimes() {
    const arr = [];
    S.list('booking').forEach(b => {
      const t = b.kind === 'flight' && !b.dep && !b.arr && !b.timesFilled && FLIGHT_TIMES[b.code];
      if (t) arr.push(Object.assign({}, b, { dep: t[0], arr: t[1], timesFilled: true, memo: b.memo && !/시각 입력 필요/.test(b.memo) ? b.memo : FLIGHT_NOTE }));
    });
    if (arr.length) S.putMany(arr);
  }
  function seed() {
    if (S.server && S.tripId !== 'kumamoto') return; // 다른 여행은 서버에 미리 넣어 둠
    const T = Date.now();
    const base = [
      { id: 'trip', type: 'trip', title: '구마모토 가족여행', city: '구마모토', start: '2027-01-08', nights: 3, rate: 9.5 },
      { id: 'per-me', type: 'person', name: '나', face: 'man', order: 1 },
      { id: 'per-wife', type: 'person', name: '아내', face: 'woman', order: 2 },
      { id: 'per-fil', type: 'person', name: '장인어른', face: 'grandpa', order: 3 },
      { id: 'per-mil', type: 'person', name: '장모님', face: 'grandma', order: 4 },
      { id: 'bk-out', type: 'booking', kind: 'flight', airline: '에어로케이', code: 'RF362', fromCode: 'CJJ', fromName: '청주', toCode: 'KMJ', toName: '구마모토', date: '2027-01-08', dep: '14:15', arr: '15:30', memo: FLIGHT_NOTE, order: 1 },
      { id: 'bk-back', type: 'booking', kind: 'flight', airline: '에어로케이', code: 'RF361', fromCode: 'KMJ', fromName: '구마모토', toCode: 'CJJ', toName: '청주', date: '2027-01-11', dep: '16:30', arr: '18:10', memo: FLIGHT_NOTE, order: 2 },
      { id: 'bk-hotel', type: 'booking', kind: 'hotel', title: '숙소 (미정)', checkin: '2027-01-08', checkout: '2027-01-11', memo: '숙소 정해지면 이름, 주소 입력', order: 3 },
    ];
    const wish = [
      ['구마모토성', 'sight', '천수각 전망대, 니노마루 광장 산책'],
      ['사쿠라노바바 조사이엔', 'food', '구마모토성 아래 먹거리, 기념품 거리'],
      ['스이젠지 조주엔', 'sight', '일본식 정원 산책'],
      ['시모토리, 가미토리 아케이드', 'shop', '시내 중심 상점가, 비 와도 걷기 편함'],
      ['구마모토 라멘', 'food', '마늘 기름 올린 진한 돈코츠'],
      ['아소산 쿠사센리', 'nature', '시내에서 차로 1시간 반 정도. 화산 활동, 날씨 따라 화구 출입 통제'],
      ['구로카와 온천', 'onsen', '온천 마을. 입욕 패스로 여러 곳 이용'],
    ].map((w, i) => ({ id: 'wish-' + i, type: 'place', title: w[0], cat: w[1], memo: w[2] + ' (추천 예시, 지워도 됨)', day: 0, time: '', link: '', order: i + 1 }));
    const checks = ['여권 유효기간 확인 (6개월 이상 권장)', '비짓재팬 웹 4명 등록, QR 저장', '엔화 환전 또는 트래블 카드', '데이터 eSIM 또는 포켓 와이파이', '110V 변환 어댑터 (돼지코)', '상비약, 부모님 드시는 약', '보조배터리 (기내 반입만 가능)', '1월 겨울옷, 아소는 더 추움', '여행자 보험']
      .map((t, i) => ({ id: 'chk-' + i, type: 'check', text: t, done: false, order: i + 1 }));
    if (S.server && Object.keys(S.items).length) return; // 서버에 이미 데이터가 있으면 예시 넣지 않음
    S.seedMany(base.concat(wish, checks).map(x => Object.assign(x, { createdAt: T })));
  }

  /* ---------- 공통 조각 ---------- */
  function chips(name, opts, val, cls) {
    return `<div class="chips ${cls || ''}"><input type="hidden" name="${name}" value="${esc(val)}">${opts.map(o =>
      `<button type="button" class="chip ${String(o.val) === String(val) ? 'on' : ''}" data-pick="${name}" data-val="${esc(o.val)}">${o.icon ? `<i>${o.face ? I.face(o.icon, 'ic') : I.c(o.icon)}</i>` : ''}<span>${esc(o.label)}</span></button>`).join('')}</div>`;
  }
  function dayOpts(zeroLabel) {
    const o = zeroLabel ? [{ val: 0, label: zeroLabel }] : [];
    return o.concat(range(1, days()).map(d => ({ val: d, label: d + '일차 ' + short(dayDate(d)) })));
  }
  /* 식당 : 아침, 점심, 저녁, 야식 → 시간 */
  const MEALS = [{ val: '08:00', label: '아침' }, { val: '12:00', label: '점심' }, { val: '18:00', label: '저녁' }, { val: '21:00', label: '야식' }];
  const mealOf = t => { if (!t) return ''; const h = Number(t.slice(0, 2)); return h < 11 ? '08:00' : h < 15 ? '12:00' : h < 20 ? '18:00' : '21:00'; };
  const payerOpts = () => people().map(p => ({ val: p.id, label: p.name, icon: p.face, face: true }));
  function formVals(f) { const o = {}; new FormData(f).forEach((v, k) => { o[k] = typeof v === 'string' ? v.trim() : v; }); return o; }
  function editedBy(it) { return it && it.updatedAt ? `<p class="edited">마지막 수정 : ${esc(pname(it.by) || '누군가')}, ${ago(it.updatedAt)}</p>` : ''; }
  function toast(msg, btn, fn) {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    $$('.toast').forEach(x => x.remove()); // 이전 토스트가 겹쳐 버튼을 가리지 않게
    if (btn) { const b = document.createElement('button'); b.textContent = btn; b.onclick = e => { e.stopPropagation(); fn(); t.remove(); }; t.appendChild(b); }
    document.body.appendChild(t); requestAnimationFrame(() => t.classList.add('show'));
    // 되돌리기 있는 알림은 8초, 마우스를 올려 두면 사라지지 않음
    let timer; const hide = () => { timer = setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, btn ? 8000 : 1800); };
    t.onpointerenter = () => clearTimeout(timer); t.onpointerleave = () => { clearTimeout(timer); hide(); }; hide();
  }
  function empty(icon, title, sub, btn) {
    return `<div class="empty">${I.c(icon, 'ic big')}<b>${title}</b>${sub ? `<p>${sub}</p>` : ''}${btn || ''}</div>`;
  }

  /* ---------- 바텀 시트 ---------- */
  const stack = []; let skipPop = 0, pendingReload = false;
  function openSheet({ title, body, cls, mount }) {
    const w = document.createElement('div');
    w.className = 'sheet-wrap ' + (cls || '');
    w.innerHTML = `<div class="sheet-bg" data-close></div><div class="sheet" role="dialog" aria-label="${esc(title)}"><div class="sheet-head"><h3>${esc(title)}</h3><button type="button" class="icon-btn" data-close aria-label="닫기">${I.u('close')}</button></div><div class="sheet-body">${body}</div></div>`;
    $('#layer').appendChild(w);
    requestAnimationFrame(() => requestAnimationFrame(() => w.classList.add('open')));
    w.addEventListener('click', e => {
      if (e.target.closest('[data-close]')) { closeSheet(); return; }
      const c = e.target.closest('[data-pick]');
      if (c) {
        const box = c.closest('.chips');
        $$('.chip', box).forEach(x => x.classList.toggle('on', x === c));
        const inp = $('input[type=hidden]', box); inp.value = c.dataset.val;
        inp.dispatchEvent(new Event('change', { bubbles: true }));
      }
      const cl = e.target.closest('[data-clear]');
      if (cl) { const i = $(`[name="${cl.dataset.clear}"]`, w); if (i) i.value = ''; }
    });
    stack.push(w);
    history.pushState({ sheet: stack.length }, '');
    if (mount) mount(w);
    const first = $('input[autofocus]', w); if (first) setTimeout(() => first.focus(), 250);
    return w;
  }
  function closeSheet(fromPop) {
    const w = stack.pop(); if (!w) return;
    w.classList.remove('open'); setTimeout(() => w.remove(), 260);
    if (!fromPop) { skipPop++; history.back(); }
    if (!stack.length && pendingReload) { setTimeout(() => location.reload(), 300); return; }
    if (!stack.length && pendingRender) render();
  }
  function closeAll() { while (stack.length) closeSheet(); }
  window.addEventListener('popstate', () => { if (skipPop) { skipPop--; return; } if (stack.length) closeSheet(true); });

  /* ---------- 상단 ---------- */
  function syncPill() {
    const st = Sync.state, pend = S.pendingCount();
    const map = {
      local: ['gray', '이 기기에만 저장'], ok: ['green', '가족과 공유 중'], busy: ['blue', '저장 중'],
      idle: [pend ? 'blue' : 'green', pend ? '저장 대기' : '가족과 공유 중'], offline: ['orange', '오프라인, 연결되면 저장'], error: ['orange', '연결 다시 시도 중'],
    };
    const [c, t] = map[st] || map.idle;
    return `<button class="pill pill-${c}" data-act="sync"><i></i>${t}</button>`;
  }
  function topBar() {
    const t = trip();
    if (ui.tab !== 'plan') {
      const tab = TABS.find(x => x.id === ui.tab);
      return `<header class="bar"><h1>${tab.name}</h1><div class="bar-r"><span id="sync">${syncPill()}</span><button class="icon-btn" data-act="settings" aria-label="설정">${I.u('gear')}</button></div></header>`;
    }
    const d1 = dayDate(1), dn = dayDate(days());
    return `<header class="hero">
      <div class="hero-row">${S.trips.length > 1 ? `<button class="trip-back" data-act="trips">${I.u('left')}여행 목록</button>` : ''}<span id="sync">${syncPill()}</span><button class="icon-btn light" data-act="settings" aria-label="설정">${I.u('gear')}</button></div>
      <div class="hero-art">${I.c('mountain', 'ic a1')}${I.c('castle', 'ic a2')}${I.c('plane', 'ic a3')}</div>
      <span class="dday">${ddayText()}</span>
      <h1>${esc(t.title)}</h1>
      <p>${mdw(d1)} ~ ${mdw(dn)}, ${t.nights}박 ${days()}일</p>
      <div class="hero-people" data-act="tab" data-tab="people">${people().map(p => I.face(p.face)).join('')}<span>${people().length}명</span></div>
    </header>`;
  }
  function tabBar() {
    const tab = TABS.find(x => x.id === ui.tab);
    return `<button class="fab" data-act="fab" aria-label="${tab.fab}">${I.u('plus')}</button>
    <nav class="tabbar">${TABS.map(t => `<button class="${t.id === ui.tab ? 'on' : ''}" data-act="tab" data-tab="${t.id}">${I.u(t.icon)}<span>${t.name}</span></button>`).join('')}</nav>`;
  }

  /* ---------- 일정 ---------- */
  function viewPlan() {
    if (ui.day == null || ui.day > days()) ui.day = defaultDay();
    const places = S.list('place');
    const chipsHtml = [0].concat(range(1, days())).map(d => {
      if (d === 0) return `<button class="dchip wish ${ui.day === 0 ? 'on' : ''}" data-act="day" data-day="0"><b>가볼만한 곳</b><span>${places.filter(p => p.day === 0).length}곳</span></button>`;
      const dt = dayDate(d);
      return `<button class="dchip ${ui.day === d ? 'on' : ''}" data-act="day" data-day="${d}"><b>${d}일차</b><span>${short(dt)} ${WD[dt.getDay()]}</span></button>`;
    }).join('');
    return `<div class="dchips" id="dchips">${chipsHtml}</div>` + (ui.day === 0 ? viewWish(places) : viewDay(ui.day, places));
  }
  function placeCost(id) {
    const ex = S.list('expense').filter(e => e.placeId === id);
    if (!ex.length) return '';
    return ex.map(e => money(e.amount, e.currency)).join(', ');
  }
  function placeCard(p, i, opts) {
    const c = catOf(p.cat), cost = placeCost(p.id);
    const right = opts.reorder
      ? `<div class="ord"><button data-act="move" data-dir="-1" data-id="${p.id}" aria-label="위로">${I.u('up')}</button><button data-act="move" data-dir="1" data-id="${p.id}" aria-label="아래로">${I.u('down')}</button></div>`
      : opts.wish ? `<button class="mini-btn" data-act="assign" data-id="${p.id}">일정에 넣기</button>`
        : `<a class="map-btn" href="${esc(mapUrl(p))}" target="_blank" rel="noopener">${I.u('map')}<span>지도</span></a>`;
    return `<li class="tl ${opts.wish ? 'wish' : ''}" data-id="${p.id}" data-star="0">
      ${opts.wish ? '' : `<div class="tl-rail"><span class="tl-num">${i + 1}</span></div>`}
      <div class="tl-swipe"><button class="tl-del" data-act="delPlace" data-id="${p.id}">${I.u('trash')}<span>삭제</span></button>
      <div class="tl-card" data-act="showPlace" data-id="${p.id}">
        <div class="cat-ic" style="background:${c.bg}" ${p.pid ? `data-photo="${esc(p.pid)}"` : ''}>${I.c(c.icon)}</div>
        <div class="tl-body">
          <div class="tl-top">${p.time ? `<span class="tl-time">${esc(p.time)}</span>` : ''}<span class="tl-cat">${c.name}</span></div>
          <b class="tl-title">${esc(p.title)}</b>
          ${p.memo ? `<p class="tl-memo">${esc(p.memo)}</p>` : ''}
          ${cost ? `<span class="tl-cost">${esc(cost)}</span>` : ''}
        </div>
        ${right}
      </div></div></li>`;
  }
  function viewDay(d, places) {
    const dt = dayDate(d), ds = ymd(dt);
    const list = places.filter(p => p.day === d).sort(byOrder);
    const bks = S.list('booking');
    const todays = bks.filter(b => b.kind !== 'hotel' && b.date === ds).sort((a, b) => (a.dep || a.time || '').localeCompare(b.dep || b.time || ''));
    const stays = bks.filter(b => b.kind === 'hotel' && b.checkin && b.checkout && b.checkin <= ds && ds < b.checkout);
    const spent = S.list('expense').filter(e => e.day === d).reduce((s, e) => s + exKRW(e), 0);
    let h = `<section class="day-head"><div><h2>${d}일차</h2><span>${mdw(dt)}${spent ? `, 지출 ${won(spent)}` : ''}</span></div>
      </section>`;
    if (todays.length) h += `<div class="today-bk">${todays.map(b => miniBooking(b)).join('')}</div>`;
    if (list.length) {
      h += `<ol class="timeline" data-sortable>${list.map((p, i) => placeCard(p, i, {})).join('')}</ol>
        <p class="hint-line tl-hint">꾹 눌러 끌면 순서 변경, 왼쪽으로 밀면 삭제</p>`;
      if (list.length > 1) h += `<a class="btn-soft route" href="${esc(routeUrl(list))}" target="_blank" rel="noopener">${I.u('map')} ${d}일차 순서대로 길찾기 (구글 지도)</a>`;
    }
    else h += empty('calendar', '아직 일정 없음', '아래 + 버튼으로 장소 추가 또는 가볼만한 곳에서 골라 넣기', `<button class="btn-soft" data-act="day" data-day="0">가볼만한 곳 보기</button>`);
    h += `<button class="add-row" data-act="addPlace">${I.u('plus')}<span>${d}일차에 장소 추가</span></button>`;
    stays.forEach(b => { h += `<div class="stay" data-act="editBooking" data-id="${b.id}">${I.c('bed')}<div><small>오늘 밤 숙소</small><b>${esc(b.title || '숙소')}</b>${b.address ? `<p>${esc(b.address)}</p>` : ''}</div>${I.u('right')}</div>`; });
    return h;
  }
  function miniBooking(b) {
    if (b.kind === 'flight') return `<div class="mini-bk" data-act="editBooking" data-id="${b.id}">${I.c('plane')}<div><b>${esc(b.code)} ${esc(b.fromName)} → ${esc(b.toName)}</b><p>${b.dep ? esc(b.dep) + ' 출발' : '출발 시각 미입력'}${b.arr ? ', ' + esc(b.arr) + ' 도착' : ''}</p></div>${I.u('right')}</div>`;
    return `<div class="mini-bk" data-act="editBooking" data-id="${b.id}">${I.c('ticket')}<div><b>${esc(b.title || '예약')}</b><p>${esc(b.time || '')}${b.confirm ? ' 예약 번호 ' + esc(b.confirm) : ''}</p></div>${I.u('right')}</div>`;
  }
  /* 가볼만한 곳 : 분류별 목록 (관광지, 식당, 카페, 쇼핑, 기타) */
  const WISH_SECS = [
    { cat: 'sight', name: '관광지', icon: 'castle' },
    { cat: 'food', name: '식당', icon: 'ramen' },
    { cat: 'cafe', name: '카페', icon: 'coffee' },
    { cat: 'shop', name: '쇼핑', icon: 'bag' },
    { cat: 'etc', name: '기타', icon: 'pin' },
  ];
  function viewWish(places) {
    const list = places.filter(p => p.day === 0).sort(byOrder);
    let h = `<section class="day-head"><div><h2>가볼만한 곳</h2><span>분류별로 모아 두고 날짜 정해지면 일정에 넣기</span></div></section>`;
    WISH_SECS.forEach(sec => {
      const items = list.filter(p => catOf(p.cat).id === sec.cat);
      const always = sec.cat === 'sight' || sec.cat === 'food'; // 관광지, 식당은 비어 있어도 틀 보이기
      if (!items.length && !always) return;
      h += `<h3 class="sec wish-sec">${I.c(sec.icon, 'ic s')}${sec.name}<span>${items.length}곳</span></h3>`;
      h += items.length ? `<ol class="timeline wishlist" data-sortable>${items.map((p, i) => placeCard(p, i, { wish: true })).join('')}</ol>` : '';
      h += `<button class="add-row slim" data-act="addPlace" data-cat="${sec.cat}">${I.u('plus')}<span>${sec.name} 추가</span></button>`;
    });
    return h;
  }
  function orderFor(day, time, exceptId) {
    const list = S.list('place').filter(p => p.day === day && p.id !== exceptId).sort(byOrder);
    if (!list.length) return 1;
    if (time) {
      const idx = list.findIndex(p => p.time && p.time > time);
      if (idx === 0) return (list[0].order || 0) - 1;
      if (idx > 0) return ((list[idx - 1].order || 0) + (list[idx].order || 0)) / 2;
    }
    return (list[list.length - 1].order || 0) + 1;
  }
  function editPlace(id, preset) {
    const old = id ? S.get(id) : null;
    const p = old ? Object.assign({}, old) : Object.assign({ id: uid('p'), type: 'place', title: '', cat: 'sight', day: ui.day == null ? 1 : ui.day, time: '', memo: '', link: '' }, preset || {});
    p.cat = catOf(p.cat).id;
    const live = window.GMap && GMap.ok();
    let pick = p.pid ? { pid: p.pid, lat: p.lat, lng: p.lng, addr: p.addr, url: p.link, zhName: p.zhName, zhAddr: p.zhAddr } : null;
    const ex = old ? S.list('expense').find(e => e.placeId === id) : null;
    const body = `<form class="form">
      <div class="fld"><span>분류</span>${chips('cat', CATS.map(c => ({ val: c.id, label: c.name, icon: c.icon })), p.cat, 'cats')}</div>
      <div class="fld"><span>장소 이름</span><input name="title" value="${esc(p.title)}" placeholder="예 : 구마모토성, 스가노야" required autocomplete="off" ${old ? '' : 'autofocus'}>
        <div class="sugg" id="sugg"></div></div>
      <div class="fld"><span>지도</span>
        <div id="pmap">${live ? `<div class="mapbox tall live"></div>` : p.title || p.link ? placeFrame(p) : `<div class="mapbox empty-map">${I.c('pin')}<p>이름 입력하면 구글 지도에서 찾아서 표시</p></div>`}</div>
        <p class="picked" id="picked">${p.pid ? `${I.u('check')}<span><b>${esc(p.title)}</b>${esc(p.addr || '')}</span>` : ''}</p>
        ${live ? `<small class="hint">이름 입력 후 후보에서 고르기, 또는 지도에서 장소 아이콘 누르기</small>` : ''}
        <details class="more" ${live ? '' : 'open'}><summary>구글 지도 링크로 넣기</summary>
        <div class="map-tools"><a class="btn-ghost" id="gm-open" href="${esc(mapUrl(p))}" target="_blank" rel="noopener">${I.u('map')} 구글 지도에서 찾기</a><button type="button" class="btn-ghost" data-paste>${I.u('copy')} 링크 붙여넣기</button></div>
        <input name="link" value="${esc(p.link)}" placeholder="구글 지도 공유 링크나 주소" autocomplete="off">
        <small class="hint">구글 지도에서 장소 찾기 → 공유 → 링크 복사 → 여기 붙여넣기</small></details></div>
      <div class="fld"><span>날짜</span>${chips('day', dayOpts('가볼만한 곳'), p.day)}</div>
      <div class="fld meal-fld" ${p.cat === 'food' ? '' : 'hidden'}><span>식사</span>${chips('meal', MEALS, mealOf(p.time), 'meals')}</div>
      <div class="fld"><span>시간</span><div class="row"><input type="time" name="time" value="${esc(p.time)}"><button type="button" class="btn-ghost" data-clear="time">시간 지우기</button></div></div>
      <label class="fld"><span>메모</span><textarea name="memo" rows="3" placeholder="영업시간, 먹을 메뉴, 예약 여부">${esc(p.memo)}</textarea></label>
      <details class="fld more" ${ex ? 'open' : ''}><summary>비용 (선택)</summary>
        <div class="money-in"><input name="amount" inputmode="decimal" placeholder="0" value="${ex ? esc(ex.amount) : ''}" autocomplete="off">${chips('currency', [{ val: CUR(), label: curI().name }, { val: 'KRW', label: '원' }], ex ? ex.currency : CUR(), 'seg')}</div>
        <small class="hint">낸 사람</small>${chips('payer', payerOpts(), ex ? ex.payer : S.me, 'faces')}</details>
      ${editedBy(old)}
      <div class="form-foot">${old ? `<button type="button" class="btn-del" data-del>삭제</button>` : ''}<button class="btn-pri">${old ? '저장' : '추가'}</button></div>
    </form>`;
    openSheet({
      title: old ? '장소 수정' : '장소 추가', body, mount(w) {
        const f = $('form', w);
        let mt = null, lastQ = mapQuery(p);
        const refreshMap = () => {
          const v = formVals(f), q = mapQuery({ title: v.title, link: v.link });
          $('#gm-open', w).href = mapUrl({ title: v.title, link: v.link });
          if (!q || q === lastQ && $('#pmap iframe', w)) return;
          lastQ = q;
          if (!v.title && !v.link) return;
          $('#pmap', w).innerHTML = mapFrame(q);
        };
        /* 식당이면 식사 고르기 보이기, 고르면 시간 채우기 */
        w.addEventListener('click', e => {
          const c = e.target.closest('[data-pick]'); if (!c) return;
          if (c.dataset.pick === 'cat') $('.meal-fld', w).hidden = c.dataset.val !== 'food';
          if (c.dataset.pick === 'meal') f.time.value = c.dataset.val;
        });
        f.time.addEventListener('input', () => { const m = mealOf(f.time.value); $$('[data-pick="meal"]', w).forEach(b => b.classList.toggle('on', b.dataset.val === m)); });
        /* 구글 지도 키 있으면 : 지도 안에서 고르기 */
        let pm = null, st = null, sq = '';
        const setPick = pl => {
          // 중국 : 구글 이름이 영어로 오는 곳이 많아서, 한글로 쓴 이름은 그대로 두고 중국어 이름은 따로 저장
          const keepKo = isCN() && /[가-힣]/.test(f.title.value) && !/[가-힣]/.test(pl.name || '');
          pick = pl; if (!keepKo) f.title.value = pl.name || f.title.value; f.link.value = pl.url || '';
          $('#picked', w).innerHTML = `${I.u('check')}<span><b>${esc(pl.name)}${pl.zhName && pl.zhName !== pl.name ? ' ' + esc(pl.zhName) : ''}</b>${esc(pl.zhAddr || pl.addr)}</span>`;
          $('#sugg', w).innerHTML = ''; sq = f.title.value;
        };
        const fallback = () => { if (!$('#pmap iframe', w)) { lastQ = ''; refreshMap(); } };
        if (live) {
          GMap.picker($('#pmap .live', w), pick, setPick).then(x => { pm = x; }).catch(() => { $('#pmap', w).innerHTML = ''; fallback(); });
          window.onGmapFail = () => { if (w.isConnected) { $('#pmap', w).innerHTML = ''; fallback(); } };
        }
        const runSuggest = async () => {
          const q = f.title.value.trim();
          if (q === sq) return; sq = q;
          const box = $('#sugg', w);
          if (!q) { box.innerHTML = ''; return; }
          try {
            const list = await GMap.suggest(q);
            if (f.title.value.trim() !== q) return;
            box.innerHTML = list.length ? list.map(s => `<button type="button" data-pid="${esc(s.id)}">${I.u('map')}<span><b>${esc(s.main)}</b><small>${esc(s.sub)}</small></span></button>`).join('') : `<p class="sugg-none">후보 없음. 지도에서 직접 누르기</p>`;
          } catch (e) { box.innerHTML = ''; }
        };
        $('#sugg', w).addEventListener('click', async e => {
          const b = e.target.closest('[data-pid]'); if (!b) return;
          b.classList.add('on');
          try { const pl = await GMap.details(b.dataset.pid); setPick(pl); if (pm) pm.show({ lat: pl.lat, lng: pl.lng }, 16); }
          catch (err) { toast('장소 정보를 못 불러옴'); }
        });
        f.addEventListener('input', e => {
          if (live && pm) {
            if (e.target.name === 'title') { clearTimeout(st); st = setTimeout(runSuggest, 250); }
            if (e.target.name === 'link') $('#gm-open', w).href = mapUrl({ title: f.title.value, link: f.link.value });
            return;
          }
          if (e.target.name === 'title' || e.target.name === 'link') { clearTimeout(mt); mt = setTimeout(refreshMap, 700); }
        });
        $('[data-paste]', w).onclick = async () => {
          try { const t = (await navigator.clipboard.readText() || '').trim(); if (!t) { toast('복사한 내용 없음'); return; } f.link.value = t; refreshMap(); }
          catch (e) { toast('아래 칸을 길게 눌러 붙여넣기'); f.link.focus(); }
        };
        f.onsubmit = e => {
          e.preventDefault();
          const v = formVals(f); if (!v.title) return;
          const day = Number(v.day) || 0;
          const moved = !old || old.day !== day || old.time !== v.time;
          if (pick && v.link && pick.url && v.link !== pick.url) pick = null; // 링크를 직접 바꾸면 고른 장소 대신 링크
          Object.assign(p, { title: v.title, cat: v.cat, day, time: v.time, link: v.link, memo: v.memo },
            pick ? { pid: pick.pid, lat: pick.lat, lng: pick.lng, addr: pick.addr, zhName: pick.zhName || '', zhAddr: pick.zhAddr || '' } : { pid: '', lat: null, lng: null, addr: '', zhName: '', zhAddr: '' });
          if (moved) p.order = orderFor(day, v.time, p.id);
          const twins = sameAs(p);
          if (!day && twins.some(x => x.day > 0)) { const t = twins.find(x => x.day > 0); toast(`이미 ${t.day}일차 일정에 있음`); return; }
          const arr = [p];
          if (day) twins.filter(x => !x.day).forEach(x => arr.push(Object.assign({}, x, { deleted: true }))); // 일정에 넣으면 가볼만한 곳에서 빠짐
          const amt = num(v.amount);
          if (amt > 0) arr.push(Object.assign(ex ? Object.assign({}, ex) : { id: uid('e'), type: 'expense' }, { placeId: p.id, title: v.title, amount: amt, currency: v.currency, cat: P2E[v.cat] || 'etc', payer: v.payer, day }));
          else if (ex) arr.push(Object.assign({}, ex, { deleted: true }));
          S.putMany(arr);
          closeSheet(); toast(arr.length > 1 && day && arr.some(x => x.type === 'place' && x.deleted) ? '일정에 추가, 가볼만한 곳에서 뺌' : old ? '저장 완료' : '추가 완료');
        };
        const del = $('[data-del]', w);
        if (del) del.onclick = () => { closeSheet(); setTimeout(() => removePlace(old.id), 150); };
      },
    });
  }
  /* 같은 장소 찾기 (구글 장소 번호, 없으면 이름) */
  const normT = t => (t || '').replace(/[\s()（）]/g, '').toLowerCase();
  function sameAs(p) {
    return S.list('place').filter(x => x.id !== p.id && ((p.pid && x.pid === p.pid) || (normT(x.title) && normT(x.title) === normT(p.title))));
  }
  /* 장소 삭제 : 일정에 있는 관광, 식당 등은 "가볼만한 곳으로 옮기기" 또는 "완전 삭제" 고르기 */
  function removePlace(id) {
    const p = S.get(id); if (!p) return;
    const ex = S.list('expense').find(e => e.placeId === p.id);
    const undo = (msg, arr) => {
      S.putMany(arr);
      toast(msg, '되돌리기', () => S.putMany(arr.map(x => Object.assign({}, S.items[x.id] || x, x.id === p.id ? { deleted: false, day: p.day, time: p.time, order: p.order } : { deleted: false }))));
    };
    const hard = () => { const arr = [Object.assign({}, p, { deleted: true })]; if (ex) arr.push(Object.assign({}, ex, { deleted: true })); undo(`"${p.title}" 삭제`, arr); };
    if (!p.day || catOf(p.cat).id === 'etc') { hard(); return; }
    openSheet({
      title: `"${p.title}" 일정에서 빼기`,
      body: `<div class="pick-list">
        <button class="pick" data-how="wish"><b>가볼만한 곳으로 옮기기</b><span>정보, 메모 그대로</span>${I.u('right')}</button>
        <button class="pick danger" data-how="del"><b>완전 삭제</b><span>되돌리기 가능</span>${I.u('trash')}</button></div>`,
      mount(w) {
        w.addEventListener('click', e => {
          const b = e.target.closest('[data-how]'); if (!b) return;
          closeSheet();
          if (b.dataset.how === 'del') { hard(); return; }
          if (sameAs(p).some(x => !x.day)) { undo(`"${p.title}" 가볼만한 곳에 이미 있어 일정에서만 뺌`, [Object.assign({}, p, { deleted: true })]); return; }
          const last = S.list('place').filter(x => !x.day).reduce((m, x) => Math.max(m, x.order || 0), 0);
          undo(`"${p.title}" 가볼만한 곳으로 옮김`, [Object.assign({}, p, { day: 0, time: '', order: last + 1 })]);
        });
      },
    });
  }
  /* 택시 기사님께 보여주기 : 중국어 이름, 주소 크게 */
  const driverCard = (name, addr) => `<button type="button" class="driver" lang="zh-CN" data-act="driver" data-name="${esc(name || '')}" data-addr="${esc(addr || '')}"><small>기사님께 보여주기</small>${name ? `<b>${esc(name)}</b>` : ''}${addr ? `<span>${esc(addr)}</span>` : ''}</button>`;
  function showDriver(name, addr) {
    const o = document.createElement('div'); o.className = 'driver-full'; o.lang = 'zh-CN';
    o.innerHTML = `<p class="dz">请带我去这里</p>${name ? `<b>${esc(name)}</b>` : ''}${addr ? `<span>${esc(addr)}</span>` : ''}<p class="dk">여기로 가 주세요. 화면 누르면 닫힘</p>`;
    o.onclick = () => o.remove(); document.body.appendChild(o);
  }
  function showPlace(id) {
    const p = S.get(id); if (!p) return;
    const c = catOf(p.cat), cost = placeCost(p.id);
    const when = p.day ? `${p.day}일차 ${mdw(dayDate(p.day))}${p.time ? ' ' + p.time : ''}` : '가볼만한 곳';
    const body = `<div class="pd">
      ${p.pid && window.GMap && GMap.ok() ? `<div class="pd-photo" data-photo="${esc(p.pid)}" data-big="1"></div>` : ''}
      ${placeFrame(p, 'tall')}
      ${p.addr ? `<p class="pd-addr">${esc(p.addr)}</p>` : ''}
      <div class="pd-h"><div class="cat-ic" style="background:${c.bg}">${I.c(c.icon)}</div><div><small>${c.name}, ${esc(when)}</small><b>${esc(p.title)}</b></div></div>
      ${p.memo ? `<p class="pd-memo">${esc(p.memo)}</p>` : ''}
      ${isCN() && (p.zhName || p.zhAddr) ? driverCard(p.zhName, p.zhAddr) : ''}
      <div class="pd-btns"><a class="btn-soft" href="${esc(mapUrl(p))}" target="_blank" rel="noopener">${I.u('map')} ${MAPAPP()}</a><a class="btn-soft" href="${esc(dirUrl(p))}" target="_blank" rel="noopener">${I.u('right')} 길찾기</a></div>
      ${cost ? `<p class="pd-cost">비용 ${esc(cost)}</p>` : ''}
      ${editedBy(p)}
      <div class="form-foot">${p.day === 0 ? `<button type="button" class="btn-del soft" data-assign>일정에 넣기</button>` : ''}<button type="button" class="btn-pri" data-edit>${I.u('edit')} 수정</button></div></div>`;
    openSheet({
      title: p.title, body, cls: 'tallsheet', mount(w) {
        hydratePhotos(w);
        $('[data-edit]', w).onclick = () => { closeSheet(); setTimeout(() => editPlace(id), 150); };
        const a = $('[data-assign]', w); if (a) a.onclick = () => { closeSheet(); setTimeout(() => assignDay(id), 150); };
      },
    });
  }
  function assignDay(id) {
    const p = S.get(id); if (!p) return;
    const body = `<div class="pick-list">${range(1, days()).map(d => `<button class="pick" data-d="${d}"><b>${d}일차</b><span>${mdw(dayDate(d))}</span>${I.u('right')}</button>`).join('')}</div>`;
    openSheet({
      title: `"${p.title}" 언제 갈지`, body, mount(w) {
        let day = 0;
        const save = (d, time) => {
          const exs = S.list('expense').filter(x => x.placeId === id).map(x => Object.assign({}, x, { day: d }));
          S.putMany([Object.assign({}, p, { day: d, time, order: orderFor(d, time, id) })].concat(exs));
          closeSheet(); toast(d + '일차에 추가');
        };
        w.addEventListener('click', e => {
          const m = e.target.closest('[data-meal]');
          if (m) { save(day, m.dataset.meal); return; }
          const b = e.target.closest('[data-d]'); if (!b) return;
          day = Number(b.dataset.d);
          const tw = sameAs(p).find(x => x.day > 0);
          if (tw && !confirm(`이미 ${tw.day}일차 일정에 있음. 그래도 ${day}일차에 추가?`)) return;
          if (catOf(p.cat).id !== 'food') { save(day, p.time); return; }
          $('.pick-list', w).innerHTML = `<p class="pick-h">${day}일차 ${mdw(dayDate(day))}, 언제 먹을지</p>` +
            MEALS.map(x => `<button class="pick" data-meal="${x.val}"><b>${x.label}</b><span>${x.val}</span>${I.u('right')}</button>`).join('') +
            `<button class="pick" data-meal=""><b>시간 미정</b><span></span>${I.u('right')}</button>`;
        });
      },
    });
  }
  function movePlace(id, dir) {
    const p = S.get(id); if (!p) return;
    const list = S.list('place').filter(x => x.day === p.day).sort(byOrder);
    const i = list.findIndex(x => x.id === id), j = i + dir;
    if (j < 0 || j >= list.length) return;
    const a = list[i], b = list[j];
    const arr = list.map((x, k) => Object.assign({}, x, { order: k + 1 }));
    arr[i].order = j + 1; arr[j].order = i + 1;
    S.putMany(arr.filter((x, k) => x.order !== (list[k].order || 0)));
    void a; void b;
  }

  /* ---------- 예약 ---------- */
  function viewBook() {
    const bks = S.list('booking').sort((a, b) => (a.date || a.checkin || '').localeCompare(b.date || b.checkin || '') || byOrder(a, b));
    const fl = bks.filter(b => b.kind === 'flight'), ho = bks.filter(b => b.kind === 'hotel'), et = bks.filter(b => b.kind === 'etc');
    let h = '';
    h += `<h3 class="sec">${I.c('plane', 'ic s')}항공권</h3>` + (fl.length ? fl.map(passCard).join('') : `<p class="none">항공권 없음</p>`);
    h += `<h3 class="sec">${I.c('hotel', 'ic s')}숙소</h3>` + (ho.length ? ho.map(hotelCard).join('') : `<p class="none">숙소 없음</p>`);
    h += `<h3 class="sec">${I.c('ticket', 'ic s')}기타 예약</h3>` + (et.length ? et.map(etcCard).join('') : `<p class="none">렌터카, 투어, 식당 예약 등</p>`);
    h += `<button class="add-row" data-act="addBooking">${I.u('plus')}<span>예약 추가</span></button>`;
    return h;
  }
  function thumbs(it) {
    const fs = it.files || [];
    if (!fs.length) return '';
    return `<div class="thumbs">${fs.map((f, i) => `<button class="thumb" data-act="view" data-owner="${it.id}" data-i="${i}" data-img="${f.id}"><span>${esc(f.label || '')}</span></button>`).join('')}</div>`;
  }
  function passCard(b) {
    const d = b.date ? mdw(parseD(b.date)) : '날짜 미입력';
    return `<div class="pass" data-act="editBooking" data-id="${b.id}">
      <div class="pass-top"><span>${esc(b.airline || '')}</span><b>${esc(b.code || '')}</b><em>${d}</em></div>
      <div class="pass-route">
        <div class="ap"><big>${esc(b.fromCode || '')}</big><small>${esc(b.fromName || '')}</small><strong>${esc(b.dep || '--:--')}</strong></div>
        <div class="pass-mid"><i></i>${I.c('plane')}<i></i></div>
        <div class="ap r"><big>${esc(b.toCode || '')}</big><small>${esc(b.toName || '')}</small><strong>${esc(b.arr || '--:--')}</strong></div>
      </div>
      <div class="pass-bot"><span>예약 번호</span><b>${esc(b.confirm || '미입력')}</b></div>
      ${b.memo ? `<p class="card-memo">${esc(b.memo)}</p>` : ''}${thumbs(b)}</div>`;
  }
  function hotelCard(b) {
    const ci = b.checkin ? mdw(parseD(b.checkin)) : '미정', co = b.checkout ? mdw(parseD(b.checkout)) : '미정';
    const nights = b.checkin && b.checkout ? Math.round((parseD(b.checkout) - parseD(b.checkin)) / 864e5) : 0;
    return `<div class="card bk" data-act="editBooking" data-id="${b.id}">
      <div class="bk-head">${I.c('hotel')}<div><b>${esc(b.title || '숙소')}</b>${b.address ? `<p>${esc(b.address)}</p>` : ''}</div></div>
      <div class="bk-grid"><div><small>체크인</small><b>${ci}</b>${b.inTime ? `<em>${esc(b.inTime)}</em>` : ''}</div><div><small>체크아웃</small><b>${co}</b>${b.outTime ? `<em>${esc(b.outTime)}</em>` : ''}</div><div><small>숙박</small><b>${nights ? nights + '박' : '-'}</b></div></div>
      ${isCN() && (b.zhName || b.address) ? driverCard(b.zhName, b.address) : ''}
      ${b.confirm || b.phone ? `<div class="bk-line">${b.confirm ? `<span>예약 번호 <b>${esc(b.confirm)}</b></span>` : ''}${b.phone ? `<a href="tel:${esc(b.phone)}" target="_blank">${esc(b.phone)}</a>` : ''}</div>` : ''}
      ${b.address || (b.title && !/미정/.test(b.title)) ? mapFrame(b.lat ? b.lat + ',' + b.lng : mapQuery({ title: b.title, link: b.address }), 'card-map') + `<a class="map-line" href="${esc(mapUrl({ title: b.title, link: b.address, lat: b.lat, lng: b.lng, zhName: b.zhName, address: b.address }))}" target="_blank" rel="noopener">${I.u('map')}${MAPAPP()}에서 보기</a>` : ''}
      ${b.memo ? `<p class="card-memo">${esc(b.memo)}</p>` : ''}${thumbs(b)}</div>`;
  }
  function etcCard(b) {
    return `<div class="card bk" data-act="editBooking" data-id="${b.id}">
      <div class="bk-head">${I.c('ticket')}<div><b>${esc(b.title || '예약')}</b><p>${b.date ? mdw(parseD(b.date)) : '날짜 미정'}${b.time ? ' ' + esc(b.time) : ''}</p></div></div>
      ${b.confirm ? `<div class="bk-line"><span>예약 번호 <b>${esc(b.confirm)}</b></span></div>` : ''}
      ${b.memo ? `<p class="card-memo">${esc(b.memo)}</p>` : ''}${thumbs(b)}</div>`;
  }
  function chooseBooking() {
    const body = `<div class="pick-list">
      <button class="pick" data-k="flight">${I.c('plane')}<b>항공권</b>${I.u('right')}</button>
      <button class="pick" data-k="hotel">${I.c('hotel')}<b>숙소</b>${I.u('right')}</button>
      <button class="pick" data-k="etc">${I.c('ticket')}<b>기타 (렌터카, 투어, 식당)</b>${I.u('right')}</button></div>`;
    openSheet({ title: '어떤 예약?', body, mount(w) { w.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) { closeSheet(); setTimeout(() => editBooking(null, b.dataset.k), 120); } }); } });
  }
  function editBooking(id, kind) {
    const old = id ? S.get(id) : null;
    const b = old ? Object.assign({}, old) : { id: uid('b'), type: 'booking', kind, files: [] };
    const k = b.kind;
    const F = (name, label, ph, type) => `<label class="fld"><span>${label}</span><input name="${name}" type="${type || 'text'}" value="${esc(b[name] || '')}" placeholder="${esc(ph || '')}" autocomplete="off"></label>`;
    let fields = '';
    if (k === 'flight') {
      fields = `<div class="two">${F('airline', '항공사', '에어로케이')}${F('code', '편명', 'RF362')}</div>
        <div class="two">${F('fromCode', '출발 공항 코드', 'CJJ')}${F('fromName', '출발 공항', '청주')}</div>
        <div class="two">${F('toCode', '도착 공항 코드', 'KMJ')}${F('toName', '도착 공항', '구마모토')}</div>
        ${F('date', '날짜', '', 'date')}
        <div class="two">${F('dep', '출발 시각', '', 'time')}${F('arr', '도착 시각', '', 'time')}</div>
        ${F('confirm', '예약 번호', '')}`;
    } else if (k === 'hotel') {
      fields = `${F('title', '숙소 이름', '호텔 이름')}${F('address', '주소', '지도 검색에 사용')}
        <div class="two">${F('checkin', '체크인', '', 'date')}${F('checkout', '체크아웃', '', 'date')}</div>
        <div class="two">${F('inTime', '체크인 시각', '15:00')}${F('outTime', '체크아웃 시각', '11:00')}</div>
        <div class="two">${F('confirm', '예약 번호', '')}${F('phone', '전화', '', 'tel')}</div>`;
    } else {
      fields = `${F('title', '이름', '렌터카, 투어, 식당')}<div class="two">${F('date', '날짜', '', 'date')}${F('time', '시각', '', 'time')}</div>${F('confirm', '예약 번호', '')}`;
    }
    const body = `<form class="form">${fields}
      <label class="fld"><span>메모</span><textarea name="memo" rows="3" placeholder="수하물, 좌석, 주차 등">${esc(b.memo || '')}</textarea></label>
      <div class="fld"><span>첨부 사진 (e티켓, 예약 화면)</span><div class="att" id="att"></div><button type="button" class="btn-soft" data-addfile>${I.u('image')} 사진 추가</button></div>
      ${editedBy(old)}
      <div class="form-foot">${old ? `<button type="button" class="btn-del" data-del>삭제</button>` : ''}<button class="btn-pri">${old ? '저장' : '추가'}</button></div></form>`;
    const titles = { flight: '항공권', hotel: '숙소', etc: '예약' };
    openSheet({
      title: titles[k] + (old ? ' 수정' : ' 추가'), body, mount(w) {
        const f = $('form', w);
        const files = (b.files || []).slice();
        const drawAtt = () => { $('#att', w).innerHTML = files.map((x, i) => `<div class="att-i" data-img="${x.id}"><button type="button" data-rm="${i}" aria-label="빼기">${I.u('close')}</button></div>`).join(''); hydrate(w); };
        drawAtt();
        w.addEventListener('click', async e => {
          const rm = e.target.closest('[data-rm]'); if (rm) { files.splice(Number(rm.dataset.rm), 1); drawAtt(); return; }
          if (e.target.closest('[data-addfile]')) { const id2 = await pickImage(); if (id2) { files.push({ id: id2, label: '첨부' }); drawAtt(); } }
        });
        f.onsubmit = e => {
          e.preventDefault();
          Object.assign(b, formVals(f), { files });
          if (b.fromCode) b.fromCode = b.fromCode.toUpperCase();
          if (b.toCode) b.toCode = b.toCode.toUpperCase();
          if (b.code) b.code = b.code.toUpperCase();
          S.put(b); closeSheet(); toast('저장 완료');
        };
        const del = $('[data-del]', w);
        if (del) del.onclick = () => { if (confirm('이 예약 삭제?')) { S.remove(b.id); closeSheet(); toast('삭제 완료'); } };
      },
    });
  }

  /* ---------- 비용 ---------- */
  function viewMoney() {
    const ex = S.list('expense'), t = trip(), ppl = people();
    const total = ex.reduce((s, e) => s + exKRW(e), 0);
    const jpy = ex.filter(e => e.currency === CUR()).reduce((s, e) => s + num(e.amount), 0);
    const byCat = ECATS.map(c => ({ c, v: ex.filter(e => (e.cat || 'etc') === c.id).reduce((s, e) => s + exKRW(e), 0) })).filter(x => x.v > 0);
    const share = ppl.length ? total / ppl.length : 0;
    let h = `<section class="card sum">
      <small>총 지출</small><h2>${won(total)}</h2>
      <p>${jpy ? curI().kname + ' ' + yen(jpy) + ' 포함, ' : ''}1인당 ${won(share)}</p>
      ${total ? `<div class="sbar">${byCat.map(x => `<i style="width:${(x.v / total * 100).toFixed(2)}%;background:${x.c.color}"></i>`).join('')}</div>
      <ul class="legend">${byCat.map(x => `<li><i style="background:${x.c.color}"></i>${x.c.name}<b>${won(x.v)}</b></li>`).join('')}</ul>` : ''}
      <button class="rate" data-act="rate">오늘 환율 ${curI().unit}${curI().name} = ${per100(rateOn(todayStr()))} ${S.get('rate-' + todayStr()) ? (S.get('rate-' + todayStr()).src === 'manual' ? '(직접 입력)' : '(자동)') : '(불러오는 중)'} ${I.u('edit')}</button>
      ${rates().length > 1 ? `<div class="rate-days">${rates().slice(-6).reverse().map(x => `<span>${short(parseD(x.date))} <b>${per100(x.rate)}</b></span>`).join('')}</div>` : ''}
      <p class="hint rate-note">지출은 쓴 날의 환율로 원화 계산. 환율은 하루 한 번 자동으로 불러오고 그날은 고정</p>
    </section>`;
    if (total) {
      h += `<section class="card"><h3 class="card-t">낸 사람별</h3>${ppl.map(p => {
        const paid = ex.filter(e => e.payer === p.id).reduce((s, e) => s + exKRW(e), 0);
        const diff = paid - share;
        return `<div class="who-row">${I.face(p.face)}<b>${esc(p.name)}</b><span>${won(paid)}</span><em class="${diff >= 0 ? 'plus' : 'minus'}">${Math.abs(diff) < 1 ? '정산 끝' : (diff > 0 ? '받을 돈 ' : '낼 돈 ') + won(Math.abs(diff))}</em></div>`;
      }).join('')}</section>`;
    }
    const groups = [0].concat(range(1, days()));
    let list = '';
    groups.forEach(d => {
      const items = ex.filter(e => (e.day || 0) === d).sort((a, b) => (a.createdAt || a.updatedAt) - (b.createdAt || b.updatedAt));
      if (!items.length) return;
      const sum = items.reduce((s, e) => s + exKRW(e), 0);
      list += `<div class="ex-day"><b>${d ? d + '일차 ' + mdw(dayDate(d)) : '여행 전'}</b><span>${won(sum)}</span></div>`;
      list += items.map(e => { const c = ecatOf(e.cat); return `<div class="ex" data-act="editExpense" data-id="${e.id}"><div class="cat-ic" style="background:${c.color}22">${I.c(c.icon)}</div><div class="ex-b"><b>${esc(e.title || c.name)}</b><small>${esc(pname(e.payer) || '')}${e.placeId ? ', 일정 연결' : ''}${e.memo ? ', ' + esc(e.memo) : ''}</small></div><div class="ex-a"><b>${money(num(e.amount), e.currency)}</b>${e.currency && e.currency !== 'KRW' ? `<small>${won(exKRW(e))}</small>` : ''}</div></div>`; }).join('');
    });
    h += `<h3 class="sec">${I.c('coin', 'ic s')}지출 내역</h3>` + (list ? `<div class="card list">${list}</div>` : empty('coin', '지출 기록 없음', '+ 버튼으로 추가. 일정에 넣은 비용도 여기 모임'));
    return h;
  }
  function editExpense(id) {
    const old = id ? S.get(id) : null;
    const e0 = old ? Object.assign({}, old) : { id: uid('e'), type: 'expense', title: '', amount: '', currency: CUR(), cat: 'food', payer: S.me, day: todayDayNo() >= 1 && todayDayNo() <= days() ? todayDayNo() : 0, memo: '', createdAt: Date.now() };
    const place = e0.placeId ? S.get(e0.placeId) : null;
    const body = `<form class="form">
      ${place ? `<p class="linked">${I.u('map')} 일정 "${esc(place.title)}"의 비용</p>` : ''}
      <div class="fld"><span>분류</span>${chips('cat', ECATS.map(c => ({ val: c.id, label: c.name, icon: c.icon })), e0.cat, 'cats')}</div>
      <div class="fld"><span>금액</span><div class="money-in big"><input name="amount" inputmode="decimal" placeholder="0" value="${esc(e0.amount)}" required autocomplete="off" ${old ? '' : 'autofocus'}>${chips('currency', [{ val: CUR(), label: curI().name }, { val: 'KRW', label: '원' }], e0.currency, 'seg')}</div><small class="hint" id="conv"></small></div>
      <label class="fld"><span>내용</span><input name="title" value="${esc(e0.title)}" placeholder="예 : 점심 라멘" autocomplete="off"></label>
      <div class="fld"><span>날짜</span>${chips('day', dayOpts('여행 전'), e0.day || 0)}</div>
      <div class="fld"><span>낸 사람</span>${chips('payer', payerOpts(), e0.payer, 'faces')}</div>
      <label class="fld"><span>메모</span><input name="memo" value="${esc(e0.memo || '')}" placeholder="카드, 현금 등" autocomplete="off"></label>
      ${editedBy(old)}
      <div class="form-foot">${old ? `<button type="button" class="btn-del" data-del>삭제</button>` : ''}<button class="btn-pri">${old ? '저장' : '추가'}</button></div></form>`;
    openSheet({
      title: old ? '지출 수정' : '지출 추가', body, mount(w) {
        const f = $('form', w);
        const conv = () => { const v = formVals(f); const a = num(v.amount); $('#conv', w).textContent = a && v.currency !== 'KRW' ? '약 ' + won(toKRW(a, v.currency, expDate({ day: Number(v.day) || 0, createdAt: e0.createdAt }))) : ''; };
        f.addEventListener('input', conv); f.addEventListener('change', conv); conv();
        f.onsubmit = ev => {
          ev.preventDefault();
          const v = formVals(f); const a = num(v.amount); if (!a) return;
          Object.assign(e0, { amount: a, currency: v.currency, title: v.title, cat: v.cat, day: Number(v.day) || 0, payer: v.payer, memo: v.memo });
          S.put(e0); closeSheet(); toast('저장 완료');
        };
        const del = $('[data-del]', w);
        if (del) del.onclick = () => { if (confirm('이 지출 삭제?')) { S.remove(e0.id); closeSheet(); toast('삭제 완료'); } };
      },
    });
  }
  function editRate() {
    const ds = todayStr();
    const body = `<form class="form"><div class="fld"><span>오늘(${mdw(new Date())}) ${curI().unit}${curI().name}에 몇 원</span><div class="money-in big"><input name="r" inputmode="decimal" value="${Math.round(rateOn(ds) * curI().unit)}" autofocus autocomplete="off"><em class="unit">원</em></div><small class="hint">자동으로 불러온 환율 대신 환전한 환율이나 카드 환율을 쓰고 싶을 때만 고치기. 오늘 쓴 지출에 적용</small></div><div class="form-foot"><button class="btn-pri">저장</button></div></form>`;
    openSheet({ title: '오늘 환율', body, mount(w) { $('form', w).onsubmit = e => { e.preventDefault(); const r = num(formVals(e.target).r); if (r > 0) { S.put({ id: 'rate-' + ds, type: 'rate', date: ds, rate: r / curI().unit, src: 'manual' }); } closeSheet(); }; } });
  }

  /* ---------- 여행자 ---------- */
  function viewPeople() {
    const ppl = people();
    let h = `<div class="notice">${I.c('qr', 'ic s')}<p><b>입국 심사 때 QR 바로 보여주기</b><br>한 번 열어 본 휴대폰은 인터넷 없어도 열림. 화면 밝기 최대로</p></div>`;
    h += ppl.map(p => {
      const fs = p.files || [];
      return `<section class="card person">
        <div class="person-h" data-act="editPerson" data-id="${p.id}">${I.face(p.face, 'face lg')}<div><b>${esc(p.name)}${p.id === S.me && p.name !== '나' ? ' <em>나</em>' : ''}</b>${p.memo ? `<p>${esc(p.memo)}</p>` : `<p class="muted">메모 없음</p>`}</div>${I.u('edit')}</div>
        <div class="docs">${fs.map((f, i) => `<button class="doc" data-act="view" data-owner="${p.id}" data-i="${i}"><span class="doc-img" data-img="${f.id}"></span><b>${esc(f.label)}</b></button>`).join('')}
          <button class="doc add" data-act="addDoc" data-id="${p.id}"><span class="doc-img">${I.c(fs.length ? 'passport' : 'qr')}</span><b>QR, 여권 추가</b></button></div>
      </section>`;
    }).join('');
    return h;
  }
  function editPerson(id) {
    const old = id ? S.get(id) : null;
    const p = old ? Object.assign({}, old) : { id: uid('per'), type: 'person', name: '', face: 'man', memo: '', files: [], order: people().length + 1 };
    const body = `<form class="form">
      <label class="fld"><span>이름</span><input name="name" value="${esc(p.name)}" placeholder="이름 또는 호칭" required autocomplete="off" ${old ? '' : 'autofocus'}></label>
      <div class="fld"><span>얼굴</span>${chips('face', I.faces.map(f => ({ val: f, label: '', icon: f, face: true })), p.face, 'facepick')}</div>
      <label class="fld"><span>메모</span><textarea name="memo" rows="2" placeholder="여권 만료일, 영문 이름, 연락처 등">${esc(p.memo || '')}</textarea></label>
      ${editedBy(old)}
      <div class="form-foot">${old && p.id !== S.me ? `<button type="button" class="btn-del" data-del>삭제</button>` : ''}<button class="btn-pri">${old ? '저장' : '추가'}</button></div></form>`;
    openSheet({
      title: old ? '여행자 수정' : '여행자 추가', body, mount(w) {
        const f = $('form', w);
        f.onsubmit = e => { e.preventDefault(); const v = formVals(f); if (!v.name) return; Object.assign(p, { name: v.name, face: v.face, memo: v.memo }); S.put(p); closeSheet(); toast('저장 완료'); };
        const del = $('[data-del]', w);
        if (del) del.onclick = () => { if (confirm(`"${p.name}" 삭제? QR 사진도 같이 지워짐`)) { S.remove(p.id); closeSheet(); } };
      },
    });
  }
  function addDoc(id) {
    const p = S.get(id); if (!p) return;
    const body = `<div class="form"><div class="fld"><span>어떤 사진</span>${chips('label', FILE_LABELS.map(l => ({ val: l, label: l })), FILE_LABELS[0])}</div>
      <p class="hint">비짓재팬 웹 QR 화면 캡처, 여권 사진면 촬영 사진 선택</p>
      <div class="form-foot"><button type="button" class="btn-pri" data-go>${I.u('image')} 사진 고르기</button></div></div>`;
    openSheet({
      title: p.name + ' 사진 추가', body, mount(w) {
        $('[data-go]', w).onclick = async () => {
          const label = $('input[name=label]', w).value;
          const fid = await pickImage(); if (!fid) return;
          const cur = S.get(id);
          S.put(Object.assign({}, cur, { files: (cur.files || []).concat([{ id: fid, label }]) }));
          closeSheet(); toast('저장 완료');
        };
      },
    });
  }
  function pickImage() {
    return new Promise(res => {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
      inp.onchange = async () => {
        const file = inp.files && inp.files[0]; if (!file) return res(null);
        toast('사진 저장 중');
        try { const data = await compress(file, 1800, 0.86); res(await Files.add(data)); }
        catch (e) { alert('사진을 열 수 없음'); res(null); }
      };
      inp.click();
    });
  }
  function compress(file, max, q) {
    return new Promise((res, rej) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', q));
      };
      img.onerror = rej; img.src = url;
    });
  }
  function openViewer(ownerId, idx) {
    const own = S.get(ownerId); if (!own || !(own.files || []).length) return;
    let i = idx;
    const body = `<div class="vw"><div class="vw-img"><img alt=""><span class="vw-load">불러오는 중</span></div>
      <div class="vw-nav"><button data-v="-1" aria-label="이전">${I.u('left')}</button><span class="vw-cnt"></span><button data-v="1" aria-label="다음">${I.u('right')}</button></div>
      <button class="btn-ghost danger" data-vdel>${I.u('trash')} 이 사진 빼기</button></div>`;
    const w = openSheet({
      title: own.name || own.title || own.code || '사진', body, cls: 'viewer', mount(w2) {
        w2.addEventListener('click', e => {
          const b = e.target.closest('[data-v]');
          const fs = (S.get(ownerId) || {}).files || [];
          if (b && fs.length) { i = (i + Number(b.dataset.v) + fs.length) % fs.length; show(); }
          if (e.target.closest('[data-vdel]')) {
            if (!confirm('이 사진 빼기?')) return;
            const cur = S.get(ownerId); const nf = (cur.files || []).slice(); nf.splice(i, 1);
            S.put(Object.assign({}, cur, { files: nf })); closeSheet();
          }
        });
      },
    });
    async function show() {
      const fs = (S.get(ownerId) || {}).files || []; const f = fs[i]; if (!f) return;
      $('.sheet-head h3', w).textContent = (own.name || own.title || own.code || '') + ' ' + (f.label || '');
      $('.vw-cnt', w).textContent = fs.length > 1 ? `${i + 1} / ${fs.length}` : '';
      $('.vw-nav', w).style.visibility = fs.length > 1 ? 'visible' : 'hidden';
      const img = $('img', w), ld = $('.vw-load', w);
      img.removeAttribute('src'); ld.textContent = '불러오는 중'; ld.style.display = '';
      const d = await Files.load(f.id);
      if (d) { img.src = d; ld.style.display = 'none'; } else ld.textContent = '사진을 못 불러옴. 인터넷 연결 후 다시';
    }
    show();
  }

  /* ---------- 준비 ---------- */
  function viewCheck() {
    /* 안 한 것 : 별표 먼저, 순서대로. 한 것 : 맨 아래에 쌓임 (방금 체크한 게 위) */
    const cs = S.list('check').sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) ||
      (a.done ? (b.doneAt || 0) - (a.doneAt || 0) : (b.star ? 1 : 0) - (a.star ? 1 : 0) || byOrder(a, b))), done = cs.filter(c => c.done).length;
    let h = `<section class="card">
      <div class="prog-h"><h3 class="card-t">준비물</h3><span>${cs.length}개 중 ${done}개 완료</span></div>
      <div class="prog"><i style="width:${cs.length ? done / cs.length * 100 : 0}%"></i></div>
      <form class="add-check" data-form="check"><input name="t" placeholder="준비물 추가" autocomplete="off"><button aria-label="추가">${I.u('plus')}</button></form>
      <ul class="checks" data-sortable>${cs.map(c => `<li class="${c.done ? 'done' : ''}${c.star ? ' starred' : ''}" data-id="${c.id}" data-star="${c.done ? 'd' : c.star ? 1 : 0}" ${c.done ? 'data-nodrag="1"' : ''}><button class="tl-del" data-act="delCheck" data-id="${c.id}">${I.u('trash')}<span>삭제</span></button><div class="ck-row"><button class="ck" data-act="toggle" data-id="${c.id}" aria-label="완료 표시">${I.u('check')}</button><span data-act="editCheck" data-id="${c.id}">${esc(c.text)}${c.done && c.by ? `<small>${esc(pname(c.by))}</small>` : ''}</span><button class="star" data-act="star" data-id="${c.id}" aria-label="별표">${I.u('star')}</button></div></li>`).join('')}</ul>
      <p class="hint-line">별표는 맨 위, 체크하면 맨 아래. 꾹 눌러 끌면 순서 변경, 왼쪽으로 밀면 삭제</p>
    </section>`;
    const notes = S.list('note').sort((a, b) => b.updatedAt - a.updatedAt);
    h += `<h3 class="sec">${I.c('note', 'ic s')}공유 메모</h3>`;
    h += notes.length ? notes.map(n => `<div class="card note" data-act="editNote" data-id="${n.id}"><b>${esc(n.title || '제목 없음')}</b><p>${esc(n.body || '')}</p><small>${esc(pname(n.by))}, ${ago(n.updatedAt)}</small></div>`).join('')
      : empty('note', '메모 없음', '맛집 리스트, 쇼핑 목록, 주의할 점 등 함께 보는 메모');
    h += `<button class="add-row" data-act="addNote">${I.u('plus')}<span>메모 추가</span></button>`;
    return h;
  }
  function editCheck(id) {
    const c = S.get(id); if (!c) return;
    const body = `<form class="form"><label class="fld"><span>준비물</span><input name="t" value="${esc(c.text)}" autocomplete="off"></label>
      <div class="form-foot"><button type="button" class="btn-del" data-del>삭제</button><button class="btn-pri">저장</button></div></form>`;
    openSheet({
      title: '준비물 수정', body, mount(w) {
        $('form', w).onsubmit = e => { e.preventDefault(); const t = formVals(e.target).t; if (t) S.put(Object.assign({}, c, { text: t })); closeSheet(); };
        $('[data-del]', w).onclick = () => { S.remove(id); closeSheet(); };
      },
    });
  }
  function editNote(id) {
    const old = id ? S.get(id) : null;
    const n = old ? Object.assign({}, old) : { id: uid('n'), type: 'note', title: '', body: '' };
    const body = `<form class="form"><label class="fld"><span>제목</span><input name="title" value="${esc(n.title)}" placeholder="예 : 사 올 것" autocomplete="off" ${old ? '' : 'autofocus'}></label>
      <label class="fld"><span>내용</span><textarea name="body" rows="9" placeholder="자유롭게">${esc(n.body)}</textarea></label>${editedBy(old)}
      <div class="form-foot">${old ? `<button type="button" class="btn-del" data-del>삭제</button>` : ''}<button class="btn-pri">저장</button></div></form>`;
    openSheet({
      title: old ? '메모' : '메모 추가', body, mount(w) {
        $('form', w).onsubmit = e => { e.preventDefault(); const v = formVals(e.target); if (!v.title && !v.body) { closeSheet(); return; } Object.assign(n, v); S.put(n); closeSheet(); toast('저장 완료'); };
        const del = $('[data-del]', w);
        if (del) del.onclick = () => { if (confirm('이 메모 삭제?')) { S.remove(n.id); closeSheet(); } };
      },
    });
  }

  /* ---------- 설정 ---------- */
  function settings() {
    const t = trip(), big = LS.get('kmj.big', false);
    const body = `<form class="form">
      <label class="fld"><span>여행 이름</span><input name="title" value="${esc(t.title)}" autocomplete="off"></label>
      <div class="two"><label class="fld"><span>출발일</span><input type="date" name="start" value="${esc(t.start)}"></label>
      <label class="fld"><span>기간</span><select name="nights">${range(0, 14).map(n => `<option value="${n}" ${n === Number(t.nights) ? 'selected' : ''}>${n}박 ${n + 1}일</option>`).join('')}</select></label></div>
      <label class="fld"><span>도시 (지도 검색에 사용)</span><input name="city" value="${esc(t.city || '')}" autocomplete="off"></label>
      <div class="fld"><span>나는 누구</span>${chips('me', payerOpts(), S.me, 'faces')}</div>
      <div class="fld"><span>글씨 크기</span>${chips('big', [{ val: '0', label: '보통' }, { val: '1', label: '크게' }], big ? '1' : '0', 'seg')}</div>
      <div class="form-foot"><button class="btn-pri">저장</button></div>
      <div class="set-info">
        <p><b>저장 방식</b> ${S.server ? '가족 공유 서버 (구글 시트)' : '이 기기에만 저장 (테스트 모드)'}</p>
        ${S.server ? `<p><b>마지막 동기화</b> ${Sync.lastOk ? ago(Sync.lastOk) : '아직'}${S.pendingCount() ? `, 보낼 것 ${S.pendingCount()}개` : ''}</p>` : ''}
        ${S.server ? `<p><b>일반 링크 비밀번호</b> <span data-epw-state>확인 중</span> <small class="muted">(이 여행만)</small></p>` : ''}
        ${S.server ? `<div class="set-btns"><button type="button" class="btn-soft" data-act="trips">${I.u('left')} 여행 목록</button><button type="button" class="btn-soft" data-act="addTrip">${I.u('plus')} 다른 여행 추가</button></div>` : ''}
        <div class="set-btns">${S.server ? `<button type="button" class="btn-soft" data-epw>${I.u('edit')} 비밀번호 정하기</button>` : ''}<button type="button" class="btn-soft" data-share>${I.u('share')} 가족 링크 공유</button><button type="button" class="btn-soft" data-backup>${I.u('download')} 백업 받기</button></div>
        <p class="muted">홈 화면에 추가하면 앱처럼 사용. 아이폰 : 사파리 공유 버튼 → 홈 화면에 추가. 갤럭시 : 크롬 메뉴 → 홈 화면에 추가. 홈 화면 앱은 처음 열 때 비밀번호 한 번 입력</p>
      </div></form>`;
    openSheet({
      title: '설정', body, mount(w) {
        $('form', w).onsubmit = e => {
          e.preventDefault(); const v = formVals(e.target);
          S.put(Object.assign({}, t, { title: v.title || t.title, start: v.start || t.start, nights: Number(v.nights), city: v.city }));
          if (v.me) S.setMe(v.me);
          LS.set('kmj.big', v.big === '1');
          ui.day = null; closeSheet(); render(); toast('저장 완료');
        };
        let epwSet = false;
        const st = $('[data-epw-state]', w);
        if (st) Sync.call('ping', {}).then(r => { epwSet = !!(r && r.entryPw); st.textContent = epwSet ? '켜짐' : '꺼짐 (가족 링크로만 열림)'; }).catch(() => { st.textContent = '확인 못함'; });
        const eb = $('[data-epw]', w); if (eb) eb.onclick = () => { closeSheet(); setTimeout(() => editEntryPw(epwSet), 150); };
        $('[data-share]', w).onclick = () => { closeSheet(); setTimeout(shareLink, 150); };
        $('[data-backup]', w).onclick = () => {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([S.exportJSON()], { type: 'application/json' }));
          a.download = 'trip-backup-' + ymd(new Date()) + '.json'; a.click();
        };
      },
    });
  }

  /* ---------- 여행 목록 (여행 2개 이상, 앱 처음 켤 때) ---------- */
  function renderTrips() {
    const dd = t => {
      if (!t.start) return '';
      const st = parseD(t.start), now = new Date(); now.setHours(0, 0, 0, 0);
      const n = Math.round((now - st) / 864e5) + 1, len = (Number(t.nights) || 0) + 1;
      return n < 1 ? 'D-' + (1 - n) : n <= len ? '여행 ' + n + '일차' : '다녀온 여행';
    };
    const range2 = t => { if (!t.start) return '처음 열면 날짜 표시'; const a = parseD(t.start), b = parseD(t.start); b.setDate(b.getDate() + (Number(t.nights) || 0)); return mdw(a) + ' ~ ' + mdw(b) + (t.nights != null ? ', ' + t.nights + '박 ' + (Number(t.nights) + 1) + '일' : ''); };
    // 처음 링크로 막 추가해서 아직 안 열어 본 여행 : 이름, 날짜 기본값
    const KNOWN = { kumamoto: { title: '구마모토 가족여행', start: '2027-01-08', nights: 3 }, qingdao: { title: '칭다오 여행', start: '2027-01-26', nights: 4 } };
    const list = S.trips.map(t => Object.assign({}, KNOWN[t.id] || {}, Object.fromEntries(Object.entries(t).filter(([, v]) => v != null && v !== '')))).sort((a, b) => String(a.start || '9').localeCompare(String(b.start || '9')));
    /* 대표 사진 : 구글 지도 장소 사진 (구마모토 쿠마몬 스퀘어, 칭다오 잔교) */
    const COVER = { kumamoto: ['ChIJ0yu7wAv0QDUR9Ml7hdGOYuo', 2], qingdao: ['ChIJa3aYWYsPljURmWfiJ9p_T1Y', 1] };
    $('#app').innerHTML = `<div class="trips">
      <header class="trips-h"><h1>여행 플래너</h1><p>여행을 눌러서 열기</p></header>
      ${list.map(t => `<button class="trip-card${COVER[t.id] ? ' has-cover' : ''}" data-act="openTrip" data-id="${esc(t.id)}">
        ${COVER[t.id] ? `<div class="cover" data-cover="${esc(t.id)}"><small class="by"></small></div>` : ''}<span class="dday">${esc(dd(t) || '열기')}</span><b>${esc(t.title || t.id)}</b><small>${esc(range2(t))}</small>${I.u('right')}</button>`).join('')}
      <button class="add-row" data-act="addTrip">${I.u('plus')}<span>다른 여행 추가 (비밀번호)</span></button>
    </div>`;
    const fill = () => list.forEach(t => {
      const c = COVER[t.id]; if (!c) return;
      GMap.photo(c[0], c[1], 1000).then(p => {
        const el = $(`[data-cover="${t.id}"]`); if (!p || !el) return;
        el.style.backgroundImage = `url("${p.u}")`; el.classList.add('on');
        if (p.by) $('.by', el).textContent = '사진 ' + p.by + ', Google';
      });
    });
    if (GMap.key()) fill();
    else if (list[0]) Sync.call('ping', { pin: list[0].key }).then(r => { if (r && r.ok && r.mapsKey) { GMap.setKey(r.mapsKey); fill(); } }).catch(() => { });
  }

  /* ---------- 입구 화면 ---------- */
  function renderNoKey(adding) {
    $("#app").innerHTML = `<div class="gate">${S.trips.length ? `<button class="gate-back" data-act="trips">${I.u('left')}여행 목록</button>` : ''}
      <div class="gate-art">${I.c("passport", "ic big")}${I.c("plane", "ic big")}</div>
      <h1>${adding ? '다른 여행 추가' : '비밀번호로 열기'}</h1>
      <p>${adding ? '그 여행에 정해 둔 비밀번호 입력' : '여권, QR이 들어 있어서 가족만 열 수 있음. 가족 링크로 열면 비밀번호 없이 바로 열림'}</p>
      <form class="gate-f" id="unlock">
        <input type="password" name="pw" placeholder="비밀번호" autocomplete="current-password" required>
        <p class="gate-err"></p>
        <button class="btn-pri">열기</button>
      </form>
      <p class="muted">홈 화면 앱은 처음 한 번만 입력</p></div>`;
    const f = $('#unlock'), err = $('.gate-err', f), btn = $('button', f);
    f.onsubmit = async e => {
      e.preventDefault();
      const pw = f.pw.value; if (!pw) return;
      btn.disabled = true; btn.textContent = '확인 중'; err.textContent = '';
      try {
        const r = await Sync.call('unlock', { pw });
        if (r && r.ok && r.key) {
          const list = r.trips && r.trips.length ? r.trips : [{ id: 'kumamoto', key: r.key }];
          S.addTrips(list);
          if (list.length === 1) S.openTrip(list[0].id); else S.showList();
          return;
        }
        err.textContent = (r && r.error) || '열지 못함. 다시';
      } catch (x) { err.textContent = '인터넷 연결 확인 후 다시'; }
      btn.disabled = false; btn.textContent = '열기'; f.pw.select();
    };
  }
  /* 가족 링크 공유 : 받을 사람을 고르면 그 사람 기기는 누구세요 없이 바로 열림 */
  function shareLink() {
    const base = location.origin + location.pathname + (S.server && S.pin ? (S.tripId && S.tripId !== 'kumamoto' ? '#t=' + S.tripId + '&k=' : '#k=') + S.pin : '');
    const body = `<div class="pick-list">${people().map(p => `<button class="pick" data-me="${p.id}">${I.face(p.face, 'face')}<b>${esc(p.name)}</b><span>에게 보낼 링크</span>${I.u('share')}</button>`).join('')}
      <button class="pick" data-me=""><b>아무나</b><span>처음 열 때 누구인지 고름</span>${I.u('share')}</button></div>`;
    openSheet({
      title: '누구에게 보낼 링크', body, mount(w) {
        w.addEventListener('click', async e => {
          const b = e.target.closest('[data-me]'); if (!b) return;
          const url = base + (b.dataset.me && S.server && S.pin ? '&me=' + b.dataset.me : '');
          try { if (navigator.share) await navigator.share({ title: trip().title, url }); else { await navigator.clipboard.writeText(url); toast('주소 복사 완료'); } } catch (x) { /* 취소 */ }
        });
      },
    });
  }
  /* 일반 링크 비밀번호 정하기 (가족 링크로 연 기기에서만) */
  function editEntryPw(isSet) {
    const body = `<form class="form">
      <label class="fld"><span>새 비밀번호 (6자 이상)</span><input type="password" name="pw" autocomplete="new-password" minlength="6" maxlength="40"></label>
      <label class="fld"><span>한 번 더</span><input type="password" name="pw2" autocomplete="new-password"></label>
      <p class="muted">일반 주소로 들어오거나 홈 화면 앱을 처음 열 때 입력. 가족 링크는 지금처럼 그대로 열림. 숫자만 쓰면 8자리 이상 권장</p>
      <div class="form-foot">${isSet ? '<button type="button" class="btn-del" data-off>비밀번호 끄기</button>' : ''}<button class="btn-pri">저장</button></div></form>`;
    openSheet({
      title: '일반 링크 비밀번호', body, mount(w) {
        const f = $('form', w);
        const send = async (pw, done) => {
          try {
            const r = await Sync.call('setEntryPw', { pw });
            if (r && r.ok) { closeSheet(); toast(done); } else toast((r && r.error) || '저장 실패');
          } catch (e) { toast('인터넷 연결 확인 후 다시'); }
        };
        f.onsubmit = e => {
          e.preventDefault();
          const v = formVals(f);
          if ((v.pw || '').length < 6) { toast('6자 이상'); return; }
          if (v.pw !== v.pw2) { toast('두 칸이 다름'); return; }
          send(v.pw, '비밀번호 저장 완료');
        };
        const off = $('[data-off]', w);
        if (off) off.onclick = () => { if (confirm('비밀번호 입장을 끌까요? 가족 링크로만 열림')) send('', '비밀번호 입장 끔'); };
      },
    });
  }
  function renderWho() {
    $('#app').innerHTML = `<div class="gate">
      <div class="gate-art">${people().slice(0, 4).map(p => I.face(p.face, 'face lg')).join('')}</div>
      <h1>누구세요?</h1><p>누가 수정했는지, 누가 냈는지 표시용</p>
      <div class="who-grid">${people().map(p => `<button data-act="iam" data-id="${p.id}">${I.face(p.face, 'face lg')}<b>${esc(p.name)}</b></button>`).join('')}</div></div>`;
  }
  function renderLoading() {
    const bad = Sync.state === 'error' || Sync.state === 'offline';
    $('#app').innerHTML = bad
      ? `<div class="gate">${I.c('suitcase', 'ic big')}<h1>불러오지 못함</h1><p>${Sync.state === 'offline' ? '인터넷 연결 확인 후 다시' : '잠시 뒤 다시'}</p><button class="btn-soft" data-act="retry">다시 시도</button></div>`
      : `<div class="gate">${I.c('suitcase', 'ic big')}<h1>여행 정보 불러오는 중</h1><span class="spin"></span><p>처음 한 번만 몇 초 걸림</p></div>`;
  }

  /* ---------- 렌더 ---------- */
  let pendingRender = false;
  function render() {
    pendingRender = false;
    document.documentElement.classList.toggle('big', !!LS.get('kmj.big', false));
    if (S.addMode) return renderNoKey(true);
    if (S.server && !S.tripId && S.trips.length) return renderTrips();
    if (S.server && !S.pin) return renderNoKey();
    if (!S.get('trip')) return renderLoading();
    if (!S.me || !S.get(S.me)) return renderWho();
    const tt = trip(); S.saveTripMeta({ title: tt.title, start: tt.start, nights: tt.nights });
    if (window.GMap) GMap.setArea({ lat: tt.lat, lng: tt.lng, region: isCN() ? 'cn' : 'jp', zh: isCN() });
    document.title = tt.title || '여행 플래너';
    const view = { plan: viewPlan, book: viewBook, money: viewMoney, people: viewPeople, check: viewCheck }[ui.tab] || viewPlan;
    const dScroll = $('#dchips') ? $('#dchips').scrollLeft : null;
    $('#app').innerHTML = `${topBar()}<main class="main">${view()}</main>${tabBar()}`;
    const dc = $('#dchips');
    if (dc) {
      if (dScroll != null) dc.scrollLeft = dScroll;
      else { const on = $('.dchip.on', dc); if (on && on.offsetLeft + on.offsetWidth > dc.clientWidth) dc.scrollLeft = on.offsetLeft - 16; }
    }
    hydrate($('#app'));
  }
  function softRender() {
    const a = document.activeElement;
    if (drag || stack.length || (a && $('#app').contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) { pendingRender = true; return; }
    render();
  }
  /* 구글 대표 사진 채우기 */
  function hydratePhotos(root) {
    if (!window.GMap || !GMap.ok()) return;
    $$('[data-photo]', root).forEach(async el => {
      if (el.dataset.done) return; el.dataset.done = '1';
      const v = await GMap.photo(el.dataset.photo); if (!v || !el.isConnected) return;
      const img = new Image(); img.alt = ''; img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
      img.onload = () => { el.classList.add('has-photo'); };
      img.onerror = () => { img.remove(); GMap.forgetPhoto(el.dataset.photo); };
      img.src = v.u; el.appendChild(img);
      if (el.dataset.big && v.by) { const s = document.createElement('small'); s.textContent = '사진 : ' + v.by + ' (Google 지도)'; el.appendChild(s); }
    });
  }
  function hydrate(root) {
    hydratePhotos(root);
    $$('[data-img]', root).forEach(async el => {
      const d = await Files.load(el.dataset.img);
      if (d) { el.style.backgroundImage = `url("${d}")`; el.classList.add('has'); } else el.classList.add('missing');
    });
  }
  S.on(src => {
    if (src === 'sync') { if (S.pin && !S.get('trip')) { render(); return; } const s = $('#sync'); if (s) s.innerHTML = syncPill(); return; }
    if (src === 'pin') { closeAll(); render(); return; }
    if (src === 'local') { if (!stack.length && !drag) render(); else pendingRender = true; return; }
    softRender();
  });
  document.addEventListener('focusout', () => setTimeout(() => { if (pendingRender && !stack.length) softRender(); }, 50));

  /* ---------- 동작 ---------- */
  const ACT = {
    tab(el) { ui.tab = el.dataset.tab; ui.reorder = false; LS.set('kmj.tab', ui.tab); render(); window.scrollTo(0, 0); },
    day(el) { ui.day = Number(el.dataset.day); ui.reorder = false; render(); },
    reorder() { ui.reorder = !ui.reorder; render(); },
    move(el) { movePlace(el.dataset.id, Number(el.dataset.dir)); },
    assign(el) { assignDay(el.dataset.id); },
    editPlace(el) { if (!ui.reorder) editPlace(el.dataset.id); },
    showPlace(el) { if (!ui.reorder) showPlace(el.dataset.id); },
    addPlace(el) { editPlace(null, Object.assign({ day: ui.day == null ? 1 : ui.day }, el && el.dataset.cat ? { cat: el.dataset.cat } : {})); },
    editBooking(el) { editBooking(el.dataset.id); },
    addBooking() { chooseBooking(); },
    editExpense(el) { editExpense(el.dataset.id); },
    rate() { editRate(); },
    editPerson(el) { editPerson(el.dataset.id); },
    addDoc(el) { addDoc(el.dataset.id); },
    view(el) { openViewer(el.dataset.owner, Number(el.dataset.i)); },
    toggle(el) {
      const c = S.get(el.dataset.id); if (!c) return;
      const li = el.closest('li'); if (li) li.classList.toggle('done', !c.done); // 체크 표시 먼저 보이고 잠시 뒤 아래로
      setTimeout(() => S.put(Object.assign({}, c, { done: !c.done, doneAt: c.done ? 0 : Date.now() })), 280);
    },
    delCheck(el) {
      const c = S.get(el.dataset.id); if (!c) return;
      S.put(Object.assign({}, c, { deleted: true }));
      toast(`"${c.text}" 삭제`, '되돌리기', () => S.put(Object.assign({}, c, { deleted: false })));
    },
    delPlace(el) { closeSwipes(); removePlace(el.dataset.id); },
    star(el) { const c = S.get(el.dataset.id); if (c) S.put(Object.assign({}, c, { star: !c.star })); },
    editCheck(el) { editCheck(el.dataset.id); },
    editNote(el) { editNote(el.dataset.id); },
    addNote() { editNote(null); },
    settings() { settings(); },
    driver(el) { showDriver(el.dataset.name, el.dataset.addr); },
    trips() { S.showList(); },
    openTrip(el) { S.openTrip(el.dataset.id); },
    addTrip() { S.showAdd(); },
    sync() { if (S.server) { Sync.run(); toast('동기화 중'); } else toast('테스트 모드 : 이 기기에만 저장'); },
    iam(el) { S.setMe(el.dataset.id); render(); },
    retry() { Sync.run().then(() => { if (!S.get('trip') && Sync.lastOk) seed(); render(); }); },
    fab() {
      ({ plan: () => editPlace(null, { day: ui.day == null ? 1 : ui.day }), book: chooseBooking, money: () => editExpense(null), people: () => editPerson(null), check: () => editNote(null) }[ui.tab] || (() => { }))();
    },
  };
  /* 꾹 눌러서 순서 바꾸기 (준비물) : 0.4초 누르면 잡힘, 같은 묶음(별표, 일반) 안에서만 이동 */
  let drag = null, noClick = false;
  const closeSwipes = keep => $$('[data-sortable] > li.open').forEach(x => { if (x !== keep) x.classList.remove('open'); });
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest('[data-sortable] > li.open')) closeSwipes();
    const li = e.target.closest('[data-sortable] > li');
    if (!li || e.button > 0 || e.target.closest('.tl-del, a')) return;
    const y0 = e.clientY, x0 = e.clientX;
    const card = $('.tl-card, .ck-row', li);
    const off = () => { clearTimeout(t); document.removeEventListener('pointermove', early); document.removeEventListener('pointerup', off); document.removeEventListener('pointercancel', off); };
    const early = ev => {
      const dx = ev.clientX - x0, dy = ev.clientY - y0;
      if (card && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.5) { off(); swipe(li, card, x0, ev.pointerId); return; }
      if (Math.abs(dy) > 8 || Math.abs(dx) > 8) off();
    };
    const t = setTimeout(() => {
      off();
      if (!li.dataset.nodrag) { startDrag(li); return; }
      closeSwipes(); li.classList.add('open'); if (navigator.vibrate) navigator.vibrate(15); // 끝낸 준비물 : 꾹 누르면 삭제 버튼만
      noClick = true; setTimeout(() => { noClick = false; }, 350);
    }, 400);
    document.addEventListener('pointermove', early);
    document.addEventListener('pointerup', off);
    document.addEventListener('pointercancel', off);
  });
  /* 일정 카드 왼쪽으로 밀기 → 삭제 버튼 */
  function swipe(li, card, x0, pid) {
    const base = li.classList.contains('open') ? -84 : 0;
    card.style.transition = 'none'; li.classList.add('swiping');
    const mv = ev => { if (ev.pointerId !== pid) return; const dx = Math.min(0, Math.max(-110, base + ev.clientX - x0)); card.style.transform = `translateX(${dx}px)`; };
    const up = ev => {
      document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
      const dx = base + (ev.clientX || x0) - x0;
      card.style.transition = ''; card.style.transform = ''; li.classList.remove('swiping');
      closeSwipes(li); li.classList.toggle('open', dx < -42);
      noClick = true; setTimeout(() => { noClick = false; }, 350);
    };
    document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  }
  function startDrag(li) {
    closeSwipes();
    drag = { li, ul: li.parentElement, moved: false };
    li.classList.add('dragging'); document.body.classList.add('no-select');
    if (navigator.vibrate) navigator.vibrate(15);
    document.addEventListener('pointermove', moveDrag);
    document.addEventListener('pointerup', endDrag);
    document.addEventListener('pointercancel', endDrag);
  }
  function moveDrag(e) {
    if (!drag) return;
    const { li, ul } = drag;
    if (ul.scrollHeight > ul.clientHeight) { // 목록 안 스크롤 : 위아래 끝으로 끌면 따라 움직임
      const r = ul.getBoundingClientRect();
      if (e.clientY < r.top + 36) ul.scrollTop -= 10; else if (e.clientY > r.bottom - 36) ul.scrollTop += 10;
    }
    const sibs = $$(':scope > li', ul).filter(x => x !== li && x.dataset.star === li.dataset.star);
    for (const s of sibs) {
      const r = s.getBoundingClientRect(), mid = r.top + r.height / 2;
      const above = li.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_PRECEDING;
      if (above && e.clientY < mid) { ul.insertBefore(li, s); drag.moved = true; break; }
      if (!above && e.clientY > mid) { s.after(li); drag.moved = true; }
    }
  }
  function endDrag() {
    if (!drag) return;
    const { li, ul, moved } = drag; drag = null;
    li.classList.remove('dragging'); document.body.classList.remove('no-select');
    if (!moved && $('.tl-del', li)) li.classList.add('open'); // 꾹 누르고 그대로 떼면 삭제 버튼
    document.removeEventListener('pointermove', moveDrag);
    document.removeEventListener('pointerup', endDrag);
    document.removeEventListener('pointercancel', endDrag);
    noClick = true; setTimeout(() => { noClick = false; }, 350);
    const ch = [];
    $$(':scope > li', ul).forEach((x, i) => { const c = S.get(x.dataset.id); if (c && c.order !== i + 1) ch.push(Object.assign({}, c, { order: i + 1 })); });
    if (ch.length) S.putMany(ch); else if (pendingRender) softRender();
  }
  document.addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false });
  document.addEventListener('contextmenu', e => { if (e.target.closest('[data-sortable]')) e.preventDefault(); });
  document.addEventListener('click', e => {
    if (noClick) { e.stopPropagation(); e.preventDefault(); return; }
    const openCard = e.target.closest('.tl.open .tl-card, .checks li.open .ck-row'); // 삭제 버튼 열린 카드 누르면 닫기만
    if (openCard) { e.stopPropagation(); e.preventDefault(); closeSwipes(); }
  }, true);
  /* 시트(설정, 장소 상세) 안의 버튼 중 몇 개는 화면 밖에서도 동작 */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act="driver"],[data-act="trips"],[data-act="addTrip"]');
    if (!b || $('#app').contains(b)) return;
    e.preventDefault();
    if (b.dataset.act === 'driver') showDriver(b.dataset.name, b.dataset.addr); else ACT[b.dataset.act](b);
  });
  document.addEventListener('click', e => {
    if (e.target.closest('a[href]')) return;
    const el = e.target.closest('[data-act]');
    if (!el || !$('#app').contains(el)) return;
    const f = ACT[el.dataset.act]; if (f) { e.preventDefault(); f(el, e); }
  });
  document.addEventListener('submit', e => {
    const f = e.target.closest('[data-form="check"]'); if (!f) return;
    e.preventDefault();
    const t = f.t.value.trim(); if (!t) return;
    const cs = S.list('check');
    S.put({ id: uid('c'), type: 'check', text: t, done: false, order: cs.reduce((m, c) => Math.max(m, c.order || 0), 0) + 1 }, true);
    render();
    const ni = $('[data-form="check"] input'); if (ni) ni.focus();
  });

  /* ---------- 시작 ---------- */
  async function boot() {
    /* 가족 링크 : 주소 끝 #k=열쇠 → 이 기기에 저장하고 주소창에서는 지움 */
    const hk = (location.hash.match(/[#&]k=([A-Za-z0-9_-]{8,})/) || [])[1];
    const hm = (location.hash.match(/[#&]me=([A-Za-z0-9_-]+)/) || [])[1];
    if (hm && !S.me) S.setMe(hm); // 사람별 링크 : 처음 여는 기기는 누구세요 건너뜀
    if (hk || /[#&]all=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); // 열쇠는 store.js가 저장함
    if (!S.server) { if (!S.get('trip')) seed(); fillFlightTimes(); render(); ensureTodayRate(); }
    else {
      render();
      if (S.pin && S.tripId) {
        /* 예전 숫자 비밀번호로 들어온 기기는 긴 열쇠로 바꿈 */
        if (S.pin.length < 12) { try { const r = await Sync.call('ping', {}); if (r.ok && r.key) S.setPin(r.key); } catch (e) { /* 다음에 */ } }
        Sync.call('ping', {}).then(r => { if (r && r.ok) GMap.setKey(r.mapsKey || ''); }).catch(() => { });
        await Sync.run(); if (!S.get('trip') && Sync.lastOk) seed(); if (Sync.lastOk) fillFlightTimes(); render(); ensureTodayRate();
      }
      setInterval(() => { if (document.visibilityState === 'visible') Sync.run().then(ensureTodayRate); }, 20000);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') Sync.run().then(ensureTodayRate); });
      window.addEventListener('online', () => Sync.run());
    }
    if ('serviceWorker' in navigator && !S.isLocalHost) {
    /* 새 버전이 올라오면 자동으로 새로고침 (앱을 켜 둔 채 백그라운드에 있던 휴대폰도 새 화면으로) */
    const had = !!navigator.serviceWorker.controller; let reloading = false;
    const reloadNow = () => { if (reloading) return; if (stack.length) { pendingReload = true; return; } reloading = true; location.reload(); };
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) reloadNow(); });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => { }); });
      setInterval(() => reg.update().catch(() => { }), 30 * 60000);
    }).catch(() => { });
  }
  }
  window.addEventListener('hashchange', () => { if (/[#&](k|all)=/.test(location.hash)) location.reload(); });
  boot();
})();
