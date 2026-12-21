/* ============================================================
   ARYEON · modules/kongtteok-meter.js
   🫧 콩떡이 기분 측정기 — 오늘의 콩떡이 기분을 골라 주면
   콩떡이가 통통 튀며 한마디 해 준다.
   저장: aryeon.lab.kong-meter.mood  =  {"mood":"sparkle","date":"2026-12-22"}
   ============================================================ */
(function (G) {
  'use strict';
  var A = G.ARYEON;
  if (!A) return;

  var KEY = 'aryeon.lab.kong-meter.mood';
  var MOODS = [
    {
      id: 'sparkle', label: '반짝반짝 ✨', tip: '반짝반짝 모드',
      reply: '콩떡이 눈이 별처럼 반짝반짝! 오늘 기분은 최고인가 봐 ✨'
    },
    {
      id: 'cloud', label: '나른나른 ☁️', tip: '나른나른 모드',
      reply: '구름처럼 몽글몽글 늘어져 있어. 오늘은 조금 느리게 가도 괜찮아 ☁️'
    },
    {
      id: 'bubble', label: '몽글몽글 🫧', tip: '몽글몽글 모드',
      reply: '머릿속에 비눗방울이 동글동글 떠다니는 중! 좋은 생각이 곧 퐁 하고 올라올지도 🫧'
    },
    {
      id: 'telescope', label: '호기심 폭발 🔭', tip: '호기심 폭발 모드',
      reply: '새싹이 쭉 올라갈 만큼 궁금한 게 많아진 날! 뭐든 같이 찾아보자 🔭'
    }
  ];

  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }

  A.defineModule({
    id: 'kong-meter',
    emoji: '🫧',
    title: '콩떡이 기분 측정기',
    description: '오늘 콩떡이의 기분을 골라 주면, 콩떡이가 대신 말해 줘.',
    defaultOn: true,
    render: function (root, ctx) {
      var el = ctx.el, store = ctx.store;

      var saved = null;
      try {
        var raw = store.get(KEY);
        if (raw) {
          var o = JSON.parse(raw);
          if (o && MOODS.some(function (m) { return m.id === o.mood; })) saved = o;
        }
      } catch (e) { saved = null; }

      var img = el('img', { src: 'assets/kongtteok.webp', alt: '콩떡이', width: '104', height: '122', draggable: 'false' });
      var todayEl = el('p', { class: 'km-today' });
      var replyEl = el('p', { class: 'km-reply', 'aria-live': 'polite' });
      var chipsEl = el('div', { class: 'km-chips', role: 'group', 'aria-label': '오늘 콩떡이 기분 고르기' });

      function findMood(id) {
        return MOODS.filter(function (m) { return m.id === id; })[0] || null;
      }

      function paint(animate) {
        var mood = saved ? findMood(saved.mood) : null;
        var isToday = saved && saved.date === todayKey();
        todayEl.textContent = '';
        todayEl.appendChild(G.document.createTextNode(mood ? (isToday ? '오늘의 콩떡이 · ' : '최근 콩떡이 · ') : '오늘의 콩떡이 · '));
        todayEl.appendChild(el('span', { text: mood ? mood.tip : '아직 모름' }));

        if (mood) {
          replyEl.textContent = mood.reply;
        } else {
          replyEl.textContent = '지금 콩떡이의 기분을 골라 줘! 오늘 하루 어때?';
        }

        chipsEl.textContent = '';
        MOODS.forEach(function (m) {
          var on = !!(mood && m.id === mood.id && isToday);
          chipsEl.appendChild(el('button', {
            type: 'button',
            class: 'chip' + (on ? ' is-on' : ''),
            'aria-pressed': on ? 'true' : 'false',
            text: m.label,
            onclick: function () {
              saved = { mood: m.id, date: todayKey() };
              store.set(KEY, JSON.stringify(saved));
              paint(true);
              img.classList.remove('km-boop');
              void img.offsetWidth;
              img.classList.add('km-boop');
            }
          }));
        });

        if (animate) {
          replyEl.classList.remove('fade-in');
          void replyEl.offsetWidth;
          replyEl.classList.add('fade-in');
        }
      }

      img.addEventListener('animationend', function () { img.classList.remove('km-boop'); });

      root.appendChild(el('div', { class: 'km' }, [
        el('div', { class: 'km-art' }, [img]),
        el('div', { class: 'km-talk' }, [todayEl, replyEl, chipsEl])
      ]));
      paint(false);
    }
  });
})(typeof window !== 'undefined' ? window : this);
