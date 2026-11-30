# 구마모토 가족여행 앱웹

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
- http://localhost:8090/?server=1 → 가짜 서버로 동기화 시험. 두 번째 기기는 http://127.0.0.1:8090/?server=1 (저장 공간이 따로라 다른 휴대폰처럼 동작)

## 배포 (처음 한 번)

1. 서버 : `server` 폴더에서 `clasp create --type sheets --title "구마모토 가족여행"` → `clasp push` → 편집기에서 `setup` 한 번 실행(권한 허용) → `clasp create-deployment` (웹 앱, 나로 실행, 모든 사용자)
2. 배포 주소를 `js/config.js`의 `API_URL`에 넣기
3. GitHub 저장소에 올리고 Pages 켜기 → 주소를 가족에게 공유
4. 처음 들어간 사람이 가족 비밀번호(숫자 4~8자리) 정함. 잊으면 편집기에서 `resetPin` 실행

## 배포된 곳 (2026-11-30)

- 사이트 : https://geunzero1217.github.io/family-trip/ (저장소 `geunzero1217/family-trip`, 브랜치 `main`, 폴더 `/`)
- 구글 시트 "구마모토 가족여행" `10GqKmzVicHKWtjiIbmliyW3YAAuUnlp5qojg4rRTws0` (개인 구글 계정)
- Apps Script ID `19kBjw-DSQnreAx_Q2NA1oSgswH2rBFX782I_b-n5ISvQ0Mj0pMRBZtxy`
- 웹 앱 배포 ID `AKfycbwoo1kP2hmx2Au33LNrOWQDKj0hfiEnD1v0d5DbLas9PpMxFw2dAmVque1OjU6dbtiR1w`
- 서버 고친 뒤 : `cd server` → `clasp push --force` → `clasp create-deployment -i 위 배포ID --description "내용"`

## 주의

- 저장소가 공개여도 코드만 공개. 일정, QR, 여권 사진은 구글 시트에만 있고 가족 비밀번호가 있어야 읽힘
- 사이트 고친 뒤에는 `sw.js`의 `CACHE` 이름을 바꿔야 휴대폰에 새 버전이 빨리 반영됨
- 서버 고친 뒤에는 `clasp push` 후 `clasp create-deployment -i 배포ID`로 같은 주소 유지
