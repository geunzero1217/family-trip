// 로컬 미리보기 서버 : node dev-server.js [포트]
// POST /api : server/Code.gs와 같은 동작을 하는 가짜 서버 (메모리에만 저장, 테스트용)
const http = require('http'), fs = require('fs'), path = require('path');
const root = __dirname, port = Number(process.argv[2]) || 8090;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };

const mock = { pin: '', srv: 0, items: {}, files: {} };
// 구글 지도 키 : server/key.gs의 MAPS_KEY (저장소에는 없음)
const mapsKey = () => { try { return (fs.readFileSync(path.join(root, 'server/key.gs'), 'utf8').match(/MAPS_KEY\s*=\s*'([^']*)'/) || [])[1] || ''; } catch (e) { return ''; } };
function api(req) {
  // 가족 링크 열쇠 흉내 : http://localhost:8090/?server=1#k=localtestkey0000
  const KEY = 'localtestkey0000';
  if (req.action === 'unlock') {
    if (!mock.entryPw) return { ok: false, code: 'off', error: '비밀번호 입장이 꺼져 있음. 가족 링크로 열기' };
    if (mock.fails >= 5) return { ok: false, code: 'wait', error: '여러 번 틀려서 잠김. 15분 뒤 다시' };
    if (String(req.pw || '') === mock.entryPw) { mock.fails = 0; return { ok: true, key: KEY }; }
    mock.fails = (mock.fails || 0) + 1; return { ok: false, code: 'bad', error: '비밀번호가 다름' };
  }
  if (String(req.pin || '') !== KEY && String(req.pin || '') !== '1234') return { ok: false, code: 'pin', error: '가족 링크가 아님' };
  if (req.action === 'ping') return { ok: true, key: KEY, mapsKey: mapsKey(), entryPw: !!mock.entryPw };
  if (req.action === 'setEntryPw') { const pw = String(req.pw || ''); if (pw && pw.length < 6) return { ok: false, error: '6자 이상 40자 이하' }; mock.entryPw = pw; mock.fails = 0; return { ok: true, set: !!pw }; }
  if (req.action === 'pull') {
    const since = Number(req.since) || 0; let max = since; const items = [];
    Object.values(mock.items).forEach(r => { if (r.srv > since) { items.push(JSON.parse(r.json)); max = Math.max(max, r.srv); } });
    return { ok: true, items, srv: max };
  }
  if (req.action === 'push') {
    const srv = mock.srv = Math.max(Date.now(), mock.srv + 1); let saved = 0;
    (req.items || []).forEach(it => { const cur = mock.items[it.id]; if (!cur || it.updatedAt > cur.upd) { mock.items[it.id] = { upd: it.updatedAt, srv, json: JSON.stringify(it) }; saved++; } });
    return { ok: true, saved };
  }
  if (req.action === 'upload') { mock.files[req.id] = req.data; return { ok: true }; }
  if (req.action === 'file') return mock.files[req.id] ? { ok: true, data: mock.files[req.id] } : { ok: false, error: '사진 없음' };
  return { ok: false, error: '알 수 없는 요청' };
}

http.createServer((req, res) => {
  if (req.method === 'POST' && req.url.startsWith('/api')) {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      let out; try { out = api(JSON.parse(body)); } catch (e) { out = { ok: false, error: String(e) }; }
      res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(out));
    });
    return;
  }
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(port, () => console.log('http://localhost:' + port));
