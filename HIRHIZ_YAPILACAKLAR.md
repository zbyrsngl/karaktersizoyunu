# HIRHIZ 3D — Yapılacaklar (Claude Code için)

Bu dosyayı repo köküne (`karaktersizoyunu/`) koy ve Claude Code'a şunu yaz:

> `HIRHIZ_YAPILACAKLAR.md` dosyasını oku. Görevleri sırayla yap. Her görevden sonra dur, ne yaptığını kısaca anlat ve ayrı bir commit at. Bir sonrakine geçmeden önce benden onay bekle.

---

## Genel kurallar (her görev için geçerli)

- Bütün işler `3d/` klasöründe. 2D oyuna (`index.html`, `js/`) yalnızca görevde açıkça yazıyorsa dokun.
- **Sürüm numarası:** Dosyalar değişince `3d/js/main.js` içindeki `VER`, `3d/version.txt` ve bütün `?v=30` numaraları birlikte bir artırılır (main.js'teki yorumda yazdığı gibi). Bunu her görevin sonunda bir kez yap.
- **Çeviri:** Ekranda görünen her yeni yazı `tr()` / `tf()` ile yazılsın. Görev bitince `node tools/strings3d.js --missing` çalıştır ve eksik yazıların 6 dildeki karşılığını (tr, en, fr, nl, de, ru) `3d/js/i18n.js` sözlüğüne ekle.
- **localStorage:** Her okuma ve yazma `try/catch` içinde olsun (main.js'teki `getNum` / `setNum` gibi). Yeni anahtarlar `hirhiz3d…` diye başlasın.
- **İki kişilik oyun:** Her değişiklikte misafiri (`isGuest()`) düşün. Misafir bölüm seçemez, akışı ev sahibi yönetir.
- **Test:** Mümkünse `3d/js/test.js` dosyasına yeni bir `?test=…` senaryosu ekle. Tarayıcıda `3d/index.html?test=<ad>&bolum=N` ile çalıştırılır, sonuç sayfa başlığına yazılır.
- Kod stili: mevcut dosyalardaki gibi Türkçe yorumlar, kısa satırlar, harici kütüphane yok.

---

## Görev 1 — Hata: misafirin bölüm sonu yazısı eziliyor

**Dosya:** `3d/js/main.js`, `showWon()` fonksiyonu (yaklaşık 300–321. satırlar).

**Sorun:** İki kişilik oyunda misafir için `won-soon` yazısı "Ev sahibi sonraki bölümü seçecek." olarak ayarlanıyor. Hemen alttaki satır
`$('won-soon').textContent = tr(L.id === MAX_LEVEL ? "TEBRİKLER!…" : "Sonraki bölüm 3D'de yakında.");`
bu yazıyı eziyor, misafir yanlış mesajı görüyor.

**Çözüm:** O satırı `if (isGuest()) { … }` bloğunun **üstüne** taşı. Böylece misafir bloğu en son çalışır ve kendi yazısını korur. Başka hiçbir şeyi değiştirme.

**Kontrol:** Ev sahibinde son bölüm dışında `won-soon` gizli kalmalı. 10. bölümde "TEBRİKLER!" görünmeli. Misafirde her zaman "Ev sahibi sonraki bölümü seçecek." görünmeli.

---

## Görev 2 — Oyun kolu (gamepad) desteği

**Dosya:** `3d/js/input.js` (asıl iş burada), `3d/js/main.js` (menü için küçük ekler), `3d/index.html` / `style.css` (gerekirse).

Dokunmatik düğmeler zaten PlayStation simgeleriyle etiketli (△ □ ○ ✕). Gamepad API ile PS ve Xbox kolları aynı düzende çalışsın.

**Eşleme (standart düzen, `gamepad.mapping === 'standard'`):**

| Kol | Düğme no | Oyundaki karşılığı |
|---|---|---|
| ✕ / A | 0 | zıpla (`jumpPressed` + basılı tutulunca `jumpHeld`) |
| ○ / B | 1 | balyoz (`hammerPressed`) |
| □ / X | 2 | çay / rüşvet at (`throwPressed`) |
| △ / Y | 3 | kalkan (basılı tutuldukça `shieldHeld`) |
| L1 / LB | 4 | el bombası (`grenadePressed`) |
| R1 / RB | 5 | goril modu (`gorillaPressed`) |
| L2 / LT | 6 | kalkan (△ ile aynı, basılı tut) |
| R2 / RT | 7 | çay / rüşvet at (□ ile aynı) |
| L3 (sol çubuğa basma) | 10 | hızlı koş (`sprint`) |
| Start / Options | 9 | duraklat / devam (`pausePressed`) |
| Sol çubuk | eksen 0, 1 | yürü (`mx`, `my`; ekseni 1 ters çevir: yukarı = ileri) |
| Sağ çubuk | eksen 2, 3 | kamera (`camDX`, `camDY`'ye ekle) |

**Kurallar:**
- `pollInput()` içinde `navigator.getGamepads()` ile ilk bağlı kolu oku. Ayrı bir döngü kurma.
- Ölü bölge: çubuklarda 0.18 (dokunmatik oyun kolundaki değerle aynı mantık, `(d - 0.18) / 0.72` ölçeği).
- "Basış" olayları yalnızca düğmenin basılmaya başladığı karede tetiklensin. Önceki karenin durumunu sakla (kenar algılama).
- Sağ çubuk kamerası: kare başına yaklaşık `eksen * 14` piksel ekle. Fareden yavaş, dokunmatikten akıcı olsun. Dene, gerekirse ayarla.
- Kol kullanılınca `input.touch` **açılmasın**. Bunun yerine `input.pad = true` olsun ve `document.body`'ye `pad` sınıfı eklensin. Klavye veya fare kullanılınca `pad` sınıfı kalksın.
- `body.pad` iken dokunmatik düğmeler (`#pad`, `#joy`) gizli kalsın.
- `gamepadconnected` olduğunda `toast('🎮 OYUN KOLU BAĞLANDI', 1600)` göster. `gamepaddisconnected` olduğunda oyun oynanıyorsa duraklat.
- **Menüde kol:** Menü, duraklatma, ölüm ve kazanma panellerinde ✕ ana düğmeye (`start`, `resume`, `retry`, `next`) bassın. Start, duraklatma panelini açıp kapatsın. Panellerde ○ ile ana menüye dönülmesine gerek yok, basit tut.
- `showHint()` içine kol için üçüncü bir ipucu satırı ekle (`input.pad` iken): "Sol çubuk yürü · Sağ çubuk kamera · ✕ zıpla · ○ balyoz · □ {0} · △ kalkan · L1 el bombası · R1 goril · L3 hızlı koş". Menüdeki kontrol açıklamasına da bir "Oyun kolu: …" satırı ekle.
- Uçuş (6. bölüm) ve bulmaca (7. bölüm) modları `input.mx/my`, `throwPressed` vb. aynı alanları okuyorsa ek iş gerekmez. Okumuyorlarsa `flight.js` ve `puzzle.js` içine bak. Bulmacada sol çubukla rakam seçip ✕ ile onaylanabilsin.

**Test:** Kol yoksa da çalışmalı (hata vermemeli). `test.js`'e `?test=kol` senaryosu ekle: `navigator.getGamepads`'i sahte bir kolla değiştirip ✕'e basınca oyuncunun zıpladığını, sol çubukla ilerlediğini kontrol etsin.

---

## Görev 3 — Grafik kalitesi ayarı (Düşük / Orta / Yüksek)

**Dosya:** `3d/js/main.js` (renderer ve `loadLevel`), `3d/index.html` (menüye satır), gerekirse `style.css`.

Şu an gölgeler her cihazda en ağır modda (`PCFSoftShadowMap`) açık ve renderer başta bir kez kuruluyor. Zayıf telefonlar kasabilir.

**Seviyeler:**

| | Düşük | Orta | Yüksek |
|---|---|---|---|
| Piksel oranı | 1 | min(dpr, 1.5) | min(dpr, 2) |
| Gölge | kapalı | açık, `PCFShadowMap`, 1024 | açık, `PCFSoftShadowMap`, 2048 |
| Sis uzaklığı | 30–95 | 40–130 | 40–130 |
| `FAR_ENEMY` / `FAR_ITEM` / `FAR_PROP` | 36 / 40 / 45 | 48 / 55 / 60 | 60 / 70 / 80 |

- Varsayılan: telefonda (`touchDevice`) **Orta**, bilgisayarda **Yüksek**. Seçim `hirhiz3dQuality` anahtarında saklansın.
- Menüde zorluk satırının (`#diff`) altına aynı görünümde bir satır (`#quality`): "GRAFİK: DÜŞÜK · ORTA · YÜKSEK". `renderDiff()` gibi bir `renderQuality()` yaz.
- Uygulama: `applyQuality()` fonksiyonu yaz. Piksel oranını ve `renderer.shadowMap.enabled` / `type` değerini ayarlasın. Gölge türü değişince `renderer.shadowMap.needsUpdate = true` yap ve sahnedeki malzemelerde `material.needsUpdate = true` yap (gölge açılıp kapanınca shader yeniden derlenmeli). `loadLevel()` içindeki sis ve `sun.shadow.mapSize` değerleri seçili seviyeden okunsun. `cullFar()` mesafeleri sabit değil, seçili seviyeden gelsin.
- Antialias renderer kurulurken verildiği için sonradan değişmez. Ona dokunma.
- **Otomatik öneri (isteğe bağlı ama iyi olur):** Oyunun ilk 10 saniyesinde ortalama FPS 35'in altındaysa ve kullanıcı ayarı kendisi değiştirmemişse bir kez `toast('Oyun kasıyorsa menüden GRAFİK: DÜŞÜK seç', 3500)` göster. Ayarı kendiliğinden değiştirme.

**Test:** `?test=kalite` ile üç seviyeyi sırayla uygula ve her birinde `renderer.info.render.calls` değerini ve gölgenin açık olup olmadığını başlığa yaz.

---

## Görev 4 — Kampanya ilerlemesi: bölüm kilidi, toplam yıldız ve hazine

**Dosya:** `3d/js/main.js` (`renderLevels`, `showWon`), `3d/index.html`, `style.css`.

- **Kilit:** Bir bölüm, bir önceki bölüm herhangi bir zorlukta bitirilince açılır. 1. bölüm her zaman açık. "Bitirildi" bilgisi mevcut `hirhiz3dStars{N}` anahtarından okunur (yıldız > 0 ise bitmiş say). Böylece eski oyuncuların ilerlemesi korunur.
- Dosyanın başına `const KILIT = true;` sabiti koy. `false` yapılınca her şey eskisi gibi açık olsun. Ayrıca URL'de `?hepsi=1` varsa ve test modunda (`T`) kilit uygulanmasın.
- Kilitli bölüm düğmesi: `🔒 7 · BYLOCK` gibi görünsün, soluk olsun (`.chip.lock`), tıklanınca seçilmesin, `toast(tf('Önce {0}. bölümü bitir!', n-1))` göstersin.
- `selected` kayıtlı değeri kilitli bir bölümü gösteriyorsa açık olan en yüksek bölüme düşsün.
- **İki kişilik oyun:** Kilit yalnızca ev sahibinin cihazındaki ilerlemeye göre çalışsın. Misafir zaten seçim yapamıyor.
- **Toplamlar:** Menüde bölüm düğmelerinin altına bir satır: `⭐ 17 / 30 · 💰 Toplam en iyi: 1.234.567`. Toplam hazine, `hirhiz3dBest1..10` değerlerinin toplamıdır. `numFmt` kullan.
- `showWon()` içinde yeni bir bölüm ilk kez açıldıysa `won-best` altına `tf('🔓 {0}. BÖLÜM AÇILDI!', id+1)` yaz.
- 10 bölümün hepsi 3 yıldızla bitince menüdeki satırın sonuna 🏆 eklensin.

---

## Görev 5 — Başarımlar

**Yeni dosya:** `3d/js/achievements.js`. **Dokunulacaklar:** `main.js`, gerekirse `player.js`, `grenade.js`, `gorilla.js` (yalnızca sayaç artırmak için tek satırlık çağrılar).

**Yapı:**
```js
// export const ACH = [{ id, icon, name, desc }];   // name/desc Türkçe, tr() ile çevrilir
// export function achEvent(type, data)  → oyun içinden çağrılır, sayaçları günceller, açılanı gösterir
// export function achList()             → menü paneli için durum listesi
```
- Açılanlar `hirhiz3dAch` anahtarında JSON olarak saklansın (`{ id: zamanDamgası }`). Biriken sayaçlar `hirhiz3dAchN` anahtarında dursun.
- Açılınca ekranın üstünde 2.5 saniyelik altın renkli bir kutu çıksın: "🏅 BAŞARIM: {ad}" ve `playSfx` ile mevcut bir ses (ör. `pickupCoin`). Aynı anda ikisi açılırsa sırayla göster.
- Menüye `🏅 BAŞARIMLAR (x/N)` düğmesi ekle. Açılan panelde liste: açılanlar renkli, kilitliler gri ve açıklamalı.

**Başlangıç listesi (bunlarla başla, kodda kolay bulunacak olaylara bağla):**

| id | Ad | Koşul |
|---|---|---|
| `ilk` | İLK ADIM | 1. bölümü bitir |
| `hepsi` | HIRHIZ EFSANESİ | 10. bölümü bitir |
| `cansiz` | KILINA DOKUNULMADI | Herhangi bir bölümü hiç can kaybetmeden bitir (`G.livesLost === 0`) |
| `balyozcu` | SADECE BALYOZ | Bir normal bölümü hiç çay/rüşvet atmadan bitir |
| `bombaci` | BİSMİLLAH USTASI | Toplam 50 el bombası at |
| `goril` | KRAL GORİL | Goril modunda bir canavarı bitir |
| `zor` | ZOR ZAMANLAR | ZOR seviyede herhangi bir bölümü bitir (`G.difficulty === 'hard'`) |
| `uc_yildiz` | MÜKEMMEL | 10 bölümün hepsinden 3 yıldız al |
| `bylock3` | ŞİFRE CANAVARI | ByLock'u 3 yıldızla çöz |
| `ikili` | YOL ARKADAŞI | İki kişilik oyunda bir bölüm bitir |
| `hepsini_topla` | TOPLAYICI | Bir bölümde 10/10 topla |
| `hizli` | ŞİMŞEK | Bir normal bölümü 4 dakikanın altında bitir (`G.time`) |

- Misafir de kendi cihazında başarım açabilsin (her cihaz kendi kaydını tutar).
- Test modunda (`T`) başarımlar kaydedilmesin.

---

## Görev 6 — Canavar Koşusu (Boss Rush)

**Dosya:** `3d/js/main.js` ve yeni `3d/js/bossrush.js`. Canavar dosyalarına (`boss_*.js`) dokunma.

**Fikir:** Canavarı olan bütün bölümlerin (`L.boss` tanımlı olanlar: 1, 2, 3, 4, 5, 8, 9, 10) canavarlarıyla arka arkaya, süre tutularak dövüşülür. Menüde, 10. bölüm bitirildiyse görünen `👹 CANAVAR KOŞUSU` düğmesiyle başlar.

**Akış:**
1. `G.rush = { i: 0, list: [1,2,3,4,5,8,9,10], t: 0, livesLost: 0 }`.
2. Sıradaki bölümü `loadLevel(id)` + `resetLevel()` ile kur. Ardından:
   - düşmanları temizle (`clearEnemies(scene)`), barikatı açık hale getir (`W.barricade.open = true`, `aabb.active = false`, mesajsız),
   - oyuncuyu canavar meydanının girişine koy (`retry()` içindeki `ARENA.z0 - 2` mantığı ve `safeSpawn`),
   - sakin başlangıcı kapat (`G.calm = 0`), hikâyeyi atla (`storyDoneFor` kullanma, doğrudan `beginLevel` benzeri bir yol),
   - kısa bir yazı göster: `tf('CANAVAR {0} / {1}', i+1, list.length)`, sonra `spawnBoss()`.
3. Canavar yenilince (`G.onBossDefeated`) `G.rush` varsa **outro'yu ve karneyi atla**, 1.5 saniye bekle, sıradakine geç.
4. Can: koşu boyunca can sayısı bölümler arasında **sıfırlanmasın**. Bölüm başında yalnızca 1 can eklensin (en çok başlangıç canı kadar).
5. Ölünce koşu biter. Bitiş (ölüm ya da hepsini yenme) ekranında: yenilen canavar sayısı, toplam süre (`mm:ss`), kaybedilen can. En iyi süre `hirhiz3dRushBest` (yalnızca hepsini yenince), en çok canavar `hirhiz3dRushMax` anahtarında saklansın. Mevcut `won` / `dead` panellerini metinlerini değiştirerek kullanabilirsin.
6. Süre ekranın üstünde HUD'da görünsün (`#hud` içine `⏱ 02:15`).
7. **İki kişilik oyunda** bu mod şimdilik kapalı olsun (düğme `netOn()` iken gizli).

**Dikkat:** Bazı canavarların özel sonları var (`level9` → `seloJail`, `level10` → `ekremJail`, `level3` → Cengiz outro'su). Koşuda bunların hepsi atlanmalı. `G.level.outro` çağrılmasın. Her bölüm değişiminde `removeBoss`, `clearHazards`, `clearGrenades`, `clearNeckBombs` çağrıldığından emin ol (sızıntı olmasın).

**Test:** `?test=kosu` ile koşuyu başlat. Her canavarın `hp`'sini 1 yapıp sırayla öldür, 8 canavarın sonunda bitiş ekranının çıktığını ve hata olmadığını başlığa yaz.

---

## Görev 7 — 6. ve 7. bölümde iki kişilik oyun

**Dosya:** `3d/js/net.js`, `3d/js/flight.js`, `3d/js/puzzle.js`, `3d/js/main.js` (`coopNow`).

Şu an `coopNow = () => netOn() && G.level && !G.level.mode` olduğu için uçuş ve bulmaca bölümlerinde iki kişilik oyun yok: iki oyuncu aynı bölümü ayrı ayrı oynuyor. Basit ama eğlenceli bir ortak oyun ekle. **Mevcut normal bölümlerin ağ kodunu bozma.**

**7. bölüm (ByLock) — sırayla tahmin:**
- Şifreyi yalnızca ev sahibi üretir ve bölüm başında misafire gönderir (`netEvent('pz_code', …)`).
- Tahminler sırayla yapılır: ev sahibi, misafir, ev sahibi… Sırası olmayanın ekranında "ARKADAŞININ SIRASI" yazsın ve tuş girişi kapalı olsun.
- Her tahmin `netEvent('pz_guess', { g: '1234' })` ile gönderilir. İki cihaz da aynı `scoreGuess` sonucunu tahtaya yazar.
- Kazanma / kaybetme ev sahibinde hesaplanır, mevcut `won` / `alldead` olaylarıyla bildirilir.

**6. bölüm (uçuş) — iki uçak:**
- Arkadaşın uçağı, sahnede yarı saydam ikinci bir uçak olarak görünsün. Konum ve dönüş her 100 ms'de bir gönderilsin (`net.js`'teki mevcut konum gönderme yapısını örnek al) ve arada yumuşatılsın.
- Düşmanlar, füzeler ve TANKER UÇAK yalnızca ev sahibinde simüle edilsin. Misafir ev sahibinin gönderdiği listeyi çizsin (normal bölümlerdeki `lists()` / `applyLists()` mantığı gibi).
- Misafirin attığı rüşvet ev sahibine olay olarak gitsin, isabet ev sahibinde hesaplansın.
- Bu kısım zorsa önce yalnızca "arkadaşın uçağını gör + ayrı ayrı oyna, biri bitirince ikisi de biter" sürümünü yap ve bana sor.

`coopNow()`'u mod bölümlerinde de doğru çalışacak şekilde güncelle (ör. `G.level.mode.coop === true` olan modlar için de `true` dönsün).

**Test:** `test.js`'teki mevcut `net` senaryosunu (iki iframe, `&rol=host|guest&kod=…`) `&lv=7` ve `&lv=6` ile çalıştırılabilir hale getir.

---

## Görev 8 — Dünya sıralaması (Firebase)

**Önce benim yapmam gereken (Claude Code yapamaz):**
1. https://console.firebase.google.com → yeni proje (ör. `hirhiz`) → **Realtime Database** → bölge: `europe-west1` → test modunda başlat.
2. **Kurallar** sekmesine `js/leaderboard.js` dosyasının başındaki kuralları yapıştır ve aynısını `scores3d` için de ekle (aşağıya bak). Yayınla.
3. Veritabanı adresini (ör. `https://hirhiz-xxxxx-default-rtdb.europe-west1.firebasedatabase.app`) Claude Code'a ver.

Kurallar (2D + 3D birlikte):
```json
{ "rules": {
  "scores":   { ".read": true, ".indexOn": ["s"], "$pid": { ".write": true, ".validate": "newData.hasChildren(['n','s']) && newData.child('n').isString() && newData.child('n').val().length >= 1 && newData.child('n').val().length <= 16 && newData.child('s').isNumber() && newData.child('s').val() >= 0 && newData.child('s').val() < 100000000 && (!data.exists() || newData.child('s').val() >= data.child('s').val())" } },
  "scores3d": { ".read": true, ".indexOn": ["s"], "$pid": { ".write": true, ".validate": "newData.hasChildren(['n','s']) && newData.child('n').isString() && newData.child('n').val().length >= 1 && newData.child('n').val().length <= 16 && newData.child('s').isNumber() && newData.child('s').val() >= 0 && newData.child('s').val() < 1000000000 && (!data.exists() || newData.child('s').val() >= data.child('s').val())" } }
} }
```

**Claude Code'un yapacakları:**
- `js/leaderboard.js` içinde `LB_URL`'yi verdiğim adresle doldur (2D sıralama açılır).
- 3D için yeni `3d/js/leaderboard.js` modülü yaz. 2D dosyasındaki yapıyı örnek al (aynı REST çağrıları, aynı `hirhizPid` ve `hirhizName` anahtarları, böylece oyuncunun adı ve kimliği iki oyunda ortak olur) ama 3D'nin kendi yolunu kullan: `scores3d/{pid}`. Adres tek bir yerde dursun: 3D modülü de aynı sabiti kullansın, adres boşsa sıralama kapalı kalsın ("henüz açılmadı").
- **3D skoru:** Bölümlerin en iyi hazinelerinin toplamı (`hirhiz3dBest1..10`, Görev 4'teki toplam). Bir bölüm bitip toplam büyüyünce gönderilsin. Satıra en yüksek bitirilen bölüm de yazılsın (`l`).
- İsim ilk kez 1. bölüm bitince karnenin altında sorulsun (2D'deki `lbAfterLevel` gibi). Menüde `🌍 SIRALAMA` düğmesi ve ilk 50 kişiyi gösteren panel. Oyuncunun kendi satırı vurgulu olsun.
- Misafir de kendi skorunu kendi cihazından gönderebilsin.
- Test modunda hiçbir şey gönderilmesin.
- Ağ hatasında oyun asla takılmasın: bütün çağrılar `try/catch` içinde olsun ve 5 saniye zaman aşımı olsun.

---

## Bitince

- `3d/` klasöründe `node --check` ile bütün `.js` dosyalarını kontrol et.
- `node tools/strings3d.js --missing` çıktısı boş olsun.
- Sürüm numarası artırıldı mı kontrol et.
- Bana yapılanların kısa bir özetini ve elle denemem gerekenlerin listesini ver (ör. "PS kolunu bağla, 7. bölümü iki telefonla dene").
