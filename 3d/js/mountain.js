// HIRHIZ 3D — 9. bölümün kapışma alanı: gerçekten yükselen dağlık zemin (yürünür), kayalar, bayraklar, posterler.
// Yükseklik bir ızgaraya pişirilir; hem çizilen ağ hem yürüme (physics.js: type 'terrain', heightAt) aynı ızgarayı okur.
// Meydanın girişi (z > ARENA.z0 - 3) düzdür: kapı, doğuş yeri ve tekrar deneme orada y = 0 bekler.
import * as THREE from '../vendor/three.module.min.js';
import { canvasTex, mat, AABB } from './util.js?v=1.47';
import { ARENA } from './world.js?v=1.47';
import { Sculpt, kitMat, soft } from './sculpt.js?v=1.47';

const X0 = -48, X1 = 48, ZT = ARENA.z0, ZB = -296, ST = 1, NX = (X1 - X0) / ST + 1, NZ = (ZT - ZB) / ST + 1;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; }
const HILLS = [[-10, -203, 2.3, 5], [9.5, -209, 2.0, 4.6], [-8, -227, 1.9, 5], [12, -228, 1.6, 4.5]];
function raw(x, z) {
    const t = ZT - z, a = Math.abs(x), gate = ss(3, 11, t);
    let h = ss(5, 34, t) * 4.2;                                                              // kampa doğru yükselir
    for (const [hx, hz, hh, r] of HILLS) h += hh * Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / (r * r));
    h += (noise(x * 0.32 + 9, z * 0.32) - 0.5) * 0.7;                                         // tümsekler
    h = Math.max(0.02, h * gate);   // meydanın düz zemininin altına inmesin
    const side = Math.max(0, a - 14.5), back = Math.max(0, t - 50.5);                         // yamaçlar ve arkadaki sarp duvar
    const crag = 0.55 + noise(x * 0.16, z * 0.16 + 40) * 0.9, rough = (noise(x * 0.5, z * 0.5) - 0.5) * 3;
    h += Math.min(17, Math.pow(side, 1.35) * 0.62) * crag * ss(-2, 9, t) + (side > 4 ? rough * ss(4, 9, side) * ss(0, 8, t) : 0);
    h += Math.min(19, Math.pow(back, 1.5) * 1.1) * crag + (back > 2 ? rough * ss(2, 6, back) : 0);
    return h;
}
let H = null;
function grid() { if (!H) { H = new Float32Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) H[j * NX + i] = raw(X0 + i * ST, ZT - j * ST); } return H; }
// Çizilen üçgenlerle birebir aynı yükseklik
export function heightAt(x, z) {
    const g = grid(), u = Math.min(NX - 1.001, Math.max(0, (x - X0) / ST)), v = Math.min(NZ - 1.001, Math.max(0, (ZT - z) / ST));
    const i = u | 0, j = v | 0, f = u - i, k = v - j, o = j * NX + i, a = g[o], b = g[o + 1], c = g[o + NX], d = g[o + NX + 1];
    return f + k <= 1 ? a + (b - a) * f + (c - a) * k : d + (c - d) * (1 - f) + (b - d) * (1 - k);
}

function groundTex() {   // çakıllı toprak (iki yönde sarar)
    return canvasTex(256, 256, (g) => {
        g.fillStyle = '#d9d4cb'; g.fillRect(0, 0, 256, 256);
        const dot = (x, y, r, c) => { g.fillStyle = c; for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { g.beginPath(); g.ellipse(x + ox, y + oy, r, r * 0.7, x, 0, 7); g.fill(); } };
        for (let i = 0; i < 70; i++) dot(Math.random() * 256, Math.random() * 256, 14 + Math.random() * 26, i % 2 ? 'rgba(120,100,75,0.12)' : 'rgba(255,250,240,0.14)');
        for (let i = 0; i < 380; i++) { const x = Math.random() * 256, y = Math.random() * 256, r = 0.8 + Math.random() * 2.6; dot(x + 0.8, y + 1, r, 'rgba(50,40,30,0.45)'); dot(x, y, r, ['#c9c2b6', '#a79f93', '#eee9df'][i % 3]); }
    }, { repeat: [1, 1] });
}
export function buildMountain(scene, W, coverRocks) {   // coverRocks: kayaları çizen işlev (dag.js); verilirse zemini ve taşları da dag.js çizer
    const HQ = !!coverRocks;
    if (!HQ) {
    const g0 = grid(), pos = new Float32Array(NX * NZ * 3), col = new Float32Array(NX * NZ * 3), uv = new Float32Array(NX * NZ * 2), idx = [];
    const c = new THREE.Color(), DIRT = new THREE.Color('#8a6b48'), GRASS = new THREE.Color('#6f7f42'), ROCK = new THREE.Color('#8b8580'), DARK = new THREE.Color('#5d5854'), SNOW = new THREE.Color('#f3f6fa');
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
        const o = j * NX + i, x = X0 + i * ST, z = ZT - j * ST, h = g0[o];
        const sl = Math.hypot(g0[j * NX + Math.min(NX - 1, i + 1)] - g0[j * NX + Math.max(0, i - 1)], g0[Math.min(NZ - 1, j + 1) * NX + i] - g0[Math.max(0, j - 1) * NX + i]) / 2, n = noise(x * 0.22 + 3, z * 0.22);
        c.copy(DIRT).lerp(GRASS, ss(0.45, 0.75, n) * 0.8).lerp(ROCK, ss(0.35, 0.95, sl)).lerp(DARK, ss(1.2, 2.6, sl) * (0.4 + 0.6 * hash(i, j))).lerp(SNOW, ss(13, 18, h + n * 4) * (1 - ss(1.4, 2.6, sl)));
        c.multiplyScalar(0.9 + hash(i * 3, j) * 0.18);
        pos.set([x, h, z], o * 3); col.set([c.r, c.g, c.b], o * 3); uv.set([(x + Math.sign(x) * h * 0.8) / 4, (z - h * 0.8) / 4], o * 2);   // dik yüzeyde doku uzamasın
        if (i < NX - 1 && j < NZ - 1) idx.push(o, o + 1, o + NX, o + 1, o + NX + 1, o + NX);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: groundTex(), vertexColors: true })); m.receiveShadow = true; scene.add(m);
    }
    const a = new AABB(X0, -3, ZB, X1, -0.05, ZT, 'terrain'); a.heightAt = heightAt; W.solids.push(a); W.terrain = heightAt;
    // Kapışma sırasında siper ve basamak olan kayalar: [x, z, en, derinlik, zeminden boy]
    const S = new Sculpt(), R = [[-5.5, -198, 2.6, 2.2, 1.3], [6.5, -200.5, 2.4, 2.4, 1.5], [0.5, -210.5, 3.0, 2.0, 1.2], [-13.5, -214, 2.6, 2.6, 1.7], [14, -218, 2.6, 2.8, 1.6], [-4.5, -219, 2.2, 2.0, 1.1], [5.5, -231, 2.6, 2.2, 1.4]];
    W.rocks = [];
    const cover = [], G = [soft(0.42, 14, 9), soft(0.5, 12, 8), soft(0.36, 12, 9)];
    G.forEach((q, k) => { const p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + (noise(x * 5 + k * 9, y * 5 + z * 7) - 0.5) * 0.2; p.setXYZ(i, x * n, y > 0.42 ? y : y * n, z * n); } q.computeVertexNormals(); });
    R.forEach(([x, z, w, d, h], i) => {
        const lo = Math.min(heightAt(x - w / 2, z), heightAt(x + w / 2, z), heightAt(x, z - d / 2), heightAt(x, z + d / 2)) - 0.4, top = heightAt(x, z) + h;
        if (HQ) cover.push([x, lo, z, w, top - lo, d]);
        else S.add(G[i % 3], ['#8f8982', '#7d7770', '#9a938a'][i % 3], [w * 1.06, top - lo, d * 1.06], [x, (top + lo) / 2, z], { tex: 'stone' });
        if (!HQ) S.add('softBox', '#6f6962', [w * 0.45, h * 0.5, d * 0.4], [x + w * 0.55, heightAt(x + w * 0.55, z + d * 0.4) + h * 0.12, z + d * 0.4], { rot: [0.2, i, 0.1], tex: 'stone' });
        W.solids.push(new AABB(x - w / 2, lo, z - d / 2, x + w / 2, top, z + d / 2, 'solid')); W.rocks.push([x, z, Math.max(w, d) / 2 + 0.55]);
    });
    if (HQ) { coverRocks(scene, cover); return S; }
    // yamaçlarda iri kayalar, yerde taşlar
    for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, x = s * (18.5 + hash(i, 1) * 15), z = -188 - hash(i, 2) * 62, k = 1 + hash(i, 3) * 2.6; S.add(G[i % 3], ['#7d7770', '#8f8982', '#6b655f'][i % 3], [k * 1.3, k, k * 1.1], [x, heightAt(x, z) - k * 0.08, z], { rot: [hash(i, 4) * 0.6, hash(i, 5) * 6, 0], tex: 'stone' }); }
    for (let i = 0; i < 90; i++) { const x = (hash(i, 6) - 0.5) * 34, z = -188 - hash(i, 7) * 47, k = 0.12 + hash(i, 8) * 0.25; S.add('softBox', i % 2 ? '#a09a91' : '#79736c', [k * 1.4, k, k], [x, heightAt(x, z) + k * 0.15, z], { rot: [0, i, 0.2] }); }
    return S;   // level9.js kampı da buna ekler, sonra mesh() yapar
}
// Canavar kayaların içinden geçmesin; ayağı yere bassın
export function settle(b, W) {
    if (!W || !W.terrain) return;
    for (const [x, z, r] of W.rocks) { const dx = b.pos.x - x, dz = b.pos.z - z, d = Math.hypot(dx, dz) || 0.01; if (d < r) { b.pos.x = x + dx / d * r; b.pos.z = z + dz / d * r; } }
    b.pos.y = W.terrain(b.pos.x, b.pos.z);
}

// --- BAYRAKLAR: kırmızı-beyaz-yeşil, ortada 21 ışınlı güneş. Hepsi iki ortak ağı paylaşır; dalga tek yerde hesaplanır ---
function flagTex() {
    return canvasTex(384, 256, (g, w, h) => {
        ['#e3262e', '#ffffff', '#1f8a3b'].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * h / 3, w, h / 3 + 1); });
        g.fillStyle = '#fcc419'; g.beginPath();
        for (let i = 0; i < 42; i++) { const a = -Math.PI / 2 + i * Math.PI / 21, r = i % 2 ? 40 : 66; g.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); }
        g.fill(); g.beginPath(); g.arc(w / 2, h / 2, 41, 0, 7); g.fill();
        const s = g.createLinearGradient(0, 0, 40, 0); s.addColorStop(0, 'rgba(0,0,0,0.25)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(0, 0, 40, h);
    });
}
export function makeFlags(scene, W, S, list) {   // list: [x, y, z, direk boyu, bayrak eni, yön]
    const geos = [0, 1].map(() => new THREE.PlaneGeometry(1, 2 / 3, 14, 6).translate(0.5, 0, 0)), base = geos[0].attributes.position.array.slice();
    const m = new THREE.MeshLambertMaterial({ map: flagTex(), side: THREE.DoubleSide });
    list.forEach(([x, y, z, len, w, yaw = 0], i) => {
        S.add('cyl', '#6b4a2b', [0.1, len, 0.1], [x, y + len / 2, z], { tex: 'wood' }); S.add('ball', '#d6b13a', [0.18, 0.18, 0.18], [x, y + len + 0.05, z]);
        const f = new THREE.Mesh(geos[i % 2], m); f.scale.set(w, w, w); f.position.set(x, y + len - w / 3 - 0.08, z); f.rotation.y = yaw; f.castShadow = true; scene.add(f);
    });
    W.movers.push((dt, t) => geos.forEach((g, k) => {
        const p = g.attributes.position, a = p.array;
        for (let i = 0; i < a.length; i += 3) { const u = base[i], ph = u * 7 - t * 5.5 + k * 2; a[i + 2] = Math.sin(ph) * 0.09 * u + Math.sin(ph * 0.6 + base[i + 1] * 4) * 0.05 * u; a[i + 1] = base[i + 1] - 0.05 * u * u + Math.sin(ph * 0.5) * 0.02 * u; }
        p.needsUpdate = true; g.computeVertexNormals();
    }));
}

// --- KAMP POSTERİ: "ŞEF BIYIK" (kurgusal karikatür; gerçek bir kişi değildir) ---
function posterTex(bg) {
    return canvasTex(384, 512, (g, W, H) => {
        const el = (x, y, rx, ry, c, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill(); };
        const line = (c, w, f) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); f(); g.stroke(); };
        for (let i = 0; i < 24; i++) { g.fillStyle = bg[i % 2]; g.beginPath(); g.moveTo(192, 210); g.arc(192, 210, 420, i * Math.PI / 12, (i + 1.03) * Math.PI / 12); g.fill(); }   // ışın demeti
        g.save(); g.beginPath(); g.rect(0, 0, W, 436); g.clip();
        el(192, 480, 186, 120, '#7a2e2a'); [-1, 1].forEach(q => { el(192 + q * 128, 400, 46, 16, '#d6a62a', q * 0.35); for (let i = 0; i < 6; i++) line('#b98a1c', 6, () => { g.moveTo(192 + q * (100 + i * 12), 404 + i * 4); g.lineTo(192 + q * (102 + i * 12), 426 + i * 4); }); });   // ceket, apoletler
        [0, 1, 2].forEach(i => { el(92 + i * 26, 426, 10, 10, ['#facc15', '#e5e7eb', '#f59e0b'][i]); });   // madalyalar
        el(62, 220, 24, 34, '#e2946c'); el(322, 220, 24, 34, '#e2946c'); el(62, 222, 12, 20, '#c4734f'); el(322, 222, 12, 20, '#c4734f');   // kepçe kulaklar
        el(322, 258, 8, 8, '#facc15');   // küpe
        el(192, 300, 134, 98, '#eea27a'); el(192, 190, 118, 138, '#eea27a'); el(192, 372, 74, 26, '#d98a63');   // yumurta kafa, gıdı
        el(150, 92, 34, 18, 'rgba(255,255,255,0.45)', -0.5);   // parlayan kel
        [-16, 0, 16].forEach(d => line('#c2571b', 5, () => { g.moveTo(192 + d * 0.4, 56); g.quadraticCurveTo(192 + d, 30, 192 + d * 2.2, 22); }));   // üç tel saç
        line('#c2571b', 15, () => { g.moveTo(112, 158); g.lineTo(168, 176); }); line('#c2571b', 15, () => { g.moveTo(222, 160); g.quadraticCurveTo(250, 138, 282, 156); });
        el(142, 206, 27, 25, '#fff'); el(150, 210, 10, 11, '#2563eb'); el(150, 210, 5, 6, '#111'); el(153, 206, 3, 3, '#fff');
        line('#1f2937', 9, () => { g.moveTo(78, 118); g.lineTo(312, 212); }); el(248, 206, 38, 34, '#1f2937'); el(240, 196, 12, 7, 'rgba(255,255,255,0.2)', -0.5);   // göz bandı
        line('#b9603f', 5, () => { g.moveTo(92, 246); g.lineTo(128, 286); }); [0, 1, 2].forEach(i => line('#b9603f', 4, () => { g.moveTo(96 + i * 12, 264 + i * 10); g.lineTo(108 + i * 12, 254 + i * 10); }));   // yara izi
        el(192, 340, 46, 20, '#7f1d1d'); g.fillStyle = '#fff'; g.fillRect(160, 326, 64, 13); g.fillStyle = '#facc15'; g.fillRect(196, 326, 14, 13);   // sırıtış, altın diş
        [-1, 1].forEach(q => {   // uçları kıvrık kocaman turuncu bıyık
            g.fillStyle = '#d9641e'; g.beginPath(); g.moveTo(192, 286); g.bezierCurveTo(192 + q * 50, 262, 192 + q * 100, 326, 192 + q * 146, 288); g.bezierCurveTo(192 + q * 130, 350, 192 + q * 50, 348, 192, 316); g.fill();
            line('#d9641e', 13, () => g.arc(192 + q * 140, 268, 21, q > 0 ? 1.4 : 1.74, q > 0 ? -2.4 : 5.54, q > 0));
            line('#a8460f', 3, () => { g.moveTo(192 + q * 14, 300); g.quadraticCurveTo(192 + q * 70, 312, 192 + q * 120, 312); });
        });
        el(192, 258, 40, 34, '#e0705a'); el(180, 246, 12, 8, 'rgba(255,255,255,0.45)', -0.5);   // koca kırmızı burun
        g.restore();
        g.fillStyle = '#1b1b1d'; g.fillRect(0, 436, W, 76); g.fillStyle = '#fcc419'; g.font = 'bold 54px Impact, Arial Black, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ŞEF BIYIK', W / 2, 479);
        g.strokeStyle = 'rgba(60,45,25,0.7)'; g.lineWidth = 8; g.strokeRect(4, 4, W - 8, H - 8);
        for (let i = 0; i < 20; i++) { g.fillStyle = `rgba(70,50,25,${Math.random() * 0.1})`; g.beginPath(); g.ellipse(Math.random() * W, Math.random() * H, 10 + Math.random() * 40, 4 + Math.random() * 14, Math.random() * 3, 0, 7); g.fill(); }   // hava yıpratması
    });
}
export function makePosters(scene, S, list) {   // list: [x, z, yön, boy, direkli mi, y?]
    const mats = [['#ffe27a', '#e0a51c'], ['#f7f3e6', '#c9bfa3']].map(b => new THREE.MeshLambertMaterial({ map: posterTex(b), side: THREE.DoubleSide }));
    list.forEach(([x, z, yaw, h, posts, y], i) => {
        const w = h * 0.75, g = y !== undefined ? y : heightAt(x, z), cy = g + (posts ? 1.0 : 0) + h / 2, B = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, cy, z);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mats[i % 2]); m.applyMatrix4(new THREE.Matrix4().copy(B).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.05))); m.castShadow = true; scene.add(m);
        S.at(B); [-1, 1].forEach(s => S.add('box', '#6b4a2b', [0.1, posts ? h + 2.6 : h + 0.1, 0.1], [s * (w / 2 + 0.03), posts ? -0.75 : 0, 0], { tex: 'wood' }));
        [-1, 1].forEach(s => S.add('box', '#7d5733', [w + 0.2, 0.1, 0.1], [0, s * (h / 2 + 0.02), 0], { tex: 'wood' })); S.at(null);
    });
}
export { mat, kitMat };
