/* Günün sözü: her gün listeden bir söz seçilir (herkeste aynı). "Başka bir söz" düğmesi sıradakini gösterir.
   Yeni söz eklemek için Q listesine [türkçe, ingilizce, kimin] satırı ekle. */
(function () {
  'use strict';
  var ewT = function (t, e) { return window.ewTr ? window.ewTr(t, e) : document.documentElement.lang === 'en' ? e : t; };
  var Q = [
    ['Bilim insanları dünyayı olduğu gibi inceler; mühendisler hiç var olmamış bir dünya yaratır.', 'Scientists study the world as it is; engineers create the world that has never been.', 'Theodore von Kármán'],
    ['Deha yüzde bir ilham, yüzde doksan dokuz terdir.', 'Genius is one percent inspiration, ninety-nine percent perspiration.', 'Thomas Edison'],
    ['Dünyada her şey için, medeniyet için, hayat için, başarı için en hakiki mürşit ilimdir, fendir.', 'For everything in the world, for civilization, for life, for success, the truest guide is science.', 'Mustafa Kemal Atatürk'],
    ['İstikbal göklerdedir.', 'The future is in the skies.', 'Mustafa Kemal Atatürk'],
    ['Yapabileceğine de inansan, yapamayacağına da inansan, haklısın.', 'Whether you think you can, or you think you can\'t, you\'re right.', 'Henry Ford'],
    ['Başarısızlık, bu kez daha akıllıca yeniden başlama fırsatıdır.', 'Failure is simply the opportunity to begin again, this time more intelligently.', 'Henry Ford'],
    ['Hayal gücü bilgiden daha önemlidir.', 'Imagination is more important than knowledge.', 'Albert Einstein'],
    ['Mükemmellik, eklenecek bir şey kalmadığında değil, çıkarılacak bir şey kalmadığında elde edilir.', 'Perfection is achieved not when there is nothing more to add, but when there is nothing left to take away.', 'Antoine de Saint-Exupéry'],
    ['Bana duracak bir yer verin, Dünya\'yı yerinden oynatayım.', 'Give me a place to stand and I will move the Earth.', 'Arşimet'],
    ['Dünya insanlığın beşiğidir, ama insan sonsuza dek beşikte yaşayamaz.', 'Earth is the cradle of humanity, but one cannot live in the cradle forever.', 'Konstantin Tsiolkovsky'],
    ['Bunları kolay oldukları için değil, zor oldukları için seçiyoruz.', 'We choose to do these things not because they are easy, but because they are hard.', 'John F. Kennedy'],
    ['Şans yalnızca hazırlıklı zihinlerden yanadır.', 'Chance favors only the prepared mind.', 'Louis Pasteur'],
    ['Daha uzağı görebildiysem, devlerin omuzlarında durduğum içindir.', 'If I have seen further, it is by standing on the shoulders of giants.', 'Isaac Newton'],
    ['Biz tekrar tekrar yaptığımız şeyiz. Mükemmellik bir eylem değil, alışkanlıktır.', 'We are what we repeatedly do. Excellence, then, is not an act, but a habit.', 'Will Durant'],
    ['Aerodinamik, motor yapamayanlar içindir.', 'Aerodynamics are for people who can\'t build engines.', 'Enzo Ferrari'],
    ['Sadeleştir, sonra hafiflik ekle.', 'Simplify, then add lightness.', 'Colin Chapman'],
    ['Sadelik, güvenilirliğin ön koşuludur.', 'Simplicity is prerequisite for reliability.', 'Edsger W. Dijkstra'],
    ['Başarılı bir teknoloji için gerçek, halkla ilişkilerin önüne geçmelidir; çünkü doğa kandırılamaz.', 'For a successful technology, reality must take precedence over public relations, for nature cannot be fooled.', 'Richard Feynman'],
    ['Yaratamadığım şeyi anlamış sayılmam.', 'What I cannot create, I do not understand.', 'Richard Feynman'],
    ['Geleceği tahmin etmenin en iyi yolu onu icat etmektir.', 'The best way to predict the future is to invent it.', 'Alan Kay'],
    ['Basit tut.', 'Keep it simple, stupid.', 'Kelly Johnson'],
    ['Mekanik, matematik bilimlerinin cennetidir; çünkü matematiğin meyvelerine onunla ulaşılır.', 'Mechanics is the paradise of the mathematical sciences, because by means of it one comes to the fruits of mathematics.', 'Leonardo da Vinci'],
    ['Bahsettiğin şeyi ölçüp sayılarla ifade edebiliyorsan, onun hakkında bir şey biliyorsun demektir.', 'When you can measure what you are speaking about and express it in numbers, you know something about it.', 'Lord Kelvin'],
    ['Neyin imkânsız olduğunu söylemek zordur; çünkü dünün hayali bugünün umudu, yarının gerçeğidir.', 'It is difficult to say what is impossible, for the dream of yesterday is the hope of today and the reality of tomorrow.', 'Robert H. Goddard'],
    ['Dildeki en tehlikeli cümle: "Biz bunu hep böyle yaptık."', 'The most dangerous phrase in the language is: "We\'ve always done it this way."', 'Grace Hopper'],
    ['Limandaki gemi güvendedir, ama gemiler bunun için yapılmaz.', 'A ship in port is safe, but that\'s not what ships are built for.', 'Grace Hopper'],
    ['Başarı yüzde doksan dokuz başarısızlıktır.', 'Success is 99 percent failure.', 'Soichiro Honda'],
    ['Süpürgemi doğru yapana kadar 5.127 prototip yaptım.', 'I made 5,127 prototypes of my vacuum before I got it right.', 'James Dyson'],
    ['Lafı kolay. Bana kodu göster.', 'Talk is cheap. Show me the code.', 'Linus Torvalds'],
    ['Doğa yasalarıyla tutarlıysa hiçbir şey gerçek olamayacak kadar harika değildir.', 'Nothing is too wonderful to be true, if it be consistent with the laws of nature.', 'Michael Faraday'],
    ['İyi yapılmış, iyi söylenmişten iyidir.', 'Well done is better than well said.', 'Benjamin Franklin'],
    ['İnsan alet kullanan bir hayvandır. Aletsiz hiçtir, aletle her şeydir.', 'Man is a tool-using animal. Without tools he is nothing, with tools he is all.', 'Thomas Carlyle'],
    ['Tasarım yalnızca neye benzediği değildir. Tasarım nasıl çalıştığıdır.', 'Design is not just what it looks like and feels like. Design is how it works.', 'Steve Jobs'],
    ['Daha az, ama daha iyi.', 'Less, but better.', 'Dieter Rams'],
    ['Bugünden itibaren uçuş kontrol iki kelimeyle anılacak: Sağlam ve yetkin.', 'From this day forward, Flight Control will be known by two words: tough and competent.', 'Gene Kranz'],
    ['İnsanlığı ileri taşıyan kıvılcım hâlâ bireyin emeğidir.', 'The work of the individual still remains the spark that moves mankind ahead.', 'Igor Sikorsky'],
    ['Haydi, gidiyoruz!', 'Let\'s go!', 'Yuri Gagarin'],
    ['Bir insan için küçük, insanlık için dev bir adım.', 'That\'s one small step for man, one giant leap for mankind.', 'Neil Armstrong'],
    ['İyi tanımlanmış bir problem yarı yarıya çözülmüştür.', 'A problem well stated is a problem half solved.', 'Charles Kettering'],
    ['Motorsuz uçmak mümkündür, ama bilgi ve beceri olmadan değil.', 'It is possible to fly without motors, but not without knowledge and skill.', 'Wilbur Wright'],
    ['Araştırma, ne yaptığımı bilmediğim zamanlarda yaptığım şeydir.', 'Research is what I\'m doing when I don\'t know what I\'m doing.', 'Wernher von Braun'],
    ['Mühendislik büyük bir meslektir: hayal gücünden doğan bir fikrin, bilimin yardımıyla kâğıttaki bir plana dönüştüğünü izlemenin büyüsü vardır.', 'Engineering is a great profession. There is the fascination of watching a figment of the imagination emerge through the aid of science to a plan on paper.', 'Herbert Hoover'],
    ['Az, çoktur.', 'Less is more.', 'Ludwig Mies van der Rohe'],
    ['Birini çöpe atmayı planla; zaten atacaksın.', 'Plan to throw one away; you will, anyhow.', 'Fred Brooks'],
    ['İşleyen demir ışıldar.', 'Iron that is worked keeps shining.', 'Türk atasözü'],
    ['Yedi kere ölç, bir kere biç.', 'Measure seven times, cut once.', 'Türk atasözü'],
    ['Damlaya damlaya göl olur.', 'Drop by drop, a lake is formed.', 'Türk atasözü'],
    ['Emek olmadan yemek olmaz.', 'No effort, no reward.', 'Türk atasözü'],
    ['Demir tavında dövülür.', 'Strike while the iron is hot.', 'Türk atasözü'],
    ['Bilmemek ayıp değil, öğrenmemek ayıptır.', 'Not knowing is no shame; not learning is.', 'Türk sözü']
  ];
  var el = document.getElementById('gs'); if (!el) return;
  var day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
  var i = day % Q.length, txt = el.querySelector('.gs-q'), who = el.querySelector('.gs-w'), lab = el.querySelector('.gs-l'), nxt = el.querySelector('.gs-n');
  var lang = function () { return window.ewLang(); };
  function show(anim) {
    var q = Q[i], l = lang();
    txt.textContent = (l === 'de' ? '„' : '“') + ewT(q[0], q[1]) + (l === 'de' ? '“' : '”');
    who.textContent = q[2] === 'Türk atasözü' ? ewT(q[2], 'Turkish proverb') : q[2] === 'Türk sözü' ? ewT(q[2], 'Turkish saying') : q[2] === 'Arşimet' ? ewT(q[2], 'Archimedes') : q[2];
    lab.textContent = ewT('Günün sözü', 'Quote of the day');
    nxt.setAttribute('aria-label', ewT('Başka bir söz', 'Another quote')); nxt.title = nxt.getAttribute('aria-label');
    if (anim) { el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap'); }
  }
  nxt.addEventListener('click', function () { i = (i + 1) % Q.length; show(true); });
  document.addEventListener('ew-lang', function () { show(false); });
  show(false); el.hidden = false;
})();
