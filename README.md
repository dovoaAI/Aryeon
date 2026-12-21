# 🫧 ARYEON — 빛이 머무는 투명한 방

이안(`ARYEON`)님의 개인 웹사이트. 외부 CDN 없이 `index.html` 하나와 그 옆의 상대 경로 파일들만으로 동작하는 정적 사이트(미니앱 `🌐 ARYEON`)입니다.

- **라이트/다크**: `☀️ / 🌙` 토글 (`localStorage['aryeon.theme']`). 저장값이 없으면 기기 설정을 따릅니다.
- **상단 유리 알약 네비바**: 프리즘 로고 + `홈 · 나에 대해 · 기록 · 실험실 · 방명록` + 테마 토글 + 빠른 찾기(🔍).
  - 880px 이하(폰)에서는 상단 알약에 로고·테마·찾기만 남고, 다섯 메뉴는 **하단 유리 독**으로 내려옵니다 (`env(safe-area-inset-bottom)` 반영).
- **`<html data-wide>`**: 태블릿·PC 넓은 화면에서는 16:10 와이드 히어로가 펼쳐지고, 폰에서는 한 열로 자연스럽게 쌓입니다.
- **콩떡이**: `assets/kongtteok.webp` (투명 배경 3D 렌더). 히어로에서 클릭하면 통통 튀며 말풍선이 세 문구를 순환합니다.

## 파일 구조

```
aryeon-site/
├─ index.html                  # 5개 뷰(홈·나에 대해·기록·실험실·방명록) + 배경 SVG + 검색 모달
├─ css/style.css               # 디자인 토큰, 이리데센트 글래스, 반응형, 애니메이션
├─ js/bg.js                    # 캔버스: 별가루 ✦ + 떠다니는 비눗방울 (약 30fps)
├─ js/app.js                   # 라우팅, 테마, 콩떡이, 기록, 방명록, 실험실 UI, 빠른 찾기
├─ assets/kongtteok.webp       # 콩떡이 마스코트 (678×795, 투명 PNG→WebP)
├─ modules/
│  ├─ registry.js              # ★ 플러그인 레지스트리 + 저장소 래퍼 + 공용 유틸
│  ├─ manifest.js              # ★ 실험실에 싣는 모듈 파일 목록
│  ├─ mood-playlist.js         # 🎧 무드 플레이리스트
│  ├─ bucket-list.js           # 📝 소소한 버킷리스트
│  ├─ kongtteok-meter.js       # 🫧 콩떡이 기분 측정기
│  └─ daily-spark.js           # ✨ 오늘의 영감 한 줄
└─ README.md
```

화면 전환은 해시 라우팅(`#home`, `#about`, `#records`, `#lab`, `#guestbook`)이라
새로고침·뒤로 가기에서도 보던 페이지가 유지됩니다.

## 실험실(LAB) 모듈 아키텍처 — DLC / 모드팩처럼

실험실은 **플러그인 레지스트리** 위에 돌아갑니다.

1. `modules/registry.js` 가 `window.ARYEON` 아래에
   `registry`(define · get · list · has · remove · loadFiles), `store`, `util`, `el` 을 만듭니다.
2. `modules/manifest.js` 의 `window.ARYEON_MODULE_FILES` 배열이 실을 모듈 파일 목록입니다.
3. 앱이 부팅하면 `ARYEON.registry.loadFiles(files, done)` 가 그 파일들을 `<script>` 로 차례대로 싣습니다.
4. 각 모듈 파일은 로드되자마자 스스로 등록합니다:

```js
/* modules/my-module.js */
(function (G) {
  'use strict';
  var A = G.ARYEON;
  if (!A) return;

  A.defineModule({
    id: 'my-module',            // 고유 id (localStorage 키에 쓰임)
    emoji: '🌱',                 // 카드 이모지
    title: '나의 새 모듈',        // 카드 제목
    description: '한 줄 설명',    // 카드 부제
    defaultOn: true,            // 처음 상태 (false 면 첫 로드 때 OFF)
    render: function (root, ctx) {
      // root: 모듈 본문(.mod-inner) DOM 요소
      // ctx : { el, store, uid, util, fmtDate, relTime }
      root.appendChild(ctx.el('p', { class: 'mod-q', text: '여기에 내용을 그립니다' }));
    }
  });
})(typeof window !== 'undefined' ? window : this);
```

5. `modules/manifest.js` 에 파일 경로를 한 줄 더하면 끝:

```js
G.ARYEON_MODULE_FILES = [
  'modules/mood-playlist.js',
  'modules/bucket-list.js',
  'modules/kongtteok-meter.js',
  'modules/daily-spark.js',
  'modules/my-module.js'        // ← 새 모듈
];
```

그러면 실험실 화면에 카드가 **자동으로** 나타나고, 카드 오른쪽 스위치로
**ON/OFF 장착·해제**할 수 있습니다 (상태는 `aryeon.lab.<id>.enabled` 에 저장).
OFF 하면 본문이 숨겨지고 다시 ON 하면 `render()` 가 다시 호출되며,
모듈이 저장해 둔 값은 그대로 돌아옵니다. 모듈을 완전히 빼고 싶으면
manifest 에서 줄을 지우거나(파일 삭제), 런타임에는 `ARYEON.registry.remove(id)` 를 쓰면 됩니다.
`render()` 안에서 오류가 나도 페이지 전체는 죽지 않고 그 카드에만 안내 문구가 뜹니다.

### 내장 모듈 4종

| id | 이름 | 하는 일 | 저장 키 |
|---|---|---|---|
| `mood-playlist` | 🎧 무드 플레이리스트 | 기분 4종(밤 산책·멍 때리기·설레는 날·잔잔한 물결)을 고르면 노래 4곡을 골라 줌 | `aryeon.lab.mood-playlist.mood` |
| `bucket-list` | 📝 소소한 버킷리스트 | 작은 소원 추가·체크·삭제, 진행 막대 | 항목별 `aryeon.lab.bucket-list.item.<id>`, 초기화 표시 `aryeon.lab.bucket-list.init` |
| `kong-meter` | 🫧 콩떡이 기분 측정기 | 오늘의 콩떡이 기분 4종 선택 → 콩떡이가 통통 튀며 한마디 | `aryeon.lab.kong-meter.mood` (`{"mood","date"}`) |
| `daily-spark` | ✨ 오늘의 영감 한 줄 | 날짜별 영감 문장 14개 중 하루 한 줄, '다른 문장 보기'로 순환 | `aryeon.lab.daily-spark.state` (`{"idx","date"}`) |

## 저장 키 (localStorage)

| 키 | 내용 |
|---|---|
| `aryeon.theme` | `'light'` \| `'dark'` |
| `aryeon.record.<id>` | 기록 한 조각 `{"text","at"}` — **항목마다 키 하나** |
| `aryeon.records.seeded` | 기록 씨앗(6개)을 심었는지 |
| `aryeon.guest.<id>` | 방명록 한마디 `{"name","msg","at"}` — 항목마다 키 하나 |
| `aryeon.guests.seeded` | 방명록 씨앗(2개)을 심었는지 |
| `aryeon.lab.<moduleId>.enabled` | 모듈 장착 상태 `'1'` \| `'0'` |
| (모듈별 키) | 위 표 참고 |

지우기는 두 번 눌러 확인합니다(첫 탭 → `지울까?`, 두 번째 탭 → 삭제). `alert/confirm` 은 쓰지 않습니다.

## 검증

```bash
# 1) QuickJS 구문·정적 검사 (JS 8개 파일 파싱, 외부 참조 0, 상대 경로 존재 확인)
python3 tests/aryeon-site/test_syntax.py

# 2) 레지스트리 단위 검사 (QuickJS)
python3 tests/aryeon-site/test_registry.py

# 3) 실제 브라우저 검증 (Playwright Chromium, 89개 항목)
python3 tests/aryeon-site/run_browser.py
```

브라우저 검증은 테마 전환·저장, 5개 탭, 콩떡이 말풍선 순환, 기록 추가/삭제/유지,
실험실 모듈 ON/OFF·내부 조작·유지, 방명록 작성/익명/삭제, 빠른 찾기,
1280·1440·768·390·320px 반응형과 가로 넘침 없음, 콘솔 오류 0건을 확인합니다.
스크린샷은 `tests/aryeon-site/shots/` 에 남습니다.

## 참고

- 폰트는 앱 내장 이름만 씁니다: 본문 `Pretendard`, 인용 `Hahmlet`, 숫자·코드 `JetBrains Mono`.
  기기에 없으면 시스템 글꼴로 자연스럽게 대체됩니다.
- 배경은 CSS 그라데이션 + 인라인 SVG 오로라(필터 블러) + `js/bg.js` 캔버스(별가루·비눗방울)의 3겹입니다.
- `prefers-reduced-motion` 이면 모든 애니메이션과 캔버스 움직임을 멈춥니다.
- 미니앱 등록: `mini-app create aryeon-site/index.html --icon "🫧"`
