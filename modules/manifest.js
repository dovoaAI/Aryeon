/* ============================================================
   ARYEON · modules/manifest.js
   실험실(LAB)에 실어 둘 모듈 파일 목록.

   ▶ 새 모듈을 붙이는 방법
     1) modules/ 폴더에 새 .js 파일을 만든다.
        (window.ARYEON.defineModule({ id, emoji, title, description, render })
         를 호출하는 파일 — 자세한 형식은 README.md 참고)
     2) 이 목록에 파일 경로를 한 줄 더한다.
   그러면 실험실 화면에 카드가 자동으로 나타나고, 스위치로 ON/OFF 할 수 있다.
   모듈을 빼고 싶으면 이 목록에서 한 줄 지우면 된다.
   ============================================================ */
(function (G) {
  'use strict';
  G.ARYEON_MODULE_FILES = [
    'modules/mood-playlist.js',   /* 🎧 무드 플레이리스트 */
    'modules/bucket-list.js',     /* 📝 소소한 버킷리스트 */
    'modules/kongtteok-meter.js', /* 🫧 콩떡이 기분 측정기 */
    'modules/daily-spark.js'      /* ✨ 오늘의 영감 한 줄 */
  ];
})(typeof window !== 'undefined' ? window : this);
