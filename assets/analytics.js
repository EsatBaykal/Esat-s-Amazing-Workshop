/* Ziyaret istatistiği (GoatCounter). Çerez kullanmaz, kişisel veri tutmaz.
   Kurulum: aşağıdaki GC_CODE'a GoatCounter site kodunu yaz (örn. 'esatbaykal').
   Boş bırakılırsa hiçbir şey sayılmaz. Yerel bilgisayarda (localhost) da sayılmaz. */
(function () {
  'use strict';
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
})();
