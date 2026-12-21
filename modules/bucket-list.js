/* ============================================================
   ARYEON · modules/bucket-list.js
   📝 소소한 버킷리스트 — 작은 소원을 적고, 하나씩 지워 가는 목록.
   저장: 항목 하나당 키 하나  aryeon.lab.bucket-list.item.<id>
         초기 씨앗을 심었는지   aryeon.lab.bucket-list.init
   ============================================================ */
(function (G) {
  'use strict';
  var A = G.ARYEON;
  if (!A) return;

  var PREFIX = 'aryeon.lab.bucket-list.item.';
  var INIT = 'aryeon.lab.bucket-list.init';
  var SEEDS = [
    { text: '나만의 작은 웹사이트 만들기', done: true },
    { text: '한강에서 컵라면 먹어 보기', done: false },
    { text: '새벽 하늘 사진 한 장 남기기', done: false },
    { text: '좋아하는 문장 100개 모으기', done: false },
    { text: '미니앱 하나 더 세상에 내놓기', done: false }
  ];

  A.defineModule({
    id: 'bucket-list',
    emoji: '📝',
    title: '소소한 버킷리스트',
    description: '거창한 것 말고, 소소하게 해 보고 싶은 것들.',
    defaultOn: true,
    render: function (root, ctx) {
      var el = ctx.el, store = ctx.store, uid = ctx.uid;

      if (!store.get(INIT)) {
        SEEDS.forEach(function (s, i) {
          store.set(PREFIX + uid('bk'), JSON.stringify({ text: s.text, done: !!s.done, at: Date.now() - (SEEDS.length - i) * 1000 }));
        });
        store.set(INIT, '1');
      }

      function readAll() {
        return store.keys()
          .filter(function (k) { return k.indexOf(PREFIX) === 0; })
          .map(function (k) {
            try {
              var o = JSON.parse(store.get(k));
              if (!o || typeof o.text !== 'string') return null;
              o.key = k;
              return o;
            } catch (e) { return null; }
          })
          .filter(Boolean)
          .sort(function (a, b) { return (a.at || 0) - (b.at || 0); });
      }

      var barFill = el('span', { class: 'bk-fill' });
      var countEl = el('span', { class: 'bk-count', 'aria-live': 'polite' });
      var listEl = el('ul', { class: 'bk-list' });
      var input = el('input', {
        class: 'field input-pill', type: 'text', id: 'bkInput', maxlength: '40',
        placeholder: '해 보고 싶은 소소한 것 하나…', autocomplete: 'off',
        'aria-label': '새 버킷리스트 항목'
      });
      var form = el('form', { class: 'bk-add', novalidate: true }, [
        input,
        el('button', { class: 'btn-primary btn-small', type: 'submit', text: '추가' })
      ]);

      function updateSummary() {
        var items = readAll();
        var done = items.filter(function (x) { return x.done; }).length;
        countEl.textContent = done + ' / ' + items.length + ' 완료';
        barFill.style.width = (items.length ? Math.round(done / items.length * 100) : 0) + '%';
      }

      function makeRow(item) {
        var textEl = el('span', { class: 'bk-text', text: item.text });
        var check = el('span', { class: 'bk-check', 'aria-hidden': 'true', text: '✓' });
        var toggle = el('button', {
          type: 'button', class: 'bk-toggle', role: 'checkbox',
          'aria-checked': item.done ? 'true' : 'false',
          onclick: function () {
            var next = !(JSON.parse(store.get(item.key) || '{}').done);
            var cur = JSON.parse(store.get(item.key) || '{}');
            cur.done = next;
            store.set(item.key, JSON.stringify(cur));
            row.dataset.done = next ? 'true' : 'false';
            toggle.setAttribute('aria-checked', next ? 'true' : 'false');
            updateSummary();
          }
        }, [check, textEl]);

        var del = el('button', {
          type: 'button', class: 'entry-del bk-del', 'aria-label': '"' + item.text + '" 지우기', text: '×',
          onclick: function () {
            store.remove(item.key);
            if (row.parentNode) row.parentNode.removeChild(row);
            updateSummary();
            if (!readAll().length) renderList();
          }
        });

        var row = el('li', { class: 'bk-row', dataset: { done: item.done ? 'true' : 'false' } }, [toggle, del]);
        return row;
      }

      function renderList() {
        listEl.textContent = '';
        var items = readAll();
        if (!items.length) {
          listEl.appendChild(el('li', { class: 'bk-empty', text: '아직 비어 있어. 작은 소원부터 하나 적어 볼까? 🫧' }));
        } else {
          items.forEach(function (item) { listEl.appendChild(makeRow(item)); });
        }
        updateSummary();
      }

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var text = input.value.replace(/\s+/g, ' ').trim();
        if (!text) { input.classList.remove('shake'); void input.offsetWidth; input.classList.add('shake'); input.focus(); return; }
        var key = PREFIX + uid('bk');
        store.set(key, JSON.stringify({ text: text, done: false, at: Date.now() }));
        input.value = '';
        renderList();
        input.focus();
      });

      root.appendChild(el('div', { class: 'bk-progress-row' }, [
        el('div', { class: 'bk-bar', role: 'presentation' }, [barFill]),
        countEl
      ]));
      root.appendChild(listEl);
      root.appendChild(form);
      renderList();
    }
  });
})(typeof window !== 'undefined' ? window : this);
