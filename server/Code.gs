/* 가족여행 공유 서버 (구글 시트에 연결된 Apps Script)
   시트 탭 : items (일정, 비용, 예약 등), files (사진을 잘라서 저장)
   스크립트 속성 PIN : 가족 비밀번호 (처음 접속한 사람이 정함) */

const CHUNK = 45000;

function doGet() { return out({ ok: true, message: '여행 서버 동작 중' }); }

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return out({ ok: false, error: '요청 형식 오류' }); }
  const props = PropertiesService.getScriptProperties();
  const pin = props.getProperty('PIN');

  if (req.action === 'setPin') {
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      if (props.getProperty('PIN')) return out({ ok: false, error: '이미 비밀번호가 정해져 있음' });
      if (!/^\d{4,8}$/.test(String(req.newPin || ''))) return out({ ok: false, error: '숫자 4~8자리' });
      props.setProperty('PIN', String(req.newPin));
      return out({ ok: true });
    } finally { lock.releaseLock(); }
  }
  if (!pin) return out({ ok: false, code: 'nopin', error: '비밀번호 미설정' });
  if (String(req.pin || '') !== pin) { Utilities.sleep(700); return out({ ok: false, code: 'pin', error: '비밀번호가 다름' }); }

  if (req.action === 'ping') return out({ ok: true });
  if (req.action === 'file') return out(getFile(String(req.id || '')));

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

/* 편집기에서 한 번 실행 : 권한 허용 + 시트 탭 만들기 */
function setup() { itemsSheet(); filesSheet(); Logger.log('준비 완료'); }
/* 가족 비밀번호를 잊었을 때 편집기에서 실행 → 다음 접속한 사람이 새로 정함 */
function resetPin() { PropertiesService.getScriptProperties().deleteProperty('PIN'); Logger.log('비밀번호 초기화'); }
