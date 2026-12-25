// HIRHIZ 3D: kıyafetler (dükkândan alınır: dukkan.js). Şapkalar, pelerinler, takım renkleri, altın balyoz.
// dress(m, giyilen, ikinci): modeli giydirir (buildHirhiz modeli); giyilen = { hat, cape, suit, hammer }. İki kişilik oyunda arkadaşın kuklası da
// böyle giydirilir (net.js nabız mesajı). waveCape: pelerinin dalgalanması, her karede. Yalnızca görünüş: oyunun gücünü değiştirmez.
// Yeni şapka: HATS'a satır ekle; ölçüler kafaya göre (yüzün tepesi y ≈ 0.6, merkez x = 0), taban y ≈ 0.47'de ve en az 0.27 yarıçaplı olsun (fesin yerini örtsün).
import * as THREE from '../vendor/three.module.min.js';
import { mat, canvasTex } from './util.js?v=1.45';
import { getHeadTex, getBareHeadTex, P2_COLORS } from './models.js?v=1.45';

const cyl = (r1, r2, h, col, y, o = {}) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 24, 1), typeof col === 'string' ? mat(col) : col); m.position.set(o.x || 0, y, o.z || 0); m.castShadow = true; return m; };
const ball = (r, col, x, y, z = 0, sy = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat(col)); m.position.set(x, y, z); m.scale.y = sy; m.castShadow = true; return m; };
const dome = (r, col, y, sy = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), typeof col === 'string' ? mat(col) : col); m.position.y = y; m.scale.y = sy; m.castShadow = true; return m; };
const ring = (r, t, col, y) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 10, 26), mat(col)); m.rotation.x = Math.PI / 2; m.position.y = y; m.castShadow = true; return m; };
const TEXM = {};
const texMat = (k, w, h, draw) => TEXM[k] || (TEXM[k] = new THREE.MeshLambertMaterial({ map: canvasTex(w, h, draw) }));
// Noktaları gez: f(nokta) değiştirir
const bend = (mesh, f) => { const a = mesh.geometry.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); f(v); a.setXYZ(i, v.x, v.y, v.z); } mesh.geometry.computeVertexNormals(); return mesh; };

export const HATS = {
    parti: { icon: '🎉', name: 'PARTİ KÜLAHI', price: 30000, build: g => {
        const m = texMat('parti', 128, 64, (x, w, h) => { ['#f43f5e', '#facc15', '#22c55e', '#38bdf8'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + 32, 0); x.lineTo(i * 32 + 48, h); x.lineTo(i * 32 + 16, h); x.fill(); }); x.fillStyle = '#f43f5e'; x.beginPath(); x.moveTo(0, h); x.lineTo(16, h); x.lineTo(0, 0); x.fill(); });
        g.add(cyl(0.01, 0.285, 0.56, m, 0.74), ring(0.28, 0.02, '#f8fafc', 0.47), ball(0.06, '#facc15', 0, 1.03));
    } },
    bere: { icon: '🧶', name: 'YÜN BERE', price: 40000, build: g => {
        const m = texMat('bere', 32, 64, (x, w, h) => { for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? '#f8fafc' : '#1d4ed8'; x.fillRect(0, i * 11, w, 11); } x.fillStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i < w; i += 4) x.fillRect(i, 0, 1.5, h); });
        g.add(dome(0.285, m, 0.49, 0.95), ring(0.275, 0.05, '#1e3a8a', 0.49), ball(0.075, '#f8fafc', 0, 0.8));
    } },
    noel: { icon: '🎅', name: 'KIRMIZI KIŞ KÜLAHI', price: 50000, build: g => {
        const c = cyl(0.03, 0.27, 0.5, '#c81e1e', 0.74); bend(c, v => { const k = Math.max(0, (v.y + 0.25) / 0.5); v.x += k * k * 0.2; v.y -= k * k * 0.06; });
        g.add(c, ring(0.27, 0.055, '#f8fafc', 0.49), ball(0.075, '#f8fafc', 0.21, 0.94));
    } },
    asci: { icon: '👨‍🍳', name: 'AŞÇI ŞAPKASI', price: 60000, build: g => {
        g.add(cyl(0.275, 0.27, 0.2, '#f1f5f9', 0.56)); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.add(ball(0.15, '#f8fafc', Math.sin(a) * 0.17, 0.75, Math.cos(a) * 0.17, 0.85)); } g.add(ball(0.19, '#f8fafc', 0, 0.82, 0, 0.8));
    } },
    hasir: { icon: '👒', name: 'HASIR ŞAPKA', price: 70000, build: g => {
        const m = texMat('hasir', 64, 64, (x, w, h) => { x.fillStyle = '#e3bd68'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(120,80,20,.45)'; for (let i = -64; i < 64; i += 8) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 64, 64); x.moveTo(i + 64, 0); x.lineTo(i, 64); x.stroke(); } });
        g.add(cyl(0.47, 0.49, 0.025, m, 0.5), cyl(0.21, 0.275, 0.24, m, 0.62), cyl(0.262, 0.28, 0.06, '#b91c1c', 0.545));
    } },
    kasket: { icon: '🧢', name: 'KASKET', price: 80000, build: g => {
        const m = texMat('kasket', 64, 64, (x, w, h) => { x.fillStyle = '#6b6256'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(40,34,28,.45)'; for (let i = 0; i < 8; i += 2) { x.fillRect(i * 8, 0, 5, h); x.fillRect(0, i * 8, w, 5); } x.fillStyle = 'rgba(240,220,180,.16)'; for (let i = 1; i < 8; i += 2) { x.fillRect(i * 8 + 2, 0, 1.5, h); x.fillRect(0, i * 8 + 2, w, 1.5); } });
        const d = dome(0.3, m, 0.47, 0.62); d.scale.x = 1.04; d.scale.z = 1.1; const s = cyl(0.27, 0.27, 0.03, m, 0.475, { z: 0.13 }); s.scale.set(0.86, 1, 0.98); s.rotation.x = 0.14;
        g.add(d, s, ball(0.03, '#4b4238', 0, 0.655));
    } },
    silindir: { icon: '🎩', name: 'SİLİNDİR ŞAPKA', price: 90000, build: g => { const b = bend(cyl(0.4, 0.4, 0.028, '#1c1c22', 0.5), v => { v.y += Math.pow(Math.abs(v.x) / 0.4, 3) * 0.06; }); g.add(b, cyl(0.285, 0.27, 0.46, '#1c1c22', 0.72), cyl(0.274, 0.275, 0.08, '#b91c1c', 0.56)); } },
    kovboy: { icon: '🤠', name: 'KOVBOY ŞAPKASI', price: 120000, build: g => {
        const b = bend(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.026, 36, 1), mat('#8a5a2b')), v => { v.y += Math.pow(Math.abs(v.x) / 0.5, 2.2) * 0.17 - Math.pow(Math.abs(v.z) / 0.5, 2) * 0.05; }); b.position.y = 0.5; b.castShadow = true;
        const c = bend(cyl(0.21, 0.275, 0.3, '#8a5a2b', 0.64), v => { if (v.y > 0) v.y -= (1 - Math.min(1, Math.abs(v.x) / 0.21)) * 0.1; }); g.add(b, c, cyl(0.266, 0.28, 0.05, '#3f2712', 0.535));
    } }
};
export const CAPES = {
    kirmizi: { name: 'KIRMIZI PELERİN', price: 150000, col: ['#b91c1c', '#facc15'] },
    mor: { name: 'MOR PELERİN', price: 150000, col: ['#6d28d9', '#fbbf24'] },
    gece: { name: 'GECE PELERİNİ', price: 180000, col: ['#111827', '#94a3b8'] }
};
// Takım: [ceket, koyu parçalar, kravat]
export const SUITS = {
    siyah: { name: 'SİYAH TAKIM', price: 40000, col: ['#26272d', '#17181c', '#b91c1c'] },
    beyaz: { name: 'BEYAZ TAKIM', price: 40000, col: ['#ddd8cd', '#bfb8aa', '#111827'] },
    yesil: { name: 'YEŞİL TAKIM', price: 50000, col: ['#2f7350', '#205239', '#facc15'] },
    mor: { name: 'MOR TAKIM', price: 50000, col: ['#6b46a8', '#4c3179', '#f8fafc'] },
    turuncu: { name: 'TURUNCU TAKIM', price: 60000, col: ['#cc651f', '#994813', '#1e293b'] },
    altin: { name: 'ALTIN TAKIM', price: 300000, col: ['#d9a51c', '#a87a0f', '#7f1d1d'] }
};
export const HAMMERS = { altin: { icon: '🔨', name: 'ALTIN BALYOZ', col: { '#374151': '#d4a017', '#9ca3af': '#fde68a' } } };   // ödül: gizli kedilerin hepsi

const BASE = ['#43546e', '#334259', '#1e3a8a'];
// Modelin takım ve balyoz parçaları bir kez işaretlenir (renk malzemeleri paylaşılıyor, parça sonradan tanınamaz)
function tag(m) {
    if (m.tagged) return; m.tagged = true;
    m.root.traverse(o => {
        if (!o.isMesh || Array.isArray(o.material)) return;
        const i = BASE.findIndex(c => o.material === mat(c) || o.material === mat(P2_COLORS[c])); if (i >= 0) o.userData.suit = i;
    });
    m.hammer.traverse(o => { if (o.isMesh) for (const c in HAMMERS.altin.col) if (o.material === mat(c)) o.userData.iron = c; });
}
export function dress(m, w = {}, second = false) {
    tag(m); m.wear = w;
    const S = SUITS[w.suit] ? SUITS[w.suit].col : second ? BASE.map(c => P2_COLORS[c]) : BASE, H = HAMMERS[w.hammer];
    m.root.traverse(o => { if (o.userData.suit !== undefined) o.material = mat(S[o.userData.suit]); });
    m.hammer.traverse(o => { if (o.userData.iron) o.material = mat(H ? H.col[o.userData.iron] : o.userData.iron); });
    // şapka: yüzle birlikte kameraya döner ve aynalanır, hep kafanın ortasında durur
    if (m.hatId !== (w.hat || '')) {
        if (m.hat) { m.faceGroup.remove(m.hat); m.hat = null; }
        m.hatId = w.hat || '';
        if (HATS[w.hat]) { m.hat = new THREE.Group(); m.hat.position.set(-0.07, 0, 0); m.hat.rotation.x = -0.1; HATS[w.hat].build(m.hat); m.faceGroup.add(m.hat); }
        m.face.material.map = m.hat ? getBareHeadTex() : getHeadTex(); m.face.material.needsUpdate = true;
    }
    if (m.capeId !== (w.cape || '')) {
        if (m.cape) { m.torso.remove(m.cape); m.cape.traverse(o => o.geometry && o.geometry.dispose()); m.cape = null; }
        m.capeId = w.cape || '';
        if (CAPES[w.cape]) { m.cape = makeCape(CAPES[w.cape].col); m.torso.add(m.cape); }
    }
}
// --- PELERİN: omuzlardan dize kadar; sırttaki çuval üstünde kalır, etek koşunca havalanır ---
const CW = 7, CH = 9, LEN = 1.02;
const capeMat = {};
function makeCape([c, trim]) {
    const g = new THREE.Group(), key = c + trim;
    const mt = capeMat[key] || (capeMat[key] = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, map: canvasTex(128, 192, (x, w, h) => { const gr = x.createLinearGradient(0, 0, w, 0); x.fillStyle = c; x.fillRect(0, 0, w, h); for (let i = 0; i <= 8; i++) gr.addColorStop(i / 8, i % 2 ? 'rgba(0,0,0,.2)' : 'rgba(255,255,255,.06)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.strokeStyle = trim; x.lineWidth = 9; x.strokeRect(2, -12, w - 4, h + 8); }) }));
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, CW, CH), mt); cloth.castShadow = true; cloth.frustumCulled = false; g.add(cloth);
    g.add(ring(0.17, 0.035, trim, 0.575)); g.userData.cloth = cloth;   // yaka
    waveCape({ m: { cape: g }, vel: null }, 0); return g;
}
export function waveCape(p, dt) {
    const c = p.m.cape; if (!c) return;
    const a = c.userData.cloth.geometry.attributes.position, sp = p.vel ? Math.min(1, Math.hypot(p.vel.x, p.vel.z) / 9) : 0, up = p.vel ? Math.max(-0.4, Math.min(1, -p.vel.y / 14)) : 0;
    c.userData.k = (c.userData.k || 0) + ((sp + Math.max(0, up) * 0.7) - (c.userData.k || 0)) * Math.min(1, dt * 7); c.userData.t = (c.userData.t || 0) + dt * (2 + 9 * sp);
    const lift = c.userData.k, t = c.userData.t;
    for (let j = 0, i = 0; j <= CH; j++) {
        const v = j / CH, low = Math.max(0, v - 0.42) / 0.58, ang = low * (0.12 + 1.25 * lift), y = 0.56 - v * LEN + low * low * LEN * 0.42 * lift, z = -0.17 - v * 0.05 - Math.sin(ang) * low * 0.62;   // üst kısım sırtta düz, etek açılır
        for (let k = 0; k <= CW; k++, i++) { const u = k / CW - 0.5, w = 0.5 + 0.42 * v; a.setXYZ(i, u * w, y, z + Math.cos(u * Math.PI) * 0.05 - 0.05 + Math.sin(t + u * 5 + v * 4) * 0.045 * low * (0.4 + lift)); }
    }
    a.needsUpdate = true;
    c.userData.cloth.geometry.computeVertexNormals();
}
