// 오프라인용 : 앱 화면 파일을 저장해 두고, 인터넷 되면 새 파일로 바꿈
const CACHE = 'trip-v14';
const SHELL = ['./', 'index.html', 'css/app.css', 'js/config.js', 'js/icons.js', 'js/store.js', 'js/gmap.js', 'js/app.js', 'img/icon.svg', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === location.origin;
  const font = /pretendard/.test(url.href);
  if (!same && !font) return;
  // 브라우저 캐시(깃허브 10분)를 거치지 않고 항상 서버에 새 파일 확인
  e.respondWith(fetch(req, same ? { cache: 'no-cache' } : {}).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
