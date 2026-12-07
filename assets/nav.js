/* Menü bağlantıları: sayfa yumuşakça kayar, tıklanan düğmeden küçük bir roket kalkıp
   bölümün başlığına uçar; varınca bölümün üst çizgisi turuncu yanar. Animasyonlar kapalıysa doğrudan atlar. */
(function () {
  'use strict';
  var root = document.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var moving = function () { return !root.classList.contains('still') && !reduce.matches; };
  var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  function arrive(sec) {
    sec.classList.remove('arrive'); void sec.offsetWidth; sec.classList.add('arrive');
    setTimeout(function () { sec.classList.remove('arrive'); }, 1600);
  }
  function rocketSVG() {
    var d = document.createElement('div'); d.className = 'nav-rk'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<svg viewBox="-14 -7 34 14" width="58" height="24"><path d="M-12 0 L-5 -2.6 L-5 2.6 Z" class="fl"/>'
      + '<path d="M-5 -3 H9 Q16 -3 19 0 Q16 3 9 3 H-5 Z" fill="#eaf0f8" stroke="#0a0e15" stroke-width=".8"/>'
      + '<path d="M-5 -3 L-9 -6.5 L-1 -3 M-5 3 L-9 6.5 L-1 3" style="fill:var(--mark);stroke:var(--mark)" stroke-width=".8" stroke-linejoin="round"/>'
      + '<circle cx="8" cy="0" r="1.3" fill="#7f97b8"/></svg>';
    document.body.appendChild(d); return d;
  }
  function trail(x, y) {
    var p = document.createElement('i'); p.className = 'nav-tr'; p.style.left = x + 'px'; p.style.top = y + 'px';
    document.body.appendChild(p); setTimeout(function () { p.remove(); }, 700);
  }

  function go(link, sec) {
    var head = sec.querySelector('h2') || sec, margin = parseFloat(getComputedStyle(sec).scrollMarginTop) || 0;
    var y0 = scrollY, y1 = Math.max(0, Math.min(sec.getBoundingClientRect().top + scrollY - margin, document.documentElement.scrollHeight - innerHeight));
    try { history.pushState(null, '', '#' + sec.id); } catch (e) { /* yok */ }
    if (!moving()) { scrollTo(0, y1); arrive(sec); return; }

    var dur = Math.max(650, Math.min(1500, Math.abs(y1 - y0) * .45));
    var lb = link.getBoundingClientRect(), hb = head.getBoundingClientRect();
    var sx = lb.left + lb.width / 2, sy = lb.top + lb.height / 2;
    var ex = hb.left - 30, ey = hb.top + hb.height / 2 - (y1 - y0);                 // varışta başlığın ekrandaki yeri
    var cx = Math.max(sx, ex) + 160, cy = (sy + ey) / 2;                              // yay çizerek uçsun
    var rk = rocketSVG(), t0 = 0, lastTrail = 0, px = sx, py = sy;
    var q = function (a, b, c, t) { return (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c; };
    (function step(ts) {
      if (!t0) t0 = ts;
      var t = Math.min(1, (ts - t0) / dur), e = ease(t);
      scrollTo(0, y0 + (y1 - y0) * e);
      var x = q(sx, cx, ex, e), y = q(sy, cy, ey, e), ang = Math.atan2(y - py, x - px);
      if (t > 0) rk.style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(' + ang + 'rad)';
      if (ts - lastTrail > 28 && t < .97) { trail(px, py); lastTrail = ts; }
      px = x; py = y;
      if (t < 1) requestAnimationFrame(step);
      else { rk.classList.add('done'); setTimeout(function () { rk.remove(); }, 450); arrive(sec); }
    })(performance.now());
    rk.style.transform = 'translate(' + sx + 'px,' + sy + 'px)';
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var id = a.getAttribute('href').slice(1), sec = id && document.getElementById(id);
    if (!sec || sec.hidden) return;
    e.preventDefault(); go(a, sec);
  });
  /* başka sayfadan #bölüm ile gelindiyse varış efektini göster */
  if (location.hash.length > 1) addEventListener('load', function () {
    var sec = document.getElementById(location.hash.slice(1));
    if (sec) setTimeout(function () { if (!sec.hidden) { sec.scrollIntoView(); arrive(sec); } }, 350);
  });
})();
