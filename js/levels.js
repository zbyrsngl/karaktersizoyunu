// Bölümler: ayarlar, düzen (platform, çukur), kapı, bölüm geçişleri
// (index.html bu dosyaları sırayla yükler; tanımlar paylaşılır, yükleme anında çalışan kod main.js'tedir)

// --- BÖLÜM DÜZENİ: platformlar, çukurlar, nişancı yerleri ---
// Her bölüm için aynı tohumla üretilir (ölünce bölüm aynı haliyle gelir).
// Oyuncu ~278 px zıplar ve zıplarken ~330 px ileri gider; çukurlar en fazla 190 px genişliğinde.
// Havadaki bütün platformlar tuğla raflardır (LEDGE kalınlığında), iki katta durur:
//   ALT kat (T1): altı yerden 210 px yukarıda; Recep ve polisler altından yürür, yerden zıplanarak çıkılır.
//   ÜST kat (T2): yalnızca bir alt raftan çıkılır; alt rafın tam üstüne gelmez (kafa çarpmasın).
// Raflar tuğla gibi katıdır: alttan zıplayan kafasını çarpar.
const LEDGE = 30, T1 = 240, T2 = 380;
// 2. bölüm: üstünde SINAYPIRCI duran köprüler (orta noktaları; iki desen arasındaki boşluğa, bir polisin tam üstüne gelir)
const BRIDGE_W = 420, SAYGILI_BRIDGES = [4500, 9000, 13500];
let pits = [];
function seededRandom(seed) {
    let s = seed % 2147483647; if (s <= 0) s += 2147483646;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
function buildLayout(level) {
    const r = seededRandom((LEVELS[level].seed || level) * 7919 + 13)   /* seed: 4 ve 5 yer değiştirdi, yerleşimleri aynı kalsın */;
    const L = LEVELS[level], pitChance = L.pit, sniperChance = L.sniper;
    const plats = [], pitList = [], snipers = [], bags = [], spots = [];   // spots: nişancı konabilecek yüksek yerler
    // Polisler 1500 + i*1500'de durur; desenler ve çukurlar aralarına (c) yerleşir. Başlangıç bölgesi elle tasarlandı.
    for (let k = 1; k < 19; k++) {
        const c = 2250 + k * 1500;
        let hasPit = false;
        if (r() < pitChance) {
            const w = 140 + Math.floor(r() * 50);
            pitList.push({ x: c - w / 2, w, filled: false });
            hasPit = true;
        }
        // Not: çukurun tam üstünde alçak raf olursa yerden atlanamaz (kafa rafa çarpar, çukura düşülür).
        // Bu yüzden çukur varsa uzun köprü ortası açık iki parça olur, tek raf yana kayar. r() sırası değişmez.
        const kind = Math.floor(r() * 4);
        if (kind === 0) {                                              // piramit: alt raf → üst raf → alt raf
            plats.push([c - 480, T1, 240, LEDGE], [c - 180, T2, 300, LEDGE], [c + 180, T1, 240, LEDGE]);
            spots.push([c - 30, T2, hasPit]);
            bags.push([c + 60, T2 + 70]);                              // tepeye çıkana ödül
        } else if (kind === 1) {                                       // çukurun üstünden geçen uzun köprü
            if (hasPit) plats.push([c - 360, T1, 250, LEDGE], [c + 110, T1, 250, LEDGE]);   // ortası açık: yerden de atlanır
            else plats.push([c - 360, T1, 720, LEDGE]);
            spots.push([c + 240, T1, hasPit]);
        } else if (kind === 2) {                                       // iki alt raf, ortada yüksek ada
            plats.push([c - 540, T1, 240, LEDGE], [c - 120, T2, 240, LEDGE], [c + 300, T1, 240, LEDGE]);
            spots.push([c, T2, hasPit]);
            bags.push([c + 70, T2 + 70]);
        } else if (L.extraPlats) {                                     // bol platformlu bölüm: dinlenme alanında da merdiven
            plats.push([c - 320, T1, 200, LEDGE], [c + 20, T2, 220, LEDGE]);
            spots.push([c + 130, T2, hasPit]); bags.push([c + 130, T2 + 70]);
        } else if (r() < 0.5) plats.push([hasPit ? c - 480 : c - 120, T1, 240, LEDGE]);  // dinlenme alanı, bazen tek raf (çukur varsa yanında)
        if (L.extraPlats && k < 18) plats.push([c + 660, T1, 170, LEDGE]);   // desenler arasındaki boşluğa da bir raf
    }
    // Nişancılar: her yüksek yere şansla; bölüm ilerledikçe en az 2 / 3 / 4 tane olacak şekilde tamamlanır
    const rest = [];
    spots.forEach(s => (r() < sniperChance ? snipers : rest).push(s));
    const minSnipers = L.minSnipers;
    while (snipers.length < minSnipers && rest.length) snipers.push(rest.splice(Math.floor(r() * rest.length), 1)[0]);
    // Bölümün ilk nişancısı çukursuz bir yerde olsun: yeni tehlike önce ucuz bir yerde görülür
    // (çukurlu ilk nişancı, boştaki en yakın çukursuz yere taşınır; ilk nişancı çukursuz olana dek)
    for (let guard = 0; guard < 20; guard++) {
        const first = snipers.reduce((a, s) => !a || s[0] < a[0] ? s : a, null);
        if (!first || !first[2]) break;
        const safe = rest.filter(s => !s[2]).sort((a, b) => a[0] - b[0])[0];
        if (!safe) { if (snipers.length > minSnipers) { snipers.splice(snipers.indexOf(first), 1); continue; } break; }   // yer yoksa fazlaysa kaldır
        snipers[snipers.indexOf(first)] = safe; rest.splice(rest.indexOf(safe), 1);   // çukurlu yer boş kalır
    }
    return { plats, pits: pitList, snipers, bags };
}
// Zemin, çukurlar dışında kalan parçalardan oluşur
function groundSegments(pitList) {
    const segs = []; let x = 0;
    [...pitList].sort((a, b) => a.x - b.x).forEach(p => { segs.push({ x, y: height - 60, w: p.x - x, h: 500 }); x = p.x + p.w; });
    segs.push({ x, y: height - 60, w: WORLD_WIDTH - x, h: 500 });
    return segs;
}
// Kapı açılınca kapının ve canavar alanının çukurları kapanır
function fillPitsNear(x0, x1) {
    pits.forEach(p => {
        if (!p.filled && p.x + p.w > x0 && p.x < x1) {
            p.filled = true;
            platforms.push({ x: p.x, y: height - 60, w: p.w, h: 500 });
        }
    });
}
function drawPits(ctx) {
    const gy = height - 60;
    pits.forEach(p => {
        if (p.filled || p.x + p.w < camX - 50 || p.x > camX + width + 50) return;
        const g = ctx.createLinearGradient(0, gy, 0, height);
        g.addColorStop(0, "rgba(0,0,0,0.55)"); g.addColorStop(1, "rgba(0,0,0,0.95)");
        ctx.fillStyle = g; ctx.fillRect(p.x, gy, p.w, height - gy);
        ctx.fillStyle = "#9ca3af";                                       // dipte sivri kazıklar
        for (let x = p.x + 4; x < p.x + p.w - 10; x += 16) {
            ctx.beginPath(); ctx.moveTo(x, height); ctx.lineTo(x + 7, height - 22); ctx.lineTo(x + 14, height); ctx.closePath(); ctx.fill();
        }
    });
}

// --- BÖLÜM SONU KAPISI ---
// 11 düşman ölünce oyuncunun önünde büyük bir kapı belirir ve açılır; içinden geçen bölüm sonu canavarıyla karşılaşır.
let gate = null, screenFlash = 0;
function spawnGate() {
    const x = Math.min(player.x + 700, WORLD_WIDTH - 1200);
    gate = { x, w: 190, h: 290, open: 0, passed: false };
    fillPitsNear(x - 400, x + 2600);                 // kapı ve canavar alanı düz zemin olsun
    // Canavardan önce nefes: kapıya giden yoldaki ekran dışı düşmanlar çekilir (görünenler kalır, birden kaybolmaz)
    enemies = enemies.filter(en => en.dead || en.x < player.x || en.x > x + 2600 || en.x - player.x < width / 2 + 150);
    bossCheckpoint = { score, stage: 'gate' };      // ölünce kapıdan devam
    createParticle(player.x + player.w / 2, player.y - 30, t("doorOpen"), "#fde047", 2.5);
    playSfx('hit', { rate: 0.35, vol: 0.8 });       // ağır kapı gümbürtüsü
}
function updateGate() {
    if (screenFlash > 0) screenFlash = Math.max(0, screenFlash - 0.03);
    if (!gate) return;
    if (gate.open < 1) gate.open = Math.min(1, gate.open + 1 / 70);
    // Kapıdan geçince: beyaz parlama, canavar karşıda belirir
    if (!gate.passed && gate.open >= 1 && player.x + player.w / 2 > gate.x + gate.w / 2) {
        gate.passed = true;
        screenFlash = 1;
        spawnBoss(gate.x + gate.w + 520);
    }
}

// Kapı kemeri (yarım daire tepeli)
function archPath(ctx, l, r, bottom, top) {
    const rad = (r - l) / 2;
    ctx.beginPath();
    ctx.moveTo(l, bottom); ctx.lineTo(l, top + rad);
    ctx.arc((l + r) / 2, top + rad, rad, Math.PI, 0);
    ctx.lineTo(r, bottom); ctx.closePath();
}
function drawGate(ctx, g) {
    const gy = height - 60, x = g.x, w = g.w, h = g.h, il = x + 22, ir = x + w - 22, itop = gy - h + 26;
    // İçerisi: kapı açıldıkça parlayan ışık
    const glow = ctx.createRadialGradient(x + w / 2, gy - h / 2, 10, x + w / 2, gy - h / 2, h * 0.9);
    glow.addColorStop(0, `rgba(254,243,199,${0.5 * g.open})`); glow.addColorStop(1, "rgba(254,243,199,0)");
    ctx.fillStyle = glow; ctx.fillRect(x - h * 0.6, gy - h * 1.4, w + h * 1.2, h * 1.5);
    const inner = ctx.createLinearGradient(0, itop, 0, gy);
    inner.addColorStop(0, "#fffbeb"); inner.addColorStop(1, "#fbbf24");
    archPath(ctx, il, ir, gy, itop); ctx.fillStyle = inner; ctx.fill();
    // Kanatlar: menteşeden içe doğru açılır (genişlikleri daralır)
    ctx.save();
    archPath(ctx, il, ir, gy, itop); ctx.clip();
    const half = (ir - il) / 2, pw = half * (1 - g.open * 0.88);
    [[il, 1], [ir, -1]].forEach(([hx, s]) => {
        const l = s > 0 ? hx : hx - pw;
        const wood = ctx.createLinearGradient(l, 0, l + pw, 0);
        wood.addColorStop(0, "#7c2d12"); wood.addColorStop(1, "#451a03");
        ctx.fillStyle = wood; ctx.fillRect(l, itop, pw, gy - itop);
        ctx.fillStyle = "#fbbf24";                                     // altın çiviler
        for (let r = 0; r < 7; r++) for (let c = 0; c < 3; c++) {
            const cx = l + pw * (0.2 + c * 0.3), cy = itop + 40 + r * 34;
            if (pw > 12) { ctx.beginPath(); ctx.arc(cx, cy, 2.6 * (pw / half), 0, Math.PI * 2); ctx.fill(); }
        }
        if (pw > 20) {                                                 // halka tokmak
            ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(s > 0 ? l + pw - 12 : l + 12, gy - h * 0.45, 8, 0, Math.PI * 2); ctx.stroke();
        }
    });
    ctx.restore();
    // Taş çerçeve, kilit taşı, bayrak
    ctx.fillStyle = "#efe4cc"; ctx.strokeStyle = "#a8956d"; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, gy); ctx.lineTo(x, gy - h + w / 2); ctx.arc(x + w / 2, gy - h + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w, gy);
    ctx.lineTo(ir, gy); ctx.lineTo(ir, itop + (ir - il) / 2); ctx.arc(x + w / 2, itop + (ir - il) / 2, (ir - il) / 2, 0, Math.PI, true); ctx.lineTo(il, gy);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#d97706";
    ctx.beginPath(); ctx.moveTo(x + w / 2 - 14, gy - h - 2); ctx.lineTo(x + w / 2 + 14, gy - h - 2); ctx.lineTo(x + w / 2 + 9, gy - h + 26); ctx.lineTo(x + w / 2 - 9, gy - h + 26); ctx.closePath(); ctx.fill();
    drawTurkishFlag(ctx, x + w / 2, gy - h - 2, 0.9, performance.now() / 1000);
}
// Kapı ekran dışındaysa sağ kenarda yönünü gösteren ok
function drawGateHint(ctx) {
    if (!gate || gate.passed) return;
    const sx = gate.x + gate.w / 2 - camX;
    if (sx < width - 30) return;
    const y = height * 0.45, bob = Math.sin(performance.now() / 150) * 6;
    ctx.fillStyle = "#fde047"; ctx.strokeStyle = "#000"; ctx.lineWidth = 4;
    ctx.font = "bold 22px Arial"; ctx.textAlign = "right"; ctx.textBaseline = "middle";
    ctx.strokeText(t("gateHint"), width - 60 + bob, y); ctx.fillText(t("gateHint"), width - 60 + bob, y);
    ctx.beginPath(); ctx.moveTo(width - 50 + bob, y - 16); ctx.lineTo(width - 20 + bob, y); ctx.lineTo(width - 50 + bob, y + 16); ctx.closePath();
    ctx.fill(); ctx.stroke();
}

// Bölüm ortası kontrol noktası: hedefin yarısı tamamlanınca son sağlam zemine bayrak dikilir
function setMidCheckpoint() {
    if(isFlight() || midCheckpoint) return;
    const sp = player.safePlat;
    const x = sp && platforms.includes(sp) ? sp.x + player.safeOff : player.x;
    midCheckpoint = { x, score, kills: killedEnemies, khk: khkCount, flagY: sp ? sp.y : height - 60 };
    createParticle(player.x + player.w / 2, player.y - 40, t("checkpoint"), "#4ade80", 2.0);
    playSfx('hit', { rate: 1.8, vol: 0.5 });
}
// Kontrol noktası bayrağı (dünya koordinatında)
function drawCheckpointFlag(ctx) {
    const cp = midCheckpoint;
    if(!cp) return;
    const x = cp.x + player.w / 2, y = cp.flagY, wave = Math.sin(performance.now() / 200) * 4;
    ctx.fillStyle = "#e5e7eb"; ctx.fillRect(x - 3, y - 150, 6, 150);
    ctx.fillStyle = "#16a34a"; ctx.strokeStyle = "#052e16"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 3, y - 150); ctx.lineTo(x + 70, y - 132 + wave); ctx.lineTo(x + 3, y - 108); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = "bold 22px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("✔", x + 26, y - 130 + wave / 2); ctx.textBaseline = "alphabetic";
}

function restartLevel() {
    if (rush) { rushEnd(false); return; }   // canavar koşusunda ölünce koşu biter (js/rush.js)
    // Kapıya ya da canavara ulaşıldıysa polisleri tekrar öldürmek gerekmez: oradan devam
    const cp = bossCheckpoint, mid = midCheckpoint, start = levelStartScore;
    score = cp ? cp.score : mid ? mid.score : start;
    $('score').innerText = score;
    createLevel();
    levelStartScore = start;
    if(!cp && mid) {
        // Bölüm ortasından devam: geride kalan düşmanlar silinir, sayaç korunur
        midCheckpoint = mid;
        killedEnemies = mid.kills; khkCount = mid.khk;
        $('kills').innerText = killedEnemies;
        enemies = enemies.filter(en => en.homeX > mid.x + 500);
        player.x = mid.x; player.y = 0;
    }
    if(cp) {
        killedEnemies = targetKills;
        $('kills').innerText = killedEnemies;
        if(isFlight()) flightSpawnBoss();
        else if(cp.stage === 'gate') spawnGate(); else spawnBoss(player.x + 420);
        if(cp.rerun && boss && BOSS_TYPES[boss.kind + '2']) { boss.T = BOSS_TYPES[boss.kind + '2']; boss.hp = bossMaxHp(boss); bossCheckpoint.rerun = true; }   // seçim tekrarından devam
    }
}

function completeLevel() {
    if(levelCompleted) return;
    saveBest(); updateBestUi();
    levelCompleted = true;
    const newlyOpen = currentLevel < MAX_LEVEL && unlockedLevel < currentLevel + 1;   // karnede "AÇILDI" yazısı için
    unlockLevel(currentLevel + 1);   // bölüm seçme ekranında sonraki bölüm açılır
    $('lang-picker').hidden = true;
    $('diff-picker').hidden = true; $('overlay-desc').hidden = true; // Dil ve zorluk sadece başlangıç ekranında seçilir; bölüm sonunda BÖLÜM SEÇ açık kalır
    paused = true;

    if (currentLevel < MAX_LEVEL) {
        const n = currentLevel;
        $('overlay-title').innerText = t(`l${n}Title`) || t("lvlDone").replace("{n}", n);
        $('overlay-note').innerText = t(`l${n}Note`);
        $('start-button').innerText = t(`l${n}Btn`) || t("lvlNext").replace("{n}", n + 1);
        $('start-button').onclick = () => goToLevel(n + 1);
    } else {
        if (!storyDone.end) { stopGrannyChant(); playStory('end', () => { levelCompleted = false; completeLevel(); }); return; }
        $('overlay-title').innerText = t("winTitle");
        $('overlay-note').innerText = t("winNote");
        $('start-button').innerText = t("winBtn");
        $('start-button').onclick = () => location.reload();
    }
    showReport(currentLevel);   // 1-3 yıldızlı bölüm karnesi
    if (newlyOpen) $('report').insertAdjacentHTML('beforeend', `<div class="rp-unlock">${lsT('unlocked').replace('{n}', currentLevel + 1)}</div>`);
    updateBestUi();             // toplam yıldız satırı
    achEvent('won');            // başarımlar (js/achievements.js)
    renderRushBtn();            // 10. bölüm bitince canavar koşusu açılır
    lbAfterLevel();             // dünya sıralaması: isim sorulur ya da skor gönderilir (js/leaderboard.js)
    $('overlay-screen').style.display = 'flex';
}

// --- BÖLÜMLER ---
// platforms: [x, rafın üstünün yerden yüksekliği (T1/T2), genişlik, kalınlık] (başlangıç bölgesi; gerisi buildLayout ile üretilir)
// fire: polislerin ateş aralığı (kare); riot(i): i. düşman çevik kuvvet mi
// kinds(i): i. düşmanın türü ('police' tabancalı, 'riot' çevik kuvvet, 'tank' mini tank, 'gas' gaz bombacı)
// bg: arka plan; pit/sniper: çukur ve nişancı olasılığı; minSnipers: en az nişancı sayısı
// Bölüme özel: item 'tape' (kaset), exile 'surgun'/'ihrac' (ölen bavulla gider), battery (şarj),
// mode 'flight' (uçuş), stamp (KHK damgası), civilians (zararsız siviller),
// skins(i, kind): düşmanın görünüşü, item 'fidan' / 'shoebox', cry: ölünce çıkan yazı, populate: bölüme özel eşya/kişiler
const LEVELS = {
    // 1. bölüm: Gezi Parkı; rüşvet işlemez (noBribe), polis yok, Gezi kahramanları (skins), Duran Adam, çınar fidanları; canavar TOMA (js/gezi.js)
    1: { target: 11, music: 'chiptune_level1.mp3', boss: 'toma', speed: 1.5, fire: 170, kinds: i => i % 4 === 3 ? 'riot' : 'police',
         skins: (i, kind) => kind === 'riot' ? 'tencere' : GEZI_HEROES[(i - Math.floor((i + 1) / 4)) % 4], item: 'fidan', cry: 'gezCry', populate: () => populateGezi(), noBribe: true,
         bg: 'gezi', pit: 0.35, sniper: 0, minSnipers: 0,
         platforms: [[600, T1, 240, LEDGE], [900, T2, 240, LEDGE], [1200, T1, 180, LEDGE], [1900, T1, 300, LEDGE], [2260, T2, 180, LEDGE]] },
    // 2. bölüm: 4'lü çeteyi kurtar (17-25 Aralık); ayakkabı kutuları, köprülerde SINAYPIRCI, canavar SAYGILI (js/saygili.js)
    2: { target: 11, music: 'bozkir_dortnal.mp3', boss: 'saygili', speed: 2.5, fire: 150, kinds: i => i % 3 === 2 ? 'riot' : i % 4 === 1 ? 'gas' : 'police',
         bg: 'emniyet', item: 'shoebox', pit: 0.5, sniper: 0, minSnipers: 0, populate: () => populateSaygili(),
         platforms: [[420, T1, 180, LEDGE], [660, T2, 300, LEDGE], [1020, T1, 240, LEDGE], [1620, T1, 240, LEDGE], [1920, T2, 240, LEDGE],
                     ...SAYGILI_BRIDGES.map(x => [x - BRIDGE_W / 2, T1, BRIDGE_W, LEDGE, 'bridge'])] },
    // 3. bölüm: Paraları Sıfırla; kasetler, canavar DEV ÇELİK KASA (js/boss_kasa.js), sonunda Cengiz gelir (boss_outro.js)
    3: { target: 11, music: 'chiptune_level1.mp3', boss: 'kasa', speed: 2.8, fire: 145, kinds: i => i % 3 === 1 ? 'riot' : i % 4 === 3 ? 'gas' : 'police',
         bg: 'villa', pit: 0.5, sniper: 0.45, minSnipers: 3, item: 'tape',
         platforms: [[500, T1, 240, LEDGE], [800, T2, 180, LEDGE], [1040, T1, 180, LEDGE], [1800, T1, 300, LEDGE]] },
    // 4. bölüm: Şarj Bitmesin (Marmaris); canavar DARBE TANKI (js/boss_darbetank.js)
    4: { seed: 5, target: 11, music: 'bozkir_dortnal.mp3', boss: 'darbetank', speed: 2.2, fire: 140, kinds: i => i % 2 === 0 ? 'tank' : 'police',
         bg: 'coast', pit: 0.5, sniper: 0.4, minSnipers: 2, battery: true,
         platforms: [[600, T1, 240, LEDGE], [1100, T1, 240, LEDGE], [1400, T2, 240, LEDGE]] },
    // 5. bölüm: 15 Temmuz; düşmanlar darbeci askerler (army), bazıları askeri öğrenci (cadet); yenilenler tutuklanır; canavar FETÖ (js/temmuz.js)
    5: { seed: 4, target: 11, music: 'chiptune_level3.mp3', boss: 'feto', speed: 3.2, fire: 125, kinds: i => i % 2 === 1 ? 'riot' : i % 4 === 2 ? 'gas' : 'police',
         army: true, cadet: i => i % 4 === 0, bg: 'temmuz', pit: 0.65, sniper: 0.6, minSnipers: 4, exile: 'tutuklama',
         platforms: [[500, T1, 180, LEDGE], [740, T2, 240, LEDGE], [1040, T1, 240, LEDGE], [1700, T1, 180, LEDGE], [1940, T2, 300, LEDGE]] },
    6: { target: 12, music: 'intro_title.mp3', boss: 'tanker', mode: 'flight', bg: 'sky', speed: 0, fire: 0, kinds: () => 'police',
         pit: 0, sniper: 0, minSnipers: 0, platforms: [] },
    // 7. bölüm tamamen bulmaca: BYLOCK'un şifresi kırılınca geçilir (js/puzzle.js)
    7: { target: 0, music: 'chiptune_level3.mp3', mode: 'puzzle', bg: 'ankara', speed: 0, fire: 0, kinds: () => 'police',
         pit: 0, sniper: 0, minSnipers: 0, platforms: [] },
    // 8. bölüm: Pensilvanya; bol platform (extraPlats), iki kat tuğla (bricks), canavar FETÖ: SON oyuncuyu kovalar, raflara zıplar; yenilince mezara girer (js/feto_son.js)
    8: { target: 11, music: 'chiptune_level1.mp3', boss: 'feto2', speed: 3.4, fire: 115, kinds: i => i % 2 === 1 ? 'riot' : i % 4 === 2 ? 'gas' : 'police',
         extraPlats: true, bricks: 3, bg: 'snow', pit: 0.65, sniper: 0.65, minSnipers: 4,
         // 5. bölümden farklı başlangıç: iniş-çıkışlı merdiven
         platforms: [[450, T1, 220, LEDGE], [740, T2, 220, LEDGE], [1040, T1, 160, LEDGE], [1290, T2, 200, LEDGE], [1600, T1, 260, LEDGE], [1950, T2, 240, LEDGE]] },
    // 9. bölüm: Edirne F tipi cezaevi; canavar SELO (js/selo.js)
    9: { target: 11, music: 'bozkir_dortnal.mp3', boss: 'selo', speed: 3.3, fire: 120, kinds: i => i % 3 === 1 ? 'riot' : i % 4 === 2 ? 'gas' : 'police',
         bg: 'prison', pit: 0.6, sniper: 0.6, minSnipers: 4,
         platforms: [[500, T1, 240, LEDGE], [800, T2, 240, LEDGE], [1100, T1, 180, LEDGE], [1750, T1, 300, LEDGE], [2050, T2, 180, LEDGE]] },
    // 10. bölüm: Saraçhane; canavar EKREM, yenilince "seçim tekrarı" ile güçlenip döner (js/ekrem.js)
    10: { target: 11, music: 'chiptune_level3.mp3', boss: 'ekrem', speed: 3.4, fire: 115, kinds: i => i % 3 === 2 ? 'riot' : i % 4 === 1 ? 'gas' : 'police',
          bg: 'saracane', pit: 0.6, sniper: 0.6, minSnipers: 4,
          platforms: [[450, T1, 240, LEDGE], [760, T2, 240, LEDGE], [1060, T1, 240, LEDGE], [1700, T1, 180, LEDGE], [1950, T2, 300, LEDGE]] }
};
const MAX_LEVEL = 10;

function goToLevel(n) {
    stopGrannyChant();   // teyzeler sonraki bölüme geçince susar
    if (!storyDone[n]) { $('overlay-screen').style.display = 'none'; playStory(n, () => goToLevel(n)); return; }
    unlockLevel(n);
    hideReport(); resetLevelStats(); levelBribes = 0;   // karne ve başarım sayacı yeni bölümde sıfırdan
    currentLevel = n; targetKills = LEVELS[n].target;
    $('current-level').innerText = n; $('target-kills').innerText = targetKills;
    $('overlay-screen').style.display = 'none'; paused = false;
    const bgMusic = $('bg-music');
    bgMusic.src = LEVELS[n].music; bgMusic.play().catch(()=>{});
    createLevel();
}

function createLevel() {
    items = []; enemies = []; projectiles = []; playerProjectiles = []; particles = [];
    killedEnemies = 0; levelCompleted = false; levelEnding = false;
    boss = null; bossCheckpoint = null; midCheckpoint = null; gate = null; grannies = []; screenFlash = 0;
    hitStop = 0; camShake = 0; outro = null; seloCell = null;
    power = { speed: 0, double: 0, hammer: 0, star: 0 }; usedDouble = false;
    levelStartScore = score;
    player.x = 100; player.y = 0; player.vx = 0; player.vy = 0; camX = 0;
    player.isDying = false; player.deathAngle = 0; player.opacity = 1; player.mouthOpen = 0; player.dir = 1;
    player.swing = 0; player.swingHit = false;
    player.coyote = 0; player.jumpBuffer = 0; player.jumping = false; player.safePlat = null;
    player.maxHp = diff().hp; player.hp = player.maxHp; player.invuln = 0; player.knock = 0; player.slow = 0; updateHearts();
    player.w = 100; player.h = 180; player.shield = false;
    $('game-container').classList.remove('shake');
    $('kills').innerText = "0";
    initChapter(); clearBricks(); closePuzzle(); clearFx();
    if (isFlight()) { createFlight(); return; }
    if (isPuzzle()) { platforms = []; pits = []; createPuzzle(); return; }

    const layout = buildLayout(currentLevel);
    pits = layout.pits;
    platforms = [...groundSegments(pits),
                 ...[...LEVELS[currentLevel].platforms, ...layout.plats].map(([x, up, w, h, kind]) => ({ x, y: height - up, w, h, kind }))];   // kind 'bridge': köprü olarak çizilir

    buildBricks(currentLevel);   // havada kırılabilir tuğlalar: içinden güç ya da kul hakkı çıkar
    buildSecrets(currentLevel);  // görünmez hazine blokları
    layout.bags.forEach(([x, up]) => items.push({ x, y: height - up, collected: false }));   // üst raflarda torba

    for(let i=0; i<20; i++) {
        const homeX = 1500 + i * 1500;
        // 17/25 polisleri: tabancalı polis ya da kalkanlı çevik kuvvet; bölüm ilerledikçe çevik kuvvet artar
        const kind = LEVELS[currentLevel].kinds(i), riot = kind === 'riot', tank = kind === 'tank';
        const skins = LEVELS[currentLevel].skins;
        const w = tank ? 170 : 120, h = tank ? 96 : 200;
        // Bölüm içi tempo: ilk iki düşman yavaş ve seyrek ateş eder (ısınma), 9.'dan sonrakiler daha hızlı (bölümün sonu zorlaşır)
        const ramp = i < 2 ? 0.75 : i >= 8 ? 1.12 : 1, fireRamp = i < 2 ? 1.3 : i >= 8 ? 0.9 : 1;
        enemies.push({
            kind, turnT: 0, skin: skins ? skins(i, kind) : null, cadet: !!(LEVELS[currentLevel].cadet && LEVELS[currentLevel].cadet(i)),
            x: homeX, y: height - 60 - h, w, h,   // alt kenar zeminde
            timer: Math.floor(Math.random() * 60), interval: LEVELS[currentLevel].fire * (tank ? 1.3 : 1) * diff().fire * fireRamp, dead: false,
            aim: 0, flash: 0,
            homeX: homeX,                          // Devriye merkezi
            dir: Math.random() < 0.5 ? -1 : 1,     // Yürüme yönü
            speed: LEVELS[currentLevel].speed * (riot ? 0.7 : tank ? 0.8 : 1) * diff().speed * ramp,   // bölüm ilerledikçe hızlanır; çevik kuvvet yavaş
            walkCycle: Math.random() * Math.PI * 2,
            hp: riot ? 2 : 1, maxHp: riot ? 2 : 1, hurt: 0   // çevik kuvvet 2 vuruşta düşer
        });
    }
    // Keskin nişancılar yüksek platformların üstünde
    layout.snipers.forEach(([x, up]) => enemies.push({
        kind: 'sniper', x: x - 45, y: height - up - 120, w: 90, h: 120, dead: false, homeX: x,
        dir: -1, laser: 0, cool: 60 + Math.floor(Math.random() * 60), flash: 0, aimAng: 0, mx: x, my: height - up - 60,
        walkCycle: 0, lastSpeed: 0, hp: 2, maxHp: 2, hurt: 0   // nişancı 2 vuruşta düşer
    }));
    populateChapter();
}
