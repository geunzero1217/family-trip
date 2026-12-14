/* 구글 지도 (Maps JavaScript API + Places)
   키는 저장소에 없음 : 가족 서버 ping 응답(mapsKey) → 이 기기 localStorage('kmj.mapsKey')
   키가 없거나 막히면 GMap.ok() = false → 앱은 예전 방식(검색 임베드)으로 동작 */
(function () {
  'use strict';
  let CENTER = { lat: 32.8031, lng: 130.7079 }; // 기본 : 구마모토 시내 (여행마다 GMap.setArea로 바꿈)
  let REGION = 'jp', ZH = false; // ZH : 중국 여행이면 중국어 이름, 주소도 같이 받음 (기사님께 보여주기)
  let loading = null, failed = false;

  const GMap = {
    get CENTER() { return CENTER; },
    setArea(a) { if (a && a.lat && a.lng) CENTER = { lat: Number(a.lat), lng: Number(a.lng) }; if (a && a.region) REGION = a.region; ZH = !!(a && a.zh); },
    key() { return window.LS ? LS.get('kmj.mapsKey', '') : ''; },
    setKey(k) { if (k !== this.key()) { LS.set('kmj.mapsKey', k || ''); failed = false; } },
    ok() { return !!this.key() && !failed; },
    /* 기기별 하루 사용 횟수 제한 : 넘으면 false */
    spend(kind, max) {
      const d = new Date().toISOString().slice(0, 10), k = 'kmj.gm.' + kind;
      const c = LS.get(k, { d, n: 0 }); if (c.d !== d) { c.d = d; c.n = 0; }
      if (c.n >= max) return false;
      c.n++; LS.set(k, c); return true;
    },
    load() {
      if (!this.ok()) return Promise.reject(new Error('지도 키 없음'));
      if (loading) return loading;
      loading = new Promise((res, rej) => {
        window.__gmapReady = () => res(window.google.maps);
        // 키가 틀리거나 이 주소에서 막힌 경우 구글이 부르는 함수
        window.gm_authFailure = () => { failed = true; rej(new Error('지도 키 오류')); if (window.onGmapFail) window.onGmapFail(); };
        const s = document.createElement('script');
        s.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(this.key()) +
          '&v=weekly&language=ko&region=KR&libraries=places&loading=async&callback=__gmapReady';
        s.async = true;
        s.onerror = () => { loading = null; rej(new Error('지도 불러오기 실패')); };
        document.head.appendChild(s);
      });
      return loading;
    },

    /* 장소 고르기 지도 : el 안에 지도, 장소 아이콘 누르면 onPick(place) */
    async picker(el, start, onPick) {
      const maps = await this.load();
      const has = start && start.lat;
      const map = new maps.Map(el, {
        center: has ? { lat: start.lat, lng: start.lng } : CENTER, zoom: has ? 16 : 13,
        gestureHandling: 'greedy', disableDefaultUI: true, zoomControl: true, clickableIcons: true,
      });
      const marker = new maps.Marker({ map, position: has ? { lat: start.lat, lng: start.lng } : null, visible: !!has });
      const show = (pos, zoom) => { marker.setPosition(pos); marker.setVisible(true); map.panTo(pos); if (zoom) map.setZoom(zoom); };
      map.addListener('click', async e => {
        if (!e.placeId) return;
        e.stop(); // 구글 기본 정보창 대신 바로 선택
        try { const pl = await this.details(e.placeId); show({ lat: pl.lat, lng: pl.lng }); onPick(pl); } catch (err) { console.warn(err); }
      });
      return { map, show };
    },

    /* 이름 일부 → 후보 목록 (여행지 주변 우선) */
    token: null,
    async suggest(input) {
      if (input.trim().length < 2) return [];
      if (!this.spend('ac', 300)) return []; // 기기당 하루 300번까지 (요금 방지)
      await this.load();
      const { AutocompleteSuggestion, AutocompleteSessionToken } = await google.maps.importLibrary('places');
      if (!this.token) this.token = new AutocompleteSessionToken();
      const { suggestions } = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input, sessionToken: this.token, language: 'ko', region: REGION,
        locationBias: { center: CENTER, radius: 50000 },
      });
      return (suggestions || []).filter(s => s.placePrediction).slice(0, 6).map(s => ({
        main: s.placePrediction.mainText ? s.placePrediction.mainText.text : s.placePrediction.text.text,
        sub: s.placePrediction.secondaryText ? s.placePrediction.secondaryText.text : '',
        id: s.placePrediction.placeId,
      }));
    },
    /* 장소 번호 → 이름, 주소, 좌표, 구글 지도 링크 */
    async details(placeId) {
      if (!this.spend('pd', 100)) throw new Error('오늘 장소 검색 한도 초과');
      await this.load();
      const { Place } = await google.maps.importLibrary('places');
      const pl = new Place({ id: placeId, requestedLanguage: 'ko' });
      await pl.fetchFields({ fields: ['displayName', 'formattedAddress', 'location', 'googleMapsURI'] });
      this.token = null; // 고르면 검색 묶음 끝
      const out = { pid: placeId, name: pl.displayName || '', addr: pl.formattedAddress || '', lat: pl.location.lat(), lng: pl.location.lng(), url: pl.googleMapsURI || '' };
      if (ZH && this.spend('pd', 100)) { // 중국어 이름, 주소 (택시 기사님께 보여주기)
        try { const z = new Place({ id: placeId, requestedLanguage: 'zh-CN' }); await z.fetchFields({ fields: ['displayName', 'formattedAddress'] }); out.zhName = z.displayName || ''; out.zhAddr = z.formattedAddress || ''; } catch (e) { /* 없어도 됨 */ }
      }
      return out;
    },
    /* 대표 사진 : 장소 번호 → 사진 주소 (기기에 3일 보관, 사진 주소 자체는 요금 없음)
       요금이 드는 건 사진 주소를 처음 받아 올 때 한 번 (기기당 하루 150번까지) */
    _ph: {},
    photo(pid, idx, w) { // idx : 몇 번째 사진 (기본 0), w : 가로 크기
      if (!pid || !this.ok()) return Promise.resolve(null);
      idx = idx || 0; w = w || 600;
      const id = pid + (idx ? '.' + idx : '') + (w !== 600 ? '.' + w : '');
      const k = 'kmj.ph.' + id, c = LS.get(k, null);
      if (c && Date.now() - c.t < 3 * 864e5) return Promise.resolve(c.u ? c : null);
      if (this._ph[id]) return this._ph[id];
      return this._ph[id] = (async () => {
        try {
          if (!this.spend('ph', 150)) return null;
          const key = encodeURIComponent(this.key());
          const d = await fetch('https://places.googleapis.com/v1/places/' + encodeURIComponent(pid) + '?fields=photos&key=' + key).then(r => r.json());
          const ph = d.photos && (d.photos[idx] || d.photos[0]);
          if (!ph) { LS.set(k, { u: '', t: Date.now() }); return null; }
          const m = await fetch('https://places.googleapis.com/v1/' + ph.name + '/media?maxWidthPx=' + w + '&skipHttpRedirect=true&key=' + key).then(r => r.json());
          const a = (ph.authorAttributions || [])[0];
          const v = { u: m.photoUri || '', by: a ? a.displayName : '', t: Date.now() };
          LS.set(k, v);
          return v.u ? v : null;
        } catch (e) { return null; } finally { delete this._ph[id]; }
      })();
    },
    forgetPhoto(pid) { LS.set('kmj.ph.' + pid, null); },
    /* 상세 화면용 임베드 주소 (Maps Embed API, 장소 번호로 정확히) */
    embed(pid, q) {
      return 'https://www.google.com/maps/embed/v1/place?key=' + encodeURIComponent(this.key()) + '&language=ko&region=KR&q=' +
        (pid ? 'place_id:' + encodeURIComponent(pid) : encodeURIComponent(q));
    },
  };
  window.GMap = GMap;
})();
