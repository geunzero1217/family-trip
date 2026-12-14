/* 여행 플래너 공유 서버 (구글 시트에 연결된 Apps Script)
   여행 여러 개 : key.gs의 TRIPS = { 여행 이름: 열쇠 }. 열쇠가 곧 어느 여행인지 정함
   시트 탭 : 구마모토는 items, files (예전 그대로), 다른 여행은 여행이름_items, 여행이름_files
   접근 : 가족 링크 끝의 #t=여행&k=열쇠 (공개 저장소에는 없음)
   구글 지도 키 : key.gs의 MAPS_KEY (있으면 ping 응답으로 가족 기기에만 전달)
   일반 링크 비밀번호 : 여행마다 앱 설정에서 정함 → 스크립트 속성 ENTRY_PW(구마모토), ENTRY_PW_여행이름 (소금:해시)
     맞는 여행의 열쇠를 돌려줌. 15분 안에 5번 틀리면 15분 잠김 */

const CHUNK = 45000;
let TRIP = 'kumamoto'; // 이번 요청의 여행 (열쇠로 정함)
const tripKeys = () => (typeof TRIPS === 'object' && TRIPS) ? TRIPS : { kumamoto: FAMILY_KEY };
function tripOfKey(k) { const T = tripKeys(); for (const id in T) if (k && T[id] === k) return id; return null; }
const tabName = n => TRIP === 'kumamoto' ? n : TRIP + '_' + n;
const pwProp = id => id === 'kumamoto' ? 'ENTRY_PW' : 'ENTRY_PW_' + id;

function doGet() { return out({ ok: true, message: '여행 서버 동작 중' }); }

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return out({ ok: false, error: '요청 형식 오류' }); }
  /* 비밀번호로 열기 : 가족 링크 없이 들어온 기기 (홈 화면 앱 등) */
  if (req.action === 'unlock') return out(unlock(String(req.pw || '')));
  /* 여행 열쇠(key.gs)만 통과 */
  const given = String(req.pin || '');
  const tid = tripOfKey(given);
  if (!tid) { Utilities.sleep(700); return out({ ok: false, code: 'pin', error: '가족 링크가 아님' }); }
  TRIP = tid;

  if (req.action === 'ping') return out({ ok: true, key: given, trip: TRIP, mapsKey: typeof MAPS_KEY === 'string' ? MAPS_KEY : '', entryPw: !!PropertiesService.getScriptProperties().getProperty(pwProp(TRIP)) });
  if (req.action === 'setEntryPw') return out(setEntryPw(String(req.pw || '')));
  if (req.action === 'file') return out(getFile(String(req.id || '')));
  if (req.action === 'search') return out(search(String(req.q || '').slice(0, 100)));

  const lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    if (req.action === 'pull') return out(pull(Number(req.since) || 0));
    if (req.action === 'push') return out(push(req.items || []));
    if (req.action === 'upload') return out(upload(String(req.id || ''), String(req.data || '')));
    return out({ ok: false, error: '알 수 없는 요청' });
  } finally { lock.releaseLock(); }
}

function pwHash(pw, salt) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + '|' + pw, Utilities.Charset.UTF_8));
}
function setEntryPw(pw) {
  const props = PropertiesService.getScriptProperties();
  if (!pw) { props.deleteProperty(pwProp(TRIP)); return { ok: true, set: false }; }
  if (pw.length < 6 || pw.length > 40) return { ok: false, error: '6자 이상 40자 이하' };
  const salt = Utilities.getUuid();
  props.setProperty(pwProp(TRIP), salt + ':' + pwHash(pw, salt));
  CacheService.getScriptCache().remove('pwFails');
  return { ok: true, set: true };
}
function unlock(pw) {
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('pwFails') || 0);
  if (fails >= 5) return { ok: false, code: 'wait', error: '여러 번 틀려서 잠김. 15분 뒤 다시' };
  const props = PropertiesService.getScriptProperties(), T = tripKeys(), found = [];
  let any = false;
  for (const id in T) {
    const v = props.getProperty(pwProp(id)); if (!v) continue; any = true;
    const i = v.indexOf(':'), salt = v.slice(0, i), h = v.slice(i + 1);
    if (pw && pwHash(pw, salt) === h) found.push({ id, key: T[id], title: tripTitle(id) });
  }
  if (!any) { Utilities.sleep(700); return { ok: false, code: 'off', error: '비밀번호 입장이 꺼져 있음. 가족 링크로 열기' }; }
  if (found.length) { cache.remove('pwFails'); return { ok: true, key: found[0].key, trips: found }; }
  cache.put('pwFails', String(fails + 1), 900);
  Utilities.sleep(800);
  return { ok: false, code: 'bad', error: '비밀번호가 다름' + (fails + 1 >= 3 ? ` (${5 - fails - 1}번 더 틀리면 15분 잠김)` : '') };
}

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function book() {
  const id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}
function sheet(name, head) {
  const ss = book();
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(head); sh.setFrozenRows(1); }
  return sh;
}
const itemsSheet = () => sheet(tabName('items'), ['id', 'type', 'updatedAt', 'srv', 'json']);
const filesSheet = () => sheet(tabName('files'), ['id', 'idx', 'total', 'data']);
/* 여행 이름 (목록 표시용) : 그 여행 items 탭의 trip 줄 */
function tripTitle(id) {
  const keep = TRIP; TRIP = id;
  try {
    const sh = book().getSheetByName(tabName('items')); if (!sh || sh.getLastRow() < 2) return '';
    const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues();
    for (const r of rows) if (r[0] === 'trip') { try { const t = JSON.parse(r[4]); return t.title || ''; } catch (e) { return ''; } }
    return '';
  } finally { TRIP = keep; }
}

function nextSrv() {
  const props = PropertiesService.getScriptProperties();
  const s = Math.max(Date.now(), Number(props.getProperty('SRV') || 0) + 1);
  props.setProperty('SRV', String(s));
  return s;
}

function pull(since) {
  const sh = itemsSheet();
  const n = sh.getLastRow() - 1;
  if (n < 1) return { ok: true, items: [], srv: since };
  const rows = sh.getRange(2, 1, n, 5).getValues();
  let max = since; const items = [];
  rows.forEach(r => {
    const srv = Number(r[3]) || 0;
    if (srv > since) { try { items.push(JSON.parse(r[4])); } catch (e) { } if (srv > max) max = srv; }
  });
  return { ok: true, items, srv: max };
}

function push(items) {
  const sh = itemsSheet();
  const n = sh.getLastRow() - 1;
  const rows = n > 0 ? sh.getRange(2, 1, n, 3).getValues() : [];
  const at = {}; rows.forEach((r, i) => { at[r[0]] = { row: i + 2, upd: Number(r[2]) || 0 }; });
  const srv = nextSrv();
  const add = []; let saved = 0;
  items.forEach(it => {
    if (!it || typeof it.id !== 'string' || !it.id || it.id.length > 80) return;
    const json = JSON.stringify(it);
    if (json.length > 48000) return;
    const upd = Number(it.updatedAt) || 0;
    const cur = at[it.id];
    if (cur) {
      if (upd > cur.upd) { sh.getRange(cur.row, 1, 1, 5).setValues([[it.id, it.type || '', upd, srv, json]]); saved++; }
    } else { add.push([it.id, it.type || '', upd, srv, json]); at[it.id] = { row: -1, upd }; saved++; }
  });
  if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, 5).setValues(add);
  return { ok: true, saved };
}

function upload(id, data) {
  if (!/^f-[a-z0-9]+$/.test(id)) return { ok: false, error: '파일 번호 오류' };
  if (!/^data:image\//.test(data) || data.length > 6000000) return { ok: false, error: '사진 형식 또는 크기 오류' };
  const sh = filesSheet();
  if (sh.createTextFinder(id).matchEntireCell(true).findNext()) return { ok: true, dup: true };
  const total = Math.ceil(data.length / CHUNK), rows = [];
  for (let i = 0; i < total; i++) rows.push([id, i, total, data.substr(i * CHUNK, CHUNK)]);
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, 4).setValues(rows);
  return { ok: true };
}

function getFile(id) {
  if (!/^f-[a-z0-9]+$/.test(id)) return { ok: false, error: '파일 번호 오류' };
  const sh = filesSheet();
  const first = sh.createTextFinder(id).matchEntireCell(true).findNext();
  if (!first) return { ok: false, error: '사진 없음' };
  const row = first.getRow();
  const total = Number(sh.getRange(row, 3).getValue()) || 1;
  const rows = sh.getRange(row, 1, total, 4).getValues().filter(r => r[0] === id).sort((a, b) => a[1] - b[1]);
  return { ok: true, data: rows.map(r => r[3]).join('') };
}

/* 장소 이름 → 후보 목록 (구글 지오코더, 키 필요 없음). 구마모토 주변 우선 */
function search(q) {
  if (!q.trim()) return { ok: true, results: [] };
  const seen = {}, results = [];
  const add = r => (r.results || []).forEach(x => {
    if (seen[x.place_id] || results.length >= 8) return;
    seen[x.place_id] = 1;
    const c = x.address_components || [];
    const isPlace = (x.types || []).some(t => /establishment|point_of_interest|tourist|park|natural|premise|transit|airport/.test(t));
    results.push({ name: isPlace && c[0] ? c[0].long_name : '', addr: x.formatted_address, lat: x.geometry.location.lat, lng: x.geometry.location.lng, pid: x.place_id, types: (x.types || []).slice(0, 3) });
  });
  ['ko', 'ja'].forEach(lang => {
    try { add(Maps.newGeocoder().setLanguage(lang).setRegion('jp').setBounds(32.4, 130.3, 33.3, 131.4).geocode(q)); } catch (e) { }
  });
  return { ok: true, results };
}

/* 편집기에서 한 번 실행 : 권한 허용 + 시트 탭 만들기 */
function setup() { itemsSheet(); filesSheet(); Logger.log('준비 완료'); }
/* 예전 숫자 비밀번호 흔적 지우기 (지금은 안 씀) */
function resetPin() { PropertiesService.getScriptProperties().deleteProperty('PIN'); Logger.log('숫자 비밀번호 삭제'); }
