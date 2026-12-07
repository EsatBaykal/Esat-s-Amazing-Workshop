/* Ana sayfadaki motor çizimine tıklayınca: etraftan parçalar uçup gelir ve bir gemisavar seyir füzesini
   oluşturur, jet motoru küçülüp füzenin içine girer, hedef kilitlenir, geri sayım yapılır, buster ateşlenir,
   füze sola doğru uçar ve buster ayrılır. Sonra çizim eski hâline döner. Animasyonlar kapalıysa çalışmaz. */
(function () {
  'use strict';
  var bp = document.querySelector('svg.bp'); if (!bp || !bp.animate) return;
  var NS = 'http://www.w3.org/2000/svg', root = document.documentElement, busy = false;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var el = function (tag, at, parent) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (parent) parent.appendChild(e); return e; };
  var en = function () { return root.lang === 'en'; };

  var css = document.createElement('style');
  css.textContent = [
    '.msl .pt{transform-box:fill-box;transform-origin:center}',
    '.msl .sk{stroke:#0a0e15;stroke-width:1.3;stroke-linejoin:round}',
    '.msl .fl{fill:var(--mark);animation:msfl .07s steps(2) infinite}',
    '@keyframes msfl{50%{fill:#ffd2bf}}',
    '.bp text.ms-hud{font:800 22px Manrope,sans-serif;letter-spacing:.14em;fill:var(--mark);opacity:1;animation:none}',
    '.bp text.ms-cd{font:800 96px Unbounded,sans-serif;fill:var(--ink);opacity:1;animation:none}',
    '.ms-flash{position:fixed;inset:0;z-index:2147482980;pointer-events:none;background:radial-gradient(circle at 70% 35%,#fff3e8,rgba(255,90,31,.55) 30%,transparent 70%)}'
  ].join('\n');
  document.head.appendChild(css);

  /* füze parçaları (motor çizimiyle aynı koordinatlarda; burun solda, buster sağda) */
  var W = '#e8edf3', W2 = '#d6dde6';
  var PARTS = [
    ['path', { d: 'M-62 114 C-96 114 -124 134 -136 150 C-124 166 -96 186 -62 186 Z', fill: '#1b1f26' }, 'nose'],
    ['rect', { x: -62, y: 114, width: 160, height: 72, fill: W }, 'b1'],
    ['rect', { x: 98, y: 114, width: 170, height: 72, fill: W }, 'b2'],
    ['rect', { x: 268, y: 114, width: 14, height: 72, fill: 'var(--mark)' }, 'band'],
    ['rect', { x: 282, y: 114, width: 470, height: 72, fill: W }, 'b3'],
    ['rect', { x: 532, y: 118, width: 214, height: 64, rx: 4, fill: '#0a0e15' }, 'win'],
    ['path', { d: 'M232 114 L268 50 L318 50 L332 114 Z', fill: W2 }, 'w1'],
    ['path', { d: 'M232 186 L268 250 L318 250 L332 186 Z', fill: W2 }, 'w2'],
    ['path', { d: 'M686 114 L724 62 L760 62 L752 114 Z', fill: W2 }, 'f1'],
    ['path', { d: 'M686 186 L724 238 L760 238 L752 186 Z', fill: W2 }, 'f2'],
    ['path', { d: 'M396 186 L416 210 L502 210 L502 186 Z', fill: '#c3ccd7' }, 'intake'],
    ['rect', { x: 752, y: 122, width: 84, height: 56, fill: '#c9d1db' }, 'boost'],
    ['path', { d: 'M836 128 L852 120 V180 L836 172 Z', fill: '#7f97b8' }, 'nozz']
  ];

  async function run() {
    if (busy || root.classList.contains('still') || reduce.matches) return false;
    if (/\b(launch|gone|back)\b/.test(bp.getAttribute('class'))) return false;
    busy = true;
    var anims = [], keep = function (a) { anims.push(a); return a; };
    var eng = bp.querySelector('.eng'), others = bp.querySelectorAll('.shell, .dim, .airflow, .plume, .cl');
    var g = el('g', { class: 'msl' }); bp.insertBefore(g, eng);
    var world = el('g', { class: 'msw' }, bp);
    var hud = el('g', { class: 'ms-ui' }, bp);
    var parts = {};

    /* 1) roket gövdesi kaybolur, motor küçülüp arka bölmeye gider */
    others.forEach(function (o) { keep(o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' })); });
    eng.style.transformBox = 'view-box'; eng.style.transformOrigin = '0 0';
    keep(eng.animate([{ transform: 'translate(0,0) scale(1)' }, { transform: 'translate(527px,105px) scale(.3)' }], { duration: 1100, delay: 1500, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }));

    /* 2) parçalar etraftan uçup gelir */
    PARTS.forEach(function (p, i) {
      var e = el(p[0], p[1], g); e.classList.add('pt'); if (p[2] !== 'win') e.classList.add('sk'); parts[p[2]] = e;
      var a = Math.random() * Math.PI * 2, d = 650 + Math.random() * 350;
      keep(e.animate([
        { transform: 'translate(' + (Math.cos(a) * d) + 'px,' + (Math.sin(a) * d * .6) + 'px) rotate(' + (Math.random() * 300 - 150) + 'deg)', opacity: 0 },
        { opacity: 1, offset: .25 },
        { transform: 'none', opacity: 1 }
      ], { duration: 900, delay: 150 + i * 90, easing: 'cubic-bezier(.2,.9,.25,1.15)', fill: 'backwards' }));
    });
    /* kesit penceresi: motor içeride görünsün */
    parts.win.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 1200, fill: 'backwards' });
    await wait(2700);

    /* 3) hedef kilitleme ve geri sayım */
    var br = el('path', { d: 'M-160 40 h50 M-160 40 v40 M880 40 h-50 M880 40 v40 M-160 262 h50 M-160 262 v-40 M880 262 h-50 M880 262 v-40', stroke: 'var(--mark)', 'stroke-width': 3, fill: 'none' }, hud);
    br.style.transformBox = 'fill-box'; br.style.transformOrigin = 'center';
    br.animate([{ transform: 'scale(1.25)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 350, easing: 'ease-out' });
    var t1 = el('text', { x: -160, y: 28, class: 'ms-hud' }, hud); t1.textContent = en() ? 'TARGET LOCKED · ARMED' : 'HEDEF KİLİTLENDİ · SİLAH HAZIR';
    t1.animate([{ opacity: 0 }, { opacity: 1 }, { opacity: .3 }, { opacity: 1 }], { duration: 500 });
    var cd = el('text', { x: 350, y: 44, 'text-anchor': 'middle', class: 'ms-cd' }, hud);
    for (var n = 3; n >= 1; n--) {
      cd.textContent = n;
      cd.style.transformBox = 'fill-box'; cd.style.transformOrigin = 'center';
      cd.animate([{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'none', opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' });
      await wait(430);
    }
    cd.textContent = ''; t1.textContent = en() ? 'FIRE' : 'ATEŞ';

    /* 4) ateşleme: parlama, sarsıntı, buster alevi ve duman */
    var flash = document.createElement('div'); flash.className = 'ms-flash'; document.body.appendChild(flash);
    flash.animate([{ opacity: .9 }, { opacity: 0 }], { duration: 450, easing: 'ease-out' }).onfinish = function () { flash.remove(); };
    var row = bp.closest('.hrow') || bp.parentNode;
    row.animate([0, 1, 2, 3, 4, 5, 6, 7].map(function (k) { return { transform: k === 7 ? 'none' : 'translate(' + (Math.random() * 10 - 5) + 'px,' + (Math.random() * 8 - 4) + 'px)' }; }), { duration: 420 });
    var flame = el('path', { class: 'fl', d: 'M852 132 C900 136 950 144 990 150 C950 156 900 164 852 168 Z', opacity: .95 }, g);
    var core = el('path', { d: 'M852 140 C880 143 905 147 925 150 C905 153 880 157 852 160 Z', fill: '#fff3e8' }, g);
    var smoke = function (x, y, r, life, dx, dy) {
      var c = el('circle', { cx: x, cy: y, r: r, fill: '#8794a8', opacity: .5 }, world);
      c.animate([{ transform: 'translate(0,0) scale(.6)', opacity: .55 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(2.4)', opacity: 0 }], { duration: life, easing: 'ease-out', fill: 'forwards' }).onfinish = function () { c.remove(); };
      c.style.transformBox = 'fill-box'; c.style.transformOrigin = 'center';
    };
    for (var s = 0; s < 14; s++) smoke(860 + Math.random() * 40, 150 + Math.random() * 30 - 15, 10 + Math.random() * 12, 1400 + Math.random() * 900, 60 + Math.random() * 140, Math.random() * 120 - 60);
    g.animate([0, 1, 2, 3, 4].map(function (k) { return { transform: k === 4 ? 'none' : 'translate(' + (Math.random() * 4 - 2) + 'px,' + (Math.random() * 4 - 2) + 'px)' }; }), { duration: 300, iterations: 2 });
    await wait(550);

    /* 5) uçuş: sola doğru hızlanır, iz bırakır, buster ayrılır */
    var t0 = performance.now(), dur = 2600, sep = false, lastPuff = 0, x = 0;
    eng.getAnimations().forEach(function (a) { a.cancel(); });
    await new Promise(function (done) {
      (function step(ts) {
        var t = Math.min(1, (ts - t0) / dur), e = t * t * t;
        x = -3400 * e; var y = -60 * e;
        g.style.transform = 'translate(' + x + 'px,' + y + 'px)';
        eng.style.transform = 'translate(' + (527 + x) + 'px,' + (105 + y) + 'px) scale(.3)';
        if (ts - lastPuff > 24) { lastPuff = ts; smoke((sep ? 752 : 852) + x, 150 + y + Math.random() * 10 - 5, 6 + Math.random() * 6, 1300, 20 + Math.random() * 30, Math.random() * 30 - 15); }
        if (!sep && t > .28) {
          sep = true;
          /* buster ayrılır ve düşer; ardından turbojet devreye girer (küçük alev) */
          var bg = el('g', {}, world); [parts.boost, parts.nozz, flame, core].forEach(function (p) { bg.appendChild(p); });
          bg.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
          bg.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: 'translate(260px,220px) rotate(35deg)', opacity: 0 }], { duration: 1300, easing: 'ease-in', fill: 'forwards' });
          bg.style.transformBox = 'fill-box'; bg.style.transformOrigin = 'center';
          el('path', { class: 'fl', d: 'M752 138 C780 141 800 146 818 150 C800 154 780 159 752 162 Z' }, g);
        }
        if (t < 1) requestAnimationFrame(step); else done();
      })(t0);
    });
    await wait(500);

    /* 6) her şeyi eski hâline getir */
    g.remove(); hud.remove(); world.remove();
    anims.forEach(function (a) { try { a.cancel(); } catch (e) { /* yok */ } });
    eng.getAnimations().forEach(function (a) { a.cancel(); });
    eng.style.transform = ''; eng.style.transformBox = ''; eng.style.transformOrigin = '';
    bp.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 700, easing: 'ease-out' });
    if (window.ewTrack) window.ewTrack('füze fırlatıldı');
    busy = false; return true;
  }
  window.ewMissile = function () { if (!busy) run(); return true; };
  window.ewMissileBusy = function () { return busy; };
})();
