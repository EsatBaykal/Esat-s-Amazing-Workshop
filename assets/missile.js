/* Ana sayfadaki motor çizimine tıklayınca oynayan füze sekansı:
   1) Patlatılmış görünüm: parçalar eksen boyunca ayrık dizilir, her birinin etiketi çıkar (CAD montajı gibi).
   2) Montaj: her parça kendi hareketiyle yerine oturur (kayma, aşağı inme, katlanır kanatların açılması),
      jet motoru arka bölmeye girer, her oturuşta küçük bir "klik" parlaması olur.
   3) Füze eğik bir kanister fırlatıcıya yüklenir, hedef kilitlenir, geri sayım yapılır.
   4) Kanister kapakları atılır, büyük parlama ve yer dumanı, füze uzun alev iziyle çıkar, buster ayrılır.
   Sonra çizim eski hâline döner. Animasyonlar kapalıysa çalışmaz. */
(function () {
  'use strict';
  var bp = document.querySelector('svg.bp'); if (!bp || !bp.animate) return;
  var NS = 'http://www.w3.org/2000/svg', root = document.documentElement, busy = false;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var el = function (tag, at, parent) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (parent) parent.appendChild(e); return e; };
  var T = function (tr, en) { return window.ewTr ? window.ewTr(tr, en) : root.lang === 'en' ? en : tr; };

  var css = document.createElement('style');
  css.textContent = [
    '.msl .pt{transform-box:fill-box}',
    '.msl .sk{stroke:#0a0e15;stroke-width:1.4;stroke-linejoin:round}',
    '.msl .ax{stroke:var(--steel);stroke-width:1.6;stroke-dasharray:16 9 3 9;fill:none}',
    '.msl .gd{stroke:var(--steel);stroke-width:1.4;stroke-dasharray:6 7;fill:none}',
    '.bp text.ms-lb{font:700 34px Manrope,sans-serif;fill:var(--ink);opacity:1;animation:none}',
    '.bp text.ms-lb tspan{fill:var(--mark);font-weight:800}',
    '.msl .fl{fill:var(--mark);animation:msfl .06s steps(2) infinite}',
    '@keyframes msfl{50%{fill:#ffd2bf}}',
    '.bp text.ms-hud{font:800 22px Manrope,sans-serif;letter-spacing:.14em;fill:var(--mark);opacity:1;animation:none}',
    '.bp text.ms-cd{font:800 96px Unbounded,sans-serif;fill:var(--ink);opacity:1;animation:none}',
    '.ms-flash{position:fixed;inset:0;z-index:2147482980;pointer-events:none;background:radial-gradient(circle at 72% 40%,#fff3e8,rgba(255,140,60,.6) 25%,transparent 65%)}'
  ].join('\n');
  document.head.appendChild(css);

  /* parçalar: [ad, eleman, nitelikler, patlatılmış görünümdeki kayma (x,y)] — yerel koordinatlar, burun solda */
  var W = 'url(#msCyl)', W2 = 'url(#msFin)', W3 = 'url(#msFin2)';
  var PARTS = [
    ['b2', 'rect', { x: 98, y: 114, width: 170, height: 72, fill: W }, [-40, 0]],
    ['b1', 'rect', { x: -62, y: 114, width: 160, height: 72, fill: W }, [-110, 0]],
    ['nose', 'path', { d: 'M-62 114 C-96 114 -124 134 -136 150 C-124 166 -96 186 -62 186 Z', fill: 'url(#msNose)' }, [-210, 0]],
    ['b3', 'rect', { x: 282, y: 114, width: 470, height: 72, fill: W }, [60, 0]],
    ['win', 'rect', { x: 532, y: 118, width: 214, height: 64, rx: 4, fill: 'url(#msWin)' }, [60, 0]],
    ['logo', 'image', { href: 'assets/logo-dark.png', x: 372, y: 121, width: 86, height: 59, preserveAspectRatio: 'xMidYMid meet', opacity: .9 }, [60, 0]],
    ['band', 'rect', { x: 268, y: 114, width: 14, height: 72, fill: 'var(--mark)' }, [10, -150]],
    ['intake', 'path', { d: 'M396 186 L416 210 L502 210 L502 186 Z', fill: W3 }, [0, 120]],
    ['eng', null, null, [520, 0]],
    ['boost', 'rect', { x: 752, y: 122, width: 84, height: 56, fill: 'url(#msCyl2)' }, [640, 0]],
    ['nozz', 'path', { d: 'M836 128 L852 120 V180 L836 172 Z', fill: '#7f97b8' }, [640, 0]],
    ['f1', 'path', { d: 'M686 114 L724 62 L760 62 L752 114 Z', fill: W2 }, [60, -170]],
    ['f2', 'path', { d: 'M686 186 L724 238 L760 238 L752 186 Z', fill: W3 }, [60, 170]],
    ['w1', 'path', { d: 'M232 114 L268 50 L318 50 L332 114 Z', fill: W2 }, [-20, -190]],
    ['w2', 'path', { d: 'M232 186 L268 250 L318 250 L332 186 Z', fill: W3 }, [-20, 190]]
  ];
  var LABELS = [
    ['nose', -400, 70, 'Arayıcı başlık', 'Seeker'], ['b1', -190, 300, 'Ön gövde', 'Forward body'],
    ['w1', 150, -190, 'Katlanır kanatlar', 'Folding wings'], ['band', 190, -70, 'Bağlantı halkası', 'Joint ring'],
    ['intake', 380, 380, 'Hava alığı', 'Air intake'], ['b3', 380, 80, 'Arka gövde', 'Aft body'],
    ['eng', 1040, 70, 'Turbojet', 'Turbojet'], ['f1', 700, -190, 'Kuyruk kanatçıkları', 'Tail fins'], ['boost', 1330, 270, 'Buster', 'Booster']
  ];
  /* 3B görünüm için gradyanlar: silindir gövdeler üstten ışık alır, alt yarı gölgede kalır */
  function shades(defs) {
    var lin = function (id, stops, horiz) {
      var gr = el('linearGradient', { id: id, x1: 0, y1: 0, x2: horiz ? 1 : 0, y2: horiz ? 0 : 1 }, defs);
      stops.forEach(function (st) { el('stop', { offset: st[0], 'stop-color': st[1], 'stop-opacity': st[2] === undefined ? 1 : st[2] }, gr); });
    };
    lin('msCyl', [[0, '#9aa6b4'], [.16, '#ffffff'], [.42, '#eef2f6'], [.78, '#b3bdc9'], [1, '#7b8696']]);
    lin('msCyl2', [[0, '#8592a3'], [.18, '#e9eef4'], [.5, '#c9d1db'], [1, '#6d7888']]);
    lin('msNose', [[0, '#2a3038'], [.2, '#6b7482'], [.42, '#262c35'], [1, '#07090c']]);
    lin('msFin', [[0, '#f4f7fa'], [1, '#a9b3c0']]);
    lin('msFin2', [[0, '#9aa5b3'], [1, '#d9e0e8']]);
    lin('msWin', [[0, '#05070a'], [.5, '#121a26'], [1, '#05070a']]);
    lin('msTube', [[0, '#5d6878'], [.18, '#c3ccd8'], [.45, '#8e9aab'], [1, '#3d4757']]);
    lin('msTubeG', [[0, '#c9d1db', .35], [.2, '#ffffff', .28], [.5, '#c9d1db', .1], [1, '#3d4757', .35]]);
    lin('msFrame', [[0, '#3a4352'], [.3, '#6b778a'], [1, '#2a313d']]);
    var f = el('filter', { id: 'msBlur', x: '-20%', y: '-200%', width: '140%', height: '500%' }, defs); el('feGaussianBlur', { stdDeviation: 10 }, f);
  }
  var tf = function (dx, dy, extra) { return 'translate(' + dx + 'px,' + dy + 'px)' + (extra || ''); };
  var STAGE_A = 'translate(330px,150px) scale(.8) translate(-560px,-150px)';
  var LAUNCH = function (x) { return 'translate(520px,140px) rotate(20deg) scale(.6) translate(-350px,-150px) translate(' + (x || 0) + 'px,0px)'; };

  async function run() {
    if (busy || root.classList.contains('still') || reduce.matches) return false;
    if (/\b(launch|gone|back)\b/.test(bp.getAttribute('class'))) return false;
    busy = true;
    var anims = [], keep = function (a) { anims.push(a); return a; };
    var eng = bp.querySelector('.eng'), olds = bp.querySelectorAll('.shell, .dim, .airflow, .plume, .cl, .eng');
    var defs = el('defs', {}, bp); shades(defs);
    var world = el('g', { class: 'msw' }, bp);
    var lg = el('g', { class: 'msl' }, bp);
    var g = el('g', { class: 'msl' }, bp);
    var ui = el('g', { class: 'msl' }, bp);
    var hud = el('g', {}, bp);
    [lg, g, ui].forEach(function (x) { x.style.transformBox = 'view-box'; x.style.transformOrigin = '0 0'; x.style.transform = STAGE_A; });
    var P = {};
    var toWorld = function (grp, x, y) { var m = bp.getScreenCTM().inverse().multiply(grp.getScreenCTM()); var pt = new DOMPoint(x, y).matrixTransform(m); return [pt.x, pt.y]; };

    /* 0) eski çizim ve yanındaki yazı söner */
    var sub = document.querySelector('.hrow .sub');
    if (sub) keep(sub.animate([{ opacity: 1 }, { opacity: .12 }], { duration: 400, fill: 'forwards' }));
    olds.forEach(function (o) { keep(o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' })); });

    /* 3B kamera: çizim bir CAD görünümü gibi eğilir; parçaların altında yumuşak gölge */
    var cam = function (frames, dur, ease) { return keep(bp.animate(frames, { duration: dur, easing: ease || 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' })); };
    var P3 = function (rx, ry) { return { transform: 'perspective(1500px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg)' }; };
    cam([P3(0, 0), P3(18, -26)], 1100);
    g.style.filter = 'drop-shadow(0px 26px 14px rgba(0,0,0,.5))';
    var shadow = el('ellipse', { cx: 520, cy: 330, rx: 860, ry: 26, fill: '#000', opacity: .45, filter: 'url(#msBlur)' }, ui);

    /* 1) patlatılmış görünüm */
    el('path', { class: 'ax', d: 'M-440 150 H1580' }, ui).animate([{ opacity: 0 }, { opacity: .8 }], { duration: 600, fill: 'both' });
    PARTS.forEach(function (p, i) {
      var e;
      if (p[0] === 'eng') {
        var c = eng.cloneNode(true); c.removeAttribute('class');
        c.querySelectorAll('*').forEach(function (n) { n.style.animation = 'none'; n.style.strokeDashoffset = '0'; if (n.classList.contains('heat')) n.style.opacity = '.85'; });
        c.setAttribute('transform', 'translate(527 105) scale(.3)');
        e = el('g', {}, g); e.appendChild(c);
      } else { e = el(p[1], p[2], g); e.classList.add('sk'); }
      e.classList.add('pt'); P[p[0]] = e;
      e.style.transformOrigin = p[0] === 'w1' ? '50% 100%' : p[0] === 'w2' ? '50% 0%' : '50% 50%';
      var fold = /^w/.test(p[0]) ? ' scaleY(.12)' : '';
      keep(e.animate([
        { transform: tf(p[3][0], p[3][1] - 40, fold || ' scaleX(.12)'), opacity: 0 },
        { transform: tf(p[3][0], p[3][1], fold), opacity: 1 }
      ], { duration: 420, delay: 250 + i * 85, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both' }));
    });
    [[275, -80, 50], [275, 250, 360], [740, -110, 62], [740, 238, 410], [459, 210, 330], [275, -36, 114]].forEach(function (q) {
      el('path', { class: 'gd', d: 'M' + q[0] + ' ' + q[1] + ' V' + q[2] }, ui).animate([{ opacity: 0 }, { opacity: .7 }], { duration: 400, delay: 1300, fill: 'both' });
    });
    var labs = LABELS.map(function (l, i) {
      var t = el('text', { x: l[1], y: l[2], class: 'ms-lb' }, ui);
      el('tspan', {}, t).textContent = (i + 1) + '  '; t.appendChild(document.createTextNode(T(l[3], l[4])));
      t.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 700 + i * 110, fill: 'both' });
      return [l[0], t];
    });
    await wait(2400);

    /* 2) montaj: her parça kendi hareketiyle yerine oturur */
    var click = function (x, y) {
      var c = el('circle', { cx: x, cy: y, r: 10, fill: 'none', stroke: 'var(--mark)', 'stroke-width': 5 }, g);
      c.style.transformBox = 'fill-box'; c.style.transformOrigin = 'center';
      c.animate([{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(3.4)', opacity: 0 }], { duration: 420, easing: 'ease-out', fill: 'forwards' }).onfinish = function () { c.remove(); };
    };
    var hideLabel = function (id) { labs.forEach(function (l) { if (l[0] === id) l[1].animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' }); }); };
    var get = function (id) { return PARTS.filter(function (q) { return q[0] === id; })[0]; };
    var mate = async function (ids, frames, dur, at, ease) {
      ids.forEach(function (id) { keep(P[id].animate(frames(get(id)), { duration: dur, easing: ease || 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' })); hideLabel(id); });
      await wait(dur); if (at) click(at[0], at[1]); await wait(110);
    };
    var slide = function (p) { return [{ transform: tf(p[3][0], p[3][1]) }, { transform: 'none' }]; };
    await mate(['b2', 'b1'], slide, 420, [98, 150]);
    await mate(['nose'], function (p) { return [{ transform: tf(p[3][0], 0) }, { transform: tf(-26, 0, ' scaleY(.82)'), offset: .7 }, { transform: 'none' }]; }, 480, [-62, 150]);
    await mate(['b3', 'win', 'logo'], slide, 420, [282, 150]);
    await mate(['band'], function (p) { return [{ transform: tf(p[3][0], p[3][1]) }, { transform: tf(0, 0, ' scaleY(1.3)'), offset: .8 }, { transform: 'none' }]; }, 420, [275, 114]);
    await mate(['intake'], function (p) { return [{ transform: tf(0, p[3][1]) }, { transform: 'none' }]; }, 360, [459, 188]);
    await mate(['eng'], function (p) { return [{ transform: tf(p[3][0], 0) }, { transform: tf(40, 0), offset: .75 }, { transform: 'none' }]; }, 640, [640, 150]);
    await mate(['boost', 'nozz'], slide, 420, [752, 150]);
    await mate(['f1', 'f2'], function (p) { return [{ transform: tf(p[3][0], p[3][1]) }, { transform: tf(0, p[3][1]) }, { transform: 'none' }]; }, 520, [720, 114]);
    await mate(['w1', 'w2'], function (p) { return [{ transform: tf(p[3][0], p[3][1], ' scaleY(.12)') }, { transform: tf(0, 0, ' scaleY(.12)'), offset: .55 }, { transform: 'none' }]; }, 780, [282, 114], 'cubic-bezier(.5,0,.2,1.25)');
    click(282, 186);
    cam([P3(18, -26), P3(4, 8)], 900);
    ui.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' });
    await wait(450);

    /* 3) fırlatıcı ve yükleme */
    var tube = el('rect', { x: -190, y: 100, width: 1110, height: 100, rx: 12, fill: 'url(#msTubeG)', stroke: '#c9d1db', 'stroke-width': 3 }, lg);
    var tube2 = el('rect', { x: -190, y: -8, width: 1110, height: 100, rx: 12, fill: 'url(#msTube)', stroke: '#0a0e15', 'stroke-width': 2 }, lg);
    var capF = el('rect', { x: -204, y: 98, width: 16, height: 104, rx: 4, fill: '#5d6878' }, lg);
    var capR = el('rect', { x: 918, y: 98, width: 16, height: 104, rx: 4, fill: '#5d6878' }, lg);
    var cap2 = el('rect', { x: -204, y: -10, width: 16, height: 104, rx: 4, fill: '#5d6878' }, lg);
    var mouthE = el('ellipse', { cx: -196, cy: 150, rx: 10, ry: 50, fill: '#05070a', opacity: 0 }, lg);
    var frames = [80, 440, 800].map(function (x) { return el('rect', { x: x, y: -22, width: 34, height: 236, rx: 4, fill: 'url(#msFrame)', stroke: '#0a0e15', 'stroke-width': 2 }, lg); });
    var pose = [];
    [lg, g].forEach(function (x) { pose.push(x.animate([{ transform: STAGE_A }, { transform: LAUNCH(0) }], { duration: 900, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' })); });
    keep(tube.animate([{ transform: 'translateX(1500px)' }, { transform: 'translateX(1500px)', offset: .4 }, { transform: 'none' }], { duration: 1300, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'both' }));
    [tube2, capF, capR, cap2].concat(frames).forEach(function (x, i) {
      x.style.transformBox = 'fill-box'; x.style.transformOrigin = 'center';
      keep(x.animate([{ opacity: 0, transform: 'translateY(-80px)' }, { opacity: 0, offset: .5 }, { opacity: 1, transform: 'none' }], { duration: 1200, delay: i * 60, easing: 'ease-out', fill: 'both' }));
    });
    var lshadow = el('ellipse', { cx: 600, cy: 302, rx: 330, ry: 16, fill: '#000', opacity: 0, filter: 'url(#msBlur)' }, world);
    var ground = el('path', { d: 'M250 300 H920', stroke: 'var(--steel)', 'stroke-width': 2, opacity: 0 }, world);
    var padR = el('rect', { x: 520, y: 276, width: 300, height: 24, fill: '#2a3446', stroke: '#0a0e15', 'stroke-width': 2, opacity: 0 }, world);
    await wait(1000);
    [97, 457, 817].forEach(function (x) { var a = toWorld(lg, x, 214); el('path', { d: 'M' + a[0] + ' ' + a[1] + ' L' + (a[0] + 8) + ' 278', stroke: '#4a5568', 'stroke-width': 9, 'stroke-linecap': 'round' }, world).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: 'both' }); });
    ground.animate([{ opacity: 0 }, { opacity: .6 }], { duration: 300, fill: 'forwards' });
    padR.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: 'forwards' });
    lshadow.animate([{ opacity: 0 }, { opacity: .5 }], { duration: 400, fill: 'forwards' });
    await wait(450);

    /* hedef kilidi ve geri sayım */
    var br = el('path', { d: 'M-60 -6 h50 M-60 -6 v40 M920 -6 h-50 M920 -6 v40 M-60 306 h50 M-60 306 v-40 M920 306 h-50 M920 306 v-40', stroke: 'var(--mark)', 'stroke-width': 3, fill: 'none' }, hud);
    br.style.transformBox = 'fill-box'; br.style.transformOrigin = 'center';
    br.animate([{ transform: 'scale(1.2)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'ease-out' });
    var t1 = el('text', { x: -60, y: -16, class: 'ms-hud' }, hud); t1.textContent = T('HEDEF KİLİTLENDİ · SİLAH HAZIR', 'TARGET LOCKED · ARMED');
    t1.animate([{ opacity: 0 }, { opacity: 1 }, { opacity: .3 }, { opacity: 1 }], { duration: 500 });
    var cd = el('text', { x: 60, y: 120, 'text-anchor': 'middle', class: 'ms-cd' }, hud);
    cd.style.transformBox = 'fill-box'; cd.style.transformOrigin = 'center';
    for (var n = 3; n >= 1; n--) { cd.textContent = n; cd.animate([{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'none', opacity: 1 }, { opacity: 0 }], { duration: 380, easing: 'ease-out' }); await wait(390); }
    cd.remove(); t1.textContent = T('ATEŞ', 'FIRE');

    /* 4) ateşleme */
    var smoke = function (x, y, r, life, dx, dy, op) {
      var c = el('circle', { cx: x, cy: y, r: r, fill: '#9aa5b5' }, world);
      c.style.transformBox = 'fill-box'; c.style.transformOrigin = 'center';
      c.animate([{ transform: 'translate(0,0) scale(.5)', opacity: op || .55 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(2.6)', opacity: 0 }], { duration: life, easing: 'cubic-bezier(.1,.6,.3,1)', fill: 'forwards' }).onfinish = function () { c.remove(); };
    };
    var flash = document.createElement('div'); flash.className = 'ms-flash'; document.body.appendChild(flash);
    flash.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 650, easing: 'ease-out' }).onfinish = function () { flash.remove(); };
    var row = bp.closest('.hrow') || bp.parentNode;
    row.animate([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (k) { return { transform: k === 9 ? 'none' : 'translate(' + (Math.random() * 14 - 7) + 'px,' + (Math.random() * 10 - 5) + 'px)' }; }), { duration: 560 });
    mouthE.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, fill: 'forwards' });
    cam([P3(4, 8), P3(8, 16), P3(4, 10)], 900, 'ease-out');
    capF.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(-300px,-60px) rotate(-220deg)', opacity: 0 }], { duration: 900, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' });
    capR.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(320px,120px) rotate(260deg)', opacity: 0 }], { duration: 900, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' });
    var rear = toWorld(lg, 926, 150);
    for (var s = 0; s < 34; s++) { var a = Math.PI * (.02 + Math.random() * .5); smoke(rear[0] + Math.random() * 20, rear[1] + Math.random() * 20, 10 + Math.random() * 16, 1800 + Math.random() * 1600, Math.cos(a) * (90 + Math.random() * 180), Math.sin(a) * (40 + Math.random() * 90), .6); }
    for (var q = 0; q < 18; q++) smoke(560 + Math.random() * 320, 294, 8 + Math.random() * 10, 2200 + Math.random() * 1200, Math.random() * 160 - 40, -Math.random() * 30, .45);
    var rg = el('radialGradient', { id: 'msGlow' }, defs);
    el('stop', { offset: '0', 'stop-color': '#fff3e8', 'stop-opacity': '.95' }, rg); el('stop', { offset: '.4', 'stop-color': '#ff8a3d', 'stop-opacity': '.6' }, rg); el('stop', { offset: '1', 'stop-color': '#ff5a1f', 'stop-opacity': '0' }, rg);
    var glow = el('circle', { cx: 880, cy: 150, r: 80, fill: 'url(#msGlow)' }, g);
    var plume = el('path', { class: 'fl', d: 'M852 126 C960 132 1080 142 1240 150 C1080 158 960 168 852 174 Z' }, g);
    var core = el('path', { d: 'M852 138 C910 141 970 146 1040 150 C970 154 910 159 852 162 Z', fill: '#fff3e8' }, g);
    var lgS = el('linearGradient', { id: 'msTrail', gradientUnits: 'userSpaceOnUse' }, defs);
    el('stop', { offset: '0', 'stop-color': '#ff5a1f', 'stop-opacity': '0' }, lgS); el('stop', { offset: '.55', 'stop-color': '#ff8a3d', 'stop-opacity': '.5' }, lgS); el('stop', { offset: '1', 'stop-color': '#ffd2bf', 'stop-opacity': '.95' }, lgS);
    var trailGlow = el('path', { stroke: 'url(#msTrail)', 'stroke-width': 34, 'stroke-linecap': 'round', fill: 'none', opacity: .25 }, world);
    var trail = el('path', { stroke: 'url(#msTrail)', 'stroke-width': 14, 'stroke-linecap': 'round', fill: 'none' }, world);
    var mouth = toWorld(lg, -190, 150);
    await wait(260);

    /* uçuş: kanisterden çıkar, hızlanır, buster ayrılır */
    g.style.transform = LAUNCH(0); pose[1].cancel();
    var t0 = performance.now(), dur = 2700, sep = false, lastPuff = 0;
    await new Promise(function (done) {
      (function step(ts) {
        var t = Math.min(1, (ts - t0) / dur), x = -(380 * t + 4600 * t * t * t);
        g.style.transform = LAUNCH(x);
        var tail = toWorld(g, sep ? 752 : 852, 150);
        trail.setAttribute('d', 'M' + mouth[0] + ' ' + mouth[1] + ' L' + tail[0] + ' ' + tail[1]); trailGlow.setAttribute('d', trail.getAttribute('d'));
        lgS.setAttribute('x1', mouth[0]); lgS.setAttribute('y1', mouth[1]); lgS.setAttribute('x2', tail[0]); lgS.setAttribute('y2', tail[1]);
        if (ts - lastPuff > 22) { lastPuff = ts; smoke(tail[0], tail[1], 5 + Math.random() * 7, 1600, 20 + Math.random() * 40, 10 + Math.random() * 20, .45); }
        if (!sep && t > .42) {
          sep = true;
          var b = toWorld(g, 800, 150), bg = el('g', {}, world);
          el('rect', { x: b[0] - 20, y: b[1] - 13, width: 40, height: 26, fill: '#c9d1db', stroke: '#0a0e15', 'stroke-width': 1.5 }, bg);
          bg.style.transformBox = 'fill-box'; bg.style.transformOrigin = 'center';
          bg.animate([{ transform: 'rotate(20deg)', opacity: 1 }, { transform: 'translate(140px,180px) rotate(160deg)', opacity: 0 }], { duration: 1400, easing: 'ease-in', fill: 'forwards' });
          [P.boost, P.nozz, plume, core, glow].forEach(function (p) { p.remove(); });
          el('path', { class: 'fl', d: 'M752 136 C800 140 840 146 880 150 C840 154 800 160 752 164 Z' }, g);
          trail.animate([{ strokeWidth: 14 }, { strokeWidth: 7 }], { duration: 400, fill: 'forwards' });
        }
        if (t < 1) requestAnimationFrame(step); else done();
      })(t0);
    });
    [world, lg, hud].forEach(function (x) { x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1400, fill: 'forwards' }); });
    await wait(1500);

    /* her şeyi eski hâline getir */
    [g, lg, ui, hud, world, defs].forEach(function (x) { x.remove(); });
    bp.getAnimations().forEach(function (a) { a.cancel(); });
    anims.forEach(function (a) { try { a.cancel(); } catch (e) { /* yok */ } });
    bp.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 700, easing: 'ease-out' });
    if (window.ewTrack) window.ewTrack('füze fırlatıldı');
    busy = false; return true;
  }
  /* gerçek 3B sürüm (three.js) varsa o oynar; WebGL yoksa ya da yüklenemezse bu 2B sürüm */
  var SRC = document.currentScript ? document.currentScript.src : '';
  var gl = (function () { try { var c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();
  window.ewMissile = function () {
    if (busy || root.classList.contains('still') || reduce.matches) return true;
    if (gl && SRC) {
      busy = true;
      import(new URL('missile3d.js', SRC).href).then(function (m) { return m.run(); })
        .catch(function () { busy = false; return run(); })
        .then(function () { busy = false; }, function () { busy = false; });
      return true;
    }
    run(); return true;
  };
  window.ewMissileBusy = function () { return busy; };
})();
