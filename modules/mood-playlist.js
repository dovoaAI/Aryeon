/* ============================================================
   ARYEON · modules/mood-playlist.js
   🎧 무드 플레이리스트 — 지금 기분에 맞는 노래 네 곡을 골라 준다.
   저장: aryeon.lab.mood-playlist.mood
   ============================================================ */
(function (G) {
  'use strict';
  var A = G.ARYEON;
  if (!A) return;

  var KEY = 'aryeon.lab.mood-playlist.mood';
  var MOODS = [
    {
      id: 'night', label: '🌙 밤 산책',
      line: '조용한 골목, 스치는 바람과 함께 걷기 좋은 노래들.',
      tracks: [
        ['Square (2017)', '백예린'],
        ['주저하는 연인들을 위해', '잔나비'],
        ['나랑 아니면', '검정치마'],
        ['난춘', '새소년']
      ]
    },
    {
      id: 'daze', label: '☁️ 멍 때리기',
      line: '아무것도 안 해도 좋은, 느긋하게 흘러가는 노래들.',
      tracks: [
        ['가리워진 길', '유재하'],
        ['3108', '하현상'],
        ['한계', '백예린'],
        ['서른 즈음에', '김광석']
      ]
    },
    {
      id: 'flutter', label: '✨ 설레는 날',
      line: '가볍게 발걸음이 빨라지는 날의 노래들.',
      tracks: [
        ['팔레트 (feat. G-DRAGON)', '아이유'],
        ['우주를 줄게', '볼빨간사춘기'],
        ['폰서트', '10cm'],
        ['양화대교', '자이언티']
      ]
    },
    {
      id: 'wave', label: '🌊 잔잔한 물결',
      line: '마음을 수평선처럼 고르게 만들어 주는 노래들.',
      tracks: [
        ['먼지가 되어', '김광석'],
        ['사랑하기 때문에', '유재하'],
        ['우리의 밤', '백예린'],
        ['파도', '새소년']
      ]
    }
  ];

  A.defineModule({
    id: 'mood-playlist',
    emoji: '🎧',
    title: '무드 플레이리스트',
    description: '지금 마음에 맞는 노래 네 곡을 골라 주는 작은 주크박스.',
    defaultOn: true,
    render: function (root, ctx) {
      var el = ctx.el, store = ctx.store;
      var saved = store.get(KEY, MOODS[0].id);
      if (!MOODS.some(function (m) { return m.id === saved; })) saved = MOODS[0].id;

      var chips = el('div', { class: 'mood-chips', role: 'group', 'aria-label': '오늘의 기분 고르기' });
      var stage = el('div', { class: 'mood-stage', 'aria-live': 'polite' });

      function draw() {
        chips.textContent = '';
        MOODS.forEach(function (m) {
          var on = m.id === saved;
          chips.appendChild(el('button', {
            type: 'button',
            class: 'chip mood-chip' + (on ? ' is-on' : ''),
            'aria-pressed': on ? 'true' : 'false',
            text: m.label,
            onclick: function () {
              if (saved === m.id) return;
              saved = m.id;
              store.set(KEY, saved);
              draw();
            }
          }));
        });

        stage.textContent = '';
        stage.classList.remove('fade-in');
        void stage.offsetWidth;
        stage.classList.add('fade-in');

        var mood = MOODS.filter(function (m) { return m.id === saved; })[0] || MOODS[0];
        stage.appendChild(el('p', { class: 'mood-line', text: mood.line }));
        var ol = el('ol', { class: 'mood-tracks' });
        mood.tracks.forEach(function (t, i) {
          ol.appendChild(el('li', { class: 'mood-track' }, [
            el('span', { class: 'track-no', 'aria-hidden': 'true', text: ('0' + (i + 1)).slice(-2) }),
            el('span', { class: 'track-meta' }, [
              el('strong', { class: 'track-title', text: t[0] }),
              el('span', { class: 'track-artist', text: t[1] })
            ])
          ]));
        });
        stage.appendChild(ol);
      }

      root.appendChild(el('p', { class: 'mod-q', text: '지금 기분은 어느 쪽이야?' }));
      root.appendChild(chips);
      root.appendChild(stage);
      draw();
    }
  });
})(typeof window !== 'undefined' ? window : this);
