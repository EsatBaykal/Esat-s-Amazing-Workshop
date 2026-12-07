/* Kenar boşluklarında minimalist hava sahnesi:
   yerden fırlatılan güdümlü roketler İHA'ları kovalar, İHA'lar manevra yapıp fişek atar,
   bir jet İHA'larla it dalaşına girer, ara sıra takla atar.
   Yalnızca yanlarda yeterli boşluk varsa ve hareket azaltma kapalıysa çalışır. */
(function () {
  'use strict';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var TAU = Math.PI * 2, rnd = function (a, b) { return a + Math.random() * (b - a); };
  var cs = getComputedStyle(document.documentElement);
  var C = {
    steel: (cs.getPropertyValue('--steel') || '#7f97b8').trim(),
    ink: (cs.getPropertyValue('--ink') || '#eaf0f8').trim(),
    hot: (cs.getPropertyValue('--mark') || '#ff5a1f').trim()
  };
  var norm = function (a) { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
  var dist = function (a, b) { return Math.hypot(a.x - b.x, a.y - b.y); };

  var st = document.createElement('style');
  st.textContent = '.sky{position:fixed;top:0;height:100vh;z-index:0;pointer-events:none;opacity:.9}'
    + 'body>header,body>main,body>footer{position:relative;z-index:1}';
  document.head.appendChild(st);

  function Strip(side) {
    var cv = document.createElement('canvas'); cv.className = 'sky'; cv.setAttribute('aria-hidden', 'true');
    cv.style[side] = '0'; document.body.appendChild(cv);
    var g = cv.getContext('2d'), W = 0, H = 0, on = false, K = 1;
    var drones = [], missiles = [], flares = [], booms = [], tracers = [], jets = [], launchers = [], respawn = [];

    this.resize = function (w) {
      on = w >= 130; cv.style.display = on ? 'block' : 'none'; if (!on) return;
      var dpr = Math.min(2, devicePixelRatio || 1); W = Math.floor(w); H = innerHeight;
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
      g.setTransform(dpr, 0, 0, dpr, 0, 0); K = Math.max(1, Math.min(1.55, W / 250));
      var n = W > 230 ? 2 : 1;
      launchers = [];
      for (var i = 0; i < n; i++) launchers.push({ x: W * (n === 1 ? .5 : (i ? .72 : .3)), y: H - 26, a: -Math.PI / 2 - .4, t: rnd(2, 5), flash: 0 });
      drones = drones.filter(function (d) { return d.x < W; });
      if (!jets.length && W >= 160) jets.push(newJet());
    };
    function newDrone() {
      return { x: rnd(14, W - 14), y: -12, a: rnd(.3, Math.PI - .3), v: rnd(24, 32), w: 0, hp: 3, cd: 0, blink: rnd(0, 1), evade: 0 };
    }
    function newJet() { return { x: W / 2, y: H * .35, a: rnd(0, TAU), v: 74, mode: 'chase', mt: rnd(10, 16), loopDir: 1, gun: 0, lock: 0, trail: [] }; }
    function box() { return { x0: 18, x1: W - 18, y0: H * .1, y1: H * .6 }; }
    function steerIn(o, b, k) {
      var cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
      if (o.x < b.x0 || o.x > b.x1 || o.y < b.y0 || o.y > b.y1) {
        var want = Math.atan2(cy - o.y, cx - o.x); return Math.sign(norm(want - o.a)) * k;
      }
      return 0;
    }
    function boom(x, y, big) {
      booms.push({ x: x, y: y, t: 0, big: big, sp: Array.from({ length: big ? 8 : 4 }, function () { return { a: rnd(0, TAU), v: rnd(20, 55) }; }) });
    }
    function kill(d) {
      var i = drones.indexOf(d); if (i < 0) return;
      drones.splice(i, 1); boom(d.x, d.y, true); respawn.push(rnd(2.5, 5.5));
    }
    function nearestDrone(p) {
      var best = null, bd = 1e9; drones.forEach(function (d) { var k = dist(p, d); if (k < bd) { bd = k; best = d; } }); return best;
    }

    this.step = function (dt) {
      if (!on) return;
      var want = W > 230 ? 2 : 1;
      for (var r = respawn.length - 1; r >= 0; r--) { respawn[r] -= dt; if (respawn[r] <= 0) { respawn.splice(r, 1); drones.push(newDrone()); } }
      while (drones.length + respawn.length < want) drones.push(newDrone());
      var B = box();

      /* İHA'lar: dolaşır, roket yaklaşınca kaçar ve fişek atar */
      drones.forEach(function (d) {
        d.w += rnd(-1.6, 1.6) * dt; d.w = Math.max(-.9, Math.min(.9, d.w));
        var turn = d.w + steerIn(d, B, 1.6), sp = d.v;
        var threat = null, td = 95;
        missiles.forEach(function (m) { var k = dist(m, d); if (m.tg === d && k < td) { td = k; threat = m; } });
        if (threat) {
          var away = Math.atan2(d.y - threat.y, d.x - threat.x) + (d.evade || (d.evade = Math.random() < .5 ? 1.2 : -1.2));
          turn = Math.sign(norm(away - d.a)) * 3.2; sp = d.v * 1.7;
          if (d.cd <= 0 && td < 70) {
            d.cd = rnd(3, 5);
            for (var f = 0; f < 3; f++) flares.push({ x: d.x, y: d.y, vx: -Math.cos(d.a) * 20 + rnd(-18, 18), vy: -Math.sin(d.a) * 20 + rnd(-6, 10), t: 0 });
            missiles.forEach(function (m) { if (m.tg === d && Math.random() < .45) m.tg = flares[flares.length - 1 - Math.floor(rnd(0, 3))]; });
          }
        } else d.evade = 0;
        d.cd -= dt; d.blink += dt;
        d.a = norm(d.a + turn * dt); d.x += Math.cos(d.a) * sp * dt; d.y += Math.sin(d.a) * sp * dt;
      });

      /* fırlatıcılar */
      var target = drones.filter(function (d) { return d.y > 20; })[0];
      launchers.forEach(function (L) {
        L.t -= dt; L.flash = Math.max(0, L.flash - dt);
        var aim = target ? Math.atan2(target.y - L.y, target.x - L.x) : -Math.PI / 2 - .4;
        aim = Math.max(-Math.PI + .35, Math.min(-.35, aim));
        L.a += norm(aim - L.a) * Math.min(1, dt * 3);
        if (L.t <= 0 && target && missiles.length < 2) {
          L.t = rnd(4, 9); L.flash = .25;
          missiles.push({ x: L.x + Math.cos(L.a) * 12, y: L.y - 6 + Math.sin(L.a) * 12, a: L.a, v: 34, tg: nearestDrone(L), life: 0, trail: [] });
        }
      });

      /* güdümlü roketler */
      for (var i = missiles.length - 1; i >= 0; i--) {
        var m = missiles[i]; m.life += dt; m.v = Math.min(150, m.v + 210 * dt);
        var tg = m.tg;
        if (tg && tg.t !== undefined && tg.t > 1.6) tg = m.tg = null;
        if (tg && tg.hp !== undefined && drones.indexOf(tg) < 0) tg = m.tg = null;
        if (tg) {
          var lead = tg.hp !== undefined ? .25 : 0;
          var tx = tg.x + (tg.vx !== undefined ? tg.vx : Math.cos(tg.a) * tg.v) * lead, ty = tg.y + (tg.vy !== undefined ? tg.vy : Math.sin(tg.a) * tg.v) * lead;
          var da = norm(Math.atan2(ty - m.y, tx - m.x) - m.a); m.a += Math.max(-2.7 * dt, Math.min(2.7 * dt, da));
          if (dist(m, tg) < 6) {
            if (tg.hp !== undefined) kill(tg); else { boom(m.x, m.y, false); var fi = flares.indexOf(tg); if (fi >= 0) flares.splice(fi, 1); }
            missiles.splice(i, 1); continue;
          }
        }
        m.x += Math.cos(m.a) * m.v * dt; m.y += Math.sin(m.a) * m.v * dt;
        m.trail.push(m.x, m.y); if (m.trail.length > 60) m.trail.splice(0, 2);
        if (m.life > 5.5 || m.x < -30 || m.x > W + 30 || m.y < -40) { boom(m.x, m.y, false); missiles.splice(i, 1); }
      }

      /* jet: it dalaşı ve takla */
      jets.forEach(function (j) {
        j.mt -= dt;
        var t = nearestDrone(j), turn = 0;
        if (j.mode === 'loop') { turn = 2.5 * j.loopDir; if (j.mt <= 0) { j.mode = 'chase'; j.mt = rnd(10, 18); } }
        else {
          if (j.mt <= 0) { j.mode = 'loop'; j.mt = TAU / 2.5; j.loopDir = Math.random() < .5 ? 1 : -1; }
          if (t) {
            var lx = t.x + Math.cos(t.a) * t.v * .5, ly = t.y + Math.sin(t.a) * t.v * .5;
            var da = norm(Math.atan2(ly - j.y, lx - j.x) - j.a); turn = Math.max(-2.1, Math.min(2.1, da * 3));
            var d = dist(j, t);
            if (Math.abs(da) < .16 && d < 85) { j.lock += dt; j.gun -= dt; if (j.gun <= 0) { j.gun = .11; tracers.push({ x: j.x, y: j.y, a: j.a + rnd(-.04, .04), t: 0 }); } }
            else j.lock = 0;
            if (d < 26) turn = 2.1 * (j.loopDir || 1);
          } else turn = 1.1;
          turn += steerIn(j, { x0: 22, x1: W - 22, y0: H * .07, y1: H * .68 }, 2.4);
        }
        j.a = norm(j.a + turn * dt); j.x += Math.cos(j.a) * j.v * dt; j.y += Math.sin(j.a) * j.v * dt;
        j.trail.push(j.x, j.y); if (j.trail.length > 70) j.trail.splice(0, 2);
      });
      for (var k = tracers.length - 1; k >= 0; k--) {
        var tr = tracers[k]; tr.t += dt; tr.x += Math.cos(tr.a) * 280 * dt; tr.y += Math.sin(tr.a) * 280 * dt;
        var hit = null; drones.forEach(function (d) { if (dist(tr, d) < 6) hit = d; });
        if (hit) { tracers.splice(k, 1); if (--hit.hp <= 0) kill(hit); else boom(tr.x, tr.y, false); continue; }
        if (tr.t > .35) tracers.splice(k, 1);
      }
      for (var q = flares.length - 1; q >= 0; q--) { var f2 = flares[q]; f2.t += dt; f2.vy += 26 * dt; f2.x += f2.vx * dt; f2.y += f2.vy * dt; if (f2.t > 1.8) flares.splice(q, 1); }
      for (var b = booms.length - 1; b >= 0; b--) { booms[b].t += dt; if (booms[b].t > .8) booms.splice(b, 1); }
    };

    function trail(pts, col, a0) {
      if (pts.length < 4) return;
      for (var i = 2; i < pts.length; i += 2) {
        g.strokeStyle = col; g.globalAlpha = a0 * i / pts.length; g.beginPath(); g.moveTo(pts[i - 2], pts[i - 1]); g.lineTo(pts[i], pts[i + 1]); g.stroke();
      }
      g.globalAlpha = 1;
    }
    this.draw = function () {
      if (!on) return;
      g.clearRect(0, 0, W, H); g.lineWidth = 1.2; g.lineCap = 'round'; g.lineJoin = 'round';
      /* zemin */
      g.strokeStyle = C.steel; g.globalAlpha = .45; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(0, H - 14); g.lineTo(W, H - 14); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      /* fırlatıcılar */
      launchers.forEach(function (L) {
        g.save(); g.translate(L.x, L.y); g.scale(K, K); g.translate(-L.x, -L.y); g.lineWidth = 1.2 / K;
        g.strokeStyle = C.steel; g.strokeRect(L.x - 11, L.y - 4, 22, 6);
        g.beginPath(); g.arc(L.x - 6, L.y + 5, 2.4, 0, TAU); g.arc(L.x + 6, L.y + 5, 2.4, 0, TAU); g.stroke();
        g.strokeStyle = C.ink; g.lineWidth = 2 / K; g.beginPath(); g.moveTo(L.x, L.y - 4); g.lineTo(L.x + Math.cos(L.a) * 14, L.y - 4 + Math.sin(L.a) * 14); g.stroke(); g.lineWidth = 1.2 / K;
        if (L.flash > 0) { g.fillStyle = C.hot; g.globalAlpha = L.flash * 4; g.beginPath(); g.arc(L.x + Math.cos(L.a) * 15, L.y - 4 + Math.sin(L.a) * 15, 4, 0, TAU); g.fill(); g.globalAlpha = 1; }
        g.restore();
      });
      /* izler */
      missiles.forEach(function (m) { trail(m.trail, C.steel, .55); });
      jets.forEach(function (j) { trail(j.trail, C.steel, .3); });
      /* İHA'lar */
      drones.forEach(function (d) {
        g.save(); g.translate(d.x, d.y); g.rotate(d.a); g.scale(K, K); g.lineWidth = 1.2 / K; g.strokeStyle = C.steel;
        g.beginPath(); g.moveTo(-6, 0); g.lineTo(6, 0); g.moveTo(1, -7); g.lineTo(1, 7); g.moveTo(-6, -3); g.lineTo(-6, 3); g.stroke();
        if ((d.blink % 1) < .15) { g.fillStyle = C.hot; g.fillRect(-7.5, -1, 2, 2); }
        g.restore();
      });
      /* jetler */
      jets.forEach(function (j) {
        g.save(); g.translate(j.x, j.y); g.rotate(j.a); g.scale(K, K); g.lineWidth = 1.2 / K; g.strokeStyle = C.ink;
        g.beginPath(); g.moveTo(8, 0); g.lineTo(-6, -5.5); g.lineTo(-3, 0); g.lineTo(-6, 5.5); g.closePath(); g.stroke();
        g.fillStyle = C.hot; g.globalAlpha = .8; g.beginPath(); g.arc(-5, 0, 1.6, 0, TAU); g.fill(); g.globalAlpha = 1;
        g.restore();
      });
      /* roketler */
      missiles.forEach(function (m) {
        var cx = Math.cos(m.a), sy = Math.sin(m.a);
        g.strokeStyle = C.ink; g.lineWidth = 1.6; g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(m.x - cx * 6 * K, m.y - sy * 6 * K); g.stroke(); g.lineWidth = 1.2;
        g.fillStyle = C.hot; g.beginPath(); g.arc(m.x - cx * 7.5 * K, m.y - sy * 7.5 * K, (1.6 + Math.random()) * K, 0, TAU); g.fill();
      });
      /* iz mermileri, fişekler */
      g.strokeStyle = C.hot; tracers.forEach(function (t) { g.beginPath(); g.moveTo(t.x, t.y); g.lineTo(t.x - Math.cos(t.a) * 5, t.y - Math.sin(t.a) * 5); g.stroke(); });
      flares.forEach(function (f) { g.fillStyle = C.hot; g.globalAlpha = Math.max(0, 1 - f.t / 1.8); g.beginPath(); g.arc(f.x, f.y, 1.8, 0, TAU); g.fill(); g.globalAlpha *= .3; g.beginPath(); g.arc(f.x, f.y, 5, 0, TAU); g.fill(); });
      g.globalAlpha = 1;
      /* patlamalar */
      booms.forEach(function (b) {
        var p = b.t / .8, R = (b.big ? 16 : 8) * K * Math.sqrt(p);
        g.globalAlpha = 1 - p; g.strokeStyle = C.hot; g.beginPath(); g.arc(b.x, b.y, R, 0, TAU); g.stroke();
        g.strokeStyle = C.ink; b.sp.forEach(function (s) { var r0 = s.v * b.t, r1 = r0 + 3; g.beginPath(); g.moveTo(b.x + Math.cos(s.a) * r0, b.y + Math.sin(s.a) * r0); g.lineTo(b.x + Math.cos(s.a) * r1, b.y + Math.sin(s.a) * r1); g.stroke(); });
        if (p < .25) { g.fillStyle = C.hot; g.globalAlpha = (1 - p * 4) * .6; g.beginPath(); g.arc(b.x, b.y, R * .7, 0, TAU); g.fill(); }
        g.globalAlpha = 1;
      });
    };
  }

  var L = new Strip('left'), R = new Strip('right');
  function layout() {
    var w = innerWidth, ref = document.querySelector('main.wrap') || document.querySelector('.wrap'), gl, gr;
    if (ref) { var r = ref.getBoundingClientRect(), cs2 = getComputedStyle(ref); gl = r.left + parseFloat(cs2.paddingLeft) - 16; gr = w - (r.right - parseFloat(cs2.paddingRight)) - 16; }
    else { gl = gr = Math.max(0, (w - Math.min(w, 1200)) / 2) + Math.max(.04 * w, 18) - 16; }
    L.resize(gl); R.resize(gr);
  }
  layout(); addEventListener('resize', layout);
  var last = 0;
  (function loop(t) {
    var dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t;
    if (!document.hidden) { L.step(dt); R.step(dt); L.draw(); R.draw(); }
    requestAnimationFrame(loop);
  })(0);
  window.__skies = { L: L, R: R };
})();
