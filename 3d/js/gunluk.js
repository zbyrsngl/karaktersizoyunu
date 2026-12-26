// HIRHIZ 3D: günlük görev ve sonucu paylaşma.
// Her gün (cihazın takvimiyle) açık olan bölümlerden birine (uçuş ve bulmaca dışında) bir görev verilir; o bölüm görevin istediği gibi bitirilince kasaya ödül girer.
// Üst üste günlerde ödül büyür. Kayıt: hirhiz3dGunluk = { day, lv, kind, done, streak, last (son tamamlanan gün) }. Gün içinde görev değişmez.
// Paylaşma: karnedeki 📤, sonucu kare bir resme çizer; telefonda paylaşma penceresi, bilgisayarda indirme.
import { G, diff } from './state.js?v=1.50';
import { tr, tf, numFmt } from './i18n.js?v=1.50';
import { earn } from './dukkan.js?v=1.50';
import { achEvent } from './achievements.js?v=1.50';

const KEY = 'hirhiz3dGunluk', TEST = new URLSearchParams(location.search).get('test'), WALK = [1, 2, 3, 4, 5, 8, 9, 10, 11, 12], DRIVE = ['cansiz', 'hizli', 'topla', 'zor'];   // DRIVE: 12. bölümde (araba) verilebilen görevler, yürürken yapılanlar orada olmaz
// only: yalnız bu bölümlerde verilir (düşmanı üçüncü vuruşa kalacak kadar dayanıklı). ok(s): bölüm sonundaki duruma bakar; s = { lives, time, collect, thrown, hard, dodge, slam, blast }
const KINDS = {
    cansiz: { pay: 60000, text: '{0}. bölümü hiç can kaybetmeden bitir', ok: s => s.lives === 0 },
    hizli: { pay: 50000, text: '{0}. bölümü 5 dakikada bitir', ok: s => s.time < 300 },
    topla: { pay: 40000, text: '{0}. bölümde 10/10 topla ve bitir', ok: s => s.collect >= 10 },
    balyoz: { pay: 50000, text: '{0}. bölümü çay ya da rüşvet atmadan bitir', ok: s => s.thrown === 0 },
    kac: { pay: 40000, text: '{0}. bölümde yuvarlanarak 3 saldırıdan kaç ve bitir', ok: s => s.dodge >= 3 },
    seri: { pay: 40000, only: [8, 10, 11], text: '{0}. bölümde balyozun 3. vuruşuyla 4 düşman yen ve bitir', ok: s => s.slam >= 4 },
    bomba: { pay: 40000, text: '{0}. bölümde el bombasıyla 3 düşman yen ve bitir', ok: s => s.blast >= 3 },
    zor: { pay: 70000, text: '{0}. bölümü ZOR seviyede bitir', ok: s => s.hard }
};
const dayOf = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h ^= h >>> 13; return Math.imul(h, 1540483477) >>> 0; };
let D = {}, now = () => Date.now();
const load = () => { try { D = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { D = {}; } D.streak = Math.min(9999, Math.max(0, Math.floor(+D.streak) || 0)); };   // sayı değilse atılır (kayıt başka cihazdan da gelebilir)
const save = () => { if (TEST && TEST !== 'gunluk') return; try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} };
export const setClock = f => { now = f; };   // yalnız test

// Bugünün görevi; open: açık bölümler (kilitli bölüme görev çıkmaz)
export function today(open) {
    load(); const day = dayOf(now());
    if (D.day !== day || !KINDS[D.kind] || !WALK.includes(D.lv) || D.lv === 12 && !DRIVE.includes(D.kind)) {
        const pool = WALK.filter(open), names = Object.keys(KINDS), h = hash(day), streak = D.last === dayOf(now() - 864e5) ? D.streak || 0 : D.last === day ? D.streak || 0 : 0;
        const lv = pool[h % pool.length], k = lv === 12 ? DRIVE[(h >>> 8) % DRIVE.length] : names[(h >>> 8) % names.length], kind = KINDS[k].only && !KINDS[k].only.includes(lv) ? 'kac' : k;
        D = { day, lv, kind, done: D.last === day, streak, last: D.last || '' }; save();
    }
    const K = KINDS[D.kind]; return { lv: D.lv, done: !!D.done, streak: D.streak || 0, pay: K.pay + Math.min(7, D.streak || 0) * 10000, text: tf(K.text, D.lv) };
}
// Bölüm bitince (main.js showWon): bugünün göreviyse sonucu yazar; görev başka bölümdeyse null
export function dailyWon(open) {
    const T = today(open); if (T.done || G.level.id !== T.lv) return null;
    const S = G.stats || {}, s = { lives: G.livesLost, time: G.time - G.startT, collect: G.collect, thrown: G.thrown || 0, hard: G.difficulty === 'hard', dodge: S.dodge || 0, slam: S.slam || 0, blast: S.blast || 0 };
    if (!KINDS[D.kind].ok(s)) return { ok: false, text: tf('📅 Günlük görev olmadı: {0}', T.text) };
    const day = dayOf(now()); D.streak = (D.last === dayOf(now() - 864e5) ? D.streak || 0 : 0) + 1; D.last = day; D.done = true; save();
    earn(T.pay); if (D.streak >= 3) achEvent('daily3');
    return { ok: true, text: tf('📅 GÜNLÜK GÖREV TAMAM! +{0} 💰 · 🔥 {1}', numFmt(T.pay), D.streak) };
}

// --- PAYLAŞ: 1080×1080 resim (yalnız yazı ve yıldız; oyunun adresi altta) ---
let card = null;   // { title, stars, score, info, sky }
const canFile = f => navigator.canShare && navigator.canShare({ files: [f] }) && matchMedia('(pointer: coarse)').matches;
const picture = c => c.file || (c.file = new Promise(r => drawCard().toBlob(b => r(new File([b], 'hirhiz-3d.png', { type: 'image/png' })), 'image/png')));
export function setCard(c) { card = c; if (navigator.canShare && matchMedia('(pointer: coarse)').matches) setTimeout(() => { if (card === c) picture(c); }, 1200); }   // iPhone paylaşma penceresini yalnız dokunuş anında açar: resim önceden hazır
function star(g, x, y, r, on) {
    g.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath();
    g.fillStyle = on ? '#facc15' : 'rgba(15,23,42,.45)'; g.fill(); g.lineWidth = 8; g.lineJoin = 'round'; g.strokeStyle = on ? '#a16207' : 'rgba(255,255,255,.35)'; g.stroke();
}
export function drawCard() {
    const c = document.createElement('canvas'); c.width = c.height = 1080; const g = c.getContext('2d'), W = 1080;
    const gr = g.createLinearGradient(0, 0, 0, W); card.sky.forEach((k, i) => gr.addColorStop(i / Math.max(1, card.sky.length - 1), k)); g.fillStyle = gr; g.fillRect(0, 0, W, W);
    g.fillStyle = 'rgba(2,6,23,.62)'; g.fillRect(0, 0, W, W);
    let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647; g.fillStyle = 'rgba(2,6,23,.8)';   // altta kent çizgisi
    for (let x = -20; x < W; ) { const w = 60 + R() * 90, h = 90 + R() * 190; g.fillRect(x, W - h, w - 6, h); g.fillStyle = 'rgba(250,204,21,.35)'; for (let y = W - h + 18; y < W - 100; y += 34) for (let q = x + 12; q < x + w - 24; q += 26) if (R() < 0.35) g.fillRect(q, y, 12, 16); g.fillStyle = 'rgba(2,6,23,.8)'; x += w; }
    g.textAlign = 'center'; g.textBaseline = 'middle'; const F = 'Arial Black, Arial, sans-serif', fit = (t, y, size, col, max = 960) => { let s = size; do { g.font = `900 ${s}px ${F}`; s -= 4; } while (g.measureText(t).width > max && s > 24); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillText(t, W / 2 + 4, y + 6); g.fillStyle = col; g.fillText(t, W / 2, y); };
    fit('HIRHIZ 3D', 130, 120, '#facc15'); fit(card.title, 270, 64, '#f8fafc');
    for (let i = 0; i < 3; i++) star(g, W / 2 + (i - 1) * 210, 440 - (i === 1 ? 26 : 0), i === 1 ? 104 : 88, i < card.stars);
    fit(numFmt(card.score), 640, 130, '#fde047'); fit(card.info, 750, 42, '#e2e8f0'); fit(tr('Sen kaç yaparsın?'), 850, 54, '#86efac');
    fit('zbyrsngl.github.io/karaktersizoyunu', 990, 40, '#f8fafc'); return c;
}
export async function share(btn) {
    if (!card) return;
    const url = 'https://zbyrsngl.github.io/karaktersizoyunu/', text = tf('HIRHIZ 3D · {0}: {1} · {2} hazine. Sen kaç yaparsın?', card.title, '⭐'.repeat(card.stars), numFmt(card.score));
    const file = await picture(card);
    const say = t => { const o = btn.dataset.t; btn.textContent = tr(t); setTimeout(() => { btn.textContent = tr(o); }, 2200); };
    if (canFile(file)) try { await navigator.share({ files: [file], text: text + ' ' + url }); return; } catch (e) { if (e.name === 'AbortError') return; }   // vazgeçilirse sessiz; pencere açılamazsa resim iner
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = 'hirhiz-3d.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
    try { await navigator.clipboard.writeText(text + ' ' + url); say('✓ RESİM İNDİ, YAZI KOPYALANDI'); } catch (e) { say('✓ RESİM İNDİ'); }
}
export const cardOf = (L, stars) => ({ title: tr(L.name), stars, score: G.score, sky: L.sky, info: `${tr(diff().name)} · ⏱ ${mmss(G.time - G.startT)} · ${G.livesLost ? '❤️ −' + G.livesLost : '💚'}` });
const mmss = s => { s = Math.max(0, Math.floor(s)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
