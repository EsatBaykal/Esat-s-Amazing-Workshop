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

## Galeriye fotoğraf ve video ekleme

Ana sayfadaki **Galeri** bölümü `media/galeri.json` listesinden beslenir. Videolar en üstte geniş olarak, fotoğraflar altta görünür. Listedeki sıra sitede de aynen korunur.

1. Dosyayı `media/` klasörüne yükle. GitHub'da **Add file → Upload files** ile yapabilirsin.
2. `media/galeri.json` dosyasını aç (✏️ simgesi), listeye bir satır ekle ve **Commit changes** de.

```json
{ "type": "photo",   "src": "media/foto.jpg",       "tr": "Türkçe açıklama", "en": "English caption" },
{ "type": "video",   "src": "media/firlatma.mp4",   "poster": "media/firlatma.jpg", "tr": "Fırlatma", "en": "Launch" },
{ "type": "youtube", "id": "dQw4w9WgXcQ",           "tr": "Fırlatma", "en": "Launch" }
```

- Satırların arasına virgül koy, son satırdan sonra virgül olmasın.
- `poster`, video oynamadan önce görünen kapak resmidir ve isteğe bağlıdır.
- **Video boyutu:** GitHub 100 MB'tan büyük dosyaları kabul etmez. Sitenin hızlı açılması için videoyu 1080p ve 20–30 MB altında tutmanı öneririm. Uzun ya da büyük videoları YouTube'a "Liste dışı" olarak yükleyip `youtube` türüyle ekle. `id`, linkteki `v=` kısmından sonra gelen koddur.
- **Fotoğraflar:** Uzun kenarı 1600–2000 piksel olan JPG'ler yeterli.

## Sertifika ekleme

Ana sayfadaki **Sertifikalar** bölümü `certs/sertifikalar.json` listesinden beslenir. Her sertifika için `certs/` klasöründe üç dosya bulunur:

- `<id>.pdf`: orijinal belge, indirme için
- `<id>.jpg`: büyük önizleme, uzun kenarı yaklaşık 1600 piksel
- `<id>-k.jpg`: kart küçük resmi, genişliği yaklaşık 640 piksel

Listeye eklenecek satır şöyle olmalı:

```json
{ "id": "dosya-adi", "kind": "award", "tr": "Türkçe başlık", "en": "English title", "by": "Veren kurum", "year": "2026" }
```

`kind` alanının alabileceği değerler: `award` (derece ya da finalist), `intern` (staj), `learn` (eğitim ya da mentörlük). Bir sertifikayı büyük ve vurgulu göstermek için satıra `"top": true` ekle.

## Araç kilitleri

Herhangi bir araç admin panelinden kilitlenip açılabilir (Admin → **Araç kilitleri ve erişim kodları**). Kilitli bir aracın asıl sayfası `sayfa.enc` içinde şifreli durur; `index.html` yerine kod soran kilit sayfası (`assets/kilit-sablon.html` + `assets/kilit.js`) gelir.
Erişim kodları ve kilitli sayfa listesi `tools/erisim.json` içindedir; her kişinin zarfı kendi koduyla şifrelidir. Ana sayfadaki kilit rozetleri bu listeden otomatik gelir (`assets/locks.js`).
Panel bir kez GitHub'a bağlanınca (ince ayarlı anahtar, yalnızca bu depo, Contents: Read and write) kodlar panelde görünür ve değişiklikler doğrudan depoya yazılır. GitHub anahtarı panel şifresiyle şifrelenmiş kasada (`admin/vault.json`) durur.
Girişler GoatCounter'a `araç girişi: <isim> · <araç>` olayı olarak yazılır.

## Çevrimdışı ve kurulum (PWA)

`sw.js` siteyi telefona kurulabilir ve internetsiz kullanılabilir yapar. Sayfalar ve JSON önce ağdan alınır (güncel kalsın), olmazsa kayıtlı kopya kullanılır. Büyük bir değişiklikten sonra eski kopyaları temizlemek için `sw.js` içindeki `V` sürümünü artır. Admin paneli hiç kaydedilmez.
