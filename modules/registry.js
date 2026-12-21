/* ============================================================
   ARYEON · modules/registry.js
   실험실(LAB) 플러그인 레지스트리 + 공용 유틸 + 저장소 래퍼

   · 각 모듈 파일은 window.ARYEON.defineModule({ id, emoji, title,
     description, defaultOn, render(root, ctx) }) 를 호출해 스스로 등록한다.
   · 등록할 파일 목록은 modules/manifest.js 에 있다.
   · 모듈을 빼고 싶으면 manifest 에서 줄을 지우거나(파일째 제거),
     레지스트리에서 remove(id) 하면 된다. 꺼 둔 모듈의 값은
     localStorage 에 남아 있어 다시 켜면 그대로 돌아온다.
   ============================================================ */
(function (G) {
  'use strict';

  var ARYEON = G.ARYEON = G.ARYEON || {};
  if (ARYEON.registry) return; /* 이미 실렸다면 두 번 초기화하지 않는다 */

  /* ------------------------------------------------------------
     저장소: localStorage 를 우선 쓰고, 막혀 있으면 메모리로 버틴다.
     ------------------------------------------------------------ */
  var memory = {};
  var hasLS = (function () {
    try {
      var k = '__aryeon_probe__';
      G.localStorage.setItem(k, '1');
      G.localStorage.removeItem(k);
      return true;
    } catch (e) { return false; }
  })();

  var store = {
    get: function (key, fallback) {
      var raw = null;
      if (hasLS) { try { raw = G.localStorage.getItem(key); } catch (e) { raw = null; } }
      if (raw === null) raw = Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : null;
      if (raw === null || raw === undefined) return fallback === undefined ? null : fallback;
      return raw;
    },
    set: function (key, value) {
      var s = String(value);
      memory[key] = s;
      if (hasLS) { try { G.localStorage.setItem(key, s); } catch (e) { /* 용량 초과 등은 메모리로 대체 */ } }
    },
    remove: function (key) {
      delete memory[key];
      if (hasLS) { try { G.localStorage.removeItem(key); } catch (e) { /* 무시 */ } }
    },
    keys: function () {
      var out = [];
      var seen = {};
      if (hasLS) {
        try {
          for (var i = 0; i < G.localStorage.length; i++) {
            var k = G.localStorage.key(i);
            if (k !== null && !seen[k]) { seen[k] = true; out.push(k); }
          }
        } catch (e) { /* 무시 */ }
      }
      Object.keys(memory).forEach(function (k) { if (!seen[k]) { seen[k] = true; out.push(k); } });
      return out;
    }
  };

  /* ------------------------------------------------------------
     작은 유틸들
     ------------------------------------------------------------ */
  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  /* el('div', { class:'x', text:'...', onclick: fn }, [children]) */
  function el(tag, attrs, children) {
    var node = G.document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class') node.className = v;
        else if (k === 'text') node.textContent = v;
        else if (k.indexOf('on') === 0 && typeof v === 'function') node.addEventListener(k.slice(2), v);
        else if (k === 'dataset') Object.keys(v).forEach(function (dk) { node.dataset[dk] = v[dk]; });
        else node.setAttribute(k, v === true ? '' : v);
      });
    }
    (children || []).forEach(function (c) {
      if (c === null || c === undefined) return;
      node.appendChild(typeof c === 'string' ? G.document.createTextNode(c) : c);
    });
    return node;
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtDate(ts) {
    var d = new Date(ts);
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate());
  }
  function timestamp(ts) {
    var d = new Date(ts);
    return fmtDate(ts) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function relTime(ts) {
    var diff = Date.now() - ts;
    if (diff < 0) diff = 0;
    var m = Math.floor(diff / 60000);
    if (m < 1) return '방금 전';
    if (m < 60) return m + '분 전';
    var h = Math.floor(m / 60);
    if (h < 24) return h + '시간 전';
    var d = Math.floor(h / 24);
    if (d < 7) return d + '일 전';
    return fmtDate(ts);
  }

  var util = { uid: uid, el: el, pad2: pad2, fmtDate: fmtDate, timestamp: timestamp, relTime: relTime };

  /* ------------------------------------------------------------
     레지스트리
     ------------------------------------------------------------ */
  var modules = [];
  var byId = {};
  var errors = [];

  function registry_define(def) {
    if (!def || typeof def.id !== 'string' || !def.id.trim()) throw new Error('ARYEON module: id 가 필요합니다');
    if (typeof def.render !== 'function') throw new Error('ARYEON module "' + def.id + '": render(root, ctx) 함수가 필요합니다');
    var mod = {
      id: def.id.trim(),
      emoji: def.emoji || '🧩',
      title: def.title || def.id,
      description: def.description || '',
      defaultOn: def.defaultOn !== false,
      render: def.render
    };
    if (byId[mod.id]) {
      var at = modules.indexOf(byId[mod.id]);
      if (at >= 0) modules[at] = mod; else modules.push(mod);
    } else {
      modules.push(mod);
    }
    byId[mod.id] = mod;
    if (typeof registry.onchange === 'function') registry.onchange(mod);
    return mod;
  }

  var registry = {
    version: '1.0.0',
    onchange: null,

    define: registry_define,

    get: function (id) { return byId[id] || null; },

    list: function () { return modules.slice(); },

    has: function (id) { return !!byId[id]; },

    remove: function (id) {
      if (!byId[id]) return false;
      modules.splice(modules.indexOf(byId[id]), 1);
      delete byId[id];
      return true;
    },

    /* 목록에 적힌 스크립트 파일을 차례대로 <script> 로 실어 온다.
       하나가 실패해도 나머지는 계속 싣고, 실패한 경로만 done(errors) 로 돌려준다. */
    loadFiles: function (files, done) {
      var list = (files || []).slice();
      var failed = [];
      var i = 0;
      function next() {
        if (i >= list.length) {
          if (typeof done === 'function') done(failed);
          return;
        }
        var src = list[i++];
        if (typeof G.document === 'undefined' || !G.document.createElement) { next(); return; }
        var s = G.document.createElement('script');
        s.src = src;
        s.async = false;
        s.onload = function () { next(); };
        s.onerror = function () { failed.push(src); next(); };
        (G.document.head || G.document.documentElement).appendChild(s);
      }
      next();
    }
  };

  ARYEON.store = store;
  ARYEON.util = util;
  ARYEON.el = el;
  ARYEON.registry = registry;
  ARYEON.defineModule = registry_define;
})(typeof window !== 'undefined' ? window : this);
