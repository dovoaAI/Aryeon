/* ============================================================
   ARYEON · js/app.js
   라우팅, 테마, 콩떡이, 기록, 방명록, 실험실(모듈 레지스트리 UI), 빠른 찾기
   ============================================================ */
(function (G, D) {
  'use strict';

  var A = G.ARYEON;
  if (!A) return;
  var store = A.store, util = A.util, el = util.el, uid = util.uid;

  var ROUTES = ['home', 'about', 'records', 'lab', 'guestbook'];
  var THEME_KEY = 'aryeon.theme';
  var currentRoute = 'home';

  function $(sel, root) { return (root || D).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || D).querySelectorAll(sel)); }

  function hashStr(s) {
    var h = 5381;
    s = String(s);
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return Math.abs(h);
  }

  function showNote(node, text) {
    if (!node) return;
    node.textContent = text;
    node.classList.add('is-show');
    if (node._aryeonTimer) clearTimeout(node._aryeonTimer);
    node._aryeonTimer = setTimeout(function () { node.classList.remove('is-show'); }, 2600);
  }

  function bumpClass(node, cls) {
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
  }

  /* ============================================================
     테마 (라이트 / 다크)
     ============================================================ */
  function currentTheme() {
    return D.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function applyTheme(theme, persist) {
    theme = theme === 'dark' ? 'dark' : 'light';
    D.documentElement.setAttribute('data-theme', theme);
    if (persist) store.set(THEME_KEY, theme);
    var btn = $('#themeToggle');
    if (btn) {
      btn.setAttribute('aria-checked', theme === 'dark' ? 'true' : 'false');
      btn.setAttribute('aria-label', theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환');
      btn.title = theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환';
    }
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0a1022' : '#f1effc');
    try { G.dispatchEvent(new CustomEvent('aryeon:theme', { detail: { theme: theme } })); } catch (e) { /* 구형 환경 무시 */ }
  }

  function initTheme() {
    applyTheme(currentTheme(), false);
    var btn = $('#themeToggle');
    if (btn) {
      btn.addEventListener('click', function () {
        applyTheme(currentTheme() === 'dark' ? 'light' : 'dark', true);
      });
    }
    /* 저장된 선택이 없을 때만 시스템 테마를 따라간다 */
    if (G.matchMedia) {
      var mq = G.matchMedia('(prefers-color-scheme: dark)');
      var onChange = function (e) { if (store.get(THEME_KEY) === null) applyTheme(e.matches ? 'dark' : 'light', false); };
      if (mq.addEventListener) mq.addEventListener('change', onChange);
      else if (mq.addListener) mq.addListener(onChange);
    }
  }

  /* ============================================================
     라우팅 (해시 기반 뷰 전환)
     ============================================================ */
  function routeFromHash() {
    var h = String(G.location.hash || '').replace(/^#\/?/, '');
    return ROUTES.indexOf(h) >= 0 ? h : 'home';
  }

  function go(route, opts) {
    if (ROUTES.indexOf(route) < 0) route = 'home';
    opts = opts || {};
    currentRoute = route;

    $$('.view').forEach(function (v) {
      var on = v.id === 'view-' + route;
      v.classList.toggle('is-active', on);
      if (on) v.removeAttribute('aria-hidden');
      else v.setAttribute('aria-hidden', 'true');
    });

    $$('.nav-link, .dock-item').forEach(function (b) {
      var on = b.getAttribute('data-route') === route;
      b.classList.toggle('is-active', on);
      if (on) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });

    D.body.setAttribute('data-page', route);

    if (opts.scroll !== false) {
      try { G.scrollTo(0, 0); } catch (e) { /* 무시 */ }
    }
    if (G.location.hash !== '#' + route) {
      try { G.history.replaceState(null, '', '#' + route); }
      catch (e) { G.location.hash = route; }
    }
  }

  function initRouter() {
    D.addEventListener('click', function (e) {
      var target = e.target && e.target.closest ? e.target.closest('[data-route]') : null;
      if (!target) return;
      if (target.disabled) return;
      e.preventDefault();
      if (!$('#searchLayer').hidden) closeSearch();
      go(target.getAttribute('data-route'));
    });
    G.addEventListener('hashchange', function () { go(routeFromHash()); });
  }

  /* ============================================================
     콩떡이 마스코트
     ============================================================ */
  var KONG_LINES = ['오늘도 반짝이는 중! ✨', '천천히 둘러봐!', '새로운 실험해 볼래?'];
  var kongIndex = 0;

  function pokeKong() {
    var btn = $('#mascotBtn');
    var img = $('#mascotImg');
    var bubble = $('#kongBubble');
    var text = $('#kongBubbleText');
    if (!btn || !img || !bubble || !text) return;

    kongIndex = (kongIndex + 1) % KONG_LINES.length;
    text.textContent = KONG_LINES[kongIndex];
    bumpClass(bubble, 'is-pop');
    if (bubble._aryeonPopTimer) clearTimeout(bubble._aryeonPopTimer);
    bubble._aryeonPopTimer = setTimeout(function () { bubble.classList.remove('is-pop'); }, 520);

    img.classList.remove('is-boop');
    void img.offsetWidth;
    img.classList.add('is-boop');

    /* 콕 찌르면 작은 별가루가 톡 터진다 */
    for (var i = 0; i < 6; i++) {
      (function (i) {
        var s = D.createElement('span');
        s.className = 'spark-bit';
        s.setAttribute('aria-hidden', 'true');
        s.textContent = i % 2 ? '✧' : '✦';
        var ang = (Math.PI * 2 * i) / 6 + Math.random() * 0.7;
        var dist = 74 + Math.random() * 66;
        s.style.setProperty('--dx', Math.round(Math.cos(ang) * dist) + 'px');
        s.style.setProperty('--dy', Math.round(Math.sin(ang) * dist * 0.72 - 26) + 'px');
        s.style.left = (34 + Math.random() * 32) + '%';
        s.style.top = (30 + Math.random() * 34) + '%';
        s.style.animationDelay = Math.round(Math.random() * 60) + 'ms';
        btn.appendChild(s);
        setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 900);
      })(i);
    }
  }

  function initMascot() {
    var btn = $('#mascotBtn');
    var img = $('#mascotImg');
    if (btn) btn.addEventListener('click', pokeKong);
    if (img) {
      img.addEventListener('animationend', function (e) {
        if (e.animationName === 'kongBoop') img.classList.remove('is-boop');
      });
    }
  }

  /* ============================================================
     공용: 항목 하나당 키 하나로 저장되는 목록 읽기
     ============================================================ */
  function readList(prefix) {
    return store.keys()
      .filter(function (k) { return k.indexOf(prefix) === 0; })
      .map(function (k) {
        try {
          var o = JSON.parse(store.get(k));
          if (!o || typeof o !== 'object') return null;
          o.key = k;
          return o;
        } catch (e) { return null; }
      })
      .filter(Boolean);
  }

  /* 두 번 눌러 지우는 삭제 버튼 (alert/confirm 을 쓰지 않는다) */
  function makeDeleteButton(onConfirm, label) {
    var timer = null;
    var btn = el('button', { type: 'button', class: 'entry-del', 'aria-label': label || '삭제', text: '×' });
    btn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (btn.dataset.confirm === '1') {
        clearTimeout(timer);
        onConfirm();
        return;
      }
      btn.dataset.confirm = '1';
      btn.classList.add('is-confirm');
      btn.textContent = '지울까?';
      btn.setAttribute('aria-label', '한 번 더 누르면 삭제');
      timer = setTimeout(function () {
        if (!btn.parentNode) return;
        btn.dataset.confirm = '0';
        btn.classList.remove('is-confirm');
        btn.textContent = '×';
        btn.setAttribute('aria-label', label || '삭제');
      }, 2800);
    });
    return btn;
  }

  /* ============================================================
     기록 (RECORDS)
     ============================================================ */
  var REC_PREFIX = 'aryeon.record.';
  var REC_SEED_FLAG = 'aryeon.records.seeded';
  var REC_SEEDS = [
    { text: '빛은 머무는 곳을 스스로 고른다.', hoursAgo: 0.4 },
    { text: '투명한 유리처럼, 마음도 맑게 비워 두고 싶은 밤.', hoursAgo: 3 },
    { text: '오늘의 나는 어제의 나보다 한 조각 더 반짝였다.', hoursAgo: 22 },
    { text: '작은 호기심 하나가 하루를 얼마든지 바꿔 놓는다.', hoursAgo: 50 },
    { text: '천천히 걷는 사람이 제일 멀리 간다더라.', hoursAgo: 96 },
    { text: '새싹은 자라려 애쓰지 않는다. 그냥 빛을 향해 몸을 돌릴 뿐.', hoursAgo: 140 }
  ];

  function seedRecords() {
    if (store.get(REC_SEED_FLAG)) return;
    var now = Date.now();
    REC_SEEDS.forEach(function (s) {
      store.set(REC_PREFIX + uid('rec'), JSON.stringify({ text: s.text, at: now - Math.round(s.hoursAgo * 3600000) }));
    });
    store.set(REC_SEED_FLAG, '1');
  }

  function renderRecords(highlightKey) {
    var wall = $('#recordsWall');
    if (!wall) return;
    var items = readList(REC_PREFIX)
      .filter(function (o) { return typeof o.text === 'string' && o.text.trim(); })
      .sort(function (a, b) { return (b.at || 0) - (a.at || 0); });

    wall.textContent = '';
    if (!items.length) {
      wall.appendChild(el('p', { class: 'empty-note glass', text: '아직 아무 문장도 없어. 첫 문장을 남겨 볼까? 🪶' }));
    }
    items.forEach(function (item, i) {
      var del = makeDeleteButton(function () {
        store.remove(item.key);
        renderRecords();
        showNote($('#recordNote'), '한 조각을 지웠어.');
      }, '기록 삭제');
      var card = el('article', {
        class: 'record-card glass' + (item.key === highlightKey ? ' is-new' : ''),
        dataset: { tone: String(hashStr(item.key) % 4) }
      }, [
        el('div', { class: 'record-quote', 'aria-hidden': 'true', text: '“' }),
        el('p', { class: 'record-text', text: item.text }),
        el('footer', { class: 'record-foot' }, [
          el('time', { class: 'record-time', datetime: new Date(item.at || Date.now()).toISOString(), text: util.relTime(item.at || Date.now()) }),
          del
        ])
      ]);
      card.style.animationDelay = Math.min(i * 45, 270) + 'ms';
      wall.appendChild(card);
    });

    var total = $('#recordTotal');
    if (total) total.textContent = items.length ? '모두 ' + items.length + '조각 모였어' : '';
  }

  function initRecords() {
    seedRecords();
    renderRecords();
    var form = $('#recordForm'), input = $('#recordInput'), count = $('#recordCount');
    if (!form || !input) return;
    var max = parseInt(input.getAttribute('maxlength'), 10) || 140;
    function updateCount() { if (count) count.textContent = input.value.length + ' / ' + max; }
    input.addEventListener('input', updateCount);
    updateCount();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = input.value.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
      if (!text) {
        bumpClass(input, 'shake');
        input.focus();
        showNote($('#recordNote'), '문장을 먼저 적어 줘!');
        return;
      }
      var key = REC_PREFIX + uid('rec');
      store.set(key, JSON.stringify({ text: text, at: Date.now() }));
      input.value = '';
      updateCount();
      renderRecords(key);
      showNote($('#recordNote'), '기록했어 ✨');
    });
    input.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        if (form.requestSubmit) form.requestSubmit();
        else form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      }
    });
  }

  /* ============================================================
     방명록 (GUESTBOOK)
     ============================================================ */
  var GB_PREFIX = 'aryeon.guest.';
  var GB_SEED_FLAG = 'aryeon.guests.seeded';
  var GB_SEEDS = [
    { name: '콩떡이', msg: '와줘서 고마워! 천천히, 편하게 둘러봐 🫧', hoursAgo: 3 },
    { name: 'ARYEON', msg: '이 방에 머문 흔적을 남겨 줘. 다 읽고 있을게 ✨', hoursAgo: 28 }
  ];

  function seedGuestbook() {
    if (store.get(GB_SEED_FLAG)) return;
    var now = Date.now();
    GB_SEEDS.forEach(function (s) {
      store.set(GB_PREFIX + uid('gb'), JSON.stringify({ name: s.name, msg: s.msg, at: now - Math.round(s.hoursAgo * 3600000) }));
    });
    store.set(GB_SEED_FLAG, '1');
  }

  function renderGuestbook() {
    var list = $('#gbList');
    if (!list) return;
    var items = readList(GB_PREFIX)
      .filter(function (o) { return typeof o.msg === 'string' && o.msg.trim(); })
      .sort(function (a, b) { return (b.at || 0) - (a.at || 0); });

    list.textContent = '';
    if (!items.length) {
      list.appendChild(el('p', { class: 'empty-note glass', text: '아직 첫 번째 한마디가 비어 있어. 콩떡이가 기다리고 있을게 🫧' }));
    }
    items.forEach(function (item, i) {
      var name = String(item.name || '익명의 방문객').slice(0, 14);
      var initial = name.charAt(0).toUpperCase();
      var del = makeDeleteButton(function () {
        store.remove(item.key);
        renderGuestbook();
        showNote($('#guestNote'), '한마디를 지웠어.');
      }, '방명록 글 삭제');
      var card = el('article', { class: 'gb-card glass irid' }, [
        el('div', { class: 'gb-avatar', 'aria-hidden': 'true', dataset: { tone: String(hashStr(name) % 6) }, text: initial }),
        el('div', { class: 'gb-body' }, [
          el('div', { class: 'gb-top' }, [
            el('span', { class: 'gb-name', text: name }),
            el('time', { class: 'gb-time', datetime: new Date(item.at || Date.now()).toISOString(), text: util.relTime(item.at || Date.now()) })
          ]),
          el('p', { class: 'gb-msg', text: item.msg })
        ]),
        del
      ]);
      card.style.animationDelay = Math.min(i * 45, 270) + 'ms';
      list.appendChild(card);
    });

    var total = $('#gbTotal');
    if (total) total.textContent = items.length ? '지금까지 ' + items.length + '개의 한마디가 머물렀어' : '';
  }

  function initGuestbook() {
    seedGuestbook();
    renderGuestbook();
    var form = $('#guestForm'), nameInput = $('#guestName'), msgInput = $('#guestMsg');
    if (!form || !nameInput || !msgInput) return;
    var count = $('#guestCount'), nameCount = $('#guestNameCount');
    var maxMsg = parseInt(msgInput.getAttribute('maxlength'), 10) || 120;
    var maxName = parseInt(nameInput.getAttribute('maxlength'), 10) || 14;

    function updateCounts() {
      if (count) count.textContent = msgInput.value.length + ' / ' + maxMsg;
      if (nameCount) nameCount.textContent = nameInput.value.length + ' / ' + maxName;
    }
    msgInput.addEventListener('input', updateCounts);
    nameInput.addEventListener('input', updateCounts);
    updateCounts();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = msgInput.value.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
      var name = nameInput.value.replace(/\s+/g, ' ').trim().slice(0, maxName);
      if (!msg) {
        bumpClass(msgInput, 'shake');
        msgInput.focus();
        showNote($('#guestNote'), '한마디를 먼저 적어 줘!');
        return;
      }
      var key = GB_PREFIX + uid('gb');
      store.set(key, JSON.stringify({ name: name || '익명의 방문객', msg: msg, at: Date.now() }));
      msgInput.value = '';
      updateCounts();
      renderGuestbook();
      showNote($('#guestNote'), '한마디 고마워! 🫧');
    });
  }

  /* ============================================================
     실험실 (LAB) — 모듈 레지스트리 UI
     ============================================================ */
  var LAB_PREFIX = 'aryeon.lab.';
  var labBuilt = false;

  function modEnableKey(id) { return LAB_PREFIX + id + '.enabled'; }

  function isModOn(mod) {
    var v = store.get(modEnableKey(mod.id));
    if (v === null) return mod.defaultOn !== false;
    return v === '1';
  }

  function mountModule(mod, host) {
    host.textContent = '';
    try {
      mod.render(host, {
        store: store, util: util, el: el, uid: uid,
        fmtDate: util.fmtDate, relTime: util.relTime
      });
    } catch (err) {
      host.appendChild(el('p', { class: 'mod-error', text: '이 모듈을 그리는 중에 문제가 생겼어. (' + (err && err.message ? err.message : err) + ')' }));
    }
  }

  function updateLabCount() {
    var onEl = $('#labOnCount'), allEl = $('#labAllCount');
    if (!onEl || !allEl) return;
    var mods = A.registry.list();
    onEl.textContent = String(mods.filter(isModOn).length);
    allEl.textContent = String(mods.length);
  }

  function findModCard(id) {
    var found = null;
    $$('#labList .mod').forEach(function (c) { if (c.dataset.module === id) found = c; });
    return found;
  }

  function toggleModule(id) {
    var mod = A.registry.get(id);
    if (!mod) return;
    var on = !isModOn(mod);
    store.set(modEnableKey(id), on ? '1' : '0');

    var card = findModCard(id);
    if (!card) { updateLabCount(); return; }
    card.dataset.on = on ? 'true' : 'false';
    var sw = $('.switch', card);
    var state = $('.mod-state', card);
    if (sw) {
      sw.setAttribute('aria-checked', on ? 'true' : 'false');
      sw.setAttribute('aria-label', mod.title + (on ? ' 장착 해제' : ' 장착'));
    }
    if (state) state.textContent = on ? 'ON' : 'OFF';
    var inner = $('.mod-inner', card);
    if (on) {
      mountModule(mod, inner);
      bumpClass(card, 'just-on');
    } else {
      inner.textContent = '';
    }
    updateLabCount();
  }

  function buildLab() {
    var list = $('#labList');
    if (!list) return;
    var mods = A.registry.list();
    list.textContent = '';
    mods.forEach(function (mod) {
      var on = isModOn(mod);
      var bodyId = 'mod-body-' + mod.id;
      var inner = el('div', { class: 'mod-inner' });
      var body = el('div', { class: 'mod-body', id: bodyId }, [inner]);
      var sw = el('button', {
        type: 'button', class: 'switch', role: 'switch',
        'aria-checked': on ? 'true' : 'false',
        'aria-controls': bodyId,
        'aria-label': mod.title + (on ? ' 장착 해제' : ' 장착'),
        onclick: function () { toggleModule(mod.id); }
      }, [el('span', { class: 'switch-knob' })]);
      var card = el('article', {
        class: 'mod glass irid',
        dataset: { module: mod.id, on: on ? 'true' : 'false' }
      }, [
        el('header', { class: 'mod-head' }, [
          el('div', { class: 'mod-title' }, [
            el('span', { class: 'mod-emoji', 'aria-hidden': 'true', text: mod.emoji }),
            el('div', { class: 'mod-title-text' }, [
              el('h3', { text: mod.title }),
              el('p', { text: mod.description })
            ])
          ]),
          el('div', { class: 'mod-tools' }, [
            el('span', { class: 'mod-state', 'aria-hidden': 'true', text: on ? 'ON' : 'OFF' }),
            sw
          ])
        ]),
        body
      ]);
      list.appendChild(card);
      if (on) mountModule(mod, inner);
    });
    if (!mods.length) {
      list.appendChild(el('p', { class: 'empty-note glass', text: '아직 등록된 모듈이 없어. modules/manifest.js 에 모듈을 한 줄 추가해 보자!' }));
    }
    labBuilt = true;
    updateLabCount();
  }

  function initLab() {
    var list = $('#labList');
    if (list) list.appendChild(el('p', { class: 'lab-loading', text: '모듈을 불러오는 중…' }));
    var files = G.ARYEON_MODULE_FILES || [];
    A.registry.loadFiles(files, function (failed) {
      buildLab();
      if (failed && failed.length && G.console && G.console.warn) G.console.warn('ARYEON: 모듈을 싣지 못했어:', failed);
    });
  }

  /* ============================================================
     빠른 찾기 (검색 모달)
     ============================================================ */
  var SEARCH_PAGES = [
    { route: 'home', emoji: '🏠', title: '홈', sub: '빛이 머무는 투명한 방', keys: ['홈', '집', '메인', '시작', '빛', '콩떡이', '어서와'] },
    { route: 'about', emoji: '💫', title: '나에 대해', sub: '이안 소개와 좋아하는 것들', keys: ['나에 대해', '소개', '프로필', '이안', '키워드', '취미', '자기소개'] },
    { route: 'records', emoji: '✎', title: '기록', sub: '짧은 문장과 단상 아카이브', keys: ['기록', '문장', '단상', '아카이브', '생각'] },
    { route: 'lab', emoji: '🧪', title: '실험실', sub: '모듈을 장착하는 작은 실험실', keys: ['실험실', '모듈', '플레이리스트', '버킷리스트', '기분', '영감', '음악', '노래'] },
    { route: 'guestbook', emoji: '💌', title: '방명록', sub: '머문 흔적을 남기는 곳', keys: ['방명록', '한마디', '방문', '메시지', '인사'] }
  ];

  function openSearch() {
    var layer = $('#searchLayer'), input = $('#searchInput');
    if (!layer) return;
    layer.hidden = false;
    D.body.classList.add('no-scroll');
    if (input) input.value = '';
    renderSearch('');
    setTimeout(function () { if (input) input.focus(); }, 30);
  }

  function closeSearch() {
    var layer = $('#searchLayer');
    if (!layer || layer.hidden) return;
    layer.hidden = true;
    D.body.classList.remove('no-scroll');
  }

  function snippet(text, q) {
    var s = String(text).replace(/\s+/g, ' ').trim();
    return s.length > 46 ? s.slice(0, 45) + '…' : s;
  }

  function renderSearch(raw) {
    var box = $('#searchResults');
    if (!box) return;
    var q = String(raw || '').trim().toLowerCase();
    var groups = [];

    function match(s) { return String(s || '').toLowerCase().indexOf(q) >= 0; }

    var pages = SEARCH_PAGES.filter(function (p) {
      if (!q) return true;
      return match(p.title) || match(p.sub) || p.keys.some(match);
    }).map(function (p) {
      return { route: p.route, emoji: p.emoji, title: p.title, sub: p.sub };
    });
    groups.push({ name: '페이지', items: pages });

    if (q) {
      var recs = readList(REC_PREFIX)
        .filter(function (o) { return typeof o.text === 'string' && match(o.text); })
        .sort(function (a, b) { return (b.at || 0) - (a.at || 0); })
        .slice(0, 4)
        .map(function (o) { return { route: 'records', emoji: '✎', title: snippet(o.text, q), sub: '기록 · ' + util.fmtDate(o.at || Date.now()) }; });
      groups.push({ name: '기록', items: recs });

      var gbs = readList(GB_PREFIX)
        .filter(function (o) { return typeof o.msg === 'string' && (match(o.msg) || match(o.name)); })
        .sort(function (a, b) { return (b.at || 0) - (a.at || 0); })
        .slice(0, 4)
        .map(function (o) { return { route: 'guestbook', emoji: '💌', title: snippet(o.msg, q), sub: '방명록 · ' + (o.name || '익명의 방문객') }; });
      groups.push({ name: '방명록', items: gbs });

      var mods = A.registry.list()
        .filter(function (m) { return match(m.title) || match(m.description) || match(m.emoji); })
        .map(function (m) { return { route: 'lab', emoji: m.emoji, title: m.title, sub: '실험실 모듈' }; });
      groups.push({ name: '실험실 모듈', items: mods });
    }

    box.textContent = '';
    var total = 0;
    groups.forEach(function (g) {
      if (!g.items.length) return;
      total += g.items.length;
      box.appendChild(el('div', { class: 'search-group', text: g.name }));
      g.items.forEach(function (it) {
        box.appendChild(el('button', {
          type: 'button', class: 'search-item', 'data-route': it.route
        }, [
          el('span', { class: 'si-emoji', 'aria-hidden': 'true', text: it.emoji }),
          el('span', { class: 'si-main' }, [
            el('span', { class: 'si-title', text: it.title }),
            el('span', { class: 'si-sub', text: it.sub })
          ])
        ]));
      });
    });
    if (!total) {
      box.appendChild(el('p', { class: 'search-empty', text: '「' + String(raw || '').trim() + '」에 대한 결과가 없어. 다른 낱말로 찾아볼까?' }));
    }
  }

  function initSearch() {
    var layer = $('#searchLayer'), input = $('#searchInput'), openBtn = $('#searchOpen'), closeBtn = $('#searchClose');
    if (!layer) return;
    if (openBtn) openBtn.addEventListener('click', openSearch);
    if (closeBtn) closeBtn.addEventListener('click', closeSearch);
    var backdrop = $('.search-backdrop', layer);
    if (backdrop) backdrop.addEventListener('click', closeSearch);
    if (input) input.addEventListener('input', function () { renderSearch(input.value); });
    D.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !layer.hidden) closeSearch();
    });
  }

  /* ============================================================
     부트
     ============================================================ */
  function boot() {
    var yearEl = $('#year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    initTheme();
    initRouter();
    initMascot();
    initRecords();
    initGuestbook();
    initSearch();
    go(routeFromHash(), { scroll: false });
    initLab();
  }

  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window, document);
