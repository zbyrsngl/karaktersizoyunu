# HIRHIZ 3D: çalışma haritası

Three.js tarayıcı oyunu, telefonda yatay oynanır. Oyunun kodu yalnızca `3d/` klasöründe (2D sürüm silindi). Kullanıcıyla Türkçe konuş.

## Az okuma kuralı

- İstek bir bölümle ilgiliyse önce **yalnızca o bölümün satırındaki dosyalara** bak. Diğer bölümlerin dosyalarını açma.
- Büyük dosyayı baştan sona okuma: önce Grep, sonra yalnızca ilgili satır aralığı. Özellikle `i18n.js`, `story2d.js`, `test.js`, `taksim.js`, `main.js`.
- Her dosyanın ilk satırlarında ne yaptığı yazar.
- Dosya eklenir, silinir ya da görevi değişirse bu haritayı güncelle.

## Bölüm haritası (hepsi `3d/js/` içinde)

| # | Bölüm | Veri, düşman yerleri | Dünya (görünüm) | Düşmanlar | Canavar | Bölüm sonu |
|---|---|---|---|---|---|---|
| 1 | Gezi Parkı | `level1.js` | `taksim.js` | `gezi.js` | `boss_toma.js` | `outro.js` grannyOutro |
| 2 | 4'lü Çete | `level2.js` | `vatan.js` | `police.js` | `boss_saygili.js` | `outro.js` egemenOutro |
| 3 | Paraları Sıfırla | `level3.js` | `bogaz.js` | `police.js` | `boss_kasa.js` | `outro.js` cengizOutro |
| 4 | Şarj Bitmesin (Marmaris) | `level4.js` | `marmaris.js` | `tanks.js`, `police.js` | `boss_darbetank.js` | `outro.js` yalarimOutro |
| 5 | 15 Temmuz (köprü) | `level5.js` | `kopru.js`; hareketli parçalar, ateş eden tanklar `kopru_sahne.js` | `soldiers.js` | `boss_hoca.js` | `outro.js` peygamberOutro |
| 6 | Uçuş | `level6.js` (küçük) | `canyon.js`, `jets.js` | `flight.js`, `flight_fx.js` | `flight.js` | `flight.js` |
| 7 | ByLock bulmacası | `level7.js` (küçük) | `tem.js` | yok, oyun ve puan `puzzle.js` | yok | `puzzle.js` |
| 8 | Pensilvanya | `level8.js` | `ciftlik.js` | `abiler.js` | `boss_feto.js` | `outro.js` graveOutro |
| 9 | Selo Dağda | `level9.js` | `dag.js`, `mountain.js`, `barricades.js` | `terrorists.js`, modelleri `rebels.js` | `boss_human.js` spawnSelo | `boss_human.js` seloJail |
| 10 | Ekrem (Saraçhane) | `level10.js` | `sarachane.js` | `police.js` | `boss_human.js` spawnEkrem | `boss_human.js` ekremJail |
| 11 | Trafo Kedisi (seçim gecesi, karanlık) | `level11.js` | `karanlik.js`; lambalar, sigortalar, el feneri `fener.js` | `kacak.js` | `boss_kedi.js`, modeli `kedi_model.js` | `outro.js` kediOutro |
| 12 | Garantili Geçiş (araba sürme) | `level12.js` (küçük) | `yol.js` (yolun biçimi, köprü, koy, sahil) | `surus_dusman.js`; oyunun kendisi `surus.js`, araçlar `araclar.js` | `boss_gise.js` | `boss_gise.js` outro |

Eski notlarda ve bazı yorumlarda 4 ile 5 ters olabilir, doğrusu bu tablodur.

**Bir bölümün başka yerde duran parçaları:**
- Giriş hikâyesi: `story2d.js`, Grep `STORIES` ya da `// =====`. 8 ve 9. bölümü `story3d_patch.js` değiştirir, 11. ve 12. bölümün hikâyeleri (6 dilde `KEDI_STORY`, `KOPRU_STORY`) ve bütün görev kartlarının çizimi de oradadır.
- Yazıların çevirisi: `i18n.js`. Anahtar Türkçe yazının kendisidir, yazıyı Grep ile ara.
- Müzik: `levelN.js` `music` (kökteki mp3'ler). Oyuna özel üç parçayı `tools/bozkir.py`, `tools/kedi_muzik.py` (11. bölüm) ve `tools/garanti_muzik.py` (12. bölüm) üretir.
- 1. bölümün yan alanlarındaki iki hikâye (Kabataş, Dolmabahçe Camii): `gezi_sahne.js`; yerlerine ağaç ve çadır konmaz (`inSide`), insanları vurulamaz. Gerçek kişi adı yazılmaz.
- Arka plandaki canlı sahneler: `levelscenes.js` (`gezi`, `aralik`, `temmuz`, `sarachane` işlevleri) ve `decor.js`.

## Ortak dosyalar (değişiklik bütün bölümleri etkiler)

- `main.js` ana döngü, kamera, bölüm yükleme, menüler · `yukle.js` donmasız açılış (gölgelendiriciler arkada derlenir; yükleme ekranı `main.js` openLevel) · `state.js` paylaşılan durum `G` · `world.js` bölüm kurucu · `streets.js` baştaki mahalle ve siperler · `look.js` gölge ve ışık
- `player.js` oyuncu · `input.js` giriş · `physics.js` çarpışma · `grenade.js` bomba · `gorilla.js` goril modu · `powerups.js` güçler
- `enemies.js` düşman çekirdeği (can: türün `hp`'si + bölümün `tough`'u + zorluğun `foe`'su, `foeHp`) · `boss_core.js` canavar çekirdeği · `hazards.js` gaz, ateş, bomba · `halk.js` balkon halkı (sayı `RESIDENTS`, model `citizen`; bağırışlar hazır kayıt: `sfx/halk_<dil>.mp3`, 11. bölümünkiler `sfx/halk11_<dil>.mp3`, 12. bölümün trafiğindekiler `sfx/halk12_<dil>.mp3`, yer tablosu `halk_ses.js`; hepsini `tools/halk_sesleri.py` yazar, `--bolum`), yoldakilerin sessiz balonları (`streetTalk`), kan, yıkılan binalar
- `elektrik.js` şimşek, kıvılcım, cereyanlı yer halkası (`makeVolt`), sarkan tel; şimdilik yalnız 11. bölüm kullanır
- `models.js` karakterler · `sculpt.js` yuvarlak modeller · `fx.js` efektler · `audio.js` sesler · `util.js` araçlar
- `net.js` iki kişilik oyun · `leaderboard.js` sıralama · `achievements.js` başarımlar · `bossrush.js` canavar koşusu · `settings.js` ayarlar paneli (kamera, sesler, titreşim, düğme boyu, solak düzen, tuş değiştirme, oyun kolunu kapatma)
- `ogretici.js` 1. bölümün adım adım öğreticisi · `isaret.js` yerdeki gölge, hedef çerçevesi, düşmanın can çubuğu, hasar yönü, ekran dışı oklar · `kolmenu.js` menülerde kol ve oklarla gezinme
- `dukkan.js` kasa, geliştirmeler (`state.js` `UP`) ve dükkân paneli · `kiyafet.js` şapka, pelerin, takım modelleri · `kediler.js` gizli kediler (yerleri `PLACES`) · `gunluk.js` günlük görev ve paylaşma resmi
- `kayit.js` yarım kalan bölüm (DEVAM ET) ve ilerlemeyi başka cihaza taşıma kodu
- `../js/` içindeki 5 dosya (`i18n`, `bgtext`, `fx_sheets`, `lb_url`, `pwa`) 3D sayfasında yüklenir, silme.

**Birden çok bölümü etkileyen bölüm dosyaları:**
- `police.js`: 2, 3, 4, 10; davranışlarını `soldiers.js` (5) de kullanır.
- `boss_human.js`: 9 ve 10.
- `boss_feto.js`: 8; `boss_hoca.js` (5) de ondan parça alır.
- `kopru.js`: 5; `marmaris.js`, `tanks.js` ve `boss_darbetank.js` (4) de ondan parça alır.
- `taksim.js`, `vatan.js`, `canyon.js`, `jets.js`: başka dünyalar da bunlardan parça alır.
- `look.js`: `bakeStatic` alanının `D` değeri yalnız 12. bölümde büyüktür; karanlık bölümün (11) sokak ışığı ve fener hesabı bütün malzemelerin gölgelendiricisindedir (`lkLamp`, `lkPow`, `uNight` 2); öbür bölümlerde etkisizdir.

Bunlarda dışa aktarılan (`export`) bir şeyi değiştirmeden önce kullananları Grep ile bul. Yalnız bir bölüm değişecekse ayarı o bölümün `levelN.js` dosyasına koymayı yeğle.

## Kurallar

- Commit ve push yalnızca kullanıcı isteyince.
- Düşman, eşya ve tuğlaların sırası her açılışta aynı olmalı (iki kişilik oyun ve DEVAM ET kaydı sıra numarası kullanır): dünya kurarken `Math.random` yerine bölümün tohumlu üretecini kullan.
- Yeni kayıtlı değer (`localStorage`) başka cihaza da taşınmalıysa `kayit.js` `exportCode` / `importCode`'a ekle.
- Düşman hasarı ve puan iki kişilik oyunda ev sahibindedir (`isGuest`). Yeni önemli olay hem `netEvent` hem S durumuna (`syncGuest`) girer.
- Düşmana ya da canavara değmek can götürmez, yalnız saldırısı götürür: gövdeler `player.js` `bumpPlayer`, büyük araçlar `boss_core.js` `shoveOut` ile iter; canavarın tepesine basınca oyuncu `flingPlayer` ile savrulur (test: `temas`). Yeni düşman ya da canavar yakında duranı da vurabilmeli, yoksa dibi güvenli köşe olur.
- Oyun kolu yalnız `input.js` `livePads()` üzerinden okunur: takılı direksiyon, pedal ve düğme kutusu da `getGamepads()` listesinde çıkar, doğrudan okunursa oyun kendi kendine oynar (test: `direksiyon`).
- 11. bölümde hangi sokağın aydınlık olduğu alınan sigortalardan hesaplanır (`fener.js`), ayrıca saklanmaz: DEVAM ET, tekrar deneme ve iki kişilik oyun böyle doğru kalır. Karanlıktaki düşmanın adı ve nişanı `e.lit`'e bağlıdır.
- 12. bölümde her şey yol koordinatındadır (`yol.js` `at(d, x, y)`: d yol boyunca metre, x sağa, y yukarı); dünya koordinatı yalnız çizerken hesaplanır. Gaza basılmadan araba kıpırdamaz (test: `surus`). İki kişilikte tek araba vardır, ev sahibi sürer. Direksiyon desteği yok (kullanıcı istemedi).
- Özel bölümün (`L.mode`) `netEvent` verisinde `t` adlı alan kullanma: iletinin türünü ezer.
- Kararlarını yalnız ev sahibinin verdiği canavar `netState` / `netApply` verir (örnek `boss_kedi.js`), `net.js` bunu S durumuyla taşır.
- Yeni içe aktarmada diğerleriyle aynı `?v=` olmalı, yoksa modül iki kez yüklenir.
- Yeni oyun yazısı 6 dile çevrilir. Eksikler: `node tools/strings3d.js --missing`.
- Oyuna "SON / THE END" yazma, yeni bölümler gelecek.
- 13. bölüm (Enflasyon Canavarı) yalnız duyuruldu: `main.js` `SOON`, menüde ve 12. bölümün karnesinde (`#won-teaser`) PEK YAKINDA diye kapalı durur. Kullanıcı "13. bölümü yap" demeden başlama; yapılınca `LEVELS`'e eklenir, `SOON` null olur.

## Denetim ve yayın

- Sözdizimi: `node --check dosya.js` hataları kaçırıyor. Dosyayı geçici klasöre `.mjs` olarak kopyalayıp onu denetle.
- Tarayıcı testi: yerel sunucu + headless Chrome, `3d/index.html?test=AD&bolum=N`. Sonuç sayfa başlığında. Test adları: Grep `name === '` `3d/js/test.js`. Yalnız değişen bölümü test et, telefon boyutunda da (844x390) bak. Her denemede yeni `--user-data-dir` kullan.
- Yayından önce sürümü artır: `node tools/surum.js` (bütün `?v=` numaraları ve `sw.js` listesi). Elle değiştirme. Bu komut neredeyse bütün dosyalara dokunur, o yüzden iş bitince bir kez çalıştır.
- `main`'e push edilince GitHub Pages yayınlar.
