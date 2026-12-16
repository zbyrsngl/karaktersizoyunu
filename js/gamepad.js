// Oyun kolu (Gamepad API): PlayStation ve Xbox kolları standart düzende (3D oyundaki eşlemeyle aynı)
// (index.html bu dosyaları sırayla yükler; tanımlar paylaşılır, yükleme anında çalışan kod main.js'tedir)
//
//  ✕ / A (0)  zıpla (basılı tut: yüksek zıpla)    ○ / B (1)  balyoz
//  □ / X (2)  rüşvet ver                          △ / Y (3)  kalkan (basılı tut)
//  L2 (6)     kalkan (△ gibi)                     R2 (7)     rüşvet ver (□ gibi)
//  Start (9)  duraklat / devam                    Select (8) duraklatılmışken bölümü baştan başlat
//  Sol çubuk / yön tuşları: yürü (uçuşta yukarı / aşağı da)
// Menülerde: ✕ ana düğmeye basar, ○ açık paneli kapatır. Hikâyede ✕ ilerletir, Start atlar.
// 7. bölüm bulmacasında: çubuk / yön tuşları rakam seçer, ✕ basar, ○ siler.
// Kol kullanılınca body'ye "pad" sınıfı eklenir (dokunmatik düğmeler gizlenir); klavye ya da dokunuş kaldırır.

const PAD_DEAD = 0.18;          // çubuk ölü bölgesi (3D ile aynı)
let padOn = false;              // şu an kol mu kullanılıyor
let padPrev = [];               // önceki karedeki düğmeler (yalnızca basılmaya başladığı karede tetiklemek için)
let padMovedX = false;          // joyDir'i kol mu ayarladı (dokunmatik joystick'i ezmemek için)
let padRAF = 0, padNavT = 0;    // döngü; bulmacada seçim imleci tekrar gecikmesi (kare)
let pzSel = 0;                  // bulmacada seçili tuş (renderPuzzle sırası: 1..9, ⌫, 0, ✔)

function setPadMode(on) {
    if (padOn === on) return;
    padOn = on;
    document.body.classList.toggle('pad', on);
    if (pz) renderPuzzle();   // seçim çerçevesi görünsün / kaybolsun
}
// Klavye, fare ya da dokunuş kullanılınca dokunmatik düğmeler geri gelir
['keydown', 'pointerdown'].forEach(ev => window.addEventListener(ev, () => setPadMode(false), true));

// Basit bildirim (oyun dışı ekranlarda da görünür)
function padToast(text, ms = 1600) {
    let el = $('pad-toast');
    if (!el) { el = document.createElement('div'); el.id = 'pad-toast'; document.body.appendChild(el); }
    el.textContent = text;
    el.classList.add('on');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('on'), ms);
}

function firstPad() {
    let list = null;
    try { list = navigator.getGamepads ? navigator.getGamepads() : null; } catch (e) {}
    if (!list) return null;
    for (const g of list) if (g && g.connected) return g;
    return null;
}
const padAxis = v => { const a = Math.abs(v); return a < PAD_DEAD ? 0 : Math.sign(v) * Math.min(1, (a - PAD_DEAD) / 0.72); };
const shown = id => { const el = $(id); return !!el && getComputedStyle(el).display !== 'none'; };

// Bulmacada seçim imlecini taşı (tuşlar 3 sütunlu ızgarada)
function pzMove(dx, dy) {
    const c = pzSel % 3, r = Math.floor(pzSel / 3);
    pzSel = ((r + dy + 4) % 4) * 3 + (c + dx + 3) % 3;
    markPuzzleSel();
}
function markPuzzleSel() {
    $('puzzle').querySelectorAll('.pz-key').forEach((b, i) => b.classList.toggle('sel', padOn && i === pzSel));
}

function padLoop() {
    padRAF = requestAnimationFrame(padLoop);
    const gp = firstPad();
    if (!gp) { padPrev = []; if (padMovedX) { joyDir = 0; joyDirY = 0; padMovedX = false; } return; }
    const now = gp.buttons.map(b => b.pressed || b.value > 0.5), prev = padPrev;
    const down = i => !!now[i], edge = i => !!now[i] && !prev[i], up = i => !now[i] && !!prev[i];
    let lx = padAxis(gp.axes[0] || 0), ly = padAxis(gp.axes[1] || 0);
    if (down(14)) lx = -1; else if (down(15)) lx = 1;     // yön tuşları
    if (down(12)) ly = -1; else if (down(13)) ly = 1;
    if (now.some(Boolean) || lx || ly) setPadMode(true);
    padPrev = now;
    padStep(lx, ly, edge, down, up);
}

function padStep(lx, ly, edge, down, up) {
    // --- Açık paneller (sıralama, bölüm seç, nasıl oynanır) ---
    if (typeof rankingOpen === 'function' && rankingOpen()) { if (edge(1) || edge(0)) closeRanking(); return; }
    if (achOpen()) { if (edge(0) || edge(1)) closeAch(); return; }
    if (levelSelectOpen()) { if (edge(1)) closeLevelSelect(); return; }
    if (shown('howto')) { if (edge(0) || edge(1)) closeHowto(); return; }
    // --- Hikâye ---
    if (story) { if (edge(0)) storyNext(); else if (edge(9)) endStory(); return; }
    // --- Açılış / bölüm sonu ekranı: ✕ ana düğme ---
    if (shown('overlay-screen')) {
        if (edge(0) || edge(9)) { const b = $('start-button'); if (b && b.onclick) b.onclick(); }
        return;
    }
    if (!gameStarted) return;
    // --- Duraklatma ---
    if (edge(9)) { setUserPause(!userPaused); return; }
    if (userPaused) {
        if (edge(0)) setUserPause(false);
        else if (edge(8)) restartFromPause();
        return;
    }
    // --- 7. bölüm bulmacası ---
    if (pz && !levelCompleted) {
        if (padNavT > 0) padNavT--;
        const dx = Math.abs(lx) > 0.6 ? Math.sign(lx) : 0, dy = Math.abs(ly) > 0.6 ? Math.sign(ly) : 0;
        if ((dx || dy) && padNavT <= 0) { pzMove(dx, dy); padNavT = 12; }
        if (!dx && !dy) padNavT = 0;
        if (edge(0)) { const b = $('puzzle').querySelectorAll('.pz-key')[pzSel]; if (b) puzzleInput(b.dataset.k); }
        else if (edge(1)) puzzleInput('⌫');
        else if (edge(9)) puzzleInput('✔');
        return;
    }
    // --- Oyun ---
    if (lx || ly) { joyDir = lx ? Math.sign(lx) : 0; joyDirY = ly; padMovedX = true; }
    else if (padMovedX) { joyDir = 0; joyDirY = 0; padMovedX = false; }
    if (edge(0)) { jumpHeld = true; jump(); }
    else if (up(0)) releaseJump();
    if (edge(1)) hammer();
    if (edge(2) || edge(7)) shoot();
    const sh = down(3) || down(6);
    if (sh) { shieldHeld = true; padShield = true; }
    else if (padShield) { shieldHeld = false; padShield = false; }
}
let padShield = false;   // kalkanı kol mu kaldırdı (dokunmatik KALKAN düğmesini ezmemek için)

window.addEventListener('gamepadconnected', () => {
    setPadMode(true);
    padToast('🎮 ' + gpT('on'));
    if (!padRAF) padRAF = requestAnimationFrame(padLoop);
});
window.addEventListener('gamepaddisconnected', () => {
    if (!firstPad()) { setPadMode(false); padToast('🎮 ' + gpT('off')); if (gameStarted && !levelCompleted) setUserPause(true); }
});
// Sayfa açılmadan bağlanmış kol (bazı tarayıcılar olayı ilk basışta gönderir)
if (firstPad() && !padRAF) padRAF = requestAnimationFrame(padLoop);

const GP_TEXT = {
    tr: { on: "OYUN KOLU BAĞLANDI", off: "OYUN KOLU AYRILDI", col: "Oyun kolu" },
    en: { on: "CONTROLLER CONNECTED", off: "CONTROLLER DISCONNECTED", col: "Controller" },
    fr: { on: "MANETTE CONNECTÉE", off: "MANETTE DÉCONNECTÉE", col: "Manette" },
    nl: { on: "CONTROLLER VERBONDEN", off: "CONTROLLER LOSGEKOPPELD", col: "Controller" },
    de: { on: "CONTROLLER VERBUNDEN", off: "CONTROLLER GETRENNT", col: "Controller" },
    ru: { on: "ГЕЙМПАД ПОДКЛЮЧЁН", off: "ГЕЙМПАД ОТКЛЮЧЁН", col: "Геймпад" }
};
const gpT = k => (GP_TEXT[lang] || GP_TEXT.en)[k];
// Nasıl oynanır tablosundaki satırların kol karşılıkları (sıra HOWTO.controls ile aynı)
const PAD_SYMS = ["🕹 / ◀ ▶", "✕", "□ / R2", "○", "△ / L2", "Start"];
