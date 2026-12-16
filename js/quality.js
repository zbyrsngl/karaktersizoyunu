// Grafik kalitesi (3D'deki gibi): DÜŞÜK / ORTA / YÜKSEK. Başlangıç ekranında zorluk satırındaki düğmeyle değişir.
// Kanvasın piksel yoğunluğunu belirler (telefonda en pahalı şey çizilen piksel sayısı): düşük 1x, orta 1,5x, yüksek 2x.
// Varsayılan: telefonda ORTA, bilgisayarda YÜKSEK. Seçim hirhizQuality'de saklanır.
// Oyunun ilk 10 saniyesinde ortalama FPS 35'in altındaysa ve oyuncu ayarı kendisi seçmediyse bir kez öneri yazısı çıkar.
// (index.html bu dosyaları sırayla yükler; tanımlar paylaşılır, yükleme anında çalışan kod main.js'tedir)

const QUALITY_DPR = { low: 1, mid: 1.5, high: 2 };
const QUALITY_ORDER = ['low', 'mid', 'high'];
const QUALITY_TEXT = {
    tr: { label: "Grafik", low: "DÜŞÜK", mid: "ORTA", high: "YÜKSEK", tip: "Oyun kasıyorsa ana ekrandan Grafik: DÜŞÜK seç" },
    en: { label: "Graphics", low: "LOW", mid: "MEDIUM", high: "HIGH", tip: "Game lagging? Pick Graphics: LOW on the start screen" },
    fr: { label: "Graphismes", low: "BAS", mid: "MOYEN", high: "ÉLEVÉ", tip: "Le jeu rame ? Choisis Graphismes : BAS sur l'écran d'accueil" },
    nl: { label: "Graphics", low: "LAAG", mid: "MIDDEL", high: "HOOG", tip: "Hapert het spel? Kies Graphics: LAAG op het startscherm" },
    de: { label: "Grafik", low: "NIEDRIG", mid: "MITTEL", high: "HOCH", tip: "Ruckelt das Spiel? Wähle Grafik: NIEDRIG im Startbildschirm" },
    ru: { label: "Графика", low: "НИЗКАЯ", mid: "СРЕДНЯЯ", high: "ВЫСОКАЯ", tip: "Игра тормозит? Выбери Графика: НИЗКАЯ на стартовом экране" }
};
const qT = k => (QUALITY_TEXT[lang] || QUALITY_TEXT.en)[k];

let quality = matchMedia('(pointer: coarse)').matches ? 'mid' : 'high', qualityChosen = false;
try { const q = localStorage.getItem('hirhizQuality'); if (QUALITY_DPR[q]) { quality = q; qualityChosen = true; } } catch (e) {}
const qualityDpr = () => Math.min(window.devicePixelRatio || 1, QUALITY_DPR[quality]);

function setQuality(q) {
    if (!QUALITY_DPR[q]) return;
    quality = q; qualityChosen = true;
    try { localStorage.setItem('hirhizQuality', q); } catch (e) {}
    if (window.onresize) window.onresize();   // kanvas yeni yoğunlukla yeniden kurulur
}
// Zorluk satırına eklenen düğme: her basışta sıradaki seviye
function qualityButton() {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'lang-btn';
    b.textContent = `🖥 ${qT('label')}: ${qT(quality)}`;
    b.addEventListener('click', () => { setQuality(QUALITY_ORDER[(QUALITY_ORDER.indexOf(quality) + 1) % 3]); renderDiffPicker(); });
    return b;
}

// Kasma önerisi: oyun başladıktan sonraki ilk 10 sn'lik kareler (game.js loop çağırır)
const qWatch = { ms: 0, frames: 0, done: false };
function qualityWatch(frameMs) {
    if (qWatch.done || qualityChosen || quality === 'low' || userPaused || paused) return;
    if (frameMs <= 0 || frameMs > 500) return;   // sekme değişimi vb.
    qWatch.ms += frameMs; qWatch.frames++;
    if (qWatch.ms < 10000) return;
    qWatch.done = true;
    if (qWatch.frames * 1000 / qWatch.ms < 35) padToast('🐢 ' + qT('tip'), 3500);
}
