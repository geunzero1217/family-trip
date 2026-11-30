/* 가족여행 공유 서버 (구글 시트에 연결된 Apps Script)
   시트 탭 : items (일정, 비용, 예약 등), files (사진을 잘라서 저장)
   접근 : 가족 링크 끝의 #k=열쇠 (key.gs의 FAMILY_KEY, 공개 저장소에는 없음)
   구글 지도 키 : key.gs의 MAPS_KEY (있으면 ping 응답으로 가족 기기에만 전달) */

const CHUNK = 45000;

function doGet() { return out({ ok: true, message: '여행 서버 동작 중' }); }

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return out({ ok: false, error: '요청 형식 오류' }); }
  /* 가족 링크 열쇠(FAMILY_KEY, key.gs)만 통과 */
  const given = String(req.pin || '');
  if (given !== FAMILY_KEY) { Utilities.sleep(700); return out({ ok: false, code: 'pin', error: '가족 링크가 아님' }); }

  if (req.action === 'ping') return out({ ok: true, key: FAMILY_KEY, mapsKey: typeof MAPS_KEY === 'string' ? MAPS_KEY : '' });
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
const itemsSheet = () => sheet('items', ['id', 'type', 'updatedAt', 'srv', 'json']);
const filesSheet = () => sheet('files', ['id', 'idx', 'total', 'data']);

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
