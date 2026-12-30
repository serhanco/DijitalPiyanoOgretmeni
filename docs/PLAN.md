# Dijital Piyano Öğretmeni — Yol Haritası

Duolingo tarzı ilerleme, sevimli karakterler, bol çeşitli mini oyunlar ve Bluetooth/USB MIDI ile çalışan, piyano
çalmayı adım adım öğreten bir uygulama. İlk hedef: kişisel kullanım için çalışan bir prototip.

Öğrenme sırası: önce sol anahtarı, sonra fa anahtarı, sonra ikisi birden. Konular: nota okuma, doğru tuşa basma, tempo
ve ritim, parmak zamanlaması, gamlar, akorlar, akor çevrimleri, arpejler.

## Durum

| Faz                                            | Durum             |
| ---------------------------------------------- | ----------------- |
| 0 Altyapı                                      | Birleşti (PR #1)  |
| 1 Çekirdek ve Nota Avcısı                      | Birleşti (PR #1)  |
| 2 Oyunlaştırma ve ilerleme                     | Birleşti (PR #2)  |
| 3 Karakterler ve animasyon                     | Birleşti (PR #3)  |
| 4 Mini oyun motoru, Nota Kuşu, Balon Patlatma  | Birleşti (PR #4)  |
| 5 Ritim, tempo, zamanlama                      | Birleşti (PR #5)  |
| Cila turu (Faz 5 sonrası)                      | Birleşti (PR #6)  |
| 6 Fa anahtarı ve iki el                        | Birleşti (PR #7)  |
| 7 Gamlar                                       | Birleşti (PR #9)  |
| Faz 7 iyileştirmeleri                          | Birleşti (PR #10) |
| 8 Akorlar, çevrimler, arpejler                 | Birleşti (PR #11) |
| Faz 8 ekleri (Akor Barmeni, kulaktan akor)     | Birleşti (PR #12) |
| Başlangıç ünitesi (teori, notalar ikişer)      | Birleşti (PR #15) |
| Başlangıç önerileri (kilit, fa, okuma, ses)    | Birleşti (PR #16) |
| Test modu ve ilerleme kodu                     | Birleşti (PR #13) |
| Tek oktav ekran klavyesi                       | Birleşti (PR #14) |
| Ritim müfredatı (iki ünite, Yankı, şarkılar)   | Birleşti (PR #30) |
| 9 Kulak eğitimi ve hafıza                      | Birleşti (PR #31) |
| 10 Şarkılar                                    | Birleşti (PR #32) |
| 11 Boss'lar, günlük görevler, haftalık         | Birleşti (PR #33) |
| 12 Akıllı öğrenme                              | Birleşti (PR #34) |
| Oyun turu (Salon, Nota Treni, Kuş Sesi)        | Birleşti (PR #38) |
| Oyun turu 2 (altın hedef, ipucu, kostüm, …)    | Birleşti (PR #39) |
| Oyun turu 3 (Notiş kuralı, ses, hayalet, …)    | Birleşti (PR #44) |
| 13 Gerçek piyano ve her cihaz (Android)        | Birleşti (PR #45) |
| 14 Tonlar yolculuğu (12 ton ünitesi)           | Birleşti (PR #46) |
| 15a Klasik etütler: partisyon, seviye 1–3      | Birleşti (PR #47) |
| 15b Klasik etütler: beş parmak, Hanon, 4–8     | Birleşti (PR #47) |
| 16a Görsel dünya: koyu tema, katlama, simgeler | Birleşti (PR #48) |
| 16b Görsel dünya: manzara, geçiş, açılış       | Birleşti (PR #48) |
| 17 Hesap ve sosyal                             | Birleşti (PR #49) |
| 18 Yerleştirme, Dokunuş, Günün Deşifresi       | Birleşti (PR #50) |
| Değerlendirme ve R0 düzeltmeleri               | Birleşti (PR #51) |
| Akor Okuma A: Seviye 1–4, köprü dersler        | PR #52            |
| Akor Okuma B: Seviye 5–8, Akor Postası         | PR #53            |
| Akor Okuma C: Renkli akorlar, Ay Işığı         | Bu dal            |
| R1 Gerçek piyano haftası                       | Serhan'da         |
| R2 Deneyim, ekran ve piyano yolları            | Plan onayda       |
| R3 Sanat, ses, oyun hissi                      | Plan onayda       |
| R4 İçerik dengesi, melodi kütüphanesi          | Plan onayda       |
| R5 Yayın (mağazalar, iOS; eski Faz 19)         | Başlanmadı        |

Güncel ayrıntılar ve bir sonraki adım için: [CLAUDE.md](../CLAUDE.md) ve [docs/GECMIS.md](GECMIS.md).

## Teknoloji kararları

| Konu         | Seçim                                                  | Neden                                                    |
| ------------ | ------------------------------------------------------ | -------------------------------------------------------- |
| Uygulama     | React 19 + TypeScript + Vite                           | Hızlı, tek kod tabanı, geniş ekosistem                   |
| Dağıtım      | PWA (kurulabilir web uygulaması), sonra Capacitor      | Telefon, tablet, bilgisayar; sonra mağazalar             |
| MIDI         | Web MIDI API (USB + Bluetooth MIDI)                    | Chrome/Edge/Android'de yerleşik, kurulum yok             |
| Android      | Capacitor 8 + yerel MIDI eklentisi (Faz 13)            | WebView'da Web MIDI yok; Bluetooth MIDI uygulama içinde  |
| iOS MIDI     | Capacitor + yerel CoreMIDI eklentisi (Faz 19)          | Safari Web MIDI desteklemiyor; Mac ve Apple hesabı ister |
| Nota çizimi  | VexFlow 5 (`vexflow/bravura`)                          | Standart, SVG çıktısı, hızlı                             |
| Ses          | Tone.js + Salamander piyano örnekleri                  | Gerçekçi ses, hassas zamanlama (metronom)                |
| Durum        | Zustand                                                | Küçük, hızlı, basit                                      |
| Kalıcı veri  | IndexedDB (Dexie)                                      | Çevrimdışı ilerleme, istatistikler                       |
| Animasyon    | Motion (Framer Motion) + SVG karakterler, ileride Rive | Akıcı, hafif                                             |
| Mini oyunlar | PixiJS 8 (WebGL / Canvas sprite motoru)                | 60 fps, mobilde hızlı, React'ten bağımsız oyun döngüsü   |
| Test         | Vitest + Testing Library, Playwright ile uçtan uca     | Hızlı birim testleri, gerçek tarayıcıda deneme           |
| CI / yayın   | GitHub Actions + GitHub Pages                          | Her değişiklik HTTPS adresinde denenebilir (MIDI ister)  |

**Cihaz notu:** Prototip Android tablet/telefonda Chrome ile ve bilgisayarda Chrome/Edge ile MIDI'ye bağlanır.
iPhone/iPad'de MIDI, Faz 19'daki yerel sarmalayıcıyla gelir; o zamana kadar orada ekran klavyesi çalışır.

## Oyun ve beceri matrisi

Çeşitliliğin anahtarı: her mini oyun bir **beceri sağlayıcısı** ile beslenir. Beceri sağlayıcısı "sıradaki hedef nedir
ve doğru cevap hangi tuş(lar)dır" sorusunu yanıtlar (tek nota, akor, gam adımı, ritim vuruşu…). Böylece aynı oyun sol
anahtarı, fa anahtarı, gamlar ya da akorlarla oynanabilir; her yeni oyun tüm ünitelere çeşit katar.

| Mini oyun (çalışma adı) | Esin kaynağı            | Mekanik                                                                                   | Ana beceri                         |
| ----------------------- | ----------------------- | ----------------------------------------------------------------------------------------- | ---------------------------------- |
| Nota Avcısı             | Duolingo alıştırması    | Portede nota çıkar, doğru tuşa bas                                                        | Nota okuma (var)                   |
| Nota Kuşu               | Flappy Bird             | Borulardaki boşluk bir porte konumunda; o notayı çalınca kuş o yüksekliğe uçar            | Porte konumu ↔ tuş, hızlı okuma    |
| Nota Barmeni            | Tapper (eski bar oyunu) | Her tezgah bir nota/akor; müşteriler kayarak gelir, doğru tuşla içeceği gönder            | Hızlı tanıma, iki anahtar, akorlar |
| Dino Koşusu             | Chrome çevrimdışı Dino  | Karakter metronomla koşar; engeller vuruşa denk gelir, notayı vuruşunda çalınca zıplar    | Ritim, tempo, zamanlama            |
| Balon Patlatma          | Balon oyunları          | Notalı balonlar yükselir, çalınca patlar; kaçanlar can götürür                            | Okuma hızı                         |
| Gam Merdiveni           | Platform tırmanma       | Her doğru gam notası bir basamak; tempoya uyunca karakter tırmanır, parmak no. gösterilir | Gamlar, parmak geçişleri           |
| Uzay Savunması          | Space Invaders          | Üzerinde akor ya da nota olan istilacılar iner; çalınca ateş edilir                       | Akorlar, çevrimler                 |
| Arpej Sörfü             | Sörf / koşu oyunları    | Dalganın şekli bir arpej; notaları sırayla ve eşit aralıkla çal, sörfçü dalgada kalsın    | Arpejler, eşitlik                  |
| Nota Şelalesi           | Synthesia / Guitar Hero | Notalar yukarıdan klavyeye düşer, zamanında çal                                           | Şarkı çalma, iki el                |
| Ritim Davulcusu         | Ritim oyunları          | Şeritlerde vuruşlar gelir; Mükemmel / İyi / Kaçırıldı                                     | Ritim okuma                        |
| Melodi Hafızası         | Simon                   | Uygulama giderek uzayan bir dizi çalar, sen tekrarlarsın                                  | Hafıza, kulak                      |
| Kulak Dedektifi         | Bulmaca                 | Bir nota, aralık ya da akor duyulur, aynısını bul                                         | Kulak eğitimi                      |
| Akor Aşçısı             | Yemek oyunları          | Tarif bir akor (ör. Re minör); malzemeleri (notaları) aynı anda bas                       | Akor kurma                         |
| Ünite Boss'u            | Boss savaşları          | Ünite sonunda, ünitenin tüm becerilerini karıştıran zorlu bölüm                           | Tekrar ve pekiştirme               |
| Nota Treni              | Tren oyunları           | Bir şarkının notaları vagonlarda sırayla gelir; öndekini çal, sıradakileri önceden oku    | Deşifre, ileriyi okuma             |
| Kayıp Kuş Sesi          | Kuş sesi tanıma         | Kuş bir nota öter, tuşunu kulakla bul; kuş notanın adı yazılı yuvasına uçar               | Kulaktan nota bulma                |
| Oyun Salonu             | Arcade salonları        | Açılmış her oyun açılmış her beceriyle; sonsuz mod, kişisel rekor                         | Tekrar, istekle oynama             |

Oyun adları geçicidir; görseller ve isimler özgün olacak, esin alınan oyunların varlıkları kullanılmayacak.

## Fazlar

Her faz ayrı bir PR olarak gelir ve sonunda denenebilir bir uygulama bırakır.

### Faz 0 — Altyapı (PR #1)

- Vite + React + TS iskeleti, oxlint, Prettier, Vitest
- GitHub Actions: lint, biçim, test, build
- GitHub Pages'e otomatik yayın (repo ayarında Pages kaynağı "GitHub Actions" seçilmeli)
- PWA manifest ve service worker (çevrimdışı çalışma, ana ekrana ekleme)

### Başlangıç ünitesi — Temeller (Faz 8 sonrası, Serhan'ın isteği)

Haritanın ilk ünitesi, 10 ders. Teori kartları ve her birinin sonunda kısa test (seçmeli sorular ve "klavyede Do'ya
bas" gibi tuş soruları; raporda konu başına başarı ve yanlış bilinen bilgilerin açıklaması): Piyanoyla Tanışma, Parmak
Numaraları, Porte ve Sol Anahtarı, Nota Süreleri. Sol anahtarında tek oktav (Do4–Do5), notalar ikişer ikişer: Do ve Sol
→ Re ve Mi → Fa ve La → Si ve İnce Do. Her yeni nota önce tanıtılır (portedeki yeri, ışıklı tuş, nerede olduğu), sonra
alıştırmada yeni notalar iki kat sık çıkar. Araya Balon Patlatma ve Nota Kuşu girer.

Ekler: diğer bütün üniteler Başlangıç bitince açılır (önceden yıldız alınmış üniteler açık kalır). Klavyesiz Okuma testi
(portedeki notanın adını seç; rapor çizgi, ara, porte dışı). Ünite 3 aynı yolla başlar: Fa Anahtarı teori dersi, sol elde
Do pozisyonu, Do ve Sol → Re ve Mi → Fa ve La → Si ve Orta Do, Fa: Klavyesiz Okuma. Teori kartları ve sorular sesli
okunur (ayarlardan kapatılabilir, 🔊 düğmesiyle tekrar).

### Faz 1 — Çekirdek: MIDI, ses, porte, ilk oyun (PR #1)

- MIDI katmanı: cihaz listesi, otomatik bağlanma, note-on/off, velocity, yeniden bağlanma
- Yedek girişler: dokunmatik ekran klavyesi ve bilgisayar klavyesi (A S D F…, Z/X oktav)
- Ses: Tone.js piyano (MIDI girişinde varsayılan kapalı, çünkü piyano kendi sesini çıkarır)
- Porte: sol anahtarda tek nota (VexFlow)
- Nota Avcısı: 5 ders (İlk Adımlar, Bir Oktav, Çizgiler, Aralar, Porte Ustası)
- Sonuç ekranı v1: doğruluk, tepki süresi, konu bazında başarı, karıştırılan notalar

### Faz 2 — Oyunlaştırma ve ilerleme (PR #2)

- XP, seviye, günlük seri, can (kalp) sistemi, günlük hedef, "rahat mod" (kalpsiz)
- Duolingo tarzı ders haritası: üniteler → dersler → kilit açma
- Rozetler
- IndexedDB'de oturum geçmişi ve nota bazında birikimli istatistik
- Ayrıntılı sonuç ekranı: XP dökümü, seri, günlük hedef, yeni rozetler, önceki en iyiyle karşılaştırma
- "Zayıf Notalar" tekrar dersi (birikimli istatistikten en zayıf notalar)
- Profil ekranı: seviye, rozetler, son dersler, nota bazında başarı haritası

### Faz 3 — Karakterler ve animasyon (PR #3)

- Maskot karakter (SVG + Motion): sevinme, üzülme, cesaretlendirme, uyuma halleri; ders içinde tepki verir
- Ders sonu kutlaması (konfeti, seri alevi, XP sayacı), seviye atlama ve rozet animasyonları
- Ses efektleri ve dokunmatik titreşim
- İsteğe bağlı: Rive ile daha zengin karakter animasyonları

### Faz 4 — Mini oyun motoru ve ilk arcade oyunlar (PR #4)

- Ortak motor: PixiJS sahnesi, oyun döngüsü, beceri sağlayıcısı arayüzü, ortak skor ve sonuç ekranı entegrasyonu
- **Nota Kuşu** ve **Balon Patlatma** (sol anahtar notalarıyla)
- Ders haritasında ders türü çeşitliliği: alıştırma, mini oyun, boss

### Faz 5 — Ritim, tempo, zamanlama (PR #5)

- Metronom (Tone.Transport), tempo ayarı, ölçü göstergesi
- Zamanlama değerlendirmesi: Mükemmel (±40 ms), İyi (±90 ms), Erken/Geç, Kaçırıldı
- Gecikme kalibrasyonu (Bluetooth MIDI gecikmesini telafi etmek için)
- Ritim egzersizleri: dörtlük, ikilik, sekizlik, es
- **Dino Koşusu** ve **Ritim Davulcusu**
- Sonuç ekranı: zamanlama dağılımı grafiği, ortalama erken/geç sapma
- Cila turu: 3/4 ölçü, noktalı dörtlük ve noktalı ikilik, ders başına hatırlanan tempo, profilde ritim gelişim grafiği,
  sahibin iki klavyesine (Yamaha CLP-845, Akai MPK Mini MK3) göre bağlantı yardımı ve klavye başına gecikme ayarı

### Faz 6 — Fa anahtarı ve iki el (PR #7)

- Fa anahtarında Nota Avcısı, Nota Kuşu, Balon Patlatma (beceri sağlayıcısı sayesinde): Ünite 3, 10 ders
- Büyük porte (sol + fa), orta Do çevresi geçişleri: La3–Mi4 iki portede de yazılır
- Sol el melodileri (Ufak Kuzu, Neşeye Övgü, Küçük Yıldız, Uyuyor musun?), ardından basit iki el koordinasyonu
  (eller sırayla, ayna ve zıt yön, melodi ve bas): Ünite 4, 7 ders
- **Nota Barmeni**: üst tezgahlar sol anahtarı, alt tezgahlar fa anahtarı
- El bazında rapor (sağ el / sol el doğruluk ve tepki süresi) ve iki el uyumu (aynı anda basma farkı, ms)
- Haritada gamlar (Ünite 5) ve akorlar (Ünite 6) "yakında" olarak duruyor

### Faz 7 — Gamlar (sol anahtarı, fa anahtarı, iki el eş zamanlı) (PR #9)

Yapılan: Ünite 5, 18 ders. Do, Sol, Re, La, Mi, Fa, Si♭ majör; La, Mi, Re minör (doğal, armonik, melodik). Notalar
doğru yazılır (Si♭, La# değil), donanım imi ve parmak numaraları portede; geçiş gereken notalar turuncu ve "Başparmağı
altından geçir" ipucuyla. Gam Merdiveni metronomla, Melodi Hafızası gam parçalarıyla. Rapor: gam başına başarı, parmak
geçişleri, eşit tempo, el başına başarı ve iki el uyumu (ms). Plan:

- Majör gamlar: Do, Sol, Re, La, Mi, Fa, Si♭…; sonra doğal, armonik ve melodik minör gamlar
- Sıra: sağ el (sol anahtarı) → sol el (fa anahtarı) → **iki el eş zamanlı** (paralel hareket) → zıt hareket
- Parmak numarası ipuçları ve başparmak geçişi uyarıları
- Değerlendirme: doğru nota sırası, tempoya uyum, iki el arasındaki senkron farkı (ms)
- **Gam Merdiveni** ve **Melodi Hafızası** (gam parçalarıyla)

İyileştirmeler (PR #10, Ünite 5'e 6 ders daha, toplam 24):

- **Tempo Merdiveni**: aynı gam üç turda giderek hızlanır (60 → 72 → 84 BPM, iki elle 54 → 66 → 78). Bir tur
  zamanlama puanı %80 ile geçilir; geçilmezse ders orada biter. Üç tur da geçilince başlangıç temposu kalıcı olarak 12
  BPM artar. Raporda her tempo ayrı bir konu ve "Tempo merdiveni" kartı var; yeni rozet "Hız Treni".
- **İki oktavlık gamlar** (29 nota): parmak düzeni bir döngü olarak tutulur, ortadaki tonikte de geçiş olur. İniş yeni
  bir sayfada başlar (melodik minörün tiz notaları inişe taşmaz).
- **Yeni parmak düzenleri**: Si majör (sol el 4321 4321), Mi♭ ve La♭ majör (sağ el 3. parmakla başlar, sol el 3214321
  3). Si ve Mi♭ Majör dersi.
- **Kulaktan Hafıza**: Melodi Hafızası'nda tuşlar yanmaz, yalnızca ilk nota (tonik) gösterilir; her dizi toniğe başlar.
  Piyano sesi yüklenemezse tuşlar yine yanar.

### Faz 8 — Akorlar, çevrimler, arpejler

Yapılan: Ünite 6, 20 ders. Akorlar 350 ms içinde basılan (ya da birlikte tutulan) tuşlardan algılanır; bütün notalar
inince değerlendirilir, ilk ve son nota arası 100 ms içindeyse "aynı anda" sayılır. Majör, minör üçlüler, sol elle
akorlar, kök durum ve iki çevrim, yedili akorlar (Sol7, Do Majör 7, Re Minör 7…), I–IV–V–I, I–V–vi–IV ve I–IV–V7–I
ilerlemeleri (çevrimler en az hareketle seçilir; iki elde sol el kök notayı çalar), tek ve iki elle arpejler (1-2-3-5,
iki oktavda başparmak geçişi). Oyunlar: Akor Aşçısı, Uzay Savunması, Arpej Sörfü (3/4'te, tempo merdiveniyle). Rapor:
akor ailesi, çevrim, el ve derece başına başarı, aynı anda basma oranı, geç kalan nota (bas, alt, üst), yanlış çevrim
sayısı, en zayıf akorlar; arpejlerde parmak geçişleri ve eşit aralık. Ekler (PR #12, ünite 24 ders): **Akor Barmeni**
(müşteriler akor ister; tek elle ve iki elle iki ders) ve **Kulaktan Akor** / **Kulaktan Yedililer** (akor çalınır,
kök nota yanar, öğrenci majör, minör ya da yedili olduğunu kulağıyla bulup çalar). Plan:

- Akor algılama (aynı anda basılan notaları pencere içinde gruplama)
- Majör/minör üçlüler, sonra 7'li akorlar; akor çevrimleri (kök, 1. çevrim, 2. çevrim)
- Akor ilerlemeleri (I–IV–V–I, I–V–vi–IV), çevrimlerle yumuşak geçişler
- Arpejler (sıra, eşitlik ve tempo değerlendirmesi), iki elle arpej
- **Uzay Savunması**, **Akor Aşçısı**, **Arpej Sörfü**

### Faz 9 — Kulak eğitimi ve hafıza

Yapıldı: **Ünite 8: Kulak Eğitimi** (24 ders, Akorlar'dan sonra). **Kulak Dedektifi**: Notiş dedektif şapkası ve
büyüteçle; her soru bir vaka (yön: yükseldi mi alçaldı mı; referans Do'dan sonra gizli notayı bulma; aralığı adlandırma
çıkan, inen ve aynı anda; ilk nota verilip ikincisini klavyede bulma; akor rengi: majör, minör, eksik, artık, üç
yedili). Yanlış cevapta önce seçilen, sonra doğru ses çalınır; "Tekrar dinle" serbest ama raporda sayılır. Her aralık
telifsiz bir şarkının başıyla öğretilir (Frère Jacques, Für Elise, Greensleeves, When the Saints, Wagner'in Gelin
Korosu, Küçük Yıldız, My Bonnie, Danse macabre). Gelişmiş **Melodi Hafızası**: akor notalarıyla atlamalı diziler,
tersten çalma, şarkıları cümle cümle ezberleme (iki cümle ayrı ayrı, sonra birlikte, kısa şarkılarda en sonda bütünü)
ve kulaktan şarkı. Rapor: konu konu başarı (her aralık, yön, nota, akor rengi), en çok karıştırılan çiftler ve
önerileri. Rozetler: Keskin Kulak, Baş Dedektif, Şarkı Hafızası.

- Nota, aralık ve akor türü tanıma
- **Kulak Dedektifi** ve gelişmiş **Melodi Hafızası**

### Faz 10 — Şarkılar

Yapıldı: **Ünite 9: Şarkılar** (22 ders, Kulak Eğitimi'nden sonra). **Nota Şelalesi**: notalar klavyenin tam
üstünden tuşlara akar (klavye kayarsa şelale de kayar), boyu süresi kadar, sağ el mavi, sol el pembe. **Bekleyen
mod**: şelale doğru tuşlara basılana kadar durur, can yok; hatalı biten bölüm bir kez daha akar (bölüm tekrarı),
akış hızı seçilir. **Ritimli mod**: şelale metronomla akar (BeatTrack, basılı tutma dahil), tempo seçilir
(yavaşlatma), Kanon'da tempo merdiveni. Şarkılar (telifsiz, orijinal adı ve kökeniyle): Ufak Kuzu, Küçük Yıldız,
Küçük Hans (Hänschen klein), Neşeye Övgü, Yankee Doodle, Azizler Yürürken (When the Saints), Pachelbel'in Kanonu,
Çanlar Çalıyor (Jingle Bells), Petzold'un Menüeti; final **Konser** (üç şarkı art arda, iki el). Sıra: tek el, sol
el, iki el; uzun şarkılar yarı yarıya. Rapor: bölüm bölüm ve el el başarı, iki elin birlikteliği, "Şarkı" kartı
(tekrarlanan bölümler, öneri). Rozetler: İlk Şarkım, İki Elle Şarkı, Konser Piyanisti.

- **Nota Şelalesi** ile tanıdık, telif sorunu olmayan melodiler (halk ezgileri, klasik temalar)
- Önce tek el, sonra iki el; yavaşlatma ve bölüm tekrarı

### Faz 11 — Ünite boss'ları ve etkinlikler

Yapıldı: Her ünitenin sonunda bir **boss** (10 boss: Karışık Kedi, Sol Ejderhası, Ritim Hırsızı, Kalın Ses Devi,
Hızlı Sincap, Dört Gözlü Ejder, Merdiven Cini, Akor Ahtapotu, Fısıltı Hayaleti, Sessizlik Kralı). Boss üç aşamadır;
her aşama ünitenin kısaltılmış bir dersidir ve kendi ekranında oynanır. Her aşama boss'a başarısı kadar hasar verir
(can çubuğu), aralarda boss sarsılır, kızar, yenilince yere serilir; bir aşamada canlar biterse boss kazanır.
Ortalama %75 ile boss yenilir; boss ünitelerin kilidini tutmaz. Rapor: aşama aşama başarı ve hasar ("Boss" kartı),
altında aşamaların konuları. **Günlük görevler**: haritada her gün 3 görev (açık ünitelere göre seçilir; "bugün 3
mükemmel ders" dahil), her biri +10 XP, üçü bitince sandık +20 XP. **Haftalık meydan okuma**: haftada bir hedef, +50
XP. Rozetler: Boss Avcısı, Boss Ustası, Haftanın Yıldızı.

- Her ünitenin sonunda boss bölümü
- Haftalık meydan okumalar, günlük görevler ("bugün 3 mükemmel ders")

### Faz 12 — Akıllı öğrenme

Yapıldı: **Aralıklı tekrar**: her nota (porteye göre), akor, gam ve arpej bir kart; kartlar 5 kutuda (1, 2, 4, 7, 15
gün). Zamanı gelmiş kart %90 ve üstü çalınınca bir üst kutuya çıkar, %60'ın altında kutu 1'e döner; erken tekrar
kutuyu yükseltmez. Her ders kartlarını günceller (boss aşamaları dahil). **Günün Karışımı**: haritada zamanı gelen
kartları sayan kart; en çok üç aşama (notalar, akorlar, gamlar ya da arpejler), Notiş aralarda; bitince "Aralıklı
tekrar" kartı her kartın kutusunu ve dönüş gününü gösterir; günde bir kez +15 XP. **Uyarlanabilir zorluk**: Nota
Kuşu, Balon ve Nota Barmeni'nde ders başına hız (×0,8–×1,3, oyunda "Hız ×1,1"); ritim derslerinde üç yıldız önerilen
tempoyu 4 artırır, canlar bitince 4 düşürür (dersin temposunun −20/+30 sınırında); Günün Karışımı'nın okuma aşamasına
iyi bilinen notaların yanındaki yeni notalar eklenir. **Haftalık özet**: profilde "Bu hafta", haritada yeni haftanın
ilk açılışında "Geçen haftan" (kapatılabilir).

- Aralıklı tekrar: zayıf notalar, akorlar ve gamlar daha sık gelir
- Uyarlanabilir zorluk (başarıya göre hız ve nota aralığı)
- Günlük "alıştırma karışımı" dersi, haftalık ilerleme özeti

### Faz 13 — Gerçek piyano ve her cihaz

Her fazdan önce içerik yeniden ele alınır (Serhan, 2026-10-20); bu fazın gözden geçirilmiş planı:
`/mnt/project-files/faz-13/plan.md`. Eski "platformlar" içeriğinden mağaza hazırlığı ve iOS Yayın fazına, bulut
eşitleme hesap fazına taşındı; önce uygulamanın gerçek piyanoya hazır olması seçildi.

Yapıldı: **Piyanonu bağla** sihirbazı (bağlantı, tuş aralığı, Do-Mi-Sol birlikte, dokunuş hassasiyeti, pedal, piyanodan
ses, gecikme, kopyalanabilir rapor). **Sustain pedalı**: ritim derslerinde pedal basılıyken bırakılan tuş tutulmuş
sayılır. **Örnek notalar piyanodan**: Yankı, hafıza, kulak dersleri ve teori kartlarının notaları bağlı dijital piyanonun
hoparlöründen çalar (Ayarlar'dan kapanır). Ders sırasında **ekran kararmaz**. Notiş'li **uygulama simgeleri**,
"Uygulamayı yükle" ve "Yeni sürüm hazır" bildirimi. **Android uygulaması** (Capacitor): yerel USB ve Bluetooth MIDI,
Bluetooth piyanoyu uygulamanın içinden bulma; her `main` yayınında sitede `piyano-ogretmeni.apk`.

### Faz 14 — Tonlar yolculuğu

Planı Serhan'la gözden geçirildi (`/mnt/project-files/faz-14/plan.md`, 2026-10-21): önce içerik, görsel dünya sonra;
12 ton; üniteler beşliler çemberi sırasıyla birbirini açar.

Yapıldı: Akorlar ünitesinden sonra **12 ton ünitesi** (Ünite 10 Do Majör ve La Minör … Ünite 21 Fa# Majör ve Re#
Minör), sıra Do, Sol, Fa, Re, Si♭, La, Mi♭, Mi, La♭, Si, Re♭, Fa#. Her ünitede 15 ders: donanım ve tonun akorları
(teori), gam, Gam Merdiveni, iki el (paralel, sonra ters yön, iki oktav), tonun yedi akoru (I ii iii IV V vi vii°),
Aşçı, çevrimler, Çevrim Merdiveni, kadanslar (I–IV–V7–I–ii–V7–I, iki el), arpejler, göreceli minörün gamı (doğal ve
armonik), minör akorlar ve kadans, Melodi Hafızası, o tona taşınmış tanıdık bir şarkı ve ünite boss'u. Zorluk dörder
tonluk dört seviyede artar (tempo merdiveni, ters yön, iki oktav, adlar gizli, kulaktan hafıza). Çift diyezler
(Sol# minörde Fa𝄪) doğru yazılır, her tonun gam parmakları standarttır (başparmak siyah tuşa düşmez). Profilde
**Ton çemberi**, yeni rozetler (Diyez Kâşifi, Bemol Ustası, Çemberi Tamamladın), Oyun Salonu'nda her tonun akorları.

### Faz 15 — Klasik etütler

Planı Serhan'la gözden geçirildi (`/mnt/project-files/faz-15/plan.md`, 2026-10-21): iki PR'a bölündü, varsayılan
görünüm partisyon, öğretmen eşliği sonraya.

**15a (yapıldı):** Mutopia Projesi'nden yalnızca "Public Domain" işaretli eserler, bir içe aktarma aracıyla
(`scripts/etudes/import.mjs`: LilyPond kaynağı okur, her ölçüyü ve Mutopia'nın MIDI dosyasını karşılaştırır; elle
nota yazılmaz). Mutopia'da Beyer ve Czerny Op. 599 yok; yerine Anna Magdalena Bach defterinden beş parça (Sol majör ve
Sol minör menüetler, Si♭ menüet, Musette, Tütün Pipası Aryası), Pleyel'in Menüeti ve Czerny Op. 821'den üç alıştırma.
**Partisyon görünümü**: iki porte, anahtar, donanım, ölçü, kiriş, uzatma bağı, legato yayı, staccato, parmak
numaraları, ölçü içi değiştirme işaretleri; çalınan notalar renklenir; "🌊 Şelale" ile düşen notalara geçilir.
**16'lık nota**, 2/4 ölçü. **Etüt Kitaplığı** (haritada kart, Başlangıç bitince açılır): Seviye 1 tek elle ilk
cümleler, Seviye 2 iki elle menüetler, Seviye 3 on altılıklar ve 2/4; 38 ders. Ayrıca Uzay Savunması ve Akor
Barmeni kartları ♯/♭ çiziyor; her ton ünitesine bu iki oyun eklendi (üniteler 17 ders).

**15b (yapıldı, aynı dal):** Serhan: "marka / isimden ziyade o tip başka pratiklerle içeriği genişletmek". Kitaplık
8 seviye, 106 ders. **Beş parmak pozisyonu** (yeni Seviye 1, kuralla yazılan kendi alıştırmalarımız, Beyer'in
yöntemindeki gibi: her el ayrı, iki el aynı ve ters yönde, melodi ve eşlik, vals; Do, Sol, Fa, Re ve La minör
pozisyonları). **Hanon 1–10** (Seviye 5): kalıplar 1873 baskısından okundu, kural her tona ve bir ya da iki oktava
taşır (iki oktavda sağ el fa anahtarıyla başlar; anahtar değişimleri ölçü başında küçük anahtarla yazılır); her ton
ünitesine bir Hanon dersi (üniteler 18 ders; Do'da 1, Sol'de 2, …). Mutopia'dan yeni kamu malı eserler: **Burgmüller
Op. 100**'den 11 etüt (Seviye 6–7), **Çaykovski** Çocuk Albümü'nden Sabah Duası, Tahta Askerlerin Marşı, Eski Fransız
Şarkısı, **Czerny Op. 840** No. 1 ve 6, **Kuhlau** Sonatin Op. 20 No. 1 Andante (Seviye 8). 6/8 ölçü. Dört rozet: Beş
Parmak, Hanon Çırağı, Hikâye Anlatıcısı, Kitap Kurdu.

### Faz 16 — Görsel dünya

Gözden geçirilmiş plan: `/mnt/project-files/faz-16/plan.md` (Serhan onayladı, 2026-10-22).

- **16a:** elle karanlık mod (Sistem / Açık / Koyu), art arda bitmiş 3+ dersi haritada ve Etüt Kitaplığı'nda katlama,
  Notiş çizgisinde kendi simge setimiz (emoji yerine)
- **16b:** ünite manzaraları (ton üniteleri tek balon yolculuğu: dört manzara, her ünitenin rengi ve ton tabelası),
  Notiş haritada sıradaki dersin yanında, ekran geçişleri, açılış animasyonu, düğme zıplaması ve tık sesi (varsayılan
  açık), seviye çubuğu

### Faz 17 — Hesap ve sosyal (Duolingo gibi)

Gözden geçirilmiş plan: `/mnt/project-files/faz-17/plan.md` (Serhan "önerilerine evet" dedi, 2026-10-23). Kurulum:
[docs/HESAP.md](HESAP.md).

- **17a:** isteğe bağlı hesap (Google ya da e-postaya gelen 6 haneli kod), ilerleme Supabase'de, her cihazda
  birleşerek eşitlenir (dersler ve kartlar birleşir, yıldız ve rekorların en iyisi, iki cihazdaki XP toplanır),
  hesabı silme, gizlilik metni (KVKK)
- **17b:** davet kodu ve bağlantısıyla arkadaş ekleme, haftalık arkadaş ligi (ilk üçe XP, birinciye rozet), bir
  arkadaşla ortak haftalık görev (birlikte 20 ders, sandık), arkadaş haberleri ve alkış, Salon'da arkadaşın
  hayaletiyle düello, Android'de akşam seri hatırlatması
- Sonraya: öğretmen/veli ekranı, tarayıcıya bildirim gönderme (sunucu ister)

### Faz 18 — Yerleştirme ve yeni beceriler

Gözden geçirilmiş plan: `/mnt/project-files/faz-18/plan.md` (Serhan "hepsi çok güzel, yapalım" dedi).

- **18a:** "Biraz biliyorum" diyene yerleştirme sınavı: ünitelerin kendi derslerinden kısa yoklamalar, kolaydan zora;
  geçilen yoklama dersleri açar ama yıldız vermez
- **18b:** Ünite 6 "Dokunuş" (İki El'den sonra): tuşa basma gücü ölçümü (klavyeye göre ayar), p / mp / mf / f,
  crescendo ve diminuendo, iki el dengesi, legato, staccato, bağlı ikililer, düz ve legato pedal, boss Gürültü Devi;
  yeni oyun Uyuyan Ejderha (sessiz çal, yüksek sesle hazineyi gösteren gongu vur). Güç ya da pedal isteyen dersler
  "🎹 Piyanoyla" işaretli; ekranla çalan onları atlayabilir, kilit tutmazlar. **Günün Deşifresi:** her gün kuralla
  yazılan yeni kısa parça (8 seviye), 10 saniye bakış, metronomla durmadan çalma; üç iyi günde seviye atlar

### Akor Okuma Atölyesi (Serhan'ın isteği, 2026-12-30)

Plan: `/mnt/project-files/akor-okuma/plan.md` (Serhan onayladı: "Onay, Ay Işığı CC BY-SA ile"). Çalmadan, yalnızca
okumak: akorları, kırık akorları, arpejleri ve çevrimlerini portede kolaydan zora okumak, soru-cevapla pratik etmek.
Haritada Etüt Kitaplığı'nın yanında kendi kartı (Başlangıç bitince açılır), 10 seviye; Akorlar ünitesine üç kısa köprü
ders. Sorular her açılışta yeniden yazılır ve her cevap anahtarı notalardan doğrulanır; eser ölçüleri kamu malı
Mutopia dizgilerinden alınır. Yıldızlar doğruluğa göre; okuma süresi ayrıca ölçülür.

- **A, temel (bu dal):** Seviye 1 Üç Sesli Akor, 2 Fa Anahtarı ve İki Porte, 3 Çevrimler, 4 Kırık Akorlar ve Arpejler
  (20 ders); Akorlar ünitesinde Majör Üçlüler, Çevrimler ve Arpejler'in önünde birer köprü ders (atlanabilir); Bach'ın
  Do Majör Prelüdü (BWV 846), Chopin'in 20. Prelüdü, Für Elise'nin ilk 23 ölçüsü ve Burgmüller'in üç etüdünden ölçüler;
  arpejin akora toplanma animasyonu; rapor (soru türü ve akor türüne göre, yanıltan tuzak ve ipucu, okuma süresi),
  aralıklı tekrar ve Günün Karışımı'nda okuma turu, Akor Gözü rozeti
- **B, kalıplar ve armoni:** Seviye 5–8 (eşlik kalıpları, yedili akorlar, tonda dereceler ve kadanslar, yaygın
  ilerlemeler), Akor Postası oyunu ve Hızlı Okuma, kuralla yazılan "Beyer tarzı" örnekler, BWV 999 uyarlaması, Joplin,
  Pathétique, Chopin No. 4, 6, 7 ve Satie'nin 1. Gymnopédie'si; her seviyede okurken ve çalarken pratik ipuçları
  (Serhan'ın isteği); her seviyenin sonunda Akor Postası turu, Oyun Salonu'nda Akor Postası ve Hızlı Okuma; Postacı,
  Işık Hızı, Kalıp Avcısı rozetleri
- **C, renkli akorlar ve usta eserler:** Seviye 9 Renkli Akorlar (6 ders: sus2, sus4, artık, 6'lı, add9, 9'lu, güç
  akoru; aynı notalı ikizler C6 / Lam7, Csus2 / Gsus4; Serhan'ın isteği), Seviye 10 Usta Eserler (5 ders: BWV 846 baştan
  sona akor haritası, BWV 999'un org noktası, Chopin vuruş vuruş, Satie ve Für Elise, Ay Işığı Sonatı'nın ilk 22
  ölçüsü), nota çizimine ve içe aktarma aracına üçleme desteği, Ay Işığı Mutopia'nın CC BY-SA dizgisinden (dizgiyi
  yapanın adı ve lisans dersin kartında); iki seviyenin Akor Postası turları, Renk Ustası ve Bach Okuru rozetleri

### Faz 19 — Yayın

- Mağaza sayfaları ve gizlilik metni, kalıcı uygulama imza anahtarı CI gizlerinde
- iPhone/iPad uygulaması (CoreMIDI eklentisi; Mac ve Apple geliştirici hesabı gerekir)

## Çalışma şekli

- Her faz bir PR; CI yeşil olduğunda incelemeye hazır.
- PR birleştirilmeden yeni faza geçilirse yeni dal bir öncekinin üzerine kurulur.
- Uygulama metinleri Türkçe; kod ve yorumlar İngilizce.
