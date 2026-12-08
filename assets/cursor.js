/* Fare animasyonu: teknik çizim nişangâhı imleci yumuşakça takip eder, yanında X/Y koordinatı yazar.
   Tıklanabilir bir şeyin üstüne gelince köşe parantezine dönüşür. Tıklanan yerde patlama olur;
   yanlardaki İHA, jet, roket ya da araç vurulursa o da patlar.
   Sadece fareli cihazlarda çalışır; "Animasyonlar" kapalıysa ya da azaltılmış hareket seçiliyse görünmez. */
(function () {
  'use strict';
  var ewT = function (t, e) { return window.ewTr ? window.ewTr(t, e) : document.documentElement.lang === 'en' ? e : t; };
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var motionOn = function () { return !document.documentElement.classList.contains('still') && !reduce.matches; };

  /* ---- tıklama patlaması: parlama, şok halkası, kıvılcımlar, duman ---- */
  var fx = document.createElement('canvas'), g = fx.getContext('2d'), P = [], fxRaf = 0, dpr = 1;
  fx.setAttribute('aria-hidden', 'true');
  fx.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147482999';
  function fxSize() { dpr = Math.min(2, devicePixelRatio || 1); fx.width = innerWidth * dpr; fx.height = innerHeight * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); }
  function boom(x, y, big) {
    if (!fx.parentNode) { document.body.appendChild(fx); fxSize(); addEventListener('resize', fxSize); }
    MK = (getComputedStyle(document.documentElement).getPropertyValue('--mark') || '#ff5a1f').trim();
    var s = big ? 1.7 : 1, i, a, v;
    P.push({ k: 'flash', x: x, y: y, t: 0, life: .18, r: 16 * s });
    P.push({ k: 'ring', x: x, y: y, t: 0, life: .5, r: 48 * s });
    for (i = 0; i < (big ? 26 : 16); i++) { a = Math.random() * 6.283; v = (120 + Math.random() * 240) * s; P.push({ k: 'spark', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0, life: .35 + Math.random() * .45, hot: Math.random() < .35 }); }
    for (i = 0; i < (big ? 9 : 5); i++) { a = Math.random() * 6.283; v = 20 + Math.random() * 40; P.push({ k: 'smoke', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 25, t: 0, life: .9 + Math.random() * .7, r: (5 + Math.random() * 6) * s }); }
    for (i = 0; i < (big ? 6 : 3); i++) { a = Math.random() * 6.283; v = 90 + Math.random() * 140; P.push({ k: 'deb', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, t: 0, life: .9, rot: a, vr: (Math.random() - .5) * 20 }); }
    if (!fxRaf) { last = 0; fxRaf = requestAnimationFrame(tick); }
  }
  var last = 0, MK = '#ff5a1f';
  function tick(ts) {
    var dt = last ? Math.min(.05, (ts - last) / 1000) : .016; last = ts;
    g.clearRect(0, 0, innerWidth, innerHeight); g.lineCap = 'round';
    for (var i = P.length - 1; i >= 0; i--) {
      var p = P[i], q; p.t += dt; q = p.t / p.life;
      if (q >= 1) { P.splice(i, 1); continue; }
      if (p.k === 'flash') { g.globalAlpha = 1 - q; g.fillStyle = '#fff3e8'; g.beginPath(); g.arc(p.x, p.y, p.r * (0.6 + q), 0, 6.283); g.fill(); g.fillStyle = MK; g.globalAlpha = (1 - q) * .55; g.beginPath(); g.arc(p.x, p.y, p.r * (1.2 + q * 1.4), 0, 6.283); g.fill(); }
      else if (p.k === 'ring') { var e = 1 - Math.pow(1 - q, 3); g.globalAlpha = (1 - q) * .9; g.strokeStyle = MK; g.lineWidth = 2.2 * (1 - q) + .4; g.beginPath(); g.arc(p.x, p.y, p.r * e, 0, 6.283); g.stroke(); }
      else if (p.k === 'spark') { p.vx *= 1 - 3 * dt; p.vy = p.vy * (1 - 3 * dt) + 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = 1 - q; g.strokeStyle = p.hot ? '#fff3e8' : MK; g.lineWidth = 1.6; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); g.stroke(); }
      else if (p.k === 'smoke') { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 1.5 * dt; p.vy *= 1 - 1.5 * dt; g.globalAlpha = (1 - q) * .35; g.fillStyle = '#6b7687'; g.beginPath(); g.arc(p.x, p.y, p.r * (1 + q * 2.2), 0, 6.283); g.fill(); }
      else { p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; g.globalAlpha = 1 - q * q; g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = '#7f97b8'; g.fillRect(-3, -1, 6, 2); g.restore(); }
    }
    g.globalAlpha = 1;
    fxRaf = P.length ? requestAnimationFrame(tick) : 0;
    if (!P.length) g.clearRect(0, 0, innerWidth, innerHeight);
  }

  /* ---- skor: yandaki hedefleri vurdukça sayar; 10'da sürpriz ---- */
  var hits = 0, hud = null, best = 0;
  try { best = +localStorage.getItem('ew-score-best') || 0; } catch (e) { /* yok */ }
  var en = function () { return document.documentElement.lang === 'en'; };
  function score(n) {
    if (!hud) {
      var st = document.createElement('style');
      st.textContent = '.ew-hud{position:fixed;left:16px;bottom:16px;z-index:60;display:flex;align-items:center;gap:10px;padding:8px 12px;border:1px solid var(--rule);border-left:3px solid var(--mark);border-radius:4px;background:color-mix(in srgb,var(--sheet) 92%,transparent);color:var(--ink);font:700 14px Manrope,sans-serif;box-shadow:0 14px 30px -14px rgba(0,0,0,.7);animation:hudin .3s ease}'
        + '.ew-hud b{font:800 20px Unbounded,sans-serif;color:var(--mark);min-width:1.3em;text-align:right;display:inline-block}.ew-hud small{color:var(--mute);font-weight:600}'
        + '.ew-hud.pop b{animation:hudpop .35s ease}@keyframes hudpop{40%{transform:scale(1.45)}}@keyframes hudin{from{opacity:0;transform:translateY(10px)}}'
        + '.ew-toast{position:fixed;left:50%;top:22%;z-index:61;transform:translateX(-50%);padding:16px 22px;border:1px solid var(--mark);border-radius:6px;background:var(--sheet);color:var(--ink);text-align:center;font:700 15px Manrope,sans-serif;box-shadow:0 30px 60px -20px rgba(0,0,0,.8);animation:toast 3.6s ease forwards;pointer-events:none}'
        + '.ew-toast b{display:block;font:800 22px Unbounded,sans-serif;color:var(--mark);margin-bottom:4px}@keyframes toast{0%{opacity:0;transform:translate(-50%,10px) scale(.95)}10%,80%{opacity:1;transform:translate(-50%,0)}100%{opacity:0}}';
      document.head.appendChild(st);
      hud = document.createElement('div'); hud.className = 'ew-hud'; hud.setAttribute('role', 'status'); document.body.appendChild(hud);
    }
    var before = hits; hits += n; if (hits > best) { best = hits; try { localStorage.setItem('ew-score-best', best); } catch (e) { /* yok */ } }
    hud.innerHTML = '<span>' + (ewT('Vuruş', 'Hits')) + '</span><b>' + hits + '</b><small>' + (ewT('rekor ', 'best ')) + best + '</small>';
    hud.classList.remove('pop'); void hud.offsetWidth; hud.classList.add('pop');
    [10, 25, 50].forEach(function (m) { if (before < m && hits >= m) milestone(m); });
  }
  function milestone(m) {
    var t = document.createElement('div'); t.className = 'ew-toast';
    var title = m >= 50 ? (ewT('Göklerin ası!', 'Ace of the sky!')) : m >= 25 ? (ewT('Hava savunma komutanı', 'Air defense commander')) : (ewT('Hava savunma uzmanı!', 'Air defense expert!'));
    t.innerHTML = '<b>' + title + '</b>' + m + (ewT(' hedef düşürdün', ' targets down'));
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3700);
    var bp = document.querySelector('.bp'); if (bp) bp.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    if (window.ewTrack) window.ewTrack('oyun: ' + m + ' vuruş');
  }

  addEventListener('pointerdown', function (e) {
    if (!motionOn() || e.button > 0) return;
    if (e.target && e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
    var hit = window.ewSkyHit ? window.ewSkyHit(e.clientX, e.clientY) : 0;
    boom(e.clientX, e.clientY, hit > 0);
    if (hit > 0) score(hit);
  }, { passive: true });

  if (!fine) return;
  var css = document.createElement('style');
  css.textContent = [
    '.ew-cur{position:fixed;left:0;top:0;z-index:2147483000;pointer-events:none;opacity:0;transition:opacity .25s}',
    '.ew-cur.on{opacity:1}',
    '.ew-ret{position:fixed;left:0;top:0;width:34px;height:34px;margin:-17px 0 0 -17px;transition:width .22s,height .22s,margin .22s}',
    '.ew-ret i{position:absolute;width:9px;height:9px;border:0 solid var(--steel,#7f97b8);transition:border-color .2s,width .2s,height .2s}',
    '.ew-ret i:nth-child(1){left:0;top:0;border-width:1.5px 0 0 1.5px}.ew-ret i:nth-child(2){right:0;top:0;border-width:1.5px 1.5px 0 0}',
    '.ew-ret i:nth-child(3){left:0;bottom:0;border-width:0 0 1.5px 1.5px}.ew-ret i:nth-child(4){right:0;bottom:0;border-width:0 1.5px 1.5px 0}',
    '.ew-ret b{position:absolute;left:50%;top:50%;width:13px;height:1px;margin-left:-6.5px;background:var(--steel,#7f97b8);opacity:.7}',
    '.ew-ret b+b{width:1px;height:13px;margin:-6.5px 0 0}',
    '.ew-cur.hot .ew-ret{width:52px;height:52px;margin:-26px 0 0 -26px}',
    '.ew-cur.hot .ew-ret i{border-color:var(--mark,#ff5a1f);width:12px;height:12px}.ew-cur.hot .ew-ret b{opacity:0}',
    '.ew-dot{position:fixed;left:0;top:0;width:5px;height:5px;margin:-2.5px 0 0 -2.5px;border-radius:50%;background:var(--mark,#ff5a1f)}',
    '.ew-xy{position:fixed;left:0;top:0;font:600 10.5px/1 Manrope,sans-serif;letter-spacing:.04em;color:var(--mute,#8d9ab0);white-space:nowrap;font-variant-numeric:tabular-nums;transition:opacity .2s}',
    '.ew-cur.hot .ew-xy{opacity:0}'
  ].join('\n');
  document.head.appendChild(css);

  var root = document.createElement('div'); root.className = 'ew-cur'; root.setAttribute('aria-hidden', 'true');
  root.innerHTML = '<div class="ew-ret"><i></i><i></i><i></i><i></i><b></b><b></b></div><div class="ew-dot"></div><div class="ew-xy"></div>';
  document.body.appendChild(root);
  var ret = root.firstChild, dot = ret.nextSibling, xy = dot.nextSibling;

  var enabled = !document.documentElement.classList.contains('still') && !reduce.matches;
  var mx = -100, my = -100, rx = -100, ry = -100, seen = false, raf = 0;
  var HOT = 'a,button,[role=button],[role=switch],input,select,textarea,label,summary,.tile,.g-item,.seq-main,.c-img,.c-view,.bp';

  function frame() {
    raf = 0;
    rx += (mx - rx) * .2; ry += (my - ry) * .2;
    ret.style.transform = 'translate(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px)';
    dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
    xy.style.transform = 'translate(' + (rx + 22) + 'px,' + (ry + 16) + 'px)';
    if (Math.abs(mx - rx) > .3 || Math.abs(my - ry) > .3) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  addEventListener('mousemove', function (e) {
    if (!enabled) return;
    mx = e.clientX; my = e.clientY;
    if (!seen) { seen = true; rx = mx; ry = my; root.classList.add('on'); }
    xy.textContent = 'X ' + (e.pageX | 0) + '  Y ' + (e.pageY | 0);
    var t = e.target && e.target.closest ? e.target.closest(HOT) : null;
    root.classList.toggle('hot', !!t);
    kick();
  }, { passive: true });
  document.addEventListener('mouseleave', function () { root.classList.remove('on'); seen = false; });
  function set(on) { enabled = on && !reduce.matches; if (!enabled) { root.classList.remove('on', 'hot'); seen = false; } }
  document.addEventListener('ew-motion', function (e) { set(!!e.detail); });
  reduce.addEventListener && reduce.addEventListener('change', function () { set(!document.documentElement.classList.contains('still')); });
})();
