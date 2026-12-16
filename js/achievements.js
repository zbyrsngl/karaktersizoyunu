// Başarımlar (3D oyundakilerin 2D'ye uyan karşılıkları). Her cihaz kendi kaydını tutar.
// Açılanlar: hirhizAch = { id: zamanDamgası }, biriken sayaçlar: hirhizAchN = { ad: sayı }.
// Oyun içinden: achEvent('won') bölüm bitince (levels.js completeLevel), achEvent('kill') düşman düşünce (enemies.js),
// achEvent('brick') tuğla kırılınca (bricks.js), achEvent('power') güç alınınca (powerups.js),
// achEvent('bribe') rüşvet atılınca (player.js), achEvent('rush') canavar koşusu bitince (rush.js).
// (index.html bu dosyaları sırayla yükler; tanımlar paylaşılır, yükleme anında çalışan kod main.js'tedir)

// name/desc Türkçe; ekrana çıkarken achT() ile seçili dile çevrilir
const ACH = [
    { id: 'ilk', icon: '👣', name: 'İLK ADIM', desc: '1. bölümü bitir' },
    { id: 'hepsi', icon: '👑', name: 'HIRHIZ EFSANESİ', desc: '10. bölümü bitir' },
    { id: 'cansiz', icon: '💚', name: 'KILINA DOKUNULMADI', desc: 'Bir bölümü hiç can kaybetmeden bitir' },
    { id: 'balyozcu', icon: '🔨', name: 'SADECE BALYOZ', desc: 'Normal bir bölümü hiç rüşvet atmadan bitir' },
    { id: 'karakol', icon: '👮', name: 'KARAKOL KAPANDI', desc: 'Toplam 100 düşman alt et', counter: 'kill', goal: 100 },
    { id: 'tugla', icon: '🧱', name: 'TUĞLA KIRAN', desc: 'Toplam 50 tuğla kır', counter: 'brick', goal: 50 },
    { id: 'guc', icon: '⚡', name: 'GÜÇ AVCISI', desc: 'Toplam 20 güç topla', counter: 'power', goal: 20 },
    { id: 'zor', icon: '🔥', name: 'ZOR ZAMANLAR', desc: 'ZOR seviyede bir bölümü bitir' },
    { id: 'uc_yildiz', icon: '🌟', name: 'MÜKEMMEL', desc: '10 bölümün hepsinden 3 yıldız al' },
    { id: 'bylock3', icon: '🔓', name: 'ŞİFRE CANAVARI', desc: "ByLock'u 3 yıldızla çöz" },
    { id: 'hizli', icon: '🌩️', name: 'ŞİMŞEK', desc: 'Normal bir bölümü 4 dakikanın altında bitir' },
    { id: 'kosu', icon: '👹', name: 'CANAVAR AVCISI', desc: 'Canavar koşusunda bütün canavarları yen' }
];

// [en, fr, nl, de, ru] (3D sözlüğündeki karşılıklarla aynı)
const ACH_D = {
    'BAŞARIM:': ['ACHIEVEMENT:', 'SUCCÈS :', 'PRESTATIE:', 'ERFOLG:', 'ДОСТИЖЕНИЕ:'],
    'BAŞARIMLAR': ['ACHIEVEMENTS', 'SUCCÈS', 'PRESTATIES', 'ERFOLGE', 'ДОСТИЖЕНИЯ'],
    'KAPAT': ['CLOSE', 'FERMER', 'SLUITEN', 'SCHLIESSEN', 'ЗАКРЫТЬ'],
    'İLK ADIM': ['FIRST STEP', 'PREMIER PAS', 'EERSTE STAP', 'ERSTER SCHRITT', 'ПЕРВЫЙ ШАГ'],
    '1. bölümü bitir': ['Finish level 1', 'Termine le niveau 1', 'Voltooi level 1', 'Schaffe Level 1', 'Пройди уровень 1'],
    'HIRHIZ EFSANESİ': ['HIRHIZ LEGEND', 'LÉGENDE HIRHIZ', 'HIRHIZ-LEGENDE', 'HIRHIZ-LEGENDE', 'ЛЕГЕНДА ХЫРХЫЗ'],
    '10. bölümü bitir': ['Finish level 10', 'Termine le niveau 10', 'Voltooi level 10', 'Schaffe Level 10', 'Пройди уровень 10'],
    'KILINA DOKUNULMADI': ['NOT A SCRATCH', 'PAS UNE ÉGRATIGNURE', 'GEEN SCHRAMMETJE', 'KEIN KRATZER', 'НИ ЦАРАПИНЫ'],
    'Bir bölümü hiç can kaybetmeden bitir': ['Finish a level without losing a life', 'Termine un niveau sans perdre de vie', 'Voltooi een level zonder een leven te verliezen', 'Schaffe ein Level ohne ein Leben zu verlieren', 'Пройди уровень, не потеряв ни одной жизни'],
    'SADECE BALYOZ': ['HAMMER ONLY', 'MARTEAU SEULEMENT', 'ALLEEN DE HAMER', 'NUR DER HAMMER', 'ТОЛЬКО МОЛОТ'],
    'Normal bir bölümü hiç rüşvet atmadan bitir': ['Finish a normal level without throwing a bribe', 'Termine un niveau normal sans lancer de pot-de-vin', 'Voltooi een normaal level zonder smeergeld te gooien', 'Schaffe ein normales Level, ohne Bestechung zu werfen', 'Пройди обычный уровень, не бросив ни одной взятки'],
    'KARAKOL KAPANDI': ['STATION CLOSED', 'COMMISSARIAT FERMÉ', 'BUREAU GESLOTEN', 'REVIER GESCHLOSSEN', 'УЧАСТОК ЗАКРЫТ'],
    'Toplam 100 düşman alt et': ['Take down 100 enemies in total', 'Mets 100 ennemis au tapis au total', 'Versla in totaal 100 vijanden', 'Besiege insgesamt 100 Gegner', 'Победи всего 100 врагов'],
    'TUĞLA KIRAN': ['BRICK BREAKER', 'CASSE-BRIQUES', 'STENENBREKER', 'ZIEGELBRECHER', 'КИРПИЧЕЛОМ'],
    'Toplam 50 tuğla kır': ['Break 50 bricks in total', 'Casse 50 briques au total', 'Breek in totaal 50 stenen', 'Zerschlage insgesamt 50 Ziegel', 'Разбей всего 50 кирпичей'],
    'GÜÇ AVCISI': ['POWER HUNTER', 'CHASSEUR DE BONUS', 'POWER-JAGER', 'POWER-JÄGER', 'ОХОТНИК ЗА БОНУСАМИ'],
    'Toplam 20 güç topla': ['Collect 20 power-ups in total', 'Ramasse 20 bonus au total', 'Verzamel in totaal 20 power-ups', 'Sammle insgesamt 20 Power-ups', 'Собери всего 20 бонусов'],
    'ZOR ZAMANLAR': ['HARD TIMES', 'TEMPS DIFFICILES', 'ZWARE TIJDEN', 'HARTE ZEITEN', 'ТЯЖЁЛЫЕ ВРЕМЕНА'],
    'ZOR seviyede bir bölümü bitir': ['Finish a level on HARD', 'Termine un niveau en DIFFICILE', 'Voltooi een level op MOEILIJK', 'Schaffe ein Level auf SCHWER', 'Пройди уровень на СЛОЖНО'],
    'MÜKEMMEL': ['PERFECT', 'PARFAIT', 'PERFECT', 'PERFEKT', 'ИДЕАЛЬНО'],
    '10 bölümün hepsinden 3 yıldız al': ['Get 3 stars on all 10 levels', 'Obtiens 3 étoiles dans les 10 niveaux', 'Haal 3 sterren in alle 10 levels', 'Hol 3 Sterne in allen 10 Levels', 'Получи 3 звезды на всех 10 уровнях'],
    'ŞİFRE CANAVARI': ['CODE CRACKER', 'CASSEUR DE CODE', 'CODEKRAKER', 'CODEKNACKER', 'ВЗЛОМЩИК ШИФРОВ'],
    "ByLock'u 3 yıldızla çöz": ['Crack ByLock with 3 stars', 'Craque ByLock avec 3 étoiles', 'Kraak ByLock met 3 sterren', 'Knacke ByLock mit 3 Sternen', 'Взломай ByLock на 3 звезды'],
    'ŞİMŞEK': ['LIGHTNING', 'ÉCLAIR', 'BLIKSEM', 'BLITZ', 'МОЛНИЯ'],
    'Normal bir bölümü 4 dakikanın altında bitir': ['Finish a normal level in under 4 minutes', 'Termine un niveau normal en moins de 4 minutes', 'Voltooi een normaal level in minder dan 4 minuten', 'Schaffe ein normales Level in unter 4 Minuten', 'Пройди обычный уровень меньше чем за 4 минуты'],
    'CANAVAR AVCISI': ['BOSS HUNTER', 'CHASSEUR DE BOSS', 'EINDBAASJAGER', 'BOSSJÄGER', 'ОХОТНИК НА БОССОВ'],
    'Canavar koşusunda bütün canavarları yen': ['Beat every boss in the Boss Rush', 'Bats tous les boss dans le Boss Rush', 'Versla alle eindbazen in de Boss Rush', 'Besiege alle Bosse im Boss Rush', 'Победи всех боссов в Босс-раше']
};
const ACH_LANGS = ['en', 'fr', 'nl', 'de', 'ru'];
const achT = s => { const i = ACH_LANGS.indexOf(lang); return (i >= 0 && ACH_D[s] && ACH_D[s][i]) || s; };

const achLoad = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
const achSave = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const achGot = achLoad('hirhizAch'), achCnt = achLoad('hirhizAchN');
let levelBribes = 0;   // bu bölümde atılan rüşvet (SADECE BALYOZ); goToLevel / restartLevel sıfırlar

function achUnlock(id) {
    if (achGot[id] || !ACH.some(a => a.id === id)) return;
    achGot[id] = Date.now(); achSave('hirhizAch', achGot);
    achQueue.push(id); achShowNext();
    renderAchBtn();
}

// Açılınca ekranın üstünde 2.5 sn altın kutu; aynı anda birden çok açılırsa sırayla
const achQueue = [];
let achShowing = false;
function achShowNext() {
    if (achShowing || !achQueue.length) return;
    const a = ACH.find(x => x.id === achQueue.shift());
    let el = $('ach-pop');
    if (!el) { el = document.createElement('div'); el.id = 'ach-pop'; document.body.appendChild(el); }
    el.innerHTML = `<b>🏅 ${achT('BAŞARIM:')} ${achT(a.name)}</b><span>${a.icon} ${achT(a.desc)}</span>`;
    el.classList.add('on'); achShowing = true;
    $('sfx-pickup').currentTime = 0; $('sfx-pickup').play().catch(() => {});
    setTimeout(() => { el.classList.remove('on'); setTimeout(() => { achShowing = false; achShowNext(); }, 350); }, 2500);
}

function achCount(name, goal, id) {
    achCnt[name] = (achCnt[name] || 0) + 1; achSave('hirhizAchN', achCnt);
    if (achCnt[name] >= goal) achUnlock(id);
}

function achEvent(type) {
    try {
        if (type === 'kill') achCount('kill', 100, 'karakol');
        else if (type === 'brick') achCount('brick', 50, 'tugla');
        else if (type === 'power') achCount('power', 20, 'guc');
        else if (type === 'bribe') levelBribes++;
        else if (type === 'rush') achUnlock('kosu');
        else if (type === 'won') {
            const n = currentLevel, normal = !isFlight() && !isPuzzle(), S = levelStats;
            if (n === 1) achUnlock('ilk');
            if (n === MAX_LEVEL) achUnlock('hepsi');
            if (S.lost === 0 && S.deaths === 0) achUnlock('cansiz');
            if (normal && levelBribes === 0) achUnlock('balyozcu');
            if (difficulty === 'hard') achUnlock('zor');
            if (totalStars() >= MAX_LEVEL * 3) achUnlock('uc_yildiz');
            if (n === 7 && (bestStars[7] || 0) >= 3) achUnlock('bylock3');
            if (normal && S.frames < 240 * 60) achUnlock('hizli');
        }
    } catch (e) {}
}

// --- Menü paneli ---
const achDone = () => ACH.filter(a => achGot[a.id]).length;
// Açılış ekranında kısa düğme (telefonda satır taşmasın); tam adı ipucunda
function renderAchBtn() { const b = $('ach-btn'); if (b) { b.textContent = `🏅 ${achDone()}/${ACH.length}`; b.title = achT('BAŞARIMLAR'); } }
function openAch() {
    const items = ACH.map(a => {
        const got = !!achGot[a.id], prog = a.counter && !got ? ` (${Math.min(a.goal, achCnt[a.counter] || 0)}/${a.goal})` : '';
        return `<div class="ach-item${got ? ' got' : ''}"><span class="ach-ico">${got ? a.icon : '🔒'}</span>
            <span class="ach-txt"><b>${achT(a.name)}</b><small>${achT(a.desc)}${prog}</small></span></div>`;
    }).join('');
    $('ach-panel').innerHTML = `<h2>🏅 ${achT('BAŞARIMLAR')} <small class="lvl-total">${achDone()} / ${ACH.length}</small></h2>
        <div class="ach-grid">${items}</div>
        <button id="ach-close" class="lang-btn" type="button">${achT('KAPAT')}</button>`;
    $('ach-close').onclick = closeAch;
    $('ach').style.display = 'flex';
}
function closeAch() { $('ach').style.display = 'none'; }
const achOpen = () => $('ach').style.display === 'flex';
