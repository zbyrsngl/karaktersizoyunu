// HIRHIZ 3D başarımlar. Her cihaz kendi kaydını tutar (misafir de açabilir).
// Açılanlar: hirhiz3dAch = { id: zamanDamgası }, biriken sayaçlar: hirhiz3dAchN = { ad: sayı }. Test modunda (?test=...) kaydedilmez.
// Oyun içinden: achEvent('won', {...}) bölüm bitince (main.js showWon), achEvent('grenade') el bombası atılınca (player.js),
// achEvent('gorillaBoss') goril modunda canavar yenilince (main.js onBossDefeated), achEvent('shop') alışverişte (dukkan.js), achEvent('makas') arabada (surus.js).
import { tr } from './i18n.js?v=1.49';
import { playSfx } from './audio.js?v=1.49';

// name/desc Türkçe, ekrana çıkarken tr() ile çevrilir
export const ACH = [
    { id: 'ilk', icon: '👣', name: 'İLK ADIM', desc: '1. bölümü bitir' },
    { id: 'hepsi', icon: '👑', name: 'HIRHIZ EFSANESİ', desc: '12. bölümü bitir' },
    { id: 'cansiz', icon: '💚', name: 'KILINA DOKUNULMADI', desc: 'Bir bölümü hiç can kaybetmeden bitir' },
    { id: 'balyozcu', icon: '🔨', name: 'SADECE BALYOZ', desc: 'Normal bir bölümü hiç çay / rüşvet atmadan bitir' },
    { id: 'bombaci', icon: '💣', name: 'BOMBA USTASI', desc: 'Toplam 50 el bombası at', counter: 'grenade', goal: 50 },
    { id: 'goril', icon: '🦍', name: 'KRAL GORİL', desc: 'Goril modunda bir canavarı bitir' },
    { id: 'zor', icon: '🔥', name: 'ZOR ZAMANLAR', desc: 'ZOR seviyede bir bölümü bitir' },
    { id: 'uc_yildiz', icon: '🌟', name: 'MÜKEMMEL', desc: '12 bölümün hepsinden 3 yıldız al' },
    { id: 'bylock3', icon: '🔓', name: 'ŞİFRE CANAVARI', desc: "ByLock'u 3 yıldızla çöz" },
    { id: 'ikili', icon: '👥', name: 'YOL ARKADAŞI', desc: 'İki kişilik oyunda bir bölüm bitir' },
    { id: 'hepsini_topla', icon: '🧺', name: 'TOPLAYICI', desc: 'Bir bölümde 10/10 topla' },
    { id: 'hizli', icon: '⚡', name: 'ŞİMŞEK', desc: 'Normal bir bölümü 4 dakikanın altında bitir' },
    { id: 'esnaf', icon: '🛍️', name: 'ESNAF DOSTU', desc: 'Dükkândan ilk alışverişini yap' },
    { id: 'kediler', icon: '🐱', name: 'MAHALLENİN KEDİLERİ', desc: '27 gizli kedinin hepsini bul' },
    { id: 'karanlik', icon: '🔦', name: 'KARANLIĞA ALIŞKIN', desc: '11. bölümü hiç sigorta takmadan bitir' },
    { id: 'sofor', icon: '🚘', name: 'MAKAM ŞOFÖRÜ', desc: '12. bölümde arka arkaya 5 araba sıyır' },
    { id: 'gorevci', icon: '📅', name: 'HER GÜN BURADA', desc: 'Üç gün üst üste günlük görevi tamamla' }
];

const TEST = new URLSearchParams(location.search).has('test');
const load = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
const save = (k, v) => { if (TEST) return; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const got = load('hirhiz3dAch'), cnt = load('hirhiz3dAchN');

function unlock(id) {
    if (got[id] || !ACH.some(a => a.id === id)) return;
    got[id] = Date.now(); save('hirhiz3dAch', got);
    queue.push(id); showNext();
}

// Açılınca ekranın üstünde 2.5 sn altın kutu; aynı anda birden çok açılırsa sırayla
const queue = [];
let showing = false, el = null;
function showNext() {
    if (showing || !queue.length) return;
    const id = queue.shift(), a = ACH.find(x => x.id === id);
    if (!el) { el = document.createElement('div'); el.id = 'ach-pop'; document.body.appendChild(el); }
    el.innerHTML = `<b>🏅 ${tr('BAŞARIM:')} ${tr(a.name)}</b><span>${a.icon} ${tr(a.desc)}</span>`;
    el.classList.add('on'); showing = true;
    playSfx('coin', { vol: 0.7 });
    setTimeout(() => { el.classList.remove('on'); setTimeout(() => { showing = false; showNext(); }, 350); }, 2500);
}

// d (won): { id, normal, livesLost, thrown, hard, stars, allThree, coop, collect, time }
export function achEvent(type, d = {}) {
    try {
        if (type === 'grenade') {
            cnt.grenade = (cnt.grenade || 0) + 1; save('hirhiz3dAchN', cnt);
            if (cnt.grenade >= 50) unlock('bombaci');
        } else if (type === 'gorillaBoss') unlock('goril');
        else if (type === 'shop') unlock('esnaf');
        else if (type === 'cats') unlock('kediler');
        else if (type === 'daily3') unlock('gorevci');
        else if (type === 'makas') unlock('sofor');
        else if (type === 'won') {
            if (d.id === 1) unlock('ilk');
            if (d.id === 12) unlock('hepsi');
            if (d.id === 11 && d.collect === 0) unlock('karanlik');
            if (d.livesLost === 0) unlock('cansiz');
            if (d.normal && d.thrown === 0) unlock('balyozcu');
            if (d.hard) unlock('zor');
            if (d.allThree) unlock('uc_yildiz');
            if (d.id === 7 && d.stars >= 3) unlock('bylock3');
            if (d.coop) unlock('ikili');
            if (d.collect >= 10) unlock('hepsini_topla');
            if (d.normal && d.time < 240) unlock('hizli');
        }
    } catch (e) {}
}

// Menü paneli için: her başarımın durumu (sayaçlı olanlarda ilerleme)
export function achList() {
    return ACH.map(a => ({ ...a, got: !!got[a.id], at: got[a.id] || 0, progress: a.counter ? Math.min(a.goal, cnt[a.counter] || 0) : null }));
}
