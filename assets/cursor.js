/* Fare animasyonu: teknik çizim nişangâhı imleci yumuşakça takip eder, yanında X/Y koordinatı yazar.
   Tıklanabilir bir şeyin üstüne gelince köşe parantezine dönüşür, tıklayınca halka yayılır.
   Sadece fareli cihazlarda çalışır; "Animasyonlar" kapalıysa ya da azaltılmış hareket seçiliyse görünmez. */
(function () {
  'use strict';
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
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
    '.ew-cur.hot .ew-xy{opacity:0}',
    '.ew-ping{position:fixed;width:10px;height:10px;margin:-5px 0 0 -5px;border:1.5px solid var(--mark,#ff5a1f);border-radius:50%;pointer-events:none;z-index:2147483000;animation:ewping .55s ease-out forwards}',
    '@keyframes ewping{to{transform:scale(6);opacity:0}}'
  ].join('\n');
  document.head.appendChild(css);

  var root = document.createElement('div'); root.className = 'ew-cur'; root.setAttribute('aria-hidden', 'true');
  root.innerHTML = '<div class="ew-ret"><i></i><i></i><i></i><i></i><b></b><b></b></div><div class="ew-dot"></div><div class="ew-xy"></div>';
  document.body.appendChild(root);
  var ret = root.firstChild, dot = ret.nextSibling, xy = dot.nextSibling;

  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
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
  addEventListener('mousedown', function (e) {
    if (!enabled) return;
    var p = document.createElement('span'); p.className = 'ew-ping'; p.style.left = e.clientX + 'px'; p.style.top = e.clientY + 'px';
    document.body.appendChild(p); setTimeout(function () { p.remove(); }, 600);
  });
  function set(on) { enabled = on && !reduce.matches; if (!enabled) { root.classList.remove('on', 'hot'); seen = false; } }
  document.addEventListener('ew-motion', function (e) { set(!!e.detail); });
  reduce.addEventListener && reduce.addEventListener('change', function () { set(!document.documentElement.classList.contains('still')); });
})();
