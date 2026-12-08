/* Kenar boşluklarında minimalist ama detaylı hava sahnesi.
   Yerde: fırlatıcı araçlar (ikili füze kutusu) ve dönen antenli radar aracı.
   Havada: TB2 tarzı İHA'lar (itici pervane, ters V kuyruk, seyir ışıkları), F-16 tarzı jet.
   Güdümlü roketler duman izi bırakır; İHA'lar kaçar ve fişek atar; jet it dalaşına girip takla atar.
   Vurulan İHA dönerek, dumanla yere düşer.
   Yalnızca yanlarda yeterli boşluk varsa ve hareket azaltma kapalıysa çalışır. */
(function () {
  'use strict';
  var ewT = function (t, e) { return window.ewTr ? window.ewTr(t, e) : document.documentElement.lang === 'en' ? e : t; };
  var enabled = !document.documentElement.classList.contains('still');
  var TAU = Math.PI * 2, rnd = function (a, b) { return a + Math.random() * (b - a); };
  var cs = getComputedStyle(document.documentElement);
  var v = function (n, d) { return (cs.getPropertyValue(n) || d).trim() || d; };
  var C = { steel: v('--steel', '#7f97b8'), ink: v('--ink', '#eaf0f8'), hot: v('--mark', '#ff5a1f'), bg: v('--sheet', '#101722'), smoke: '#8794a8', red: '#ff3b4f', grn: '#3fe08a' };
  document.addEventListener('ew-theme', function () { cs = getComputedStyle(document.documentElement); C.steel = v('--steel', C.steel); C.hot = v('--mark', C.hot); C.bg = v('--sheet', C.bg); });
  var norm = function (a) { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
  var dist = function (a, b) { return Math.hypot(a.x - b.x, a.y - b.y); };

  var st = document.createElement('style');
  st.textContent = '.sky{position:fixed;top:0;height:100vh;z-index:0;pointer-events:none}'
    + 'body>header,body>main,body>footer{position:relative;z-index:1}';
  document.head.appendChild(st);

  function Strip(side) {
    var cv = document.createElement('canvas'); cv.className = 'sky'; cv.setAttribute('aria-hidden', 'true');
    cv.style[side] = '0'; document.body.appendChild(cv);
    var g = cv.getContext('2d'), W = 0, H = 0, on = false, K = 1, GY = 0, clock = 0;
    var drones = [], missiles = [], flares = [], booms = [], tracers = [], jets = [], vehicles = [], respawn = [], puffs = [], wrecks = [], sparks = [];

    this.width = function () { return on ? W : 0; };
    this.resize = function (w) {
      on = w >= 130; cv.style.display = on ? 'block' : 'none'; if (!on) return;
      var dpr = Math.min(2, devicePixelRatio || 1); W = Math.floor(w); H = innerHeight;
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      K = Math.max(1, Math.min(1.5, W / 260)); GY = H - 16;
      vehicles = W > 230 ? [lau(.2, 1), rad(.52), lau(.84, -1)] : [lau(.3, 1), rad(.76)];
      drones = drones.filter(function (d) { return d.x < W; });
      if (!jets.length && W >= 160) jets.push(newJet());
    };
    function lau(f, face) { return { kind: 'L', x: W * f, face: face, el: -Math.PI / 2 - .3 * face, t: rnd(2, 5), flash: 0 }; }
    function rad(f) { return { kind: 'R', x: W * f, ph: rnd(0, TAU), lock: null }; }
    function newDrone() { return { x: rnd(20, W - 20), y: -14, a: rnd(1.2, 1.95), v: rnd(26, 34), w: 0, hp: 3, cd: 0, blink: rnd(0, 1), evade: 0, prop: 0, wp: null }; }
    function newJet() { return { x: W / 2, y: -40, a: Math.PI / 2, v: 170, w: 0, off: rnd(1, 3), gun: 0, ab: 0, puff: 0, pass: 0 }; }
    var clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
    /* dönüş hızı birden değişmez: uçak önce yatar, sonra döner */
    function roll(o, want, rate, dt) { o.w += clamp(want - o.w, -rate * dt, rate * dt); }
    function box() { return { x0: 20, x1: W - 20, y0: H * .1, y1: H * .58 }; }
    function steerIn(o, b, k) {
      if (o.x < b.x0 || o.x > b.x1 || o.y < b.y0 || o.y > b.y1) {
        var want = Math.atan2((b.y0 + b.y1) / 2 - o.y, (b.x0 + b.x1) / 2 - o.x); return Math.sign(norm(want - o.a)) * k;
      }
      return 0;
    }
    function puff(x, y, r, vr, life, a, col, vx, vy) {
      if (puffs.length > 280) puffs.shift();
      puffs.push({ x: x, y: y, r: r, vr: vr, life: life, a0: a, t: 0, col: col || C.smoke, vx: vx || 0, vy: vy || 0 });
    }
    function boom(x, y, big) {
      booms.push({ x: x, y: y, t: 0, big: big });
      for (var i = 0; i < (big ? 10 : 5); i++) { var a = rnd(0, TAU), s = rnd(25, big ? 70 : 45); sparks.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: rnd(.4, .9) }); }
      for (var j = 0; j < (big ? 6 : 3); j++) puff(x + rnd(-4, 4), y + rnd(-4, 4), rnd(2, 4), rnd(6, 12), rnd(1.2, 2), .45, '#5d6878', rnd(-6, 6), rnd(-8, 2));
    }
    function kill(d) {
      var i = drones.indexOf(d); if (i < 0) return;
      drones.splice(i, 1); boom(d.x, d.y, true); respawn.push(rnd(3, 6));
      wrecks.push({ x: d.x, y: d.y, vx: Math.cos(d.a) * d.v * .6, vy: -10, rot: d.a, vr: rnd(-6, 6), p: 0 });
    }
    /* tıklanan yerdeki İHA, jet, roket ya da yer aracı patlar */
    this.hit = function (x, y) {
      if (!on) return 0;
      var p = { x: x, y: y }, R = 16 * K, hitAny = 0;
      drones.slice().forEach(function (d) { if (dist(p, d) < R) { kill(d); hitAny++; } });
      jets.forEach(function (j) {
        if (j.off <= 0 && dist(p, j) < R) {
          boom(j.x, j.y, true); boom(j.x + rnd(-6, 6), j.y + rnd(-6, 6), false); hitAny++;
          wrecks.push({ x: j.x, y: j.y, vx: Math.cos(j.a) * j.v * .35, vy: Math.sin(j.a) * j.v * .2 - 10, rot: j.a, vr: rnd(-8, 8), p: 0, jet: true });
          j.off = rnd(3, 6);
        }
      });
      for (var i = missiles.length - 1; i >= 0; i--) if (dist(p, missiles[i]) < R) { boom(missiles[i].x, missiles[i].y, false); missiles.splice(i, 1); hitAny++; }
      vehicles.forEach(function (V) {
        if (V.dead > 0) return;
        if (Math.abs(x - V.x) < 26 * K && y > GY - 34 * K && y < GY + 8) { V.dead = rnd(6, 9); boom(V.x, GY - 10 * K, true); dust(V.x, 12); hitAny++; }
      });
      return hitAny;
    };
    function nearestDrone(p) { var best = null, bd = 1e9; drones.forEach(function (d) { var k = dist(p, d); if (k < bd) { bd = k; best = d; } }); return best; }
    function muzzle(V) { var px = V.x - 6 * K * V.face, py = GY - 14 * K; return { x: px + Math.cos(V.el) * 24 * K, y: py + Math.sin(V.el) * 24 * K, px: px, py: py }; }
    function dust(x, n) { for (var q = 0; q < n; q++) puff(x + rnd(-18, 18) * K, GY - 2, rnd(2, 4), rnd(8, 14), rnd(1, 1.8), .35, '#6b7687', rnd(-14, 14), rnd(-10, -3)); }

    this.step = function (dt) {
      if (!on) return;
      clock += dt;
      var want = W > 230 ? 2 : 1;
      for (var r = respawn.length - 1; r >= 0; r--) { respawn[r] -= dt; if (respawn[r] <= 0) { respawn.splice(r, 1); drones.push(newDrone()); } }
      while (drones.length + respawn.length < want) drones.push(newDrone());
      var B = box();

      /* İHA'lar */
      drones.forEach(function (d) {
        /* uzun düz bacaklar: uzaktaki bir noktaya uçar, varınca yenisini seçer */
        if (!d.wp || dist(d, d.wp) < 26) { var tries = 0; do { d.wp = { x: rnd(B.x0, B.x1), y: rnd(B.y0, B.y1) }; } while (dist(d, d.wp) < H * .22 && ++tries < 8); }
        var want = clamp(norm(Math.atan2(d.wp.y - d.y, d.wp.x - d.x) - d.a) * 1.1, -.5, .5), sp = d.v, threat = null, td = 100, rr = .9;
        missiles.forEach(function (m) { var k = dist(m, d); if (m.tg === d && k < td) { td = k; threat = m; } });
        if (threat) {
          if (!d.evade) d.evade = Math.random() < .5 ? 1.25 : -1.25;
          var away = Math.atan2(d.y - threat.y, d.x - threat.x) + d.evade;
          want = Math.sign(norm(away - d.a)) * 2.2; sp = d.v * 1.6; rr = 7;
          if (d.cd <= 0 && td < 72) {
            d.cd = rnd(3, 5);
            for (var f = 0; f < 4; f++) flares.push({ x: d.x, y: d.y, vx: -Math.cos(d.a) * 22 + rnd(-22, 22), vy: -Math.sin(d.a) * 22 + rnd(-8, 12), t: 0 });
            missiles.forEach(function (m) { if (m.tg === d && Math.random() < .45) m.tg = flares[flares.length - 1 - Math.floor(rnd(0, 4))]; });
          }
        } else d.evade = 0;
        d.cd -= dt; d.blink += dt; d.prop += dt * 40;
        roll(d, want, rr, dt); d.sp = sp;
        d.a = norm(d.a + d.w * dt); d.x += Math.cos(d.a) * sp * dt; d.y += Math.sin(d.a) * sp * dt;
      });

      /* yer araçları */
      var target = drones.filter(function (d) { return d.y > 24; })[0] || null;
      vehicles.forEach(function (V) {
        if (V.dead > 0) { V.dead -= dt; if (V.dead < 1.2 && Math.random() < .3) puff(V.x + rnd(-10, 10), GY - 6, 2, 6, 1.6, .3); return; }
        if (V.kind === 'R') { V.ph += dt * (target ? 1.2 : 2.2); V.lock = target; return; }
        V.t -= dt; V.flash = Math.max(0, V.flash - dt);
        var mz = muzzle(V), aim = target ? Math.atan2(target.y - mz.py, target.x - mz.px) : -Math.PI / 2 - .3 * V.face;
        aim = Math.max(-Math.PI + .3, Math.min(-.3, aim));
        V.el += norm(aim - V.el) * Math.min(1, dt * 2.6);
        if (V.t <= 0 && target && missiles.length < 2 && Math.abs(norm(aim - V.el)) < .15) {
          V.t = rnd(4.5, 9); V.flash = .3; mz = muzzle(V);
          missiles.push({ x: mz.x, y: mz.y, a: V.el, v: 30, tg: nearestDrone(V), life: 0, pt: 0 });
          dust(V.x, 7);
        }
      });

      /* güdümlü roketler */
      for (var i = missiles.length - 1; i >= 0; i--) {
        var m = missiles[i]; m.life += dt; m.v = Math.min(155, m.v + 200 * dt);
        var tg = m.tg;
        if (tg && tg.t !== undefined && tg.t > 1.8) tg = m.tg = null;
        if (tg && tg.hp !== undefined && drones.indexOf(tg) < 0) tg = m.tg = null;
        if (tg) {
          var lead = tg.hp !== undefined ? .25 : 0;
          var tx = tg.x + (tg.vx !== undefined ? tg.vx : Math.cos(tg.a) * tg.v) * lead, ty = tg.y + (tg.vy !== undefined ? tg.vy : Math.sin(tg.a) * tg.v) * lead;
          var da = norm(Math.atan2(ty - m.y, tx - m.x) - m.a); m.a += Math.max(-2.7 * dt, Math.min(2.7 * dt, da));
          if (dist(m, tg) < 6 * K) {
            if (tg.hp !== undefined) kill(tg); else { boom(m.x, m.y, false); var fi = flares.indexOf(tg); if (fi >= 0) flares.splice(fi, 1); }
            missiles.splice(i, 1); continue;
          }
        }
        m.x += Math.cos(m.a) * m.v * dt; m.y += Math.sin(m.a) * m.v * dt;
        m.pt -= dt; if (m.pt <= 0) { m.pt = .022; puff(m.x - Math.cos(m.a) * 9 * K, m.y - Math.sin(m.a) * 9 * K, 1.2 * K, 5.5, 1.7, .42); }
        if (m.life > 5.5 || m.x < -30 || m.x > W + 30 || m.y < -40) { boom(m.x, m.y, false); missiles.splice(i, 1); }
      }

      /* jet */
      jets.forEach(function (j) {
        j.ab += dt * 30;
        /* ekran dışında: bir sonraki geçişi bekler, sonra üstten ya da alçaktan hızla girer */
        if (j.off > 0) {
          j.off -= dt; if (j.off > 0) return;
          var t0 = nearestDrone({ x: W / 2, y: H * .35 }), top = Math.random() < .7;
          j.x = clamp((t0 ? t0.x : W / 2) + rnd(-W * .3, W * .3), 16, W - 16); j.y = top ? -30 : H * .82;
          j.a = (top ? Math.PI / 2 : -Math.PI / 2) + rnd(-.3, .3); j.v = rnd(175, 215); j.w = 0; j.pass = 0;
        }
        j.pass += dt;
        var t = nearestDrone(j), want = 0, firing = false;
        if (t) {
          var lx = t.x + Math.cos(t.a) * (t.sp || t.v) * .35, ly = t.y + Math.sin(t.a) * (t.sp || t.v) * .35;
          var da = norm(Math.atan2(ly - j.y, lx - j.x) - j.a), d = dist(j, t);
          /* yalnızca hedef önündeyse ona döner; geçtiyse düz devam edip ekrandan çıkar */
          if (Math.abs(da) < 1.05 && d > 22) want = clamp(da * 2.4, -1.5, 1.5);
          if (Math.abs(da) < .12 && d < 130) firing = true;
        }
        /* kenara yaklaşınca hafifçe içeri kır */
        if ((j.x < 14 && Math.cos(j.a) < 0) || (j.x > W - 14 && Math.cos(j.a) > 0)) want = (Math.sin(j.a) > 0 ? 1 : -1) * (j.x < 14 ? -1 : 1) * 1.2;
        roll(j, want, 5, dt);
        j.v = clamp(j.v + (Math.abs(j.w) > .6 ? -40 : 30) * dt, 140, 220);
        if (firing) { j.gun -= dt; if (j.gun <= 0) { j.gun = .07; tracers.push({ x: j.x + Math.cos(j.a) * 12 * K, y: j.y + Math.sin(j.a) * 12 * K, a: j.a + rnd(-.03, .03), t: 0 }); } }
        j.a = norm(j.a + j.w * dt); j.x += Math.cos(j.a) * j.v * dt; j.y += Math.sin(j.a) * j.v * dt;
        j.puff -= dt; if (j.puff <= 0) { j.puff = .03; puff(j.x - Math.cos(j.a) * 12 * K, j.y - Math.sin(j.a) * 12 * K, .7, 2, .9, .22, C.steel); }
        if (j.y < -50 || j.y > H * .9 || j.x < -40 || j.x > W + 40) j.off = rnd(1.5, 4);
      });
      for (var k = tracers.length - 1; k >= 0; k--) {
        var tr = tracers[k]; tr.t += dt; tr.x += Math.cos(tr.a) * 460 * dt; tr.y += Math.sin(tr.a) * 460 * dt;
        var hit = null; drones.forEach(function (d) { if (dist(tr, d) < 7 * K) hit = d; });
        if (hit) { tracers.splice(k, 1); if (--hit.hp <= 0) kill(hit); else boom(tr.x, tr.y, false); continue; }
        if (tr.t > .35) tracers.splice(k, 1);
      }

      /* düşen enkaz */
      for (var w = wrecks.length - 1; w >= 0; w--) {
        var e = wrecks[w]; e.vy += 55 * dt; e.vx *= (1 - .6 * dt); e.x += e.vx * dt; e.y += e.vy * dt; e.rot += e.vr * dt;
        e.p -= dt; if (e.p <= 0) { e.p = .03; puff(e.x, e.y, 1.5, 7, 1.6, .5, '#4d5664'); }
        if (e.y >= GY - 2) { boom(e.x, GY - 3, false); dust(e.x, 6); wrecks.splice(w, 1); }
      }
      /* parçacıklar */
      for (var q = flares.length - 1; q >= 0; q--) { var f2 = flares[q]; f2.t += dt; f2.vy += 26 * dt; f2.x += f2.vx * dt; f2.y += f2.vy * dt; if (Math.random() < .5) puff(f2.x, f2.y, .8, 3, .6, .25, '#ffb08a'); if (f2.t > 1.8) flares.splice(q, 1); }
      for (var p = puffs.length - 1; p >= 0; p--) { var u = puffs[p]; u.t += dt; u.r += u.vr * dt; u.x += u.vx * dt; u.y += u.vy * dt - 3 * dt; if (u.t > u.life) puffs.splice(p, 1); }
      for (var s = sparks.length - 1; s >= 0; s--) { var sp = sparks[s]; sp.t += dt; sp.vy += 60 * dt; sp.x += sp.vx * dt; sp.y += sp.vy * dt; if (sp.t > sp.life) sparks.splice(s, 1); }
      for (var b = booms.length - 1; b >= 0; b--) { booms[b].t += dt; if (booms[b].t > .7) booms.splice(b, 1); }
    };

    /* ---------- çizim ---------- */
    function line(x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
    function poly(pts, fill) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } g.stroke(); }
    function lw(px) { g.lineWidth = px / K; }

    function drawDrone(d) {
      g.save(); g.translate(d.x, d.y); g.rotate(d.a); g.scale(K, K * (1 - Math.min(.3, Math.abs(d.w) * .25))); lw(1); g.strokeStyle = C.steel;
      poly([10, 0, 7, -1.7, -6, -1.2, -8.5, 0, -6, 1.2, 7, 1.7], C.bg);                  // gövde
      poly([3.2, -14, 3.2, 14, .8, 14, .8, -14], C.bg);                                    // kanat
      line(-6, -1, -10, -5.5); line(-6, 1, -10, 5.5);                                      // ters V kuyruk
      line(-10, -5.5, -11.2, -5.5); line(-10, 5.5, -11.2, 5.5);
      g.beginPath(); g.arc(6, 0, 1, 0, TAU); g.stroke();                                    // kamera
      var pl = 4.2 * Math.abs(Math.cos(d.prop)); g.strokeStyle = C.ink; line(-9.2, -pl, -9.2, pl); // itici pervane
      var bl = (d.blink % 1.2) < .12;
      g.fillStyle = bl ? C.red : 'rgba(255,59,79,.35)'; g.fillRect(1, -14.8, 1.6, 1.6);    // seyir ışıkları
      g.fillStyle = bl ? C.grn : 'rgba(63,224,138,.35)'; g.fillRect(1, 13.2, 1.6, 1.6);
      if ((d.blink % .6) < .08) { g.fillStyle = C.hot; g.beginPath(); g.arc(-3, 0, 1.1, 0, TAU); g.fill(); }
      g.restore();
    }
    function drawJet(j) {
      if (j.off > 0) return;
      g.save(); g.translate(j.x, j.y); g.rotate(j.a); g.scale(K, K * (1 - Math.min(.45, Math.abs(j.w) * .3))); lw(1); g.strokeStyle = C.ink;
      var fl = (j.v - 120) / 18 + 3 * Math.abs(Math.sin(j.ab));
      g.fillStyle = C.hot; g.globalAlpha = .85; g.beginPath(); g.moveTo(-10, -1.3); g.lineTo(-10 - fl, 0); g.lineTo(-10, 1.3); g.fill();
      g.fillStyle = '#fff3e8'; g.beginPath(); g.moveTo(-10, -.6); g.lineTo(-10 - fl * .5, 0); g.lineTo(-10, .6); g.fill(); g.globalAlpha = 1;
      poly([13, 0, 9, -1.6, 6, -2.2, 3, -2.4, -1.5, -10, -5, -10, -5.5, -2.4, -8, -2.4, -11, -6.5, -12.5, -6.5, -11, -1.6, -10, 0,
        -11, 1.6, -12.5, 6.5, -11, 6.5, -8, 2.4, -5.5, 2.4, -5, 10, -1.5, 10, 3, 2.4, 6, 2.2, 9, 1.6], C.bg);
      g.fillStyle = C.steel; g.beginPath(); g.ellipse(6.5, 0, 2.4, 1, 0, 0, TAU); g.fill();    // kokpit
      line(-3.2, -10, -3.2, -11.8); line(-3.2, 10, -3.2, 11.8);                                 // kanat ucu füzeleri
      g.restore();
    }
    function drawMissile(m) {
      g.save(); g.translate(m.x, m.y); g.rotate(m.a); g.scale(K, K); lw(.9); g.strokeStyle = C.ink;
      var fl = 3.5 + Math.random() * 5;
      g.fillStyle = C.hot; g.beginPath(); g.moveTo(-7.5, -1.2); g.lineTo(-7.5 - fl, 0); g.lineTo(-7.5, 1.2); g.fill();
      g.fillStyle = '#fff3e8'; g.beginPath(); g.moveTo(-7.5, -.5); g.lineTo(-7.5 - fl * .45, 0); g.lineTo(-7.5, .5); g.fill();
      poly([5, -1.2, 8.5, 0, 5, 1.2, -7.5, 1.2, -7.5, -1.2], C.bg);
      poly([-5, -1.2, -8, -3.8, -7.5, -1.2]); poly([-5, 1.2, -8, 3.8, -7.5, 1.2]);              // arka kanatçıklar
      poly([2.5, -1.2, 1.4, -2.7, .6, -1.2]); poly([2.5, 1.2, 1.4, 2.7, .6, 1.2]);              // orta kanatçıklar
      line(4.2, -1.2, 4.2, 1.2);
      g.restore();
    }
    function wheel(x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = C.bg; g.fill(); g.stroke(); g.beginPath(); g.arc(x, y, r * .35, 0, TAU); g.stroke(); }
    function drawLauncher(V) {
      g.save(); g.translate(V.x, GY); g.scale(K * V.face, K); lw(1); g.strokeStyle = C.steel;
      poly([-22, -5, 22, -5, 22, -9, -22, -9], C.bg);                                       // şasi
      poly([14, -9, 14, -19, 20, -19, 24, -13, 24, -9], C.bg);                              // kabin
      line(20.3, -18, 23.2, -13.6);                                                          // ön cam
      g.fillStyle = C.steel; g.globalAlpha = .5; g.fillRect(15.5, -17.5, 3.5, 4); g.globalAlpha = 1;
      wheel(-16, -3, 3); wheel(-9, -3, 3); wheel(17, -3, 3);
      line(-22, -9, -24, -2); line(-24, -2, -26, -2);                                        // destek ayağı
      line(-10, -9, -6, -14);                                                                 // kaldırma pistonu
      g.restore();
      var mz = muzzle(V);                                                                     // füze kutusu
      g.save(); g.translate(mz.px, mz.py); g.rotate(V.el); g.scale(K, K); lw(1); g.strokeStyle = C.ink;
      poly([0, -4.4, 24, -4.4, 24, 4.4, 0, 4.4], C.bg); line(0, 0, 24, 0); line(20, -4.4, 20, 4.4);
      g.beginPath(); g.arc(0, 0, 1.6, 0, TAU); g.stroke();
      if (V.flash > 0) { g.fillStyle = C.hot; g.globalAlpha = Math.min(1, V.flash * 4); g.beginPath(); g.arc(27, 0, 5, 0, TAU); g.fill(); g.fillStyle = '#fff3e8'; g.beginPath(); g.arc(26, 0, 2.2, 0, TAU); g.fill(); g.globalAlpha = 1; }
      g.restore();
    }
    function drawRadar(V) {
      g.save(); g.translate(V.x, GY); g.scale(K, K); lw(1); g.strokeStyle = C.steel;
      poly([-16, -5, 16, -5, 16, -9, -16, -9], C.bg);
      poly([10, -9, 10, -18, 15, -18, 18, -13, 18, -9], C.bg);
      wheel(-11, -3, 3); wheel(11, -3, 3);
      poly([-12, -9, -12, -16, 4, -16, 4, -9], C.bg);                                       // kabin / jeneratör
      line(-4, -16, -4, -27);                                                                 // direk
      var cw = 10 * Math.abs(Math.cos(V.ph)), front = Math.cos(V.ph) > 0;                      // dönen anten paneli
      g.fillStyle = front ? 'rgba(127,151,184,.35)' : C.bg; g.fillRect(-4 - cw / 2, -34, cw, 7); g.strokeRect(-4 - cw / 2, -34, cw, 7);
      if (cw > 3) line(-4 - cw / 2, -30.5, -4 + cw / 2, -30.5);
      if ((clock % 1) < .1) { g.fillStyle = C.hot; g.fillRect(-5, -37, 2, 2); }
      g.restore();
      var sx = V.x - 4 * K, sy = GY - 31 * K;
      if (V.lock) {                                                                           // kilit çizgisi ve hedef çerçevesi
        g.strokeStyle = C.hot; g.globalAlpha = .28 + .12 * Math.sin(clock * 8); g.setLineDash([3, 6]); g.lineWidth = 1;
        line(sx, sy, V.lock.x, V.lock.y); g.setLineDash([]);
        g.globalAlpha = .75; var r = 9 * K, x = V.lock.x, y = V.lock.y; g.beginPath();
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { g.moveTo(x + c[0] * r, y + c[1] * r * .45); g.lineTo(x + c[0] * r, y + c[1] * r); g.lineTo(x + c[0] * r * .45, y + c[1] * r); });
        g.stroke(); g.globalAlpha = 1;
      } else {                                                                                // tarama yayı
        var a0 = -Math.PI / 2 + Math.sin(clock * .9) * 1.1;
        g.strokeStyle = C.steel; g.globalAlpha = .2; g.lineWidth = 1; g.beginPath(); g.arc(sx, sy, 60 * K, a0 - .25, a0 + .25); g.stroke(); g.globalAlpha = 1;
      }
    }
    function drawWreck(e) {
      g.save(); g.translate(e.x, e.y); g.rotate(e.rot); g.scale(K, K); lw(1); g.strokeStyle = C.steel;
      poly([8, 0, 5, -1.5, -6, -1.1, -8, 0, -6, 1.1, 5, 1.5], C.bg); line(2, -9, 2, 6); line(-6, 0, -9, 4);
      g.fillStyle = C.hot; g.globalAlpha = .6 + Math.random() * .4; g.beginPath(); g.arc(0, 0, 2 + Math.random() * 1.5, 0, TAU); g.fill(); g.globalAlpha = 1;
      g.restore();
    }

    this.draw = function () {
      if (!on) return;
      g.clearRect(0, 0, W, H); g.lineCap = 'round'; g.lineJoin = 'round';
      g.strokeStyle = C.steel; g.lineWidth = 1; g.globalAlpha = .5; line(0, GY, W, GY);           // zemin
      g.globalAlpha = .25; g.setLineDash([2, 7]); line(0, GY + 5, W, GY + 5); g.setLineDash([]); g.globalAlpha = 1;
      puffs.forEach(function (u) { g.globalAlpha = u.a0 * (1 - u.t / u.life); g.fillStyle = u.col; g.beginPath(); g.arc(u.x, u.y, u.r, 0, TAU); g.fill(); });
      g.globalAlpha = 1;
      vehicles.forEach(function (V) { if (V.dead > 0) return; if (V.kind === 'R') drawRadar(V); else drawLauncher(V); });
      drones.forEach(drawDrone);
      wrecks.forEach(drawWreck);
      jets.forEach(drawJet);
      missiles.forEach(drawMissile);
      g.lineWidth = 1.2; g.strokeStyle = '#ffd2bf';
      tracers.forEach(function (t) { line(t.x, t.y, t.x - Math.cos(t.a) * 9, t.y - Math.sin(t.a) * 9); });
      flares.forEach(function (f) { var a = Math.max(0, 1 - f.t / 1.8); g.fillStyle = '#fff3e8'; g.globalAlpha = a; g.beginPath(); g.arc(f.x, f.y, 1.3, 0, TAU); g.fill(); g.fillStyle = C.hot; g.globalAlpha = a * .35; g.beginPath(); g.arc(f.x, f.y, 4.5, 0, TAU); g.fill(); });
      g.globalAlpha = 1;
      sparks.forEach(function (s) { g.strokeStyle = C.hot; g.globalAlpha = 1 - s.t / s.life; line(s.x, s.y, s.x - s.vx * .03, s.y - s.vy * .03); });
      booms.forEach(function (b) {
        var p = b.t / .7, R = (b.big ? 15 : 7) * K * Math.sqrt(p);
        g.globalAlpha = 1 - p; g.strokeStyle = C.hot; g.lineWidth = 1.4; g.beginPath(); g.arc(b.x, b.y, R, 0, TAU); g.stroke();
        if (p < .3) { g.globalAlpha = (1 - p / .3) * .9; g.fillStyle = '#fff3e8'; g.beginPath(); g.arc(b.x, b.y, R * .55, 0, TAU); g.fill(); g.fillStyle = C.hot; g.globalAlpha *= .6; g.beginPath(); g.arc(b.x, b.y, R * .9, 0, TAU); g.fill(); }
      });
      g.globalAlpha = 1;
    };
  }

  var L = new Strip('left'), R = new Strip('right');
  function layout() {
    var w = innerWidth, ref = document.querySelector('main.wrap') || document.querySelector('.wrap'), gl, gr;
    if (ref) { var r = ref.getBoundingClientRect(), c2 = getComputedStyle(ref); gl = r.left + parseFloat(c2.paddingLeft) - 16; gr = w - (r.right - parseFloat(c2.paddingRight)) - 16; }
    else { gl = gr = Math.max(0, (w - Math.min(w, 1200)) / 2) + Math.max(.04 * w, 18) - 16; }
    var room = Math.max(gl, gr) >= 130;
    if (!enabled || !sides) gl = gr = 0;
    L.resize(gl); R.resize(gr);
    toggleUi(room && enabled);
  }
  /* yalnızca yandaki savaş animasyonunu açıp kapatan düğme (sağ altta); seçim bu cihazda hatırlanır */
  var sides = true; try { sides = localStorage.getItem('ew-sides') !== 'off'; } catch (e) { /* yok */ }
  var tb = null;
  function toggleUi(show) {
    if (!tb) {
      var st = document.createElement('style');
      st.textContent = '.sky-t{position:fixed;right:16px;bottom:16px;z-index:60;display:inline-flex;align-items:center;gap:8px;min-height:38px;padding:0 12px;border:1px solid var(--rule);border-radius:4px;background:color-mix(in srgb,var(--sheet) 92%,transparent);color:var(--ink);font:700 13px Manrope,sans-serif;cursor:pointer;box-shadow:0 12px 28px -14px rgba(0,0,0,.7)}'
        + '.sky-t[hidden]{display:none}.sky-t:hover{border-color:var(--ink)}.sky-t:focus-visible{outline:3px solid var(--mark);outline-offset:2px}'
        + '.sky-t i{position:relative;width:28px;height:16px;border-radius:9px;background:var(--rule);transition:background .2s}.sky-t i::after{content:"";position:absolute;left:2px;top:2px;width:12px;height:12px;border-radius:50%;background:var(--ink);transition:transform .2s}'
        + '.sky-t[aria-checked=true] i{background:var(--mark)}.sky-t[aria-checked=true] i::after{transform:translateX(12px)}';
      document.head.appendChild(st);
      tb = document.createElement('button'); tb.type = 'button'; tb.className = 'sky-t'; tb.setAttribute('role', 'switch');
      tb.innerHTML = '<i aria-hidden="true"></i><span></span>';
      tb.addEventListener('click', function () {
        sides = !sides; try { localStorage.setItem('ew-sides', sides ? 'on' : 'off'); } catch (e) { /* yok */ }
        if (window.ewTrack) window.ewTrack('yan animasyon: ' + (sides ? 'açık' : 'kapalı'));
        layout();
      });
      document.addEventListener('ew-lang', label);
      document.body.appendChild(tb);
    }
    tb.hidden = !show; label();
  }
  function label() {
    if (!tb) return;
    var en = document.documentElement.lang === 'en';
    tb.setAttribute('aria-checked', sides); tb.lastChild.textContent = ewT('Yan savaş', 'Side battle');
    tb.title = sides ? ewT('Yandaki animasyonları kapat', 'Turn off the side animations') : ewT('Yandaki animasyonları aç', 'Turn on the side animations');
  }
  document.addEventListener('ew-motion', function (e) { enabled = !!e.detail; layout(); });
  layout(); addEventListener('resize', layout);
  var last = 0;
  (function loop(t) {
    var dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t;
    if (!document.hidden && enabled) { L.step(dt); R.step(dt); L.draw(); R.draw(); }
    requestAnimationFrame(loop);
  })(0);
  window.__skies = { L: L, R: R };
  /* sayfadaki tıklama koordinatını iki şeride gönder */
  window.ewSkyHit = function (cx, cy) {
    if (!enabled || !sides) return 0;
    var a = L.hit(cx, cy), wr = R.width ? R.width() : 0, b = R.hit(cx - (innerWidth - wr), cy);
    return a + b;
  };
})();
