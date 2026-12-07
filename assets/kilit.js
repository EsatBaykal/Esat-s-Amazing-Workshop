/* Kilitli araçların kilidi (hangi araçların kilitli olduğu admin panelinden seçilir).
   Sayfanın asıl içeriği sayfa.enc içinde AES-GCM ile şifreli durur. Anahtarı (CEK), her kişiye verilen
   erişim koduyla açılan ayrı bir zarfın içindedir (tools/erisim.json). Kod doğruysa sayfa
   tarayıcıda çözülür ve gösterilir; giriş, kodun kime verildiğiyle birlikte istatistiğe yazılır.
   Kodlar admin panelinden eklenir ve silinir. */
(function () {
  'use strict';
  var KEY = 'tj-kod', base = document.currentScript.dataset.base || '../';
  var $ = function (id) { return document.getElementById(id); };
  var enc = new TextEncoder(), dec = new TextDecoder();
  var unb64 = function (t) { var s = atob(t), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  var norm = function (c) { return (c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); };

  async function derive(code, acc) {
    var k = await crypto.subtle.importKey('raw', enc.encode(norm(code)), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: unb64(acc.salt), iterations: acc.iter, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  }
  async function openEntry(code, acc) {
    var k = await derive(code, acc);
    for (var i = 0; i < acc.entries.length; i++) {
      var e = acc.entries[i];
      try { return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(e.iv) }, k, unb64(e.ct)))); } catch (er) { /* bu zarf değil */ }
    }
    return null;
  }
  async function openPage(cekB64, blob) {
    var k = await crypto.subtle.importKey('raw', unb64(cekB64), 'AES-GCM', false, ['decrypt']);
    return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(blob.iv) }, k, unb64(blob.ct)));
  }
  /* girişi say: sayım betiği henüz yüklenmediyse en çok 2 sn bekler */
  function track(label) {
    var flag = 'tj-giris:' + label + location.pathname;
    try { if (sessionStorage.getItem(flag)) return Promise.resolve(); sessionStorage.setItem(flag, '1'); } catch (e) { /* yok */ }
    return new Promise(function (done) {
      var t0 = Date.now();
      (function go() {
        if (window.goatcounter && window.goatcounter.count) { window.ewTrack('araç girişi: ' + label + ' · ' + (document.title || '').split(' · ')[0]); return setTimeout(done, 200); }
        if (!window.EW_GC_CODE || Date.now() - t0 > 2000) return done();
        setTimeout(go, 100);
      })();
    });
  }
  function show(html) { document.open(); document.write(html); document.close(); }

  var accP = fetch(base + 'erisim.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); });
  var pageP = fetch('sayfa.enc', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); });

  /* bu sayfanın kimliği: tools/<araç>/ */
  var PAGE = (function () { var m = /\/(tools\/[^/]+\/)/.exec(location.pathname); return m ? m[1] : ''; })();
  var today = function () { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  /* sonuç: 'ok' | 'bad' (kod yok) | 'expired' | 'scope' (bu araç için değil) */
  async function tryCode(code, remember) {
    var acc = await accP, ent = await openEntry(code, acc);
    if (!ent) return 'bad';
    if (ent.exp && ent.exp < today()) return 'expired';
    var key = ent.keys ? ent.keys[PAGE] : ent.cek;
    if (!key) return 'scope';
    try { if (remember) localStorage.setItem(KEY, norm(code)); else sessionStorage.setItem(KEY, norm(code)); } catch (e) { /* yok */ }
    var html = await openPage(key, await pageP);
    await track(ent.label || 'isimsiz');
    show(html);
    return 'ok';
  }
  var MSG = { bad: 'Bu kod geçerli değil ya da iptal edilmiş.', expired: 'Bu kodun süresi dolmuş. Esat\'tan yeni kod iste.', scope: 'Bu kod bu araç için geçerli değil.' };

  /* kod isteği: e-posta uygulamasını hazır mesajla açar */
  var rq = document.getElementById('reqForm');
  if (rq) rq.addEventListener('submit', function (e) {
    e.preventDefault();
    var n = document.getElementById('rqName').value.trim(), w = document.getElementById('rqWhy').value.trim(), tool = (document.title || '').split(' · ')[0];
    var body = 'Merhaba Esat,\n\n' + tool + ' için erişim kodu rica ediyorum.\n\nAdım: ' + n + (w ? '\nNe için: ' + w : '') + '\n\nTeşekkürler.';
    if (window.ewTrack) window.ewTrack('kod isteği · ' + tool);
    location.href = 'mailto:esatbaykal00@gmail.com?subject=' + encodeURIComponent(tool + ' erişim kodu isteği') + '&body=' + encodeURIComponent(body);
  });

  var form = $('tjForm'), err = $('tjErr'), btn = $('tjBtn');
  function fail(t) { err.textContent = t; err.hidden = false; btn.disabled = false; btn.textContent = 'Aç'; }
  if (!window.crypto || !crypto.subtle) { fail('Bu tarayıcı şifre çözmeyi desteklemiyor. Güncel bir tarayıcı kullan.'); return; }

  form.addEventListener('submit', async function (e) {
    e.preventDefault(); err.hidden = true;
    var c = $('tjCode').value; if (norm(c).length < 8) return fail('Kod eksik görünüyor.');
    btn.disabled = true; btn.textContent = 'Açılıyor…';
    try { var r = await tryCode(c, $('tjRem').checked); if (r !== 'ok') fail(MSG[r]); }
    catch (er) { fail('Araç yüklenemedi. Sayfayı yenileyip tekrar dene.'); }
  });

  var saved = null; try { saved = localStorage.getItem(KEY) || sessionStorage.getItem(KEY); } catch (e) { /* yok */ }
  if (saved) {
    document.documentElement.classList.add('tj-auto');
    tryCode(saved, true).then(function (r) {
      document.documentElement.classList.remove('tj-auto');
      if (r === 'ok') return;
      if (r !== 'scope') { try { localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); } catch (e) { /* yok */ } }
      fail(r === 'scope' ? 'Kayıtlı kodun bu araç için geçerli değil. Bu araca ait bir kod gir.' : r === 'expired' ? 'Kayıtlı kodunun süresi dolmuş. Yeni bir kod gir.' : 'Kayıtlı kodun artık geçerli değil. Yeni bir kod gir.');
    }, function () { document.documentElement.classList.remove('tj-auto'); fail('Araç yüklenemedi. Sayfayı yenileyip tekrar dene.'); });
  } else $('tjCode').focus();
})();
