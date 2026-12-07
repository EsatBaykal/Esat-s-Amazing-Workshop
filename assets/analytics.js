/* Ziyaret istatistiği (GoatCounter). Çerez kullanmaz, kişisel veri tutmaz.
   Kurulum: aşağıdaki GC_CODE'a GoatCounter site kodunu yaz (örn. 'esatbaykal').
   Boş bırakılırsa hiçbir şey sayılmaz. Yerel bilgisayarda (localhost) da sayılmaz. */
(function () {
  'use strict';
  /* araç sayfaları sitenin koyu görünümüyle açılsın (araçta açık tema seçilip kaydedildiyse o kullanılır) */
  try {
    var R = document.documentElement;
    if (/\/tools\//.test(location.pathname) && !R.getAttribute('data-theme')) R.setAttribute('data-theme', localStorage.getItem('tj-theme') === 'light' ? 'light' : 'dark');
  } catch (e) { /* yok */ }
  /* çevrimdışı çalışma ve telefona kurulum için servis çalışanı */
  if ('serviceWorker' in navigator && window.isSecureContext) {
    var swBase = (document.currentScript ? document.currentScript.src : '').replace(/assets\/[^/]*$/, '');
    if (swBase) addEventListener('load', function () { navigator.serviceWorker.register(swBase + 'sw.js').catch(function () {}); });
  }
  var GC_CODE = 'esatbaykal';
  window.EW_GC_CODE = GC_CODE;
  window.ewTrack = function () {};
  if (!GC_CODE) return;
  var me = document.currentScript, base = me ? me.src.replace(/[^/]*$/, '') : 'assets/';
  var s = document.createElement('script');
  s.async = true; s.src = base + 'gc-count.js';
  s.setAttribute('data-goatcounter', 'https://' + GC_CODE + '.goatcounter.com/count');
  document.head.appendChild(s);
  /* etkinlik sayma: PDF indirme gibi tıklamalar */
  window.ewTrack = function (name) {
    try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: name, title: name, event: true }); } catch (e) { /* yok */ }
  };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    var h = a.getAttribute('href') || '';
    if (/\.pdf($|\?)/i.test(h)) window.ewTrack('indirme: ' + h.split('/').pop());
    else if (/^mailto:/i.test(h)) window.ewTrack('e-posta tıklandı');
    else if (/linkedin\.com/i.test(h)) window.ewTrack('LinkedIn tıklandı');
  }, true);
  /* ana sayfa bölümleri: en az 1,5 sn ekranda kalırsa sayfa başına bir kez sayılır */
  var SECTIONS = { galeri: 'Galeri', sertifikalar: 'Sertifikalar', hakkimda: 'Hakkımda' };
  function watchSections() {
    if (!('IntersectionObserver' in window)) return;
    Object.keys(SECTIONS).forEach(function (id) {
      var el = document.getElementById(id); if (!el) return;
      var t = 0, done = false;
      var io = new IntersectionObserver(function (en) {
        var e = en[0], vis = e.isIntersecting && (e.intersectionRatio >= 0.35 || e.intersectionRect.height >= innerHeight * 0.5);
        clearTimeout(t);
        if (vis && !done) t = setTimeout(function () { done = true; io.disconnect(); window.ewTrack('bölüm: ' + SECTIONS[id]); }, 1500);
      }, { threshold: [0, 0.2, 0.35, 0.5, 0.75] });
      io.observe(el);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchSections); else watchSections();
})();
