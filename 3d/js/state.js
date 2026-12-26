// HIRHIZ 3D: oyunun paylaşılan durumu (modüller arası)
import { tr } from './i18n.js?v=1.47';
export const DIFFS = {
    // hp: oyuncunun canı, foe: her düşmanın canına eklenen, boss: canavar canının katı
    easy:   { hp: 5, speed: 0.75, fire: 1.4, foe: -1, boss: 0.7, score: 0.5, name: 'KOLAY' },
    normal: { hp: 3, speed: 1,    fire: 1,   foe: 0,  boss: 1,   score: 1,   name: 'NORMAL' },
    hard:   { hp: 2, speed: 1.25, fire: 0.7, foe: 2,  boss: 1.4, score: 2,   name: 'ZOR' }
};
export const G = {
    scene: null, camera: null, world: null,
    player: null, enemies: [], projectiles: [], boss: null,
    difficulty: 'normal',
    score: 0, kills: 0, target: 11, collect: 0, livesLost: 0,
    time: 0, startT: 0,      // oyun saati (hiç sıfırlanmaz) ve bölümün başladığı an
    hitStop: 0,
    bossPending: false,      // canavar, oyuncu ölüyken / duraklatılmışken yenildi: bölüm sonu oyun sürünce gelir (main.js onBossDefeated)
    state: 'menu',          // menu | play | pause | dead | won
    msg: null               // ekrandaki kısa bildirim
};
try { const d = localStorage.getItem('hirhizDiff'); if (DIFFS[d]) G.difficulty = d; } catch (e) {}
export const diff = () => DIFFS[G.difficulty];
// Dükkândan alınan geliştirmeler (dukkan.js doldurur; ekipman yoksa oyun eskisi gibidir). life: fazladan can, bomb: fazladan el bombası,
// heavy: ağır balyoz, power: güçlerin süre çarpanı, magnet: eşya çekme yarıçapı (0: yok), guard: sağlam kalkan
export const UP = { life: 0, bomb: 0, heavy: false, power: 1, magnet: 0, guard: false };
export function addScore(n) { G.score += Math.round(n * diff().score); return G.score; }

// Ekranda kısa bildirim
let toastTimer = null;
export function toast(text, ms = 1800, color = '#fde047') {
    text = tr(text);
    const el = document.getElementById('toast');
    el.textContent = text; el.style.color = color; el.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), ms);
}
