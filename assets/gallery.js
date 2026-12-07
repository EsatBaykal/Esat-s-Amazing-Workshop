/* Galeri: media/galeri.json listesini okuyup fotoğraf ve videoları çizer.
   Desteklenen türler:
     {"type":"photo","src":"media/foto.jpg","tr":"...","en":"..."}
     {"type":"video","src":"media/firlatma.mp4","poster":"media/firlatma.jpg","tr":"...","en":"..."}
     {"type":"youtube","id":"YOUTUBE_VIDEO_ID","tr":"...","en":"..."}
   Videolar en üstte geniş olarak, fotoğraflar altta gösterilir. */
(function () {
  'use strict';
  var sec = document.getElementById('galeri');
  if (!sec) return;
  var vidBox = sec.querySelector('.g-videos'), grid = sec.querySelector('.g-grid');
  var items = [], lang = document.documentElement.lang === 'en' ? 'en' : 'tr';
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var cap = function (it) { return it[lang] || it.tr || it.en || ''; };
  var ytId = function (id) { return String(id || '').replace(/[^\w-]/g, '').slice(0, 20); };
  var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>';

  function card(it, i) {
    var c = esc(cap(it)), label = esc((lang === 'en' ? 'Open: ' : 'Aç: ') + (cap(it) || (it.type === 'photo' ? (lang === 'en' ? 'photo' : 'fotoğraf') : 'video')));
    if (it.type === 'video') {
      return '<button type="button" class="g-item g-vid" data-i="' + i + '" aria-label="' + label + '">'
        + '<video src="' + esc(it.src) + '"' + (it.poster ? ' poster="' + esc(it.poster) + '"' : '') + ' muted loop playsinline preload="metadata"></video>'
        + '<span class="g-play">' + PLAY + '</span>' + (c ? '<span class="g-cap">' + c + '</span>' : '') + '</button>';
    }
    if (it.type === 'youtube') {
      var id = ytId(it.id);
      return '<button type="button" class="g-item g-vid" data-i="' + i + '" aria-label="' + label + '">'
        + '<img src="https://i.ytimg.com/vi/' + id + '/hqdefault.jpg" alt="" loading="lazy">'
        + '<span class="g-play">' + PLAY + '</span>' + (c ? '<span class="g-cap">' + c + '</span>' : '') + '</button>';
    }
    return '<button type="button" class="g-item" data-i="' + i + '" aria-label="' + label + '">'
      + '<img src="' + esc(it.src) + '" alt="' + c + '" loading="lazy">'
      + (c ? '<span class="g-cap">' + c + '</span>' : '') + '</button>';
  }
  function render() {
    var vids = [], pics = [];
    items.forEach(function (it, i) { (it.type === 'photo' ? pics : vids).push(card(it, i)); });
    vidBox.innerHTML = vids.join(''); vidBox.hidden = !vids.length;
    grid.innerHTML = pics.join(''); grid.hidden = !pics.length;
    sec.hidden = !items.length;
    [].forEach.call(vidBox.querySelectorAll('video'), function (v) {
      var b = v.parentNode;
      b.addEventListener('mouseenter', function () { try { v.play(); } catch (e) { /* yok */ } });
      b.addEventListener('mouseleave', function () { v.pause(); });
    });
  }

  /* büyük görünüm */
  var dlg = document.getElementById('g-dlg'), stage = dlg.querySelector('.g-stage'), dcap = dlg.querySelector('.g-dcap'), cur = 0;
  function show(i) {
    cur = (i + items.length) % items.length; var it = items[cur], c = esc(cap(it));
    if (it.type === 'video') stage.innerHTML = '<video src="' + esc(it.src) + '"' + (it.poster ? ' poster="' + esc(it.poster) + '"' : '') + ' controls autoplay playsinline></video>';
    else if (it.type === 'youtube') stage.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + ytId(it.id) + '?autoplay=1&rel=0" title="' + c + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
    else stage.innerHTML = '<img src="' + esc(it.src) + '" alt="' + c + '">';
    dcap.textContent = cap(it) + '  ·  ' + (cur + 1) + ' / ' + items.length;
  }
  function open(i) { show(i); if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
  function close() { stage.innerHTML = ''; if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); }
  sec.addEventListener('click', function (e) { var b = e.target.closest('.g-item'); if (b) open(+b.dataset.i); });
  dlg.addEventListener('click', function (e) {
    if (e.target.closest('.g-x') || e.target === dlg) close();
    else if (e.target.closest('.g-prev')) show(cur - 1);
    else if (e.target.closest('.g-next')) show(cur + 1);
  });
  dlg.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });
  dlg.addEventListener('close', function () { stage.innerHTML = ''; });

  document.addEventListener('ew-lang', function (e) { lang = e.detail === 'en' ? 'en' : 'tr'; render(); });

  fetch('media/galeri.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (j) {
    items = (Array.isArray(j) ? j : []).filter(function (it) {
      return it && ((it.type === 'photo' || it.type === 'video') && it.src || it.type === 'youtube' && it.id);
    });
    render();
  }).catch(function () { sec.hidden = true; });
})();
