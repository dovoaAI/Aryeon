/* ============================================================
   ARYEON · modules/daily-spark.js
   ✨ 오늘의 영감 한 줄 — 날마다 한 문장씩, 버튼으로 다른 문장도.
   저장: aryeon.lab.daily-spark.state  =  {"idx":3,"date":"2026-12-22"}
   ============================================================ */
(function (G) {
  'use strict';
  var A = G.ARYEON;
  if (!A) return;

  var KEY = 'aryeon.lab.daily-spark.state';
  var LINES = [
    '빛은 서두르지 않는다. 그저 머물 곳을 찾아 천천히 스며든다.',
    '작은 호기심 하나가 하루의 방향을 바꿔 놓는다.',
    '완벽하게 시작하는 것보다, 반짝이게 시작하는 편이 낫다.',
    '투명한 마음은 비어 있어서가 아니라, 있는 그대로 비추기 때문에 맑다.',
    '오늘의 나는 어제의 나보다 한 조각 더 자랐으면 좋겠다.',
    '멈춰 선 것처럼 보이는 날에도 별은 조금씩 자리를 옮긴다.',
    '우주는 넓고 우리의 하루는 짧다. 그래서 지금이 소중하다.',
    '말하지 못한 마음도 결국 문장이 될 수 있다.',
    '비눗방울은 터지기 직전이 가장 무지개빛이다.',
    '새싹은 어제보다 오늘 한 뼘 더 빛을 향해 몸을 돌린다.',
    '천천히 걷는 사람이 가장 멀리 본다.',
    '만들고 싶은 게 있다는 건, 세상과 이야기하고 싶다는 뜻이다.',
    '밤은 길지만 아이디어는 그보다 짧게 빛난다. 그러니 적어 두자.',
    '좋아하는 것들 사이에 내가 서 있다.'
  ];

  function dayIndex() {
    var d = new Date();
    var start = new Date(d.getFullYear(), 0, 0);
    var day = Math.floor((d - start) / 86400000);
    return ((day % LINES.length) + LINES.length) % LINES.length;
  }
  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }

  A.defineModule({
    id: 'daily-spark',
    emoji: '✨',
    title: '오늘의 영감 한 줄',
    description: '하루에 한 문장씩, 마음에 머무는 짧은 영감을 꺼내 줘.',
    defaultOn: true,
    render: function (root, ctx) {
      var el = ctx.el, store = ctx.store;

      var idx = dayIndex();
      try {
        var raw = store.get(KEY);
        if (raw) {
          var o = JSON.parse(raw);
          if (o && typeof o.idx === 'number' && o.idx >= 0 && o.idx < LINES.length && o.date === todayKey()) idx = o.idx;
        }
      } catch (e) { /* 기본값 사용 */ }

      var quoteEl = el('p', { class: 'spark-quote', id: 'sparkQuote', 'aria-live': 'polite' });
      var dateEl = el('span', { class: 'spark-date' });

      function paint(animate) {
        quoteEl.textContent = LINES[idx];
        var d = new Date();
        dateEl.textContent = d.getFullYear() + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + ('0' + d.getDate()).slice(-2);
        if (animate) {
          quoteEl.classList.remove('fade-in');
          void quoteEl.offsetWidth;
          quoteEl.classList.add('fade-in');
        }
      }

      var nextBtn = el('button', {
        type: 'button', class: 'chip spark-next', text: '다른 문장 보기 ✦',
        onclick: function () {
          idx = (idx + 1) % LINES.length;
          store.set(KEY, JSON.stringify({ idx: idx, date: todayKey() }));
          paint(true);
        }
      });

      root.appendChild(el('div', { class: 'spark-wrap' }, [
        el('span', { class: 'spark-mark', 'aria-hidden': 'true', text: '“' }),
        quoteEl
      ]));
      root.appendChild(el('div', { class: 'spark-foot' }, [dateEl, nextBtn]));
      paint(false);
    }
  });
})(typeof window !== 'undefined' ? window : this);
