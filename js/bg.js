/* ============================================================
   ARYEON · js/bg.js
   배경 위를 천천히 떠다니는 별가루(✦)와 투명 비눗방울 캔버스.
   배경 그라데이션/오로라는 CSS(style.css + index.html 의 SVG)가 그린다.
   ============================================================ */
(function (G, D) {
  'use strict';

  var canvas = D.getElementById('bg-canvas');
  if (!canvas) return;
  var ctx = canvas.getContext && canvas.getContext('2d');
  if (!ctx) return;

  var reduced = !!(G.matchMedia && G.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var DPR = Math.min(G.devicePixelRatio || 1, 1.75);
  var W = 0, H = 0;
  var stars = [], bubbles = [];
  var t0 = 0, lastDraw = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function isDark() { return D.documentElement.getAttribute('data-theme') === 'dark'; }

  function build() {
    stars = [];
    bubbles = [];
    var nStars = Math.round(Math.min(56, Math.max(16, (W * H) / 24000)));
    for (var i = 0; i < nStars; i++) {
      stars.push({
        x: rand(0, W), y: rand(0, H),
        r: rand(0.5, 1.7),
        big: Math.random() < 0.15,
        ph: rand(0, Math.PI * 2),
        sp: rand(0.0005, 0.0017),
        lum: rand(0.35, 1)
      });
    }
    var nB = Math.round(Math.min(10, Math.max(4, W / 170)));
    for (var j = 0; j < nB; j++) {
      bubbles.push({
        x: rand(0, W), y: rand(0, H),
        r: rand(9, 30),
        vy: rand(-0.17, -0.05),
        sway: rand(0.0006, 0.0014),
        ph: rand(0, 6.28),
        hue: rand(190, 330)
      });
    }
  }

  function resize() {
    W = Math.max(1, G.innerWidth);
    H = Math.max(1, G.innerHeight);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    build();
    if (reduced) draw(0);
  }

  function starPath(c, x, y, r) {
    c.beginPath();
    c.moveTo(x, y - r);
    c.quadraticCurveTo(x + r * 0.16, y - r * 0.16, x + r, y);
    c.quadraticCurveTo(x + r * 0.16, y + r * 0.16, x, y + r);
    c.quadraticCurveTo(x - r * 0.16, y + r * 0.16, x - r, y);
    c.quadraticCurveTo(x - r * 0.16, y - r * 0.16, x, y - r);
    c.closePath();
  }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    var dark = isDark();

    /* 별가루 */
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var tw = 0.35 + 0.65 * Math.abs(Math.sin(t * s.sp + s.ph));
      var a = tw * s.lum * (dark ? 0.92 : 0.9);
      if (s.big) {
        var R = s.r * 3.1 * (0.8 + 0.2 * tw);
        ctx.fillStyle = dark ? 'rgba(216, 230, 255,' + a.toFixed(3) + ')' : 'rgba(255,255,255,' + a.toFixed(3) + ')';
        starPath(ctx, s.x, s.y, R);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = dark
          ? 'rgba(196, 216, 255,' + (a * 0.9).toFixed(3) + ')'
          : 'rgba(146, 142, 232,' + (a * 0.5).toFixed(3) + ')';
        ctx.fill();
      }
    }

    /* 떠다니는 투명 비눗방울 */
    for (var j = 0; j < bubbles.length; j++) {
      var b = bubbles[j];
      if (!reduced && t > 0) {
        b.y += b.vy;
        b.x += Math.sin(t * b.sway + b.ph) * 0.22;
        if (b.y < -b.r * 2) { b.y = H + b.r * 2; b.x = rand(0, W); }
        if (b.x < -b.r * 2) b.x = W + b.r;
        else if (b.x > W + b.r * 2) b.x = -b.r;
      }
      var grd = ctx.createRadialGradient(b.x - b.r * 0.35, b.y - b.r * 0.4, b.r * 0.08, b.x, b.y, b.r);
      if (dark) {
        grd.addColorStop(0, 'hsla(' + b.hue + ', 100%, 93%, .30)');
        grd.addColorStop(0.5, 'hsla(' + (b.hue + 40) + ', 90%, 82%, .05)');
        grd.addColorStop(0.86, 'hsla(' + (b.hue + 80) + ', 95%, 84%, .26)');
        grd.addColorStop(1, 'hsla(' + (b.hue + 110) + ', 100%, 90%, .02)');
      } else {
        grd.addColorStop(0, 'rgba(255,255,255,.7)');
        grd.addColorStop(0.5, 'rgba(255,255,255,.05)');
        grd.addColorStop(0.86, 'rgba(176,192,255,.30)');
        grd.addColorStop(1, 'rgba(255,255,255,.04)');
      }
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = grd;
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = dark ? 'rgba(200,220,255,.16)' : 'rgba(255,255,255,.6)';
      ctx.stroke();
    }
  }

  function loop(ts) {
    if (!t0) t0 = ts;
    if (ts - lastDraw > 33) { /* 약 30fps 로 제한 */
      lastDraw = ts;
      draw(ts - t0);
    }
    G.requestAnimationFrame(loop);
  }

  resize();
  G.addEventListener('resize', resize);
  G.addEventListener('aryeon:theme', function () { if (reduced) draw(0); });

  if (!reduced && G.requestAnimationFrame) G.requestAnimationFrame(loop);
  else draw(0);
})(window, document);
