/* Renk temaları: Sanzo Wada'nın "A Dictionary of Color Combinations" (配色総鑑) kitabındaki
   kombinasyonlardan seçildi. Her temada vurgu rengi (mark), çizim çizgisi rengi (steel) ve
   arka plana hafifçe karışan koyu renk (tint) var. Seçim localStorage'da 'ew-theme' olarak kalır.
   Bu dosya <head> içinde, sayfa çizilmeden önce yüklenir ki renk sonradan değişip göz kırpmasın. */
(function () {
  'use strict';
  var ewT = function (t, e) { return window.ewTr ? window.ewTr(t, e) : document.documentElement.lang === 'en' ? e : t; };
  var T = [
    { id: 'atolye', no: 0, tr: 'Atölye', en: 'Workshop', mark: '#ff5a1f', steel: '#7f97b8', tint: null, sw: ['#ff5a1f', '#7f97b8', '#0a0e15'] },
    { id: 'w166', no: 166, tr: 'Nar çiçeği', en: 'Grenadine', mark: '#f48067', steel: '#fbe6a0', tint: '#112f2c', sw: ['#f48067', '#fbe6a0', '#112f2c'], names: 'Grenadine Pink · Naples Yellow · Deep Slate Green' },
    { id: 'w286', no: 286, tr: 'Tavus', en: 'Peacock', mark: '#fcb315', steel: '#00939b', tint: '#40456a', sw: ['#ae5224', '#fcb315', '#00939b', '#40456a'], names: 'Burnt Sienna · Orange Yellow · Peacock Blue · Violet Blue' },
    { id: 'w347', no: 347, tr: 'Deniz yeşili', en: 'Sea green', mark: '#00b49b', steel: '#b984af', tint: '#005b8d', sw: ['#a6a159', '#00b49b', '#005b8d', '#b984af'], names: 'Olive Yellow · Sea Green · Helvetia Blue · Lilac' },
    { id: 'w268', no: 268, tr: 'Nil', en: 'Nile', mark: '#bce4e5', steel: '#bb7125', tint: '#253122', sw: ['#b59392', '#bb7125', '#253122', '#bce4e5'], names: 'Light Brown Drab · Raw Sienna · Deep Slate Olive · Nile Blue' },
    { id: 'w141', no: 141, tr: 'Filiz', en: 'Sprout', mark: '#afd472', steel: '#f37420', tint: '#12354e', sw: ['#f37420', '#afd472', '#12354e'], names: 'Orange · Yellow Green · Dark Tyrian Blue' },
    { id: 'w248', no: 248, tr: 'Lavanta', en: 'Lavender', mark: '#f37f94', steel: '#b5b1d8', tint: '#704357', sw: ['#f37f94', '#bc892b', '#b5b1d8', '#704357'], names: 'Eosine Pink · Khaki · Grayish Lavender · Dark Slate Purple' },
    { id: 'w215', no: 215, tr: 'Krem', en: 'Cream', mark: '#fdbf68', steel: '#bf5892', tint: '#006eb8', sw: ['#fdbf68', '#006eb8', '#bf5892'], names: 'Cream Yellow · Blue · Eupatorium Purple' }
  ];
  var BASE = { paper: '#0a0e15', sheet: '#101722', sheet2: '#141d2b', rule: '#202b3d' };
  var hex = function (h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); };
  var mix = function (a, b, t) { var x = hex(a), y = hex(b); return '#' + x.map(function (v, i) { return ('0' + Math.round(v + (y[i] - v) * t).toString(16)).slice(-2); }).join(''); };
  var root = document.documentElement;

  function apply(id, announce) {
    var t = T.filter(function (x) { return x.id === id; })[0] || T[0], s = root.style;
    s.setProperty('--mark', t.mark); s.setProperty('--cobalt', t.mark); s.setProperty('--steel', t.steel);
    var tint = t.tint;
    s.setProperty('--paper', tint ? mix(BASE.paper, tint, .16) : BASE.paper);
    s.setProperty('--sheet', tint ? mix(BASE.sheet, tint, .2) : BASE.sheet);
    s.setProperty('--sheet2', tint ? mix(BASE.sheet2, tint, .24) : BASE.sheet2);
    s.setProperty('--rule', tint ? mix(BASE.rule, tint, .3) : BASE.rule);
    root.dataset.theme = t.id;
    if (announce) document.dispatchEvent(new CustomEvent('ew-theme', { detail: t }));
    return t;
  }
  var saved = 'atolye'; try { saved = localStorage.getItem('ew-theme') || 'atolye'; } catch (e) { /* yok */ }
  apply(saved, false);
  window.ewTheme = { list: T, apply: apply };

  /* menüdeki "Renk" düğmesi ve palet listesi */
  function build() {
    var bar = document.querySelector('header .right'); if (!bar) return;
    var lang = function () { return root.lang === 'en' ? 'en' : 'tr'; };
    var wrap = document.createElement('div'); wrap.className = 'thm';
    wrap.innerHTML = '<button type="button" class="thm-b" aria-haspopup="true" aria-expanded="false"><span class="thm-dot"></span><span class="thm-l"></span></button>'
      + '<div class="thm-p" role="menu" hidden><p class="thm-h"></p><div class="thm-list"></div><p class="thm-src"></p></div>';
    var lb = bar.querySelector('.lang'); bar.insertBefore(wrap, lb || null);
    var btn = wrap.querySelector('.thm-b'), pop = wrap.querySelector('.thm-p'), list = wrap.querySelector('.thm-list');
    T.forEach(function (t) {
      var o = document.createElement('button'); o.type = 'button'; o.className = 'thm-o'; o.setAttribute('role', 'menuitemradio'); o.dataset.id = t.id;
      o.innerHTML = '<span class="thm-sw">' + t.sw.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('') + '</span><span class="thm-n"></span><span class="thm-no"></span>';
      if (t.names) o.title = t.names;
      o.addEventListener('click', function () {
        apply(t.id, true); try { localStorage.setItem('ew-theme', t.id); } catch (e) { /* yok */ }
        label(); close(); btn.focus();
        if (window.ewTrack) window.ewTrack('renk teması: ' + t.tr);
      });
      list.appendChild(o);
    });
    function label() {
      var l = lang(), cur = root.dataset.theme;
      wrap.querySelector('.thm-l').textContent = ewT('Renk', 'Colors');
      btn.setAttribute('aria-label', ewT('Renk teması', 'Color theme'));
      wrap.querySelector('.thm-h').textContent = ewT('Renk teması', 'Color theme');
      wrap.querySelector('.thm-src').textContent = ewT('Kombinasyonlar Sanzo Wada\'nın A Dictionary of Color Combinations kitabından.', 'Combinations from Sanzo Wada, A Dictionary of Color Combinations.');
      [].forEach.call(list.children, function (o) {
        var t = T.filter(function (x) { return x.id === o.dataset.id; })[0];
        o.querySelector('.thm-n').textContent = t[l];
        o.querySelector('.thm-no').textContent = t.no ? 'No. ' + t.no : (ewT('varsayılan', 'default'));
        o.setAttribute('aria-checked', t.id === cur);
      });
    }
    function open() { pop.hidden = false; btn.setAttribute('aria-expanded', 'true'); var c = list.querySelector('[aria-checked=true]'); (c || list.firstChild).focus(); }
    function close() { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
    btn.addEventListener('click', function () { pop.hidden ? open() : close(); });
    document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) close(); });
    document.addEventListener('keydown', function (e) {
      if (pop.hidden) return;
      if (e.key === 'Escape') { close(); btn.focus(); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); var os = [].slice.call(list.children), i = os.indexOf(document.activeElement);
        os[(i + (e.key === 'ArrowDown' ? 1 : -1) + os.length) % os.length].focus();
      }
    });
    document.addEventListener('ew-lang', label);
    label();
  }
  var css = document.createElement('style');
  css.textContent = [
    '.brand svg rect,.brand svg .lg-bg{fill:var(--mark)}',
    '.thm{position:relative}',
    '.thm-b{display:inline-flex;align-items:center;gap:8px;min-height:38px;padding:0 12px;border:1px solid var(--rule);border-radius:3px;background:var(--sheet);color:var(--ink);font:700 14px Manrope,sans-serif;cursor:pointer}',
    '.thm-b:hover{border-color:var(--ink)}',
    '.thm-dot{width:14px;height:14px;border-radius:50%;background:conic-gradient(var(--mark) 0 50%,var(--steel) 0 75%,var(--paper) 0);box-shadow:0 0 0 1px var(--rule)}',
    '.thm-p{position:absolute;right:0;top:calc(100% + 8px);z-index:50;width:300px;padding:12px;background:var(--sheet);border:1px solid var(--rule);border-top:2px solid var(--mark);border-radius:4px;box-shadow:0 24px 50px -20px rgba(0,0,0,.7)}',
    '.thm-h{margin:0 0 8px;font:700 13px Manrope,sans-serif;color:var(--mute)}',
    '.thm-list{display:grid;gap:4px}',
    '.thm-o{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:10px;width:100%;padding:7px 8px;border:1px solid transparent;border-radius:3px;background:transparent;color:var(--ink);font:600 14px Manrope,sans-serif;text-align:left;cursor:pointer}',
    '.thm-o:hover,.thm-o:focus-visible{background:var(--sheet2);border-color:var(--rule);outline:none}',
    '.thm-o[aria-checked=true]{border-color:var(--mark)}',
    '.thm-sw{display:flex;width:64px;border-radius:2px;overflow:hidden;box-shadow:0 0 0 1px rgba(255,255,255,.08)}',
    '.thm-sw i{display:block;flex:1;height:22px}',
    '.thm-no{color:var(--mute);font-size:12px;font-weight:700}',
    '.thm-src{margin:10px 2px 0;font-size:12px;line-height:1.45;color:var(--mute)}',
    '@media(max-width:620px){.thm-l{display:none}.thm-b{padding:0 11px}.thm-p{position:fixed;left:12px;right:12px;top:72px;width:auto}}'
  ].join('\n');
  (document.head || root).appendChild(css);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
