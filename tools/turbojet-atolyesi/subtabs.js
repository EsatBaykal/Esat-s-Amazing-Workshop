/* Sihirbaz alt sekmeleri: sekme görünümünde sonuç panellerini tek tek gösterir.
   Girdiler solda, özet üstte sabit kalır; uzun kaydırma yerine sekmeler. */
(function () {
  'use strict';
  var INPUTS = { id: 'in', u: ['wzin'], tr: 'Girdiler', en: 'Inputs' };
  var GROUPS = [
    { id: 'res', u: ['res'], tr: 'Bileşen sonuçları', en: 'Component results' },
    { id: 'geo', u: ['geo'], tr: 'Geometri 2B / 3B', en: 'Geometry 2D / 3D' },
    { id: 'ptd', u: ['ptd'], tr: 'Teknik resim', en: 'Technical drawing' },
    { id: 'am', u: ['am'], tr: 'Metal 3B baskı', en: 'Metal 3D printing' },
    { id: 'an', u: ['an'], tr: 'Etki analizi', en: 'Impact analysis' },
    { id: 'sw', u: ['sweep', 'cmp'], tr: 'π taraması ve karşılaştırma', en: 'π sweep and comparison' },
    { id: 'gal', u: ['gal'], tr: 'Ticari motorlar', en: 'Commercial engines' }
  ];
  var KEY = 'tj-sub-v1';
  var mq = matchMedia('(max-width: 960px)');
  var list = function () { return mq.matches ? [INPUTS].concat(GROUPS) : GROUPS; };
  var cur = mq.matches ? 'in' : 'res';
  try { var s = localStorage.getItem(KEY); if (GROUPS.some(function (g) { return g.id === s; })) cur = s; } catch (e) { /* yok */ }
  if (mq.matches) cur = 'in';

  var css = ''
    + '.subtabs{display:none}'
    + 'body.vm-tabs .subtabs{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;position:sticky;top:calc(var(--toph,52px) + 6px);z-index:6;'
    + 'padding:5px;border:1px solid var(--border);border-radius:var(--rad);background:var(--surface);box-shadow:var(--shadow)}'
    + 'body.vm-tabs .subtabs::-webkit-scrollbar{display:none}'
    + '.subtabs button{flex:none;font:inherit;font-size:14px;font-weight:500;min-height:40px;padding:0 14px;border:0;border-radius:calc(var(--rad) - 4px);background:none;color:var(--muted);cursor:pointer;white-space:nowrap}'
    + '.subtabs button:hover{color:var(--ink,inherit);background:color-mix(in srgb,var(--field) 70%,transparent)}'
    + '.subtabs button[aria-selected=true]{background:var(--acc,#1f6feb);color:#fff}'
    + '.subtabs button:focus-visible{outline:2px solid var(--acc,#1f6feb);outline-offset:2px}'
    + 'body.vm-tabs .wz-out > .pane.sub-off{display:none!important}'
    + 'body.vm-tabs .wz-out > .dock-ph.sub-off{display:none!important}'
    + 'body.vm-tabs .wz > .pane.sub-off{display:none!important}'
    + '@media(max-width:960px){body.vm-tabs .wz > .subtabs{margin-bottom:14px}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var out = document.querySelector('.wz-out');
  if (!out) return;
  var bar = document.createElement('div');
  bar.className = 'subtabs'; bar.setAttribute('role', 'tablist');
  var wz = out.parentNode;
  function place() {
    if (mq.matches) { if (bar.parentNode !== wz || wz.firstElementChild !== bar) wz.insertBefore(bar, wz.firstChild); }
    else {
      var hl = out.querySelector(':scope > .pane[data-unit="hl"]');
      var ref = hl ? hl.nextSibling : out.firstChild;
      if (bar.parentNode !== out || bar.previousElementSibling !== hl) out.insertBefore(bar, ref);
    }
  }
  place();

  var lang = function () { var s = document.getElementById('site'); return (s && s.dataset.lang) || document.documentElement.lang || 'tr'; };
  function groupOf(unit) { var L = list(); for (var i = 0; i < L.length; i++) if (L[i].u.indexOf(unit) >= 0) return L[i]; return null; }

  function render() {
    var l = lang() === 'en' ? 'en' : 'tr';
    bar.setAttribute('aria-label', l === 'en' ? 'Wizard results' : 'Sihirbaz sonuçları');
    bar.innerHTML = list().map(function (g) {
      var on = g.id === cur;
      return '<button type="button" role="tab" id="st-' + g.id + '" data-sub="' + g.id + '" aria-selected="' + on + '" tabindex="' + (on ? 0 : -1) + '">' + g[l] + '</button>';
    }).join('');
  }
  function apply() {
    // paneller yerinden taşınmış olabilir (yan bölme / ayrı pencere); yalnızca .wz-out içindekileri gizle
    var inp = wz.querySelector(':scope > .pane[data-unit="wzin"]');
    if (inp) inp.classList.toggle('sub-off', mq.matches && cur !== 'in');
    [].forEach.call(out.querySelectorAll(':scope > .pane[data-unit], :scope > .dock-ph'), function (p) {
      var u = p.dataset.unit || (p.dataset.ph || '');
      var g = groupOf(u);
      p.classList.toggle('sub-off', (!!g && g.id !== cur) || (mq.matches && cur === 'in' && !!g));
    });
  }
  function select(id, focus) {
    if (id === cur) return;
    cur = id; try { if (id !== 'in') localStorage.setItem(KEY, id); } catch (e) { /* yok */ }
    render(); apply();
    if (focus) { var b = bar.querySelector('[data-sub="' + id + '"]'); if (b) b.focus(); }
    // 3B görünümler ve grafikler görünür olunca yeniden boyutlansın
    requestAnimationFrame(function () { window.dispatchEvent(new Event('resize')); });
    var top = bar.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 0.6) bar.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  bar.addEventListener('click', function (e) { var b = e.target.closest('[data-sub]'); if (b) select(b.dataset.sub); });
  bar.addEventListener('keydown', function (e) {
    var G = list(), i = G.findIndex(function (g) { return g.id === cur; }), n = G.length, j = -1;
    if (e.key === 'ArrowRight') j = (i + 1) % n; else if (e.key === 'ArrowLeft') j = (i - 1 + n) % n;
    else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = n - 1;
    if (j >= 0) { e.preventDefault(); select(G[j].id, true); }
  });

  // Sayfadaki bir bağlantı gizli bir panele gidiyorsa önce o sekmeyi aç
  document.addEventListener('click', function (e) {
    if (!document.body.classList.contains('vm-tabs')) return;
    var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
    var id = a.getAttribute('href').slice(1); if (!id) return;
    var tg = document.getElementById(id); if (!tg) return;
    var p = tg.closest('.wz-out > .pane[data-unit]'); if (!p) return;
    var g = groupOf(p.dataset.unit); if (g && g.id !== cur) select(g.id);
  }, true);

  // Dil değişince etiketleri, görünüm değişince gizlemeyi yenile
  new MutationObserver(function () { render(); }).observe(document.getElementById('site') || document.documentElement, { attributes: true, attributeFilter: ['data-lang'] });
  new MutationObserver(function () { apply(); }).observe(out, { childList: true });

  mq.addEventListener('change', function () {
    if (!mq.matches && cur === 'in') { cur = 'res'; try { var s = localStorage.getItem(KEY); if (GROUPS.some(function (g) { return g.id === s; })) cur = s; } catch (e) { /* yok */ } }
    place(); render(); apply();
  });
  render(); apply();
})();
