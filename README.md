# Mühendislik Araçları

Statik site: sunucu ya da backend gerekmez, GitHub Pages'te doğrudan çalışır.

```
index.html                       ana sayfa
tools/sasi-kural-kontrol/        FS 2027 Şasi Kural Kontrolü
tools/turbojet-atolyesi/         Turbojet Tasarım Atölyesi
tools/turbojet-cevrim/           Turbojet Çevrim Hesaplayıcı (atölyeden açılır)
tools/turbojet-3b-kesit/         Turbojet 3B Kesit (atölyeden açılır)
tools/mohr-cemberi/              Mohr Çemberi Hesaplayıcı
tools/kam-tasarimi/              Kam Tasarım Atölyesi
```

## Yayınlama

1. GitHub'da yeni bir repo aç ve bu klasörün **içeriğini** repo köküne yükle (`index.html` en üstte olmalı).
   Web arayüzünden yükleyeceksen **Add file → Upload files** seçeneğiyle klasörleri sürükle-bırak yapabilirsin.
2. **Settings → Pages → Build and deployment** bölümünde Source olarak *Deploy from a branch* seç, ardından `main` ve `/ (root)` seç.
3. Bir dakika içinde site `https://KULLANICI.github.io/REPO/` adresinde yayına girer.

## Domain bağlama

1. **Settings → Pages → Custom domain** alanına domainini yaz (ör. `ornek.com`) ve kaydet. GitHub repoya otomatik olarak bir `CNAME` dosyası ekler.
2. Domain sağlayıcının DNS panelinde şu kayıtları oluştur:
   - `@` için 4 adet **A** kaydı: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - `www` için **CNAME** kaydı: `KULLANICI.github.io`
3. DNS yayılınca (birkaç dakika ile birkaç saat arası sürebilir) **Enforce HTTPS** kutusunu işaretle.

## Notlar

- Şasi aracındaki **arşiv**, sitede tarayıcının kendi hafızasında (localStorage) tutulur. Kayıtlar yalnızca o cihazda ve o tarayıcıda görünür. Takımla paylaşmak için **JSON dışa aktar / içe aktar** özelliğini kullanın.
- PDF, PNG ve ZIP indirmeleri normal tarayıcı indirmesi olarak çalışır.
- Turbojet atölyesi iki yardımcı aracını yeni pencerede açar. Pencereler aynı sitede olduğu için değerler aralarında senkron kalır.
- Yeni bir araç eklemek için `tools/yeni-arac/index.html` oluştur, `</body>` öncesine `<script src="../../assets/home.js" defer></script>` ekle ve `index.html` içine bir kart ekle.
