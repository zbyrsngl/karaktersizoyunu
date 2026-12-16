// Canavar Koşusu (3D'deki gibi): canavarı olan bölümlerin canavarlarıyla arka arkaya, süre tutularak dövüşülür.
// Açılış ekranındaki 👹 düğmesiyle başlar; düğme 10. bölüm bitirilince görünür.
// Hikâye, polisler, kapı ve canavar sonu sahneleri atlanır. Canlar bölümler arasında sıfırlanmaz, her canavarda 1 can eklenir.
// Ölünce koşu biter. En iyi süre hirhizRushBest (yalnızca hepsi yenilince, kare), en çok canavar hirhizRushMax'ta saklanır.
// (index.html bu dosyaları sırayla yükler; tanımlar paylaşılır, yükleme anında çalışan kod main.js'tedir)

const RUSH_LIST = [1, 2, 3, 4, 5, 8, 9, 10];   // uçuş (6) ve bulmaca (7) bölümlerinde canavar dövüşü yok
let rush = null;   // { i, frames, lost, hp, beaten }
let rushHudHtml = null;

const RUSH_TEXT = {
    tr: { btn: "👹 CANAVAR KOŞUSU", n: "CANAVAR {0} / {1}", done: "BÜTÜN CANAVARLAR YENİLDİ!", over: "KOŞU BİTTİ", note: "Yenilen canavar: {0} / {1} · Süre: {2} · Kaybedilen can: {3}",
          best: "En iyi süre: {0}", max: "En çok canavar: {0}", again: "👹 TEKRAR KOŞ", rec: "YENİ REKOR!" },
    en: { btn: "👹 BOSS RUSH", n: "BOSS {0} / {1}", done: "ALL BOSSES DEFEATED!", over: "RUN OVER", note: "Bosses beaten: {0} / {1} · Time: {2} · Hearts lost: {3}",
          best: "Best time: {0}", max: "Most bosses: {0}", again: "👹 RUN AGAIN", rec: "NEW RECORD!" },
    fr: { btn: "👹 BOSS RUSH", n: "BOSS {0} / {1}", done: "TOUS LES BOSS VAINCUS !", over: "COURSE TERMINÉE", note: "Boss vaincus : {0} / {1} · Temps : {2} · Cœurs perdus : {3}",
          best: "Meilleur temps : {0}", max: "Le plus de boss : {0}", again: "👹 RECOMMENCER", rec: "NOUVEAU RECORD !" },
    nl: { btn: "👹 BOSS RUSH", n: "EINDBAAS {0} / {1}", done: "ALLE EINDBAZEN VERSLAGEN!", over: "RUN VOORBIJ", note: "Eindbazen verslagen: {0} / {1} · Tijd: {2} · Harten kwijt: {3}",
          best: "Beste tijd: {0}", max: "Meeste eindbazen: {0}", again: "👹 OPNIEUW", rec: "NIEUW RECORD!" },
    de: { btn: "👹 BOSS RUSH", n: "BOSS {0} / {1}", done: "ALLE BOSSE BESIEGT!", over: "LAUF VORBEI", note: "Besiegte Bosse: {0} / {1} · Zeit: {2} · Verlorene Herzen: {3}",
          best: "Bestzeit: {0}", max: "Meiste Bosse: {0}", again: "👹 NOCHMAL", rec: "NEUER REKORD!" },
    ru: { btn: "👹 БОСС-РАШ", n: "БОСС {0} / {1}", done: "ВСЕ БОССЫ ПОВЕРЖЕНЫ!", over: "ЗАБЕГ ОКОНЧЕН", note: "Побеждено боссов: {0} / {1} · Время: {2} · Потеряно сердец: {3}",
          best: "Лучшее время: {0}", max: "Больше всего боссов: {0}", again: "👹 ЕЩЁ РАЗ", rec: "НОВЫЙ РЕКОРД!" }
};
const ruT = (k, ...a) => ((RUSH_TEXT[lang] || RUSH_TEXT.en)[k]).replace(/\{(\d)\}/g, (m, i) => a[i]);
const rushGet = k => { try { return parseInt(localStorage.getItem(k) || '0', 10) || 0; } catch (e) { return 0; } };
const rushSet = (k, v) => { try { localStorage.setItem(k, String(v)); } catch (e) {} };

// Düğme yalnızca 10. bölüm bitirilince görünür
function renderRushBtn() {
    const b = $('rush-btn');
    if (!b) return;
    b.hidden = !((bestStars[MAX_LEVEL] || 0) > 0 || /[?&]bolum=hepsi/.test(location.search));
    b.textContent = ruT('btn');
}

function startRush() {
    rush = { i: 0, frames: 0, lost: 0, hp: 0, beaten: 0 };
    hideReport();
    $('lang-picker').hidden = true; $('diff-picker').hidden = true; $('overlay-desc').hidden = true;
    if (rushHudHtml === null) rushHudHtml = $('level-display').innerHTML;
    if (!gameStarted) {
        // Oyun hiç başlamadıysa startGame'in kurduklarını yap (döngü, müzik, ekran)
        initAudio(); goFullscreenLandscape(); removeIntro();
        gameStarted = true;
        document.body.classList.add('playing');
        $('pause-btn').style.display = 'block'; $('help-btn').style.display = 'block';
        resizeCanvas();
        requestAnimationFrame(loop);
    }
    rushLoad();
}

// Sıradaki canavarın bölümünü kur: polisler silinir, çukurlar dolar, canavar hemen karşıda belirir
function rushLoad() {
    const n = RUSH_LIST[rush.i];
    stopGrannyChant();
    $('overlay-screen').style.display = 'none'; paused = false;
    resetLevelStats();
    currentLevel = n; targetKills = LEVELS[n].target;
    const bg = $('bg-music'); bg.src = LEVELS[n].music; bg.volume = 0.1; bg.play().catch(() => {});
    createLevel();
    enemies = []; killedEnemies = targetKills; $('kills').innerText = killedEnemies; $('target-kills').innerText = targetKills;
    player.x = 600;
    fillPitsNear(0, 4000);
    if (rush.i > 0) { player.hp = Math.min(player.maxHp, rush.hp + 1); updateHearts(); }   // canlar taşınır, her canavarda +1
    spawnBoss(player.x + 1000);
    createParticle(player.x + player.w / 2, player.y - 90, ruT('n', rush.i + 1, RUSH_LIST.length), "#fde047", 2.2);
    rushHud();
}

// Oyun döngüsünden her karede (game.js update): süre
function rushTick() {
    if (!rush || levelEnding || player.isDying) return;
    rush.frames++;
    if (rush.frames % 30 === 0) rushHud();
}
function rushHud() {
    if (rush) $('level-display').textContent = `👹 ${rush.i + 1}/${RUSH_LIST.length} · ⏱ ${fmtTime(rush.frames)}`;
}

// Canavar yenilince (bosses.js damageBoss): canavar sonu sahneleri atlanır, 1,5 sn sonra sıradaki
function rushBossDown() {
    rush.beaten++;
    rush.hp = player.hp; rush.lost += levelStats.lost;
    const at = rush.i;
    setTimeout(() => {
        if (!rush || rush.i !== at) return;
        if (++rush.i >= RUSH_LIST.length) rushEnd(true); else rushLoad();
    }, 1500);
}

// Koşu bitti (ölüm ya da hepsini yenme): bölüm sonu ekranı koşu sonuçlarıyla gösterilir
function rushEnd(won) {
    if (!rush) return;
    const R = rush;
    if (!won) R.lost += levelStats.lost;
    rush = null;
    paused = true; levelCompleted = true;
    boss = null; projectiles = [];
    if (rushHudHtml !== null) { $('level-display').innerHTML = rushHudHtml; $('current-level').innerText = currentLevel; }
    let rec = false;
    if (R.beaten > rushGet('hirhizRushMax')) rushSet('hirhizRushMax', R.beaten);
    if (won) {
        const best = rushGet('hirhizRushBest');
        if (!best || R.frames < best) { rushSet('hirhizRushBest', R.frames); rec = !!best; }
        achEvent('rush');
    }
    const best = rushGet('hirhizRushBest');
    $('overlay-title').innerText = won ? ruT('done') : ruT('over');
    $('overlay-note').innerText = ruT('note', R.beaten, RUSH_LIST.length, fmtTime(R.frames), R.lost);
    $('report').innerHTML = `<div class="rp-title">${ruT('btn')}</div><div class="rp-stats">` +
        (best ? `⏱ ${ruT('best', fmtTime(best))}` : '') + (best ? ' · ' : '') + `👹 ${ruT('max', rushGet('hirhizRushMax'))}` +
        (rec ? `<div class="rp-unlock">🏆 ${ruT('rec')}</div>` : '') + `</div>`;
    $('report').hidden = false;
    $('start-button').innerText = ruT('again');
    $('start-button').onclick = startRush;
    $('overlay-screen').style.display = 'flex';
    $('bg-music').pause();
    playSfx('hit', { rate: won ? 1.6 : 0.7, vol: 0.6 });
}
