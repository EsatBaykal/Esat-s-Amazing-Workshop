/* Site geneli animasyonlar (ana sayfa ve CV).
   Hareket azaltma tercihi açıksa hiçbir şey oynatılmaz. */
(function () {
  'use strict';
  var ewT = function (t, e) { return window.ewTr ? window.ewTr(t, e) : document.documentElement.lang === 'en' ? e : t; };
  var root = document.documentElement;
  var still = root.classList.contains('still');
  if (!still) root.classList.add('fx');

  var css = ''
    /* ekrana girince belirme */
    + '.fx .rv{opacity:0;transform:translateY(26px);transition:opacity .8s cubic-bezier(.2,.7,.2,1) var(--d,0ms),transform .8s cubic-bezier(.2,.7,.2,1) var(--d,0ms)}'
    + '.fx .rv.in-v{opacity:1;transform:none}'
    /* başlık harfleri */
    + 'h1 .w{display:inline-block;white-space:nowrap}'
    + 'h1 .ch{display:inline-block}'
    + '.fx h1.split .ch{opacity:0;transform:translateY(.55em) rotate(7deg);animation:chin .75s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:calc(var(--i)*32ms + 80ms)}'
    + '.fx h1.split.now .ch{animation:none;opacity:1;transform:none}'
    + '@keyframes chin{to{opacity:1;transform:none}}'
    + 'h1 .l2.split-h{background:none!important}'
    + 'h1 .l2.split-h .ch{color:transparent;background:var(--hatch);-webkit-background-clip:text;background-clip:text}'
    /* kaydırma göstergesi */
    + '#ew-prog{position:fixed;left:0;top:0;height:2px;width:100%;background:var(--mark,#ff5a1f);transform-origin:0 50%;transform:scaleX(0);z-index:50;pointer-events:none}'
    /* kutularda imleci izleyen ışık */
    + '.tile::after{content:"";position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .3s;background:radial-gradient(420px circle at var(--mx,50%) var(--my,50%),color-mix(in srgb,var(--mark) 13%,transparent),transparent 60%);z-index:1}'
    + '.tile:hover::after{opacity:1}'
    /* logo glitch */
    + '.fx .sig img:hover{animation:glitch .5s steps(2,end) 2}'
    + '@keyframes glitch{0%{transform:none;filter:drop-shadow(0 0 0 transparent)}20%{transform:translate(-2px,1px) skewX(-8deg);filter:drop-shadow(2px 0 0 #ff2d55) drop-shadow(-2px 0 0 #2de1ff)}40%{transform:translate(2px,-1px);filter:drop-shadow(-2px 0 0 #ff2d55) drop-shadow(2px 0 0 #2de1ff)}60%{transform:translate(-1px,0) skewX(6deg)}80%{transform:translate(1px,1px)}100%{transform:none;filter:none}}'
    /* büyük görünümde açılış */
    + '.fx .g-stage .pop{animation:pop .35s cubic-bezier(.2,.8,.2,1)}'
    + '@keyframes pop{from{opacity:0;transform:scale(.965)}to{opacity:1;transform:none}}'
    /* animasyonlar kapalıyken her şey bitmiş haliyle durur */
    + '.still *,.still *::before,.still *::after{animation:none!important}'
    + '.still .rv{opacity:1!important;transform:none!important}'
    + '.still h1.split .ch{opacity:1;transform:none}'
    + '.still .bp .ln,.still .tile .draw{stroke-dashoffset:0}'
    + '.still .bp .airflow,.still .bp .plume,.still .bp text{opacity:1}.still .bp .dim{opacity:0}.still .bp .heat{opacity:.16}'
    + '.still .bp.gone,.still .bp.launch{transform:none;opacity:1}'
    /* aç/kapa düğmesi */
    + '.anim-t{display:inline-flex;align-items:center;gap:9px;min-height:38px;padding:0 12px;border:1px solid var(--rule);border-radius:3px;background:var(--sheet);color:var(--ink);font:700 14px Manrope,sans-serif;cursor:pointer}'
    + '.anim-t:hover{border-color:var(--ink)}'
    + '.anim-t i{position:relative;width:28px;height:16px;border-radius:8px;background:var(--rule);transition:background .2s;flex:none}'
    + '.anim-t i::after{content:"";position:absolute;top:2px;left:2px;width:12px;height:12px;border-radius:50%;background:var(--ink);transition:transform .2s}'
    + '.anim-t[aria-checked=true] i{background:var(--mark)}.anim-t[aria-checked=true] i::after{transform:translateX(12px);background:var(--onc,#0a0e15)}'
    + '@media(max-width:640px){.anim-t span{display:none}.anim-t{padding:0 9px}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* --- başlığı harflere böl --- */
  function split(animate) {
    var h = document.querySelector('h1'); if (!h) return;
    var lines = h.querySelectorAll(':scope > span'); if (!lines.length) lines = [h];
    var i = 0;
    [].forEach.call(lines, function (ln) {
      if (ln.querySelector('.ch')) ln.textContent = ln.textContent;
      var words = ln.textContent.split(/(\s+)/);
      ln.innerHTML = words.map(function (w) {
        if (/^\s+$/.test(w)) return ' ';
        return '<span class="w">' + Array.prototype.map.call(w, function (c) {
          var e = c.replace(/[&<>]/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[x]; });
          return '<span class="ch" style="--i:' + (i++) + '">' + e + '</span>';
        }).join('') + '</span>';
      }).join('');
      if (ln.classList.contains('l2')) ln.classList.add('split-h');
    });
    h.classList.add('split'); h.classList.toggle('now', !animate); h.classList.remove('in');
    h.setAttribute('aria-label', h.textContent);
  }
  if (!still) split(true);
  document.addEventListener('ew-lang', function () { if (document.querySelector('h1.split')) split(false); setLabel(); });

  /* --- ekrana girince belirme --- */
  var targets = ['.sec-h', '.about > img', '.about > div', '.job', 'main section > h2', '.chips', '.certs li', '.gallery figure', '.stats', '.summary', '.langs'];
  var io = (!still && 'IntersectionObserver' in window) ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in-v'); io.unobserve(e.target); count(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' }) : null;
  targets.forEach(function (sel) {
    [].forEach.call(document.querySelectorAll(sel), function (el) {
      if (el.classList.contains('rv')) return;
      var sib = el.parentNode ? [].indexOf.call(el.parentNode.children, el) : 0;
      el.style.setProperty('--d', Math.min(sib, 6) * 70 + 'ms');
      el.classList.add('rv');
      if (io) io.observe(el); else el.classList.add('in-v');
    });
  });

  /* --- rakamları saydır --- */
  function count(scope) {
    if (root.classList.contains('still')) return;
    var els = scope.matches && scope.matches('.stats, .about > div') ? scope.querySelectorAll('.stats b, .stats b span, .facts b') : [];
    [].forEach.call(els, function (el) {
      if (el.children.length || el._counted) return;
      var m = /^(\d+)([+.]?)$/.exec(el.textContent.trim()); if (!m) return;
      el._counted = true;
      var to = +m[1], tail = m[2], t0 = null, dur = 900 + to * 40;
      (function f(t) {
        if (!t0) t0 = t; var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(to * e) + tail; if (p < 1) requestAnimationFrame(f);
      })(performance.now());
    });
  }

  /* --- kaydırma göstergesi --- */
  if (!still) {
    var bar = document.createElement('div'); bar.id = 'ew-prog'; bar.setAttribute('aria-hidden', 'true'); document.body.appendChild(bar);
    var q = false;
    var upd = function () { q = false; var h = root.scrollHeight - innerHeight; bar.style.transform = 'scaleX(' + (h > 0 ? scrollY / h : 0) + ')'; };
    addEventListener('scroll', function () { if (!q) { q = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  }

  /* --- animasyonları aç / kapa --- */
  var host = document.querySelector('.bar .right') || document.querySelector('.bar .tools'), tg = null;
  function setLabel() {
    if (!tg) return; var on = !root.classList.contains('still'), en = root.lang === 'en';
    tg.setAttribute('aria-checked', on);
    tg.querySelector('span').textContent = ewT('Animasyonlar', 'Animations');
    tg.title = on ? ewT('Animasyonları kapat', 'Turn animations off') : ewT('Animasyonları aç', 'Turn animations on');
    tg.setAttribute('aria-label', ewT('Animasyonlar', 'Animations'));
  }
  if (host) {
    tg = document.createElement('button'); tg.type = 'button'; tg.className = 'anim-t'; tg.setAttribute('role', 'switch');
    tg.innerHTML = '<i aria-hidden="true"></i><span></span>';
    host.insertBefore(tg, host.querySelector('.lang'));
    tg.addEventListener('click', function () {
      var on = root.classList.contains('still');
      root.classList.toggle('still', !on);
      if (on) { root.classList.add('fx'); if (!document.querySelector('h1.split')) split(false); }
      try { localStorage.setItem('ew-anim', on ? 'on' : 'off'); } catch (e) { /* yok */ }
      setLabel(); document.dispatchEvent(new CustomEvent('ew-motion', { detail: on }));
    });
    setLabel();
  }

  /* --- kutularda imleci izleyen ışık --- */
  [].forEach.call(document.querySelectorAll('.tile'), function (t) {
    t.addEventListener('pointermove', function (e) {
      var r = t.getBoundingClientRect();
      t.style.setProperty('--mx', (e.clientX - r.left) + 'px'); t.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });
})();
