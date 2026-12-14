# 여행 플래너 (가족여행 앱웹 : 구마모토, 칭다오)

가족 4명(나, 아내, 장인어른, 장모님)이 아이폰과 갤럭시에서 같이 보고 고치는 여행 일정 사이트. 트리플 같은 구성.

- 여행 : 구마모토 2027-01-08 (금) ~ 01-11 (월), 3박 4일. 에어로케이 청주 RF362 (가는 편), RF361 (오는 편)
- 화면 : 일정 (가고 싶은 곳 + 1~4일차 타임라인), 예약 (항공권, 숙소, 기타), 비용 (엔/원, 환율, 1인당, 낸 사람별), 여행자 (비짓재팬 QR, 여권 사진), 준비 (준비물 체크, 공유 메모)
- 환율 : 날짜마다 `rate-YYYY-MM-DD` 항목 하나. 그날 처음 연 기기가 open.er-api.com(실패 시 jsdelivr currency-api)에서 불러와 공유, 그날은 고정. 지출은 쓴 날(일차 날짜, 여행 전은 입력한 날) 환율로 원화 계산. 비용 탭에서 오늘 환율 직접 수정 가능
- 아이콘과 얼굴 그림은 `js/icons.js`에 직접 그린 SVG (이모지 안 씀)

## 파일

| 경로 | 내용 |
|---|---|
| `index.html`, `css/app.css` | 화면, 디자인 |
| `js/config.js` | 서버 주소 `API_URL`. 비면 이 기기에만 저장 |
| `js/store.js` | 저장(localStorage), 사진(IndexedDB, 인터넷 없어도 QR 열림), 서버 동기화(20초마다, 항목별 마지막 수정 우선) |
| `js/app.js` | 화면 전체. 처음 데이터(`seed`)도 여기 |
| `sw.js`, `manifest.webmanifest`, `img/` | 홈 화면 추가, 오프라인 |
| `server/Code.gs`, `server/appsscript.json` | 구글 시트에 붙는 Apps Script 서버 |
| `dev-server.js` | 로컬 미리보기 + 가짜 서버(`/api`) |

## 로컬 테스트

- `node dev-server.js 8090` → http://localhost:8090 (이 기기에만 저장)
- http://localhost:8090/?server=1#k=localtestkey0000 → 가짜 서버(/api)로 동기화 시험 (실제 서버는 안 건드림). 두 번째 기기는 127.0.0.1:8090 같은 주소

## 배포 (처음 한 번)

1. 서버 : `server` 폴더에서 `clasp create --type sheets --title "구마모토 가족여행"` → `clasp push` → 편집기에서 `setup` 한 번 실행(권한 허용) → `clasp create-deployment` (웹 앱, 나로 실행, 모든 사용자)
2. 배포 주소를 `js/config.js`의 `API_URL`에 넣기
3. GitHub 저장소에 올리고 Pages 켜기 → 주소를 가족에게 공유
4. 접근은 비밀번호 대신 가족 링크 `사이트주소#k=열쇠`. 열쇠는 `server/key.gs`(gitignore, clasp로 서버에만 올라감). 링크를 한 번 열면 기기에 저장되고 주소창에서는 지워짐. 설정의 "가족 링크 공유"가 열쇠 붙은 링크를 만듦. 열쇠를 바꾸면 예전 링크는 막힘 (key.gs 수정 후 clasp push, 배포)

## 배포된 곳 (2026-11-30)

- 사이트 : https://geunzero1217.github.io/family-trip/ (저장소 `geunzero1217/family-trip`, 브랜치 `main`, 폴더 `/`)
- 구글 시트 "구마모토 가족여행" `10GqKmzVicHKWtjiIbmliyW3YAAuUnlp5qojg4rRTws0` (개인 구글 계정)
- Apps Script ID `19kBjw-DSQnreAx_Q2NA1oSgswH2rBFX782I_b-n5ISvQ0Mj0pMRBZtxy`
- 웹 앱 배포 ID `AKfycbwoo1kP2hmx2Au33LNrOWQDKj0hfiEnD1v0d5DbLas9PpMxFw2dAmVque1OjU6dbtiR1w`
- 서버 고친 뒤 : `cd server` → `clasp push --force` → `clasp create-deployment -i 위 배포ID --description "내용"`

## 주의

- 저장소가 공개여도 코드만 공개. 일정, QR, 여권 사진은 구글 시트에만 있고 가족 링크 열쇠가 있어야 읽힘. 열쇠를 저장소, 이 문서에 쓰지 말 것
- 지도 : 구글 지도 API 키(Maps JavaScript, Places API (New), Maps Embed 3개만 허용, 웹사이트 `https://geunzero1217.github.io/*`, `http://localhost:8090/*`만 허용)
  - 구글 클라우드 프로젝트 `family-trip-maps-516311` (무료 체험 크레딧), 키 이름 "Maps Platform API Key"
  - 키 값은 저장소에 없음 : `server/key.gs`의 `MAPS_KEY` → 서버 ping 응답(mapsKey) → 기기 localStorage `kmj.mapsKey` (`js/gmap.js`)
  - 장소 추가 : 이름 입력하면 후보 목록(Places 자동완성, 구마모토 주변 우선), 지도 안 장소 아이콘 눌러 선택 → `pid`, `lat`, `lng`, `addr` 저장. 상세 지도는 Embed API(place_id), 길찾기와 "구글 지도 앱"은 place_id로 정확히
  - 키가 없거나 막히면 예전 방식(키 없는 `maps.google.com/maps?q=...&output=embed`, 링크 붙여넣기)으로 동작
- 항공 시각 RF362 14:15→15:30, RF361 16:30→18:10 (AeroRoutes 2026-11-09 공개 일정). 예전 데이터는 `fillFlightTimes`가 한 번 채움
- 사이트 고친 뒤에는 `sw.js`의 `CACHE` 이름을 바꿔야 휴대폰에 새 버전이 빨리 반영됨
- 서버 고친 뒤에는 `clasp push` 후 `clasp create-deployment -i 배포ID`로 같은 주소 유지

## 일반 링크 비밀번호 (2026-12-06)
- 가족 링크(#k=열쇠)는 그대로 바로 열림. 열쇠 없이 들어오면(홈 화면 앱 등) 비밀번호 입력 화면
- 비밀번호는 앱 설정 > "비밀번호 정하기"에서 정함 (가족 링크로 연 기기만). 서버 스크립트 속성 `ENTRY_PW`에 소금:해시로만 저장, 원래 비밀번호는 어디에도 없음
- 맞으면 서버가 가족 열쇠를 돌려주고 그 기기에 저장. 15분 안에 5번 틀리면 15분 잠김 (CacheService `pwFails`)
- 끄기 : 설정 > 비밀번호 정하기 > 비밀번호 끄기 (또는 스크립트 속성 `ENTRY_PW` 삭제)

## 여행 여러 개 (2026-12-14)
- 로컬 폴더 이름 `여행 플래너` (예전 `구마모토 여행`). 저장소 이름 `family-trip`은 그대로 (장인어른, 장모님 링크 유지)
- 서버 : `key.gs`의 `TRIPS = { kumamoto: FAMILY_KEY, qingdao: '...' }`. 열쇠로 여행을 고름. 구마모토는 예전 탭(`items`, `files`), 다른 여행은 `qingdao_items`처럼 앞에 여행 이름
- 일반 링크 비밀번호는 여행마다 따로 (스크립트 속성 `ENTRY_PW`, `ENTRY_PW_qingdao`). 비밀번호 화면에서 맞는 여행을 모두 목록에 추가
- 링크 : 구마모토 `#k=열쇠` (예전 그대로), 다른 여행 `#t=qingdao&k=열쇠`. `&me=per-me`면 누구세요 건너뜀
- 앱 : `tp.trips`에 여행 목록, 지금 여행은 sessionStorage `tp.cur`. 여행 2개 이상이면 앱을 켤 때 여행 목록부터. 저장 이름은 구마모토 `kmj.`, 다른 여행 `tp.여행이름.`
- 여행 정보(`trip` 항목) : `currency` (JPY, CNY), `country` (CN이면 고덕지도 링크, 기사님께 보여주기), `lat`, `lng` (장소 검색 중심), `cityZh`
- 고덕지도 : `uri.amap.com/marker`, `/navigation` + `coordinate=gaode&callnative=1`. 구글 좌표가 중국 안에서 고덕과 맞는 것 확인 (잔교 50m 축척)
- 여러 여행 한 번에 : `#all=kumamoto~열쇠,qingdao~열쇠&me=per-me` → 모두 추가하고 여행 목록부터. 내 링크는 폴더의 `내 링크.txt` (gitignore, 올리지 말 것)
- 로컬 흉내 서버 : 칭다오 `http://localhost:8090/?server=1#t=qingdao&k=localqingdao0000`
