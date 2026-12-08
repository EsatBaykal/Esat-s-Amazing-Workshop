/* Galeri: media/galeri.json listesini okuyup çizer.
   Türler:
     {"type":"photo","src":"media/foto.jpg","tr":"...","en":"..."}
     {"type":"video","src":"media/firlatma.mp4","poster":"media/kapak.jpg","tr":"...","en":"..."}
     {"type":"youtube","id":"YOUTUBE_VIDEO_ID","tr":"...","en":"..."}
     {"type":"sequence","frames":["a.jpg","b.jpg",...],"tr":"...","en":"...","trText":"...","enText":"..."}
   Sekans ve videolar üstte geniş, fotoğraflar altta gösterilir. */
(function () {
  'use strict';
  var ewT = function (t, e) { return window.ewTr ? window.ewTr(t, e) : document.documentElement.lang === 'en' ? e : t; };
  var sec = document.getElementById('galeri');
  if (!sec) return;
  var top = sec.querySelector('.g-videos'), grid = sec.querySelector('.g-grid');
  var still = document.documentElement.classList.contains('still');
  var items = [], lang = window.ewLang(), seqs = [];
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var cap = function (it) { return ewT(it.tr || it.en || '', it.en || it.tr || ''); };
  var ytId = function (id) { return String(id || '').replace(/[^\w-]/g, '').slice(0, 20); };
  var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>';
  var T = function (tr, en) { return ewT(tr, en); };

  function card(it, i) {
    var c = esc(cap(it)), label = esc(T('Büyüt: ', 'Open: ') + (cap(it) || T('görsel', 'media')));
    if (it.type === 'sequence') {
      var f = it.frames;
      return '<div class="g-seq rv" data-i="' + i + '">'
        + '<button type="button" class="seq-main" aria-label="' + label + '">' + f.map(function (s, k) { return '<img src="' + esc(s) + '" alt="" class="' + (k ? '' : 'on') + '"' + (k ? ' loading="lazy"' : '') + '>'; }).join('') + '</button>'
        + '<div class="seq-side"><p class="seq-k">' + T('Kare', 'Frame') + ' <b class="seq-n">1</b> / ' + f.length + '</p>'
        + '<h3>' + c + '</h3><p class="seq-t">' + esc(ewT(it.trText || '', it.enText || it.trText || '')) + '</p>'
        + '<div class="seq-strip" role="group" aria-label="' + esc(T('Kareler', 'Frames')) + '">' + f.map(function (s, k) { return '<button type="button" data-k="' + k + '" aria-label="' + T('Kare ', 'Frame ') + (k + 1) + '"' + (k ? '' : ' aria-current="true"') + '><img src="' + esc(s) + '" alt="" loading="lazy"></button>'; }).join('') + '</div>'
        + '<div class="seq-bar"><i></i></div>'
        + '<button type="button" class="seq-pp" aria-pressed="false">' + T('Duraklat', 'Pause') + '</button></div></div>';
    }
    if (it.type === 'video') {
      return '<button type="button" class="g-item g-vid rv" data-i="' + i + '" aria-label="' + label + '">'
        + '<video src="' + esc(it.src) + '"' + (it.poster ? ' poster="' + esc(it.poster) + '"' : '') + ' muted loop playsinline preload="metadata"></video>'
        + '<span class="g-play">' + PLAY + '</span>' + (c ? '<span class="g-cap">' + c + '</span>' : '') + '</button>';
    }
    if (it.type === 'youtube') {
      return '<button type="button" class="g-item g-vid rv" data-i="' + i + '" aria-label="' + label + '">'
        + '<img src="https://i.ytimg.com/vi/' + ytId(it.id) + '/hqdefault.jpg" alt="" loading="lazy">'
        + '<span class="g-play">' + PLAY + '</span>' + (c ? '<span class="g-cap">' + c + '</span>' : '') + '</button>';
    }
    return '<button type="button" class="g-item" data-i="' + i + '" aria-label="' + label + '">'
      + '<img src="' + esc(it.src) + '" alt="' + c + '"' + (it.w && it.h ? ' width="' + (+it.w) + '" height="' + (+it.h) + '"' : '') + ' loading="lazy" draggable="false">'
      + (c ? '<span class="g-cap">' + c + '</span>' : '') + '</button>';
  }

  /* sekans oynatıcı: görünürken kareleri sırayla oynatır */
  function Seq(el, n) {
    var k = 0, timer = null, paused = still, vis = false;
    var imgs = el.querySelectorAll('.seq-main img'), thumbs = el.querySelectorAll('.seq-strip button');
    var num = el.querySelector('.seq-n'), bar = el.querySelector('.seq-bar i'), pp = el.querySelector('.seq-pp');
    function go(j) {
      k = (j + n) % n;
      [].forEach.call(imgs, function (m, x) { m.classList.toggle('on', x === k); });
      [].forEach.call(thumbs, function (t, x) { if (x === k) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
      num.textContent = k + 1; bar.style.width = ((k + 1) / n * 100) + '%';
    }
    function tick() { clearTimeout(timer); if (paused || !vis) return; timer = setTimeout(function () { go(k + 1); tick(); }, k === n - 1 ? 1800 : 650); }
    function setPaused(p) { paused = p; pp.setAttribute('aria-pressed', p); pp.textContent = p ? T('Oynat', 'Play') : T('Duraklat', 'Pause'); tick(); }
    el.querySelector('.seq-strip').addEventListener('click', function (e) { var b = e.target.closest('[data-k]'); if (b) { go(+b.dataset.k); setPaused(true); } });
    pp.addEventListener('click', function () { setPaused(!paused); });
    if (still) setPaused(true);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { vis = e[0].isIntersecting; tick(); }, { threshold: .35 }).observe(el);
    return { frame: function () { return k; }, stop: function () { clearTimeout(timer); } };
  }

  /* kayan şerit: yavaşça yana ilerler, üzerine gelince durur, sürüklenebilir */
  var rows = [];
  function Marquee(row, dir) {
    var rail = row.firstElementChild, x = 0, half = 1, hover = false, vis = true, drag = null, last = 0, speed = 26, raf = 0;
    function measure() { half = rail.scrollWidth / 2 || 1; }
    function loop(t) {
      var dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t;
      if (!hover && !drag && vis && !document.hidden) x += dir * speed * dt;
      if (x <= -half) x += half; if (x > 0) x -= half;
      rail.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
      raf = requestAnimationFrame(loop);
    }
    row.addEventListener('mouseenter', function () { hover = true; });
    row.addEventListener('mouseleave', function () { hover = false; });
    row.addEventListener('focusin', function () { hover = true; });
    row.addEventListener('focusout', function () { hover = false; });
    row.addEventListener('pointerdown', function (e) { if (e.button) return; drag = { x0: e.clientX, s: x, moved: false, id: e.pointerId }; row.dataset.moved = ''; });
    row.addEventListener('pointermove', function (e) {
      if (!drag) return; var dx = e.clientX - drag.x0;
      if (!drag.moved && Math.abs(dx) > 6) { drag.moved = true; row.dataset.moved = '1'; try { row.setPointerCapture(drag.id); } catch (er) { /* yok */ } row.classList.add('dragging'); }
      if (drag.moved) x = drag.s + dx;
    });
    var end = function () { drag = null; row.classList.remove('dragging'); };
    row.addEventListener('pointerup', end); row.addEventListener('pointercancel', end);
    [].forEach.call(rail.querySelectorAll('img'), function (m) { m.addEventListener('load', measure); });
    addEventListener('resize', measure);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { vis = e[0].isIntersecting; }).observe(row);
    measure(); raf = requestAnimationFrame(loop);
    return { stop: function () { cancelAnimationFrame(raf); } };
  }

  /* ekrana girince açılma */
  var io = ('IntersectionObserver' in window && !still) ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in-v'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' }) : null;

  function render() {
    seqs.forEach(function (s) { s.stop(); }); seqs = [];
    var wide = [], pics = [];
    items.forEach(function (it, i) { (it.type === 'photo' ? pics : wide).push(card(it, i)); });
    top.innerHTML = wide.join(''); top.hidden = !wide.length;
    rows.forEach(function (r) { r.stop(); }); rows = [];
    var A = pics.filter(function (_, k) { return k % 2 === 0; }), B = pics.filter(function (_, k) { return k % 2 === 1; });
    if (!B.length) { B = A; A = []; }
    var clone = function (arr) { return arr.join('').replace(/<button /g, '<button tabindex="-1" aria-hidden="true" '); };
    var row = function (arr, dir) { return arr.length ? '<div class="g-row rv" data-dir="' + dir + '"><div class="g-rail">' + arr.join('') + (still ? '' : clone(arr)) + '</div></div>' : ''; };
    grid.innerHTML = row(A, -1) + row(B, 1); grid.hidden = !pics.length;
    if (!still) [].forEach.call(grid.querySelectorAll('.g-row'), function (r) { rows.push(Marquee(r, +r.dataset.dir)); });
    sec.hidden = !items.length;
    [].forEach.call(top.querySelectorAll('.g-seq'), function (el) { var s = Seq(el, items[+el.dataset.i].frames.length); el._seq = s; seqs.push(s); });
    [].forEach.call(top.querySelectorAll('video'), function (v) {
      var b = v.parentNode;
      b.addEventListener('mouseenter', function () { try { v.play(); } catch (e) { /* yok */ } });
      b.addEventListener('mouseleave', function () { v.pause(); });
    });
    [].forEach.call(sec.querySelectorAll('.rv'), function (el, n) {
      if (!io) { el.classList.add('in-v'); return; }
      el.style.setProperty('--d', (n % 3) * 90 + 'ms'); io.observe(el);
    });
  }

  /* büyük görünüm */
  var dlg = document.getElementById('g-dlg'), stage = dlg.querySelector('.g-stage'), dcap = dlg.querySelector('.g-dcap'), cur = 0, sub = 0;
  function show(i, f) {
    cur = (i + items.length) % items.length; var it = items[cur], c = esc(cap(it));
    if (it.type === 'sequence') { sub = f || 0; stage.innerHTML = '<img src="' + esc(it.frames[sub]) + '" alt="' + c + '">'; }
    else if (it.type === 'video') stage.innerHTML = '<video src="' + esc(it.src) + '"' + (it.poster ? ' poster="' + esc(it.poster) + '"' : '') + ' controls autoplay playsinline></video>';
    else if (it.type === 'youtube') stage.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + ytId(it.id) + '?autoplay=1&rel=0" title="' + c + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
    else stage.innerHTML = '<img src="' + esc(it.src) + '" alt="' + c + '">';
    dcap.textContent = cap(it) + (it.type === 'sequence' ? '  ·  ' + T('kare ', 'frame ') + (sub + 1) + '/' + it.frames.length : '') + '  ·  ' + (cur + 1) + ' / ' + items.length;
    stage.firstElementChild.classList.add('pop');
  }
  function step(d) {
    var it = items[cur];
    if (it.type === 'sequence' && sub + d >= 0 && sub + d < it.frames.length) show(cur, sub + d);
    else { var j = (cur + d + items.length) % items.length; show(j, items[j].type === 'sequence' && d < 0 ? items[j].frames.length - 1 : 0); }
  }
  function open(i, f) { show(i, f); if (window.ewTrack && items[i]) window.ewTrack('galeri: ' + (items[i].tr || items[i].src || '')); if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
  function close() { stage.innerHTML = ''; if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); }
  sec.addEventListener('click', function (e) {
    var m = e.target.closest('.seq-main'); if (m) { var el = m.closest('.g-seq'); open(+el.dataset.i, el._seq.frame()); return; }
    var r = e.target.closest('.g-row'); if (r && r.dataset.moved) { r.dataset.moved = ''; return; }
    var b = e.target.closest('.g-item'); if (b) open(+b.dataset.i);
  });
  dlg.addEventListener('click', function (e) {
    if (e.target.closest('.g-x') || e.target === dlg) close();
    else if (e.target.closest('.g-prev')) step(-1);
    else if (e.target.closest('.g-next')) step(1);
  });
  dlg.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
  dlg.addEventListener('close', function () { stage.innerHTML = ''; });

  document.addEventListener('ew-lang', function (e) { lang = window.ewLang(); render(); });
  document.addEventListener('ew-motion', function (e) { still = !e.detail; render(); });

  fetch('media/galeri.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (j) {
    items = (Array.isArray(j) ? j : []).filter(function (it) {
      return it && (((it.type === 'photo' || it.type === 'video') && it.src) || (it.type === 'youtube' && it.id) || (it.type === 'sequence' && Array.isArray(it.frames) && it.frames.length));
    });
    render();
  }).catch(function () { sec.hidden = true; });
})();
