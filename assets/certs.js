/* Sertifikalar: certs/sertifikalar.json listesini kartlar halinde çizer.
   Her kayıt için certs/ klasöründe üç dosya beklenir: <id>.pdf, <id>.jpg (büyük), <id>-k.jpg (küçük). */
(function () {
  'use strict';
  var ewT = function (t, e) { return window.ewTr ? window.ewTr(t, e) : document.documentElement.lang === 'en' ? e : t; };
  var sec = document.getElementById('sertifikalar');
  if (!sec) return;
  var grid = sec.querySelector('.c-grid'), chips = sec.querySelector('.c-chips'), dlg = document.getElementById('c-dlg');
  var items = [], lang = window.ewLang(), filter = '';
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var T = function (tr, en) { return ewT(tr, en); };
  var title = function (it) { return T(it.tr || it.en, it.en || it.tr); };
  var KIND = { award: ['Derece ve finalist', 'Awards and finals'], intern: ['Staj', 'Internships'], learn: ['Eğitim ve mentörlük', 'Training and mentoring'] };
  var TAG = { award: ['Yarışma', 'Competition'], intern: ['Staj', 'Internship'], learn: ['Eğitim', 'Training'] };
  var motion = function () { return !document.documentElement.classList.contains('still'); };

  function render() {
    var kinds = Object.keys(KIND).filter(function (k) { return items.some(function (it) { return it.kind === k; }); });
    chips.innerHTML = '<button type="button" data-k="" aria-pressed="' + !filter + '">' + T('Hepsi', 'All') + ' <span>' + items.length + '</span></button>'
      + kinds.map(function (k) { var n = items.filter(function (it) { return it.kind === k; }).length; return '<button type="button" data-k="' + k + '" aria-pressed="' + (filter === k) + '">' + T(KIND[k][0], KIND[k][1]) + ' <span>' + n + '</span></button>'; }).join('');
    grid.innerHTML = items.map(function (it, i) {
      var t = esc(title(it)), id = esc(it.id), hide = filter && it.kind !== filter;
      return '<article class="c-card' + (it.top ? ' top' : '') + '"' + (hide ? ' hidden' : '') + ' style="--d:' + (i % 4) * 70 + 'ms">'
        + '<button type="button" class="c-img" data-i="' + i + '" aria-label="' + esc(T('Büyüt: ', 'Open: ')) + t + '"><img src="certs/' + id + '-k.jpg" alt="" loading="lazy"></button>'
        + '<div class="c-body"><p class="c-tag">' + (it.top ? '<b>' + T('Türkiye 3.\'sü', '3rd in Türkiye') + '</b>' : '') + T(TAG[it.kind][0], TAG[it.kind][1]) + (it.year ? ' · ' + esc(it.year) : '') + '</p>'
        + '<h3>' + t + '</h3><p class="c-by">' + esc(T(it.by, it.byEn || it.by)) + '</p>'
        + '<div class="c-acts"><button type="button" class="c-view" data-i="' + i + '">' + T('Görüntüle', 'View') + '</button><a href="certs/' + id + '.pdf" download>' + T('PDF indir', 'Download PDF') + '</a></div></div></article>';
    }).join('');
    sec.hidden = !items.length;
  }
  chips.addEventListener('click', function (e) { var b = e.target.closest('[data-k]'); if (!b) return; filter = b.dataset.k; render(); });

  /* imleçle hafif eğilme */
  grid.addEventListener('pointermove', function (e) {
    var c = e.target.closest('.c-card'); if (!c || !motion() || e.pointerType !== 'mouse') return;
    var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    c.style.transform = 'perspective(900px) rotateX(' + (-y * 5).toFixed(2) + 'deg) rotateY(' + (x * 6).toFixed(2) + 'deg) translateY(-3px)';
    c.style.setProperty('--gx', (x + .5) * 100 + '%'); c.style.setProperty('--gy', (y + .5) * 100 + '%');
  });
  grid.addEventListener('pointerout', function (e) { var c = e.target.closest('.c-card'); if (c && !c.contains(e.relatedTarget)) c.style.transform = ''; });

  /* büyük görünüm */
  var cur = 0, img = dlg.querySelector('img'), cap = dlg.querySelector('.c-dcap'), open = dlg.querySelector('.c-open'), dl = dlg.querySelector('.c-dl');
  function show(i) {
    cur = (i + items.length) % items.length; var it = items[cur], id = it.id;
    img.src = 'certs/' + id + '.jpg'; img.alt = title(it);
    cap.textContent = title(it) + '  ·  ' + (cur + 1) + ' / ' + items.length;
    open.href = 'certs/' + id + '.pdf'; dl.href = 'certs/' + id + '.pdf';
    open.textContent = T('PDF\'i aç', 'Open PDF'); dl.textContent = T('İndir', 'Download');
  }
  grid.addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (!b) return; show(+b.dataset.i); if (window.ewTrack) window.ewTrack('sertifika: ' + (items[+b.dataset.i] || {}).tr); if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); });
  dlg.addEventListener('click', function (e) {
    if (e.target.closest('.c-x') || e.target === dlg) dlg.close();
    else if (e.target.closest('.c-prev')) show(cur - 1);
    else if (e.target.closest('.c-next')) show(cur + 1);
  });
  dlg.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });

  document.addEventListener('ew-lang', function (e) { lang = window.ewLang(); render(); });
  fetch('certs/sertifikalar.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (j) {
    items = (Array.isArray(j) ? j : []).filter(function (it) { return it && it.id && KIND[it.kind]; }); render();
  }).catch(function () { sec.hidden = true; });
})();
