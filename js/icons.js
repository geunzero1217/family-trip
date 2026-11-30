/* 직접 그린 아이콘 : 컬러 스티커(c), 얼굴(face), 선 아이콘(u) */
(function () {
  'use strict';
  const O = '#2D2A32';
  const g = inner => `<g fill="none" stroke="${O}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${inner}</g>`;
  const wrap = (inner, cls) => `<svg class="${cls || 'ic'}" viewBox="0 0 48 48" aria-hidden="true">${inner}</svg>`;

  const C = {
    castle: g(`
      <path d="M7 41h34l-4-11H11z" fill="#B9C0C9"/>
      <path d="M13 35.5h22M16 30.5v5M24 30.5v5M32 30.5v5" stroke-width="1.6"/>
      <rect x="14" y="23" width="20" height="7.5" fill="#fff"/>
      <path d="M8.5 25c4.5 0 7-1.6 9-4.5h13c2 2.9 4.5 4.5 9 4.5z" fill="#3B4252"/>
      <rect x="18" y="14.5" width="12" height="6.5" fill="#fff"/>
      <path d="M12.5 16c3.5 0 5.5-1.5 7-4h9c1.5 2.5 3.5 4 7 4z" fill="#3B4252"/>
      <path d="M20.5 12l3.5-5.5 3.5 5.5z" fill="#3B4252"/>
      <path d="M19.5 26v2M24 26v2M28.5 26v2M22 17v1.5M26 17v1.5" stroke-width="2"/>`),
    ramen: g(`
      <path d="M14 5l10 17M21 4l8 17" stroke-width="5"/>
      <path d="M14 5l10 17M21 4l8 17" stroke="#E7B27A" stroke-width="2.2"/>
      <path d="M20.5 22v-9h5.5v9" fill="#2F5745"/>
      <ellipse cx="14.5" cy="21" rx="5.5" ry="4" fill="#fff"/>
      <circle cx="14.5" cy="21" r="2" fill="#FFC23C" stroke="none"/>
      <circle cx="33" cy="20" r="4.5" fill="#fff"/>
      <path d="M33 20c1.4 0 1.4-2 0-2-2.2 0-2.2 3.6.2 3.6 2.6 0 2.8-4.2.2-4.6" stroke="#FF7AA8" stroke-width="1.6"/>
      <path d="M4.5 23h39c0 10-8 18-19.5 18S4.5 33 4.5 23z" fill="#FF7A59"/>
      <path d="M11 30h3M18 31h3M27 31h3M34 30h3" stroke="#fff" stroke-width="2.2"/>`),
    coffee: g(`
      <path d="M17 3.5c-2.2 3 2.2 4 0 7.5M24.5 3.5c-2.2 3 2.2 4 0 7.5" stroke="#B9C0C9"/>
      <ellipse cx="22" cy="41" rx="16.5" ry="3.5" fill="#E9ECEF"/>
      <path d="M34.5 21h2.5a5 5 0 0 1 0 10h-2.5"/>
      <path d="M9 15.5h26V28c0 6.5-5 11.5-11.5 11.5h-3C14 39.5 9 34.5 9 28z" fill="#fff"/>
      <ellipse cx="22" cy="16" rx="12.5" ry="2.6" fill="#8B5A3C"/>
      <path d="M22 32.5c-3.2-2-4.8-3.6-4.8-5.3a2.4 2.4 0 0 1 4.8-.7 2.4 2.4 0 0 1 4.8.7c0 1.7-1.6 3.3-4.8 5.3z" fill="#FF8FA3" stroke-width="1.6"/>`),
    onsen: g(`
      <path d="M15 23c-3-3 3-5 0-8.5s3-5 0-8.5" stroke="#FF6B6B" stroke-width="3.2"/>
      <path d="M24 23c-3-3.5 3-5.5 0-9.5s3-5.5 0-9.5" stroke="#FF6B6B" stroke-width="3.2"/>
      <path d="M33 23c-3-3 3-5 0-8.5s3-5 0-8.5" stroke="#FF6B6B" stroke-width="3.2"/>
      <path d="M6 29h36c0 8-8 13.5-18 13.5S6 37 6 29z" fill="#5CC8FF"/>
      <rect x="4" y="26" width="40" height="4.5" rx="2.25" fill="#fff"/>
      <path d="M12.5 34.5c3 1.6 6 1.6 9 0" stroke="#fff" stroke-width="2"/>`),
    bag: g(`
      <path d="M17 18v-4.5a7 7 0 0 1 14 0V18"/>
      <path d="M9 17h30l-2.5 24.5h-25z" fill="#FF6B9A"/>
      <path d="M24 25.5l1.7 3.4 3.7.5-2.7 2.6.7 3.7-3.4-1.8-3.4 1.8.7-3.7-2.7-2.6 3.7-.5z" fill="#FFE066" stroke-width="1.8"/>`),
    mountain: g(`
      <circle cx="21" cy="10" r="4" fill="#EEF0F2"/>
      <circle cx="27" cy="8" r="5" fill="#EEF0F2"/>
      <circle cx="31.5" cy="12" r="3.5" fill="#EEF0F2"/>
      <path d="M3.5 41.5L18 18.5h12l14.5 23z" fill="#7BC67E"/>
      <path d="M18 18.5l3 3.5 3-2.5 3 2.5 3-3.5" fill="#5BA85F"/>
      <path d="M12 36l2.5-2.5M34 35l2.5 2.5M24 33v3" stroke-width="2"/>`),
    train: g(`
      <path d="M15 36.5l-4.5 6M33 36.5l4.5 6M12.5 40h23"/>
      <rect x="10" y="6" width="28" height="30.5" rx="7" fill="#2EC4B6"/>
      <rect x="14" y="11" width="20" height="11" rx="2.5" fill="#E8FBFF"/>
      <circle cx="17" cy="29" r="2.3" fill="#FFE066"/>
      <circle cx="31" cy="29" r="2.3" fill="#FFE066"/>
      <path d="M21 29h6" stroke-width="2"/>`),
    bed: g(`
      <path d="M30 6h5l-5 5h5M37.5 2.5h3l-3 3h3" stroke-width="2"/>
      <rect x="5" y="13" width="7" height="27" rx="2" fill="#C68B59"/>
      <path d="M42 36v4" stroke-width="3"/>
      <rect x="9" y="28" width="34.5" height="8.5" rx="2" fill="#fff"/>
      <rect x="12.5" y="21.5" width="10.5" height="7" rx="3.2" fill="#fff"/>
      <path d="M20 22h20.5a3 3 0 0 1 3 3v8.5H20z" fill="#8E8CF8"/>
      <path d="M26 26.5h12" stroke="#fff" stroke-width="2"/>`),
    pin: g(`
      <path d="M24 43.5S11 31 11 20.5a13 13 0 0 1 26 0C37 31 24 43.5 24 43.5z" fill="#FF6B6B"/>
      <circle cx="24" cy="20" r="5" fill="#fff"/>`),
    coin: g(`
      <circle cx="24" cy="24" r="17.5" fill="#FFC93C"/>
      <circle cx="24" cy="24" r="12.5" stroke="#D99A00" stroke-width="2"/>
      <path d="M18.5 15.5l5.5 8 5.5-8M24 23.5v10M19 25.5h10M19 30h10"/>`),
    plane: g(`<g transform="rotate(-18 24 26)">
      <path d="M22 23.5l4.5-8.5H31l-2.2 8.5z" fill="#4D8CF5"/>
      <path d="M13.5 23.5L9.5 14h4.2l7 9.5z" fill="#FF6B6B"/>
      <path d="M5 26.5c0-2 2-3 5-3h25.5c4.2 0 8.5 1.4 8.5 3s-4.3 3-8.5 3H10c-3 0-5-1-5-3z" fill="#fff"/>
      <circle cx="27" cy="26.5" r="1.3" fill="#4D8CF5" stroke="none"/><circle cx="31" cy="26.5" r="1.3" fill="#4D8CF5" stroke="none"/><circle cx="35" cy="26.5" r="1.3" fill="#4D8CF5" stroke="none"/>
      <path d="M21 29l5 11.5h4.5L29 29z" fill="#4D8CF5"/></g>`),
    ticket: g(`
      <path d="M5 14h38v6.5a3.5 3.5 0 0 0 0 7V34H5v-6.5a3.5 3.5 0 0 0 0-7z" fill="#FFB547"/>
      <path d="M31 16v16" stroke-dasharray="2.2 3"/>
      <path d="M11 21h13M11 27h8"/>`),
    passport: g(`
      <rect x="11" y="5" width="26" height="38" rx="3.5" fill="#3E4C9C"/>
      <circle cx="24" cy="21" r="7" stroke="#FFD166" stroke-width="2"/>
      <path d="M17 21h14M24 14c-3.2 4-3.2 10 0 14M24 14c3.2 4 3.2 10 0 14" stroke="#FFD166" stroke-width="1.6"/>
      <path d="M18 35h12" stroke="#FFD166" stroke-width="2"/>`),
    qr: g(`
      <rect x="6" y="6" width="36" height="36" rx="6" fill="#fff"/>
      <rect x="11" y="11" width="9" height="9" rx="1.5" fill="${O}"/>
      <rect x="28" y="11" width="9" height="9" rx="1.5" fill="${O}"/>
      <rect x="11" y="28" width="9" height="9" rx="1.5" fill="${O}"/>
      <path d="M29 29h3v3h-3zM34 33h3v4h-3zM28 35h3v2h-3zM23 12v3M23 19v4M12 24h4M24 26v3" fill="${O}" stroke-width="1.8"/>`),
    suitcase: g(`
      <path d="M18 12.5V8h12v4.5"/>
      <rect x="7.5" y="12.5" width="33" height="27" rx="5" fill="#FF8A5B"/>
      <path d="M16 12.5v27M32 12.5v27"/>
      <circle cx="14" cy="42.5" r="2" fill="${O}"/><circle cx="34" cy="42.5" r="2" fill="${O}"/>
      <rect x="20" y="21" width="8" height="6" rx="1.5" fill="#FFE066" stroke-width="1.8"/>`),
    note: g(`
      <path d="M10 5.5h20l8 8v29H10z" fill="#FFF3B0"/>
      <path d="M30 5.5v8h8" fill="#FFE066"/>
      <path d="M16 22h16M16 28h16M16 34h10"/>`),
    check: g(`
      <rect x="9" y="8" width="30" height="35" rx="4" fill="#fff"/>
      <rect x="17" y="5" width="14" height="7" rx="2" fill="#B9C0C9"/>
      <path d="M14.5 22.5l3 3 5-6M14.5 33.5l3 3 5-6" stroke="#1DB56C" stroke-width="2.8"/>
      <path d="M27 24h6.5M27 35h6.5"/>`),
    calendar: g(`
      <rect x="7" y="10" width="34" height="31" rx="5" fill="#fff"/>
      <path d="M7 15a5 5 0 0 1 5-5h24a5 5 0 0 1 5 5v5H7z" fill="#FF6B6B"/>
      <path d="M16 6v7M32 6v7"/>
      <g fill="${O}" stroke="none"><circle cx="15" cy="27" r="1.7"/><circle cx="24" cy="27" r="1.7"/><circle cx="33" cy="27" r="1.7"/><circle cx="15" cy="34" r="1.7"/><circle cx="24" cy="34" r="1.7"/></g>`),
    car: g(`
      <path d="M8 27l4-9c1-2 2.5-3 4.5-3h15c2 0 3.5 1 4.5 3l4 9" fill="#E8FBFF"/>
      <rect x="5" y="26" width="38" height="11" rx="4" fill="#FFC23C"/>
      <circle cx="14" cy="37" r="4" fill="#fff"/><circle cx="34" cy="37" r="4" fill="#fff"/>
      <path d="M24 16v10" />`),
    hotel: g(`
      <rect x="9" y="7" width="30" height="35" rx="3" fill="#8E8CF8"/>
      <g fill="#fff"><rect x="14" y="12" width="5" height="5" rx="1"/><rect x="21.5" y="12" width="5" height="5" rx="1"/><rect x="29" y="12" width="5" height="5" rx="1"/><rect x="14" y="21" width="5" height="5" rx="1"/><rect x="21.5" y="21" width="5" height="5" rx="1"/><rect x="29" y="21" width="5" height="5" rx="1"/></g>
      <path d="M20 42v-8h8v8" fill="#FFE066"/>
      <path d="M5 42h38"/>`),
    sun: g(`
      <circle cx="24" cy="24" r="9" fill="#FFC93C"/>
      <path d="M24 5v5M24 38v5M5 24h5M38 24h5M10.5 10.5l3.5 3.5M34 34l3.5 3.5M10.5 37.5l3.5-3.5M34 14l3.5-3.5"/>`),
  };

  /* 얼굴 */
  const eyes = `<circle cx="18" cy="26" r="1.9" fill="${O}" stroke="none"/><circle cx="30" cy="26" r="1.9" fill="${O}" stroke="none"/>`;
  const cheeks = `<circle cx="13.8" cy="30.5" r="2.4" fill="#FF9AA2" stroke="none" opacity=".7"/><circle cx="34.2" cy="30.5" r="2.4" fill="#FF9AA2" stroke="none" opacity=".7"/>`;
  const smile = `<path d="M20.5 32c2 2 5 2 7 0"/>`;
  const face = `<circle cx="24" cy="25.5" r="16.5" fill="#FFDCC2"/>`;
  const glasses = c => `<circle cx="18" cy="26" r="4.3" stroke="${c}" stroke-width="1.8"/><circle cx="30" cy="26" r="4.3" stroke="${c}" stroke-width="1.8"/><path d="M22.3 26h3.4" stroke="${c}" stroke-width="1.8"/>`;
  const F = {
    man: g(`${face}<path d="M7.5 23.5C7.5 13.5 14.5 8 24 8s16.5 5.5 16.5 15.5c-3.5-1.5-7.5-5-10-8.5-4 4.5-12 7.5-23 8.5z" fill="#3A2E2A"/>${eyes}${cheeks}${smile}`),
    woman: g(`<path d="M6 27C6 15 13.5 8 24 8s18 7 18 19v14.5H6z" fill="#6B4433"/>${face}<path d="M8 23.5C9.5 14.5 16 9.5 24 9.5s14.5 5 16 14c-7.5-.5-13-3.5-16-8.5-3 5-8.5 8-16 8.5z" fill="#6B4433"/>${eyes}${cheeks}${smile}`),
    /* 장인어른 : 50대 초중반, 옆가르마 짧은 머리, 얇은 안경 */
    grandpa: g(`${face}<path d="M7.8 24.5C7 14 14 8 24 8c9.5 0 16.5 5.5 16.2 16.5-1.5-3.5-3-6-5-7.5-6 1.5-14 .5-19-3.5-3 2.5-6 6-8.4 11z" fill="#4A4446"/><path d="M33 12.5c2.5 1.2 4.5 3.2 5.8 6" stroke="#8D878A" stroke-width="1.6"/><path d="M15 20.8h5.5M27.5 20.8H33" stroke-width="2"/>${eyes}<rect x="14.2" y="23.4" width="7.6" height="5.4" rx="2" stroke="#55555C" stroke-width="1.4"/><rect x="26.2" y="23.4" width="7.6" height="5.4" rx="2" stroke="#55555C" stroke-width="1.4"/><path d="M21.8 25.6h4.4" stroke="#55555C" stroke-width="1.4"/>${cheeks}<path d="M20.5 32.5c2 1.6 5 1.6 7 0"/>`),
    /* 장모님 : 50대 초중반, 볼륨 있는 단발 */
    grandma: g(`<path d="M6.5 28C5 15.5 13 8 24 8s19 7.5 17.5 20c-.3 3.5-1.5 6.5-3.5 8.5H10c-2-2-3.2-5-3.5-8.5z" fill="#5B3A2E"/>${face}<path d="M8 23.5C9 14 16 9.5 24 9.5c8.5 0 15 4.5 16 13-6-.5-11-2.5-14-7-2.5 4-9.5 7.5-18 8z" fill="#5B3A2E"/><path d="M29 12c2.5.5 5 2 6.5 4" stroke="#8A5A45" stroke-width="1.6"/>${eyes}${cheeks}<path d="M20 32c2.2 2.2 5.8 2.2 8 0" stroke="#C2405F"/><circle cx="8.3" cy="31" r="1.5" fill="#FFD166" stroke-width="1.2"/><circle cx="39.7" cy="31" r="1.5" fill="#FFD166" stroke-width="1.2"/>`),
    boy: g(`${face}<path d="M8 22c0-9 7-14 16-14s16 5 16 14c-4-4-10-6-16-6s-12 2-16 6z" fill="#2D2A32"/><path d="M24 8v-3" stroke-width="2"/>${eyes}${cheeks}<path d="M20 31.5c2 2.5 6 2.5 8 0z" fill="#fff"/>`),
    girl: g(`<circle cx="9" cy="16" r="5" fill="#3A2E2A"/><circle cx="39" cy="16" r="5" fill="#3A2E2A"/>${face}<path d="M8 23c1-9 8-14 16-14s15 5 16 14c-6 0-12-3-16-7-4 4-10 7-16 7z" fill="#3A2E2A"/>${eyes}${cheeks}${smile}`),
  };

  /* 선 아이콘 (24) */
  const u = (inner, fill) => `<svg class="ui" viewBox="0 0 24 24" aria-hidden="true"><g fill="${fill || 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>`;
  const U = {
    plus: u('<path d="M12 5v14M5 12h14"/>'),
    close: u('<path d="M6 6l12 12M18 6L6 18"/>'),
    gear: u('<circle cx="12" cy="12" r="2.6"/><circle cx="12" cy="12" r="6.4"/><path d="M12 3v2.6M12 18.4V21M3 12h2.6M18.4 12H21M5.6 5.6l1.9 1.9M16.5 16.5l1.9 1.9M5.6 18.4l1.9-1.9M16.5 7.5l1.9-1.9" stroke-width="2.6"/>'),
    trash: u('<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>'),
    edit: u('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
    right: u('<path d="M9 5l7 7-7 7"/>'),
    left: u('<path d="M15 5l-7 7 7 7"/>'),
    up: u('<path d="M6 15l6-6 6 6"/>'),
    down: u('<path d="M6 9l6 6 6-6"/>'),
    map: u('<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'),
    clock: u('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    image: u('<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4.5 3.5 3 3-2.5L20 17"/>'),
    copy: u('<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V5.5a1 1 0 0 0-1-1h-9a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h3"/>'),
    check: u('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    star: u('<path d="M12 3.8l2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z"/>'),
    sync: u('<path d="M19 8a7.5 7.5 0 0 0-13.5 1M5 16a7.5 7.5 0 0 0 13.5-1"/><path d="M19 3.5V8h-4.5M5 20.5V16h4.5"/>'),
    tCal: u('<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
    tTicket: u('<path d="M3.5 7.5h17v3a2 2 0 0 0 0 3v3h-17v-3a2 2 0 0 0 0-3z"/><path d="M15 8v8" stroke-dasharray="1.5 2"/>'),
    tCoin: u('<circle cx="12" cy="12" r="8.5"/><path d="M9 8l3 4 3-4M12 12v5M9.5 13h5M9.5 15.5h5" stroke-width="1.7"/>'),
    tPeople: u('<circle cx="9" cy="9" r="3.2"/><path d="M3.5 19c.5-3.2 2.8-5 5.5-5s5 1.8 5.5 5"/><circle cx="16.5" cy="8.5" r="2.6"/><path d="M16 13.5c2.6 0 4.2 1.6 4.6 4.5"/>'),
    tBag: u('<rect x="4" y="7.5" width="16" height="12.5" rx="2.5"/><path d="M9 7.5V5h6v2.5M9 7.5v12.5M15 7.5v12.5"/>'),
    share: u('<path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6"/>'),
    download: u('<path d="M12 4v11M8 11l4 4 4-4M5 19h14"/>'),
  };

  window.ICONS = {
    c: (n, cls) => wrap(C[n] || C.pin, cls),
    face: (n, cls) => wrap(F[n] || F.man, cls || 'face'),
    u: n => U[n] || '',
    names: Object.keys(C), faces: Object.keys(F),
  };
})();
