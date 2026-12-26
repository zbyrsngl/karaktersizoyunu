// HIRHIZ 3D: dükkân. Bölüm bitince kazanılan hazine kasaya girer; geliştirme ve kıyafet alınır (menüde ve karnede 🛒).
// Kayıt: hirhiz3dKasa = şimdiye kadar kazanılan toplam (ilk açılışta eski rekorların toplamı), hirhiz3dDukkan = { own: {kimlik: seviye},
// off: {kapatılan geliştirme: 1}, wear: {hat, cape, suit, hammer} }. Kasadaki para = kazanılan − alınanların fiyatı (ayrıca saklanmaz).
// Geliştirmeler state.js UP'a yazılır; can, bomba gibi şeyler bölüm başlarken / yeniden denerken geçerli olur. Dünya sıralamasının
// puanını değiştirmez. Görünüşler kiyafet.js'te. Oyuncunun ayrıca kapatabilmesi için alınan geliştirmeler açılır kapanır.
import * as THREE from '../vendor/three.module.min.js';
import { G, UP } from './state.js?v=1.47';
import { tr, tf, numFmt } from './i18n.js?v=1.47';
import { playSfx, unlockAudio } from './audio.js?v=1.47';
import { buildHirhiz } from './models.js?v=1.47';
import { HATS, CAPES, SUITS, HAMMERS, dress, waveCape } from './kiyafet.js?v=1.47';
import { faceCamera } from './player.js?v=1.47';
import { achEvent } from './achievements.js?v=1.47';

const Q = new URLSearchParams(location.search), TEST = Q.has('test');
const $ = id => document.getElementById(id);
const read = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const write = (k, v) => { if (TEST && !['dukkan', 'ilerleme'].includes(Q.get('test'))) return; try { localStorage.setItem(k, v); } catch (e) {} };

// price: seviye başına fiyat; set(seviye): UP'ı ayarlar
export const UPGRADES = {
    magnet: { icon: '🧲', name: 'MIKNATIS', desc: 'Yakındaki eşyalar sana gelir.', price: [100000], set: n => { UP.magnet = n ? 3.6 : 0; } },
    bomb: { icon: '💣', name: 'BOMBA ÇANTASI', desc: 'Bir fazla el bombası taşırsın.', price: [120000, 300000], set: n => { UP.bomb = n; } },
    life: { icon: '❤️', name: 'FAZLADAN CAN', desc: 'Her bölüme bir fazla canla başlarsın.', price: [150000, 400000], set: n => { UP.life = n; } },
    power: { icon: '⭐', name: 'UZUN GÜÇLER', desc: 'Mavi ★ tuğladan çıkan güçler yarı süre daha uzun sürer.', price: [200000], set: n => { UP.power = n ? 1.5 : 1; } },
    guard: { icon: '🛡️', name: 'SAĞLAM KALKAN', desc: 'Yandan geleni de durdurur, kalkanla daha hızlı yürürsün.', price: [250000], set: n => { UP.guard = !!n; } },
    heavy: { icon: '🔨', name: 'AĞIR BALYOZ', desc: 'Balyoz daha uzağa yetişir ve daha sert vurur.', price: [350000], set: n => { UP.heavy = !!n; } }
};
const WEAR = [['hat', 'ŞAPKALAR', HATS], ['suit', 'TAKIMLAR', SUITS], ['cape', 'PELERİNLER', CAPES], ['hammer', 'BALYOZ', HAMMERS]];
const priceOf = id => { const [k, n] = id.split(':'); return n === undefined ? UPGRADES[k].price : [(WEAR.find(w => w[0] === k)[2][n] || {}).price || 0]; };

// --- KAYIT --- (bozuk ya da bilinmeyen değerler atılır)
export const S = { earned: 0, own: {}, off: {}, wear: {} };
function clean(d) {
    const o = { own: {}, off: {}, wear: {} };
    for (const id in d && d.own || {}) { const [k, n] = id.split(':'), L = n === undefined ? UPGRADES[k] && UPGRADES[k].price.length : (WEAR.find(w => w[0] === k) || [])[2]?.[n] && 1, v = Math.floor(+d.own[id]); if (L && v > 0) o.own[id] = Math.min(L, v); }
    for (const k in d && d.off || {}) if (UPGRADES[k]) o.off[k] = 1;
    for (const [k] of WEAR) { const n = d && d.wear && d.wear[k]; if (n && o.own[`${k}:${n}`]) o.wear[k] = n; }
    return o;
}
export function loadShop(firstTotal = 0) {   // main.js açılışta ve ilerleme kodu yüklenince çağırır; firstTotal: eski rekorların toplamı
    const e = read('hirhiz3dKasa');
    if (e === null) { S.earned = firstTotal; if (firstTotal) write('hirhiz3dKasa', String(firstTotal)); } else S.earned = Math.max(0, Math.floor(+e) || 0);
    let d = {}; try { d = JSON.parse(read('hirhiz3dDukkan')) || {}; } catch (x) {}
    Object.assign(S, clean(d)); apply();
}
const save = () => { write('hirhiz3dDukkan', JSON.stringify({ own: S.own, off: S.off, wear: S.wear })); };
const spent = () => Object.keys(S.own).reduce((t, id) => t + priceOf(id).slice(0, S.own[id]).reduce((a, b) => a + b, 0), 0);
export const cash = () => Math.max(0, S.earned - spent());
export function earn(n) { n = Math.max(0, Math.round(n)); if (n) { S.earned += n; write('hirhiz3dKasa', String(S.earned)); label(); } return n; }
export function give(id) { if (!S.own[id]) { S.own[id] = 1; save(); } }   // ödül: parasız (gizli kediler → altın balyoz)
// Satın alınanları oyuna uygula: geliştirmeler ve oyuncunun üstündekiler
export function apply() {
    for (const k in UPGRADES) UPGRADES[k].set(S.off[k] ? 0 : S.own[k] || 0);
    if (G.player && G.player.m) dress(G.player.m, S.wear, !!(G.net && G.net.guest));
}
// İki kişilik oyun: giydiklerim kısa yazı olarak nabız mesajında gider (net.js), karşı taraf kuklayı giydirir
G.wearCode = () => WEAR.map(([k]) => S.wear[k] || '').join(',');
export function wearFrom(code) { const a = String(code || '').split(','), w = {}; WEAR.forEach(([k, , L], i) => { if (Object.prototype.hasOwnProperty.call(L, a[i])) w[k] = a[i]; }); return w; }

// --- PANEL ---
let tab = 'up', seen = null;   // seen: denenen (henüz alınmamış) kıyafet
export const shopOpen = () => !$('shop').hidden;
export function openShop(t) { unlockAudio(); if (t) tab = t; seen = null; render(); $('shop').hidden = false; }
export function closeShop() { $('shop').hidden = true; seen = null; }
const money = n => numFmt(n) + ' 💰';
export function label() { document.querySelectorAll('.shop-btn').forEach(b => { b.textContent = `${tr('🛒 DÜKKÂN')} · ${numFmt(cash())}`; }); }

function buy(id) {
    const n = S.own[id] || 0, p = priceOf(id)[n];
    if (p === undefined || cash() < p) return;
    S.own[id] = n + 1;
    const [k, x] = id.split(':'); if (x !== undefined) { S.wear[k] = x; seen = null; } else delete S.off[k];
    save(); apply(); playSfx('coin', { rate: 1.2, vol: 0.8 }); achEvent('shop'); render();
}
function upCard(id) {
    const U = UPGRADES[id], n = S.own[id] || 0, max = U.price.length, p = U.price[n], on = n && !S.off[id];
    const btn = p === undefined ? '' : `<button type="button" class="buy" data-buy="${id}"${cash() < p ? ' disabled' : ''}>${numFmt(p)}</button>`;
    const sw = n ? `<button type="button" class="set-sw${on ? ' on' : ''}" data-sw="${id}" role="switch" aria-checked="${!!on}"><span>${tr(on ? 'AÇIK' : 'KAPALI')}</span><i></i></button>` : '';
    return `<div class="shop-item${n ? ' own' : ''}"><span class="shop-ico">${U.icon}</span><div class="shop-txt"><b>${tr(U.name)}${max > 1 ? ` <em>${n}/${max}</em>` : ''}</b><small>${tr(U.desc)}</small></div><div class="shop-act">${btn}${sw}</div></div>`;
}
const icon = I => I.icon || `<i class="shop-sw" style="background:linear-gradient(135deg, ${I.col[0]} 62%, ${I.col[I.col.length - 1]} 62%)"></i>`;   // renkli eşya: kendi renkleriyle kare
function lookCard(k, n, I) {
    const id = `${k}:${n}`, own = S.own[id], on = S.wear[k] === n, p = I.price;
    const act = own ? `<button type="button" class="buy got${on ? ' on' : ''}" data-wear="${id}">${tr(on ? 'ÇIKAR' : 'GİY')}</button>`
        : p ? `<button type="button" class="buy" data-buy="${id}"${cash() < p ? ' disabled' : ''}>${numFmt(p)}</button>` : `<span class="shop-lock">🔒 ${tf('🐱 {0} / {1} KEDİ', (G.cats ? G.cats() : [0, 24])[0], (G.cats ? G.cats() : [0, 24])[1])}</span>`;
    return `<div class="shop-item look${own ? ' own' : ''}${on ? ' on' : ''}${seen === id ? ' seen' : ''}" data-see="${id}"><span class="shop-ico">${icon(I)}</span><b>${tr(I.name)}</b><div class="shop-act">${act}</div></div>`;
}
function render() {
    label(); $('shop-cash').textContent = money(cash());
    $('shop').querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    $('shop-view').hidden = tab !== 'look';
    const el = $('shop-list'), top = el.scrollTop; el.className = tab;
    el.innerHTML = tab === 'up' ? Object.keys(UPGRADES).map(upCard).join('')
        : WEAR.map(([k, title, L]) => `<h3>${tr(title)}</h3><div class="shop-grid">${Object.keys(L).map(n => lookCard(k, n, L[n])).join('')}</div>`).join('');
    el.scrollTop = top;
    el.querySelectorAll('[data-buy]').forEach(b => b.onclick = e => { e.stopPropagation(); buy(b.dataset.buy); });
    el.querySelectorAll('[data-sw]').forEach(b => b.onclick = () => { const k = b.dataset.sw; if (S.off[k]) delete S.off[k]; else S.off[k] = 1; save(); apply(); render(); });
    el.querySelectorAll('[data-wear]').forEach(b => b.onclick = e => { e.stopPropagation(); const [k, n] = b.dataset.wear.split(':'); if (S.wear[k] === n) delete S.wear[k]; else S.wear[k] = n; seen = null; save(); apply(); playSfx('coin', { rate: 1.6, vol: 0.4 }); render(); });
    el.querySelectorAll('[data-see]').forEach(b => b.onclick = () => { seen = seen === b.dataset.see ? null : b.dataset.see; render(); });
}
$('shop-close').onclick = closeShop;
$('shop').querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; seen = null; $('shop-list').scrollTop = 0; render(); });
document.querySelectorAll('.shop-btn').forEach(b => b.onclick = () => openShop());

// --- ÖNİZLEME: dönen karakter. Ana çiziciyle ekranın köşesine çizilip küçük tuvale kopyalanır; hemen ardından asıl sahne çizildiği için görünmez ---
let P = null;
const BG = new THREE.Color('#1e293b');
export function drawShop(renderer, dt, alone) {   // main.js frame(): dükkân açıkken, asıl sahneden önce; alone: asıl sahne çizilmeyecek, köşe temizlensin
    if (!shopOpen() || tab !== 'look') return;
    if (!P) {
        const scene = new THREE.Scene(), m = buildHirhiz(); m.hammer.rotation.x = -1; m.armR.rotation.x = -0.25; scene.background = BG; scene.add(m.root, new THREE.HemisphereLight('#ffffff', '#64748b', 1.7));
        const sun = new THREE.DirectionalLight('#fff3dc', 2.6); sun.position.set(2, 4, 3); scene.add(sun);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.8, 0.1, 32), new THREE.MeshLambertMaterial({ color: '#334155' })); base.position.y = -0.05; scene.add(base);
        P = { scene, m, cam: new THREE.PerspectiveCamera(32, 0.8, 0.1, 30), a: 0.5, p: { m, facing: 0, vel: new THREE.Vector3(), pos: m.root.position } };
    }
    const w = { ...S.wear }; if (seen) { const [k, n] = seen.split(':'); w[k] = n; }
    dress(P.m, w, !!(G.net && G.net.guest)); P.a += dt * 0.7;
    P.cam.position.set(Math.sin(P.a) * 4.7, 1.75, Math.cos(P.a) * 4.7); P.cam.lookAt(0, 1.08, 0);
    P.p.vel.set(0, 0, 2 + Math.sin(P.a * 1.7) * 1.5); waveCape(P.p, dt); faceCamera(P.p, P.a);
    const cv = $('shop-view'), r = renderer.getPixelRatio(), size = renderer.getSize(new THREE.Vector2()), pw = Math.min(cv.width / r, size.x), ph = Math.min(cv.height / r, size.y);
    P.cam.aspect = pw / ph; P.cam.updateProjectionMatrix();
    renderer.setViewport(0, 0, pw, ph); renderer.setScissor(0, 0, pw, ph); renderer.setScissorTest(true);
    renderer.render(P.scene, P.cam);
    const g = cv.getContext('2d'), src = renderer.domElement; g.drawImage(src, 0, src.height - ph * r, pw * r, ph * r, 0, 0, cv.width, cv.height);
    if (alone) { P.scene.background = null; renderer.clear(); P.scene.background = BG; }
    renderer.setScissorTest(false); renderer.setViewport(0, 0, size.x, size.y);
}
