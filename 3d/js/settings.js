// HIRHIZ 3D: ayarlar paneli (⚙️ AYARLAR: ana menüde ve duraklatmada). Cihazda saklanır: localStorage hirhiz3dAyar (JSON).
// Değerler SET'te durur; kim okur: kamera (main.js updateCamera), sesler (audio.js setVolumes), sarsıntı ve titreşim (fx.js shake.on,
// haptic.on), dokunmatik düğme boyu ve solak düzen (style.css --pb, body.lefty). Yeni ayar: DEF'e değer, SLIDERS ya da SWITCHES'a satır,
// applySettings()'e etkisi. Alttaki düğmeler: öğretici (main.js G.playTeach), tuş değiştirme (bu dosyada, input.js bindKey), ilerlemeyi taşıma (kayit.js).
import { tr, lang } from './i18n.js?v=1.47';
import { setVolumes, playSfx, shout, unlockAudio } from './audio.js?v=1.47';
import { shake, haptic, buzz } from './fx.js?v=1.47';
import { input, KEYS, keyLabel, bindKey, captureKey, padSeen } from './input.js?v=1.47';
import { G } from './state.js?v=1.47';
import { esc } from './util.js?v=1.47';

const KEY = 'hirhiz3dAyar';
const DEF = { dyn: true, portrait: false, sens: 1, music: 1, fx: 1, voice: 1, btn: 1, invert: false, follow: true, marks: true, lefty: false, shake: true, haptic: true, pad: true };
export const SET = { ...DEF };
try {   // yalnızca bilinen ve doğru türdeki değerler alınır (bozuk kayıt oyunu etkilemesin)
    if (localStorage.getItem('hirhizShake') === '0') SET.shake = false;   // eski ayar
    const s = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
    for (const k in DEF) if (typeof s[k] === typeof DEF[k] && s[k] === s[k]) SET[k] = s[k];
} catch (e) {}

const COARSE = matchMedia('(pointer: coarse)').matches;
const canBuzz = () => (COARSE && 'vibrate' in navigator) || input.pad;   // iPhone tarayıcısı titreşimi desteklemez; oyun kolunda çalışır
// [anahtar, yazı, en az, en çok, görünsün mü]
const SLIDERS = [
    ['sens', '🎥 KAMERA HIZI', 0.4, 2.2],
    ['music', '🎵 MÜZİK', 0, 1.5],
    ['fx', '💥 EFEKTLER', 0, 1.5],
    ['voice', '🗣️ KONUŞMALAR', 0, 1.5],
    ['btn', '⭕ DÜĞME BOYU', 0.8, 1.3, () => COARSE || input.touch]
];
const SWITCHES = [
    ['dyn', '⚡ AKICI GÖRÜNTÜ (KASARSA SADELEŞİR)'],
    ['invert', '↕️ TERS KAMERA (YUKARI-AŞAĞI)'],
    ['follow', '🔄 KAMERA KENDİLİĞİNDEN DÖNSÜN'],
    ['marks', '🎯 HEDEF VE YÖN İŞARETLERİ'],
    ['lefty', '👈 SOLAK DÜZEN (DÜĞMELER SOLDA)', () => COARSE || input.touch],
    ['shake', '📳 EKRAN SARSINTISI'],
    ['haptic', '🤲 TİTREŞİM', canBuzz],
    ['pad', '🎮 OYUN KOLU', padSeen]   // kol takılıyken görünür
];

export function applySettings() {
    setVolumes({ music: SET.music, fx: SET.fx, voice: SET.voice });
    shake.on = SET.shake; haptic.on = SET.haptic;
    document.body.style.setProperty('--pb', SET.btn);
    input.lefty = SET.lefty; document.body.classList.toggle('lefty', SET.lefty);
    input.padOff = !SET.pad;
}
function save() {
    try { localStorage.setItem(KEY, JSON.stringify(SET)); localStorage.setItem('hirhizShake', SET.shake ? '1' : '0'); } catch (e) {}
}
export function setOpt(k, v) { SET[k] = v; applySettings(); save(); }   // portrait: telefonu dik tutarak oynamayı seçti (main.js turnCheck)
const $ = id => document.getElementById(id);
const pct = v => { const n = Math.round(v * 100); return lang === 'tr' ? '%' + n : n + '%'; };

export const settingsOpen = () => !$('settings').hidden;
export function closeSettings() { waiting = null; captureKey(null); $('settings').hidden = true; }
export function openSettings() {
    unlockAudio();   // kaydırınca örnek ses duyulsun
    render(); $('settings').hidden = false;
}
// --- TUŞ DEĞİŞTİRME ---
const ACTS = [['up', 'İLERİ'], ['down', 'GERİYE'], ['left', 'SOLA'], ['right', 'SAĞA'], ['jump', 'ZIPLA'], ['sprint', 'HIZLI KOŞ'], ['hammer', 'BALYOZ'], ['throw', 'ÇAY / RÜŞVET AT'], ['shield', 'KALKAN'], ['roll', 'YUVARLAN'], ['grenade', 'BOMBA'], ['gorilla', 'GORİL'], ['pause', 'DURAKLAT']];
let waiting = null;   // yeni tuşu beklenen eylem
function renderKeys() {
    $('set-list').className = 'keys';
    $('set-list').innerHTML = `<p class="small">${tr('Değiştirmek istediğine bas, sonra yeni tuşa bas. Esc: vazgeç.')}</p>` + ACTS.map(([a, name]) =>
        `<button type="button" class="set-sw key${waiting === a ? ' wait' : ''}" data-a="${a}"><span>${tr(name)}</span><kbd>${waiting === a ? tr('TUŞA BAS…') : esc(keyLabel(a))}</kbd></button>`).join('')
        + `<button type="button" class="chip" id="keys-reset">${tr('VARSAYILAN TUŞLAR')}</button><button type="button" class="chip" id="keys-back">◀ ${tr('GERİ')}</button>`;
    $('set-list').querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
        waiting = b.dataset.a; if (document.activeElement) document.activeElement.blur();   // seçili düğme boşluk / Enter ile yeniden basılmasın
        renderKeys();
        captureKey(code => { const a = waiting; waiting = null; if (a && code) { bindKey(a, code); G.onKeys && G.onKeys(); } if (!$('settings').hidden) renderKeys(); });
    });
    $('keys-reset').onclick = () => { waiting = null; captureKey(null); bindKey(); G.onKeys && G.onKeys(); renderKeys(); };
    $('keys-back').onclick = () => { waiting = null; captureKey(null); render(); };
}
function render() {
    $('set-list').className = '';
    $('set-list').innerHTML = SLIDERS.filter(r => !r[4] || r[4]()).map(([k, name, lo, hi]) =>
        `<label class="set-row"><span>${tr(name)}</span><b data-v="${k}">${pct(SET[k])}</b><input type="range" data-k="${k}" min="${lo}" max="${hi}" step="0.05" value="${SET[k]}" aria-label="${tr(name)}"></label>`).join('')
        + SWITCHES.filter(r => !r[2] || r[2]()).map(([k, name]) =>
            `<button type="button" class="set-sw${SET[k] ? ' on' : ''}" data-s="${k}" role="switch" aria-checked="${SET[k]}"><span>${tr(name)}</span><i></i></button>`).join('')
        + (G.canTeach && G.canTeach() ? `<button type="button" class="chip" id="set-teach">${tr('🎓 ÖĞRETİCİYİ OYNA')}</button>` : '')
        + (!COARSE || !input.touch ? `<button type="button" class="chip" id="set-keys">${tr('⌨️ TUŞLARI DEĞİŞTİR')}</button>` : '')
        + (G.openMove && G.state === 'menu' ? `<button type="button" class="chip" id="set-move">${tr('💾 İLERLEMEYİ TAŞI')}</button>` : '')
        + `<button type="button" class="chip" id="set-reset">${tr('VARSAYILANA DÖN')}</button>`;
    const on = (id, f) => { if ($(id)) $(id).onclick = f; };
    on('set-teach', () => { closeSettings(); G.playTeach(); }); on('set-keys', renderKeys); on('set-move', () => { closeSettings(); G.openMove(); });
    $('set-reset').onclick = () => { Object.assign(SET, DEF); applySettings(); save(); render(); };
    $('set-list').querySelectorAll('input').forEach(el => {
        const k = el.dataset.k;
        el.oninput = () => { SET[k] = +el.value; $('set-list').querySelector(`[data-v="${k}"]`).textContent = pct(SET[k]); applySettings(); };
        el.onchange = () => { save(); if (k === 'fx') playSfx('coin', { vol: 0.8 }); if (k === 'voice') shout('Yuh sana, yuh!'); };   // örnek ses
    });
    $('set-list').querySelectorAll('.set-sw').forEach(el => el.onclick = () => {
        const k = el.dataset.s; SET[k] = !SET[k];
        el.classList.toggle('on', SET[k]); el.setAttribute('aria-checked', SET[k]);
        applySettings(); save();
        if (k === 'haptic') buzz(0.4);
    });
}
$('set-close').onclick = closeSettings;
$('settings').addEventListener('keydown', e => { if (e.key === 'Escape' && !waiting) { e.stopPropagation(); closeSettings(); } });
document.querySelectorAll('.set-btn').forEach(b => b.onclick = openSettings);
applySettings();
