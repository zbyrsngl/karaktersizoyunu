// HIRHIZ 3D — 3. bölümün dünyası: gün batımında Boğaz. Ahşap evli sokak → sahil yolu (solda deniz, cami, köprü, karşı kıyı;
// sağda yamaçta köşkler) → mermer avlu ve ışıklandırılmış saray gibi villa. Ölçüler ve çarpışmalar world.js / streets.js'te.
// Deniz: gökyüzü dokusunu yansıtır; karşı kıyı, köprü ve cami suyun altına ters bir kopyayla yansır (sahne ikinci kez çizilmez).
import * as THREE from '../vendor/three.module.min.js';
import { G } from './state.js?v=1.42';
import { canvasTex, fitText } from './util.js?v=1.42';
import { bakeSky, skyDome, rockTexture } from './canyon.js?v=1.42';
import { makeSmoke } from './jets.js?v=1.42';
import { LOOK, bakeStatic, patchLook, lookFrame, roundGeo } from './look.js?v=1.42';
import { slot, camBox, camBoxes, Paint, Mesher, std, ground, litGlass, GLASSW, wall, clothMesh, flagTR, treeGeo, foliageMat, leafTex, addAll, mx, CYL, rr, pick, reseed, rnd as R, T, HQ } from './taksim.js?v=1.42';
import { VATAN, mats as nightMats, flood, streetLamp, shopSign, policeLights, makeHalo, haloFrame, ex } from './vatan.js?v=1.42';

const COARSE = matchMedia('(pointer: coarse)').matches;
const SUN = new THREE.Vector3(-0.50, 0.30, -0.81).normalize();
const HW = 8, EXT = 100, SHORE = 22, SQUARE = -184, END = -236, QUAY = -11.2, QUAY2 = -21.4, SEA = -1.3;
const CYL6 = new THREE.CylinderGeometry(1, 1, 1, 7), SPH = new THREE.SphereGeometry(1, 16, 11), CONE = new THREE.ConeGeometry(1, 1, 18), DOME = new THREE.SphereGeometry(1, 28, 12, 0, 6.2832, 0, 1.571);
const OPEN = [[-30, 14], [-110, 14], [-151, 14]];          // level3.js sahnelerinin yeri: buralarda ön sıra köşk yok
export const LEAF = new THREE.IcosahedronGeometry(1, 0), BUSH = new THREE.IcosahedronGeometry(1, 1);
const cc = new THREE.Color(), light = (c, k) => '#' + cc.set(c).lerp(new THREE.Color('#fffaf0'), k).getHexString();

// ------------------------------------------------------------------ MALZEMELER
let M = null;
function mats() {
    if (M && M.wooden) return M;
    M = nightMats(); const S = COARSE ? 512 : 1024;
    {   // Arnavut kaldırımı: yuvarlatılmış bazalt küpler
        const p = new Paint(S, S, '#2f2a28', 30, 0.95), n = 16, c = S / n, u = c / 64;
        for (let y = 0; y < n; y++) for (let x = -1; x < n; x++) {
            const X = x * c + (y % 2) * c / 2 + rr(-2, 2), Y = y * c + rr(-1.5, 1.5), k = 0.8 + R() * 0.4, w = R() < 0.2 ? 14 : 0;
            for (let q = 0; q < 4; q++) { const e = (3 + q * 2.6) * u; p.path(g => g.roundRect(X + e, Y + e, c - e * 2, c - e * 2, (11 - q * 2) * u), q < 3 ? null : `rgb(${(122 + w) * k | 0},${(112 + w / 2) * k | 0},${106 * k | 0})`, 95 + q * 42, 0.75 - q * 0.1); if (q === 0) p.path(g => g.roundRect(X + e, Y + e, c - e * 2, c - e * 2, 11 * u), `rgb(${96 * k | 0},${88 * k | 0},${84 * k | 0})`, null, null); }
        }
        M.cobble = ground(p.noise(0.12, 0.12, S / 16, 16).mats(2.6 * c / 64), 0.75); M.cobble.envMapIntensity = 0.75;
    }
    {   // mermer avlu
        const p = new Paint(S, S, '#8d867c', 90, 0.5), n = 4, c = S / n;
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = (x + y) % 2; p.rect(x * c + 2, y * c + 2, c - 4, c - 4, k ? '#d9cfc2' : '#b9a99a', 150, 0.24); for (let i = 0; i < 7; i++) { p.C.strokeStyle = `rgba(${k ? '120,105,95' : '235,225,212'},${0.1 + R() * 0.3})`; p.C.lineWidth = 0.6 + R() * 2.4; p.C.save(); p.C.beginPath(); p.C.rect(x * c + 2, y * c + 2, c - 4, c - 4); p.C.clip(); p.C.beginPath(); let X = x * c + R() * c, Y = y * c; p.C.moveTo(X, Y); for (let j = 0; j < 7; j++) { X += rr(-0.12, 0.16) * c; Y += c / 6; p.C.lineTo(X, Y); } p.C.stroke(); p.C.restore(); } }
        M.marble = ground(p.noise(0.02, 0.07, S / 8, 3).mats(0.8), 0.6); M.marble.envMapIntensity = 0.9;
    }
    M.wooden = WOOD.map((f, i) => litGlass(std(f().mats(2.4, { vertexColors: true })), 0.42 + i * 0.05));
    M.villa = VILLA.map((f, i) => litGlass(std(f().mats(2.4, { vertexColors: true })), 0.34));
    M.palace = flood(litPalace(std(palaceTile().mats(2.6, { vertexColors: true }))), '1.15,.70,.36', 0, 0.075, 'pal');
    M.stoneF = flood(std({ ...pickMaps(M.ashlar), vertexColors: true }), '1.0,.62,.34', 0, 0.06, 'sto');
    M.bridge = std({ vertexColors: true, roughness: 0.55, metalness: 0.3 });
    M.hill = std({ vertexColors: true, roughness: 1, metalness: 0 });
    M.leafB = foliageMat({ vertexColors: true, color: '#b4c48c' }, '.02');
    M.wake = new THREE.MeshBasicMaterial({ color: '#ffd9b0', transparent: true, opacity: 0.28, depthWrite: false });
    return M;
}
const pickMaps = m => ({ map: m.map, normalMap: m.normalMap, roughnessMap: m.roughnessMap, metalnessMap: m.metalnessMap, roughness: 1, metalness: 1 });
function litPalace(m) { m.userData.lit = true; return m; }
const W = 384, H = 384;
const siding = (p, c, dark) => { for (let y = 0; y < 24; y++) { p.rect(0, y * 16, W, 14, c, 150 + (y % 2) * 6, 0.75); p.rect(0, y * 16 + 13, W, 3, dark, 70, 0.9); for (let i = 0; i < 3; i++) p.rect(R() * W, y * 16, 2, 14, dark, 110, null); } };
const frame = (p, x, y, w, h, cap) => {   // oymalı ahşap pencere
    p.rect(x - 16, y - 16, w + 32, h + 34, '#fbf7ec', 195, 0.6); GLASSW(p, x, y, w, h, 2, 2); p.rect(x - 24, y + h + 10, w + 48, 14, '#fffdf4', 230, 0.6);
    if (cap) { p.path(g => { g.moveTo(x - 26, y - 14); g.quadraticCurveTo(x + w / 2, y - 58, x + w + 26, y - 14); }, '#fffdf4', 225, 0.6); p.path(g => g.arc(x + w / 2, y - 24, 7, 0, 7), '#cbbf9f', 150, 0.7); } else p.rect(x - 24, y - 28, w + 48, 14, '#fffdf4', 225, 0.6);
};
const WOOD = [
    () => { const p = new Paint(W, H, '#e8e0d0', 140, 0.8); siding(p, '#ece4d6', '#b9ae9a'); frame(p, 62, 88, 92, 196, true); frame(p, 230, 88, 92, 196, true); p.rect(0, 0, 14, H, '#fbf7ec', 205, 0.7); p.rect(0, H - 22, W, 22, '#fbf7ec', 220, 0.7); for (let i = 0; i < 16; i++) p.path(g => g.arc(12 + i * 24, H - 22, 9, 0, Math.PI), '#fbf7ec', 200, 0.7); return p.noise(0.05, 0.12, 64, 7); },
    () => { const p = new Paint(W, H, '#e8e0d0', 140, 0.8); siding(p, '#e6ddcd', '#a99e8a'); for (const x of [36, 156, 276]) frame(p, x, 74, 72, 220, false); p.rect(0, H - 26, W, 26, '#fbf7ec', 215, 0.7); for (let i = 0; i < 12; i++) p.rect(i * 32 + 8, H - 22, 16, 16, '#d8cfbc', 160, 0.7); return p.noise(0.05, 0.12, 64, 7); },
    () => { const p = new Paint(W, H, '#e2d8c6', 140, 0.8); siding(p, '#e9e1d2', '#b1a691'); frame(p, 128, 64, 128, 236, true); [70, 280].forEach(x => { p.rect(x, 60, 40, 244, '#6d7f6a', 180, 0.7); for (let i = 0; i < 20; i++) p.rect(x + 4, 66 + i * 12, 32, 4, '#4b5b49', 130, null); }); p.rect(0, H - 20, W, 20, '#fbf7ec', 215, 0.7); return p.noise(0.05, 0.12, 64, 7); }
];
const VILLA = [
    () => { const p = new Paint(W, H, '#efe7d8', 130, 0.88); const arch = (x, y, w, h) => g => { g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); }; for (const x of [44, 212]) { p.path(arch(x - 14, 66, 156, 250), '#fbf6ea', 190, 0.75); p.path(arch(x, 82, 128, 222), '#1d2831', 40, 0.08, 0.75); p.rect(x + 60, 82, 8, 222, '#efe8d8', 120, 0.6); p.rect(x, 160, 128, 8, '#efe8d8', 120, 0.6); p.rect(x - 20, 306, 168, 14, '#fffaf0', 225, 0.75); } p.rect(0, H - 24, W, 24, '#fbf6ea', 215, 0.8); return p.noise(0.04, 0.12, 64, 8); },
    () => { const p = new Paint(W, H, '#eadfce', 130, 0.88); for (const x of [40, 210]) { p.rect(x - 12, 74, 158, 236, '#fbf6ea', 185, 0.75); GLASSW(p, x, 86, 134, 212, 3, 2); p.rect(x - 20, 58, 174, 18, '#fffaf0', 225, 0.75); p.rect(x - 18, 308, 170, 14, '#fffaf0', 225, 0.75); } for (let y = 0; y < 8; y++) p.rect(0, y * 48, 20, 44, '#f6efe0', 190, 0.8); p.rect(0, H - 20, W, 20, '#fbf6ea', 215, 0.8); return p.noise(0.04, 0.12, 64, 8); }
];
function palaceTile() {   // saray cephesi: çift sütun, kemerli yüksek pencere, kabartma çelenk (5 m × 6 m)
    const p = new Paint(512, 614, '#e9dfcc', 130, 0.8), arch = (x, y, w, h) => g => { g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); };
    for (let y = 0; y < 11; y++) p.rect(0, y * 56, 512, 3, '#cdbfa6', 95, null);
    p.path(arch(136, 96, 240, 430), '#fbf4e4', 190, 0.7); p.path(arch(160, 122, 192, 392), '#1d2831', 35, 0.08, 0.75); const g = p.C.createLinearGradient(0, 122, 0, 514); g.addColorStop(0, 'rgba(255,214,150,.75)'); g.addColorStop(1, 'rgba(235,170,95,.55)'); p.C.fillStyle = g; p.C.beginPath(); arch(160, 122, 192, 392)(p.C); p.C.fill();
    [251, 208, 300].forEach((x, i) => p.rect(x, 122, i ? 6 : 10, 392, '#fbf4e4', 120, 0.6)); [218, 330, 430].forEach(y => p.rect(160, y, 192, 8, '#fbf4e4', 120, 0.6));
    for (const x of [22, 74, 392, 444]) { p.rect(x, 70, 40, 470, '#fff8ea', 205, 0.65); for (let i = 0; i < 4; i++) p.rect(x + 5 + i * 9, 100, 4, 410, '#d3c6ac', 150, null); p.rect(x - 6, 52, 52, 26, '#fffaf0', 235, 0.65); p.rect(x - 6, 534, 52, 22, '#fffaf0', 235, 0.65); }
    for (let i = 0; i < 11; i++) { const a = Math.PI * (0.1 + i * 0.08); p.path(q => q.arc(256 - Math.cos(a) * 150, 220 - Math.sin(a) * 148, 9, 0, 7), '#fffaf0', 235, 0.7); } p.path(q => q.ellipse(256, 74, 30, 20, 0, 0, 7), '#fffaf0', 240, 0.7);
    p.rect(0, 0, 512, 34, '#fffaf0', 235, 0.7); p.rect(0, 34, 512, 5, '#a8997e', 60, null); for (let i = 0; i < 16; i++) p.rect(i * 32 + 6, 14, 20, 16, '#d9ccb2', 170, null); p.rect(0, 572, 512, 42, '#fbf4e4', 220, 0.7);
    return p.noise(0.03, 0.09, 64, 6);
}

// ------------------------------------------------------------------ EVLER
const PASTEL = ['#e9b9a4', '#e8d9a2', '#a9c4bd', '#d9e0dc', '#c98f86', '#b7c39a', '#e7ddcb', '#9fb2c6', '#dba06a'];
export function gable(S, x0, x1, z0, z1, y, h, axis, eave = 0.55) {   // beşik çatı; axis 'x': alınlık caddeye bakar
    const a = x0 - eave, b = x1 + eave, c = z0 - eave, d = z1 + eave;
    if (axis === 'x') { const m = (z0 + z1) / 2, k = Math.hypot(h, (d - c) / 2), n1 = [0, (d - c) / 2 / k, h / k]; S.quad('tile', [a, y, d], [b, y, d], [b, y + h, m], [a, y + h, m], n1, (b - a) / 2, k / 2); const q = 0.05; S.quad('plain', [a, y - q, d], [a, y + h - q, m], [b, y + h - q, m], [b, y - q, d], [0, -1, 0], 2, 2, '#e9dfca'); S.quad('plain', [a, y - q, c], [b, y - q, c], [b, y + h - q, m], [a, y + h - q, m], [0, -1, 0], 2, 2, '#e9dfca'); S.quad('tile', [b, y, c], [a, y, c], [a, y + h, m], [b, y + h, m], [0, n1[1], -n1[2]], (b - a) / 2, k / 2);
        const tri = (x, n, col) => { const B = S.get('plain'), i = B.p.length / 3; cc.set(col); [[x, y, z0], [x, y, z1], [x, y + h * 0.97, m]].forEach(q => { B.p.push(...q); B.n.push(n, 0, 0); B.c.push(cc.r, cc.g, cc.b); B.u.push(q[2] * 0.5, q[1] * 0.5); }); B.i.push(...(n > 0 ? [i, i + 2, i + 1] : [i, i + 1, i + 2])); return tri; }; tri(x0, -1, '#f3ebdc'); tri(x1, 1, '#f3ebdc');
        [a, b].forEach(x => { [[c, m], [d, m]].forEach(([p, q]) => { const L = Math.hypot(h, q - p), an = Math.atan2(h, q - p); S.geo('plain', new THREE.BoxGeometry(0.12, 0.24, L), mx(x, y + h / 2, (p + q) / 2, 0, 1, 1, 1, -an), '#fffaf0'); }); });
    } else { const i = Math.min(x1 - x0, z1 - z0) * 0.42, C = [[a, y, d], [b, y, d], [b, y, c], [a, y, c]], U = [[x0 + i, y + h, z1 - i], [x1 - i, y + h, z1 - i], [x1 - i, y + h, z0 + i], [x0 + i, y + h, z0 + i]], N = [[0, 0.85, 0.5], [0.5, 0.85, 0], [0, 0.85, -0.5], [-0.5, 0.85, 0]]; for (let q = 0; q < 4; q++) S.quad('tile', C[q], C[(q + 1) % 4], U[(q + 1) % 4], U[q], N[q], (q % 2 ? d - c : b - a) / 2, 2); S.quad('tile', U[0], U[1], U[2], U[3], [0, 1, 0], 2, 2); }
    S.box('plain', a, b, y - 0.16, y, c, d, '#fffaf0', 2);
}
const faces = (S, k, x0, x1, z0, z1, y0, y1, col, bay, fl) => [[x0, z1, x1, z1, [0, 0, 1]], [x1, z0, x0, z0, [0, 0, -1]], [x1, z1, x1, z0, [1, 0, 0]], [x0, z0, x0, z1, [-1, 0, 0]]].forEach(([a, b, c, d, n]) => wall(S, k, a, b, c, d, y0, y1, n, col, bay, fl));
function woodHouse(S, x0, x1, z0, z1, fl, front) {   // Boğaz'ın dar ahşap evi: cumba, oymalı saçak, zeminde dükkân
    const k = 'wooden:' + Math.floor(R() * 3), col = pick(PASTEL), out = front === 'X' ? 1 : front === 'x' ? -1 : 0, G0 = out ? 3.9 : 0, h = G0 + fl * 3.3, fx = out > 0 ? x1 : x0, L = z1 - z0;
    faces(S, k, x0, x1, z0, z1, G0, h, col, 3.3, 3.3); camBox(x0, x1, z0, z1, h);
    if (out) {
        wall(S, 'shop', fx, out > 0 ? z1 : z0, fx, out > 0 ? z0 : z1, 0, G0 - 0.05, [out, 0, 0], pick(['#8c5a4a', '#5d7f74', '#e4dccb', '#54607a', '#7b4d3a']), Math.max(3, L / Math.round(L / 3.6)), G0); 
        [['Z', x0, z1, x1, z1, [0, 0, 1]], ['z', x1, z0, x0, z0, [0, 0, -1]], out > 0 ? ['x', x0, z0, x0, z1, [-1, 0, 0]] : ['X', x1, z1, x1, z0, [1, 0, 0]]].forEach(([, a, b, c, d, n]) => { wall(S, k, a, b, c, d, 0.6, G0, n, col, 3.3, 3.3); wall(S, 'ashlar', a, b, c, d, 0, 0.6, n, '#cbbda2', 2, 2); });   // yan ve arka zemin kat
        S.box('plain', Math.min(fx, fx + out * 0.3), Math.max(fx, fx + out * 0.3), G0 - 0.3, G0, z0, z1, '#fffaf0', 1.5); shopSign(S, -out, fx + out * 0.05, (z0 + z1) / 2, Math.min(4.4, L - 1));
        const a = (z0 + z1) / 2 - Math.min(1.7, L * 0.3), b = (z0 + z1) / 2 + Math.min(1.7, L * 0.3), X = fx + out * 0.95, top = h - (R() < 0.5 ? 3.3 : 0), lo = Math.min(fx, X), hi = Math.max(fx, X);   // cumba
        wall(S, k, X, out > 0 ? b : a, X, out > 0 ? a : b, G0 + 0.3, top, [out, 0, 0], col, 3.4, 3.3); S.box('plain', lo, hi, G0 + 0.3, top, a, b, light(col, 0.15), 1.2, 'zZ'); S.box('plain', lo, hi + 0.1, G0 + 0.05, G0 + 0.3, a - 0.1, b + 0.1, '#fffaf0', 1.5);
        S.box('plain', lo - 0.15, hi + 0.15, top, top + 0.2, a - 0.2, b + 0.2, '#fffaf0', 1.5);
        for (let f = 0; f < fl; f++) if (L > 6) [z0 + (a - z0) / 2, z1 - (z1 - b) / 2].forEach(z => slot(fx, G0 + f * 3.3, z, out, 0.6, 0.4, true)); if (top < h) slot(fx, top + 0.2, (a + b) / 2, out, 1.2, 0.95); slot(X, G0 + 0.02, (a + b) / 2, out, 0.6, 0.4, true);
        if (top < h) { S.quad('railing', [X, top + 0.2, a], [X, top + 0.2, b], [X, top + 1.1, b], [X, top + 1.1, a], [out, 0, 0], 3, 1); }
        // cumbanın altında saksı çiçekleri: küçük yaprak ve çiçek kümeleri
        S.box('wood', Math.min(X, X + out * 0.22), Math.max(X, X + out * 0.22), G0 + 0.32, G0 + 0.52, a + 0.2, b - 0.2, '#8a6a4a', 1); const fc = pick(['#c0566a', '#d98a3a', '#c84a3a', '#d8a0c0']);
        for (let z = a + 0.3; z < b - 0.25; z += 0.16) S.geo('leafB', LEAF, mx(X + out * rr(0.05, 0.2), G0 + rr(0.55, 0.72), z, R() * 6, rr(0.08, 0.15)), R() < 0.4 ? fc : pick(['#7f9a3e', '#6a8a34']));
    }
    gable(S, x0, x1, z0, z1, h, rr(1.7, 2.6), out ? 'x' : 'z');
}
function villa(S, x, z, w, d, fl, y, ter) {   // yamaçtaki köşk: teras, revak, kırma çatı
    const k = R() < 0.35 ? 'wooden:' + Math.floor(R() * 3) : 'villa:' + Math.floor(R() * 2), col = pick(['#f3e6cf', '#eed3b8', '#f6efe2', '#e6c9b0', '#dfe2dc', '#ebd9a8', '#e2b7a4']), x0 = x, x1 = x + d, z0 = z - w / 2, z1 = z + w / 2, h = y + fl * 3.7;
    if (y > 0.2) S.box('ashlar', x0 - ter, x1 + 3, -0.5, y, z0 - 1.6, z1 + 1.6, '#c9bda6', 2.2);
    camBox(x0, x1, z0, z1, h); faces(S, k, x0, x1, z0, z1, y, h, col, 3.6, 3.7); S.box('plain', x0 - 0.2, x1 + 0.2, y + 3.55, y + 3.75, z0 - 0.2, z1 + 0.2, '#fffaf0', 2);
    const pw = Math.min(w * 0.56, 6), X = x0 - Math.min(2.4, ter - 0.6);   // denize bakan revak ve üstünde balkon
    if (ter > 1.6) { const n = 4; for (let i = 0; i < n; i++) S.geo('plain', CYL, mx(X + 0.2, y + 1.75, z - pw / 2 + i * pw / (n - 1), 0, 0.14, 3.5, 0.14), '#fffaf0'); S.box('plain', X, x0, y + 3.5, y + 3.75, z - pw / 2 - 0.3, z + pw / 2 + 0.3, '#fffaf0', 2);
        S.quad('railing', [X + 0.05, y + 3.75, z - pw / 2 - 0.2], [X + 0.05, y + 3.75, z + pw / 2 + 0.2], [X + 0.05, y + 4.65, z + pw / 2 + 0.2], [X + 0.05, y + 4.65, z - pw / 2 - 0.2], [-1, 0, 0], pw, 1); S.box('white', x0 - 0.6, x0 - 0.4, y + 3.38, y + 3.46, z - pw / 3, z + pw / 3, '#fff', 1); }
    gable(S, x0, x1, z0, z1, h, rr(1.8, 2.6), 'z', 0.8); S.box('brick', x1 - 1.8, x1 - 1.1, h, h + 3, z - 1, z - 0.3, '#fff', 1.2);
}
// köşklerin durduğu yamaç
const hillY = (x, z) => { const t = Math.max(0, (x - 25) / 75), n = Math.sin(z * 0.031 + 1) * 5 + Math.sin(z * 0.083 + x * 0.05) * 2.4; return x < 25 ? 0 : 1.5 + Math.pow(Math.min(1, t), 0.8) * (44 + n) + (x > 32 ? n * 0.2 : 0); };

// ------------------------------------------------------------------ DENİZİN ÖTESİ (suda yansıyanlar)
function farShore(S) {   // karşı kıyı: tepeler, evler, camiler
    const col = new THREE.Color(), hy = (u, z) => { const r = Math.min(1, u / 70), n = Math.sin(z * 0.012 + 2) * 12 + Math.sin(z * 0.031) * 7 + Math.sin(z * 0.071 + u * 0.04) * 3; return -1.5 + Math.pow(r, 0.8) * (34 + n); };
    const B = S.get('hill'), nz = 90, nu = 9, z0 = 330, dz = -12, sx = z => -235 - Math.sin(z * 0.009) * 22; const o = B.p.length / 3;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nu; i++) { const z = z0 + j * dz, u = i * 14, y = hy(u, z), n = new THREE.Vector3(hy(u + 4, z) - hy(u - 4 < 0 ? 0 : u - 4, z), 8, -(hy(u, z + 4) - hy(u, z - 4))).normalize(); B.p.push(sx(z) - u, y, z); B.n.push(n.x, n.y, n.z); B.u.push(u * 0.1, z * 0.1); col.set(pick(['#3c4a2c', '#4a5633', '#35432b'])); B.c.push(col.r, col.g, col.b); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, b = a + nu + 1; B.i.push(a, b, a + 1, b, b + 1, a + 1); }
    for (let i = 0; i < (COARSE ? 170 : 300); i++) { const z = rr(-640, 260), u = Math.pow(R(), 1.5) * 92 + 1, x = sx(z) - u, y = hy(u, z), w = rr(8, 15), h = rr(6, 13); wall(S, 'modern', x + 5, z + w / 2, x + 5, z - w / 2, y - 2, y + h, [1, 0, 0], pick(['#c9b7a0', '#d8cbb8', '#b59c88', '#c4a998']), 3.4, 3.4); S.quad('modern', [x - 5, y - 2, z + w / 2], [x + 5, y - 2, z + w / 2], [x + 5, y + h, z + w / 2], [x - 5, y + h, z + w / 2], [0, 0, 1], 3, 3, '#b7a48f'); S.box('plain', x - 5.4, x + 5.4, y + h, y + h + 0.8, z - w / 2 - 0.4, z + w / 2 + 0.4, '#8a4a34', 3, 'XYZ'); if (i % 3 === 0) S.geo('leafB', SPH, mx(x + 9, y + 2, z + w, 0, 5, 5.5, 6), pick(['#3f5722', '#4a6428', '#33431a'])); }
    [[-262, -330, 1.3], [-258, -40, 1], [-270, 120, 1.1]].forEach(([x, z, s]) => mosqueFar(S, x, z, s));
    { const x = -310, z = -200; S.geo('steel', CYL, mx(x, 80, z, 0, 1.4, 110, 1.4)); S.geo('steel', SPH, mx(x, 98, z, 0, 5, 3, 5)); }   // televizyon kulesi
}
function mosqueFar(S, x, z, s) { const m = mx(x, 6, z, 0, s), P = (g, q, c) => S.geo('stoneF', g, m.clone().multiply(q), c || '#d8c8ac'); P(new THREE.BoxGeometry(34, 18, 30), mx(0, 9, 0)); P(CYL, mx(0, 21, 0, 0, 11, 6, 11)); P(DOME, mx(0, 24, 0, 0, 11.4), '#8d9a9b'); [[0, 14], [14, 0], [-14, 0]].forEach(([a, b]) => P(DOME, mx(a, 18, b, 0, 7), '#8d9a9b')); [-1, 1].forEach(e => { P(CYL, mx(20, 22, e * 17, 0, 1.4, 44, 1.4)); P(CYL, mx(20, 34, e * 17, 0, 2.2, 1.6, 2.2)); P(CONE, mx(20, 48.5, e * 17, 0, 1.6, 9, 1.6), '#5f6d70'); }); }
function shoreMosque(S, x, z) {   // kıyıdaki küçük barok cami: rıhtım üstünde, yüksek pencereli, iki ince minareli
    const c = '#eadcc4', w = 7.2; S.box('ashlar', x - 13, x + 11.5, -3, 0.35, z - 13, z + 13, '#c4b69c', 2.2); S.box('ashlar', x + 10, QUAY + 0.2, -3, 0.35, z - 4, z + 4, '#c4b69c', 2.2);
    faces(S, 'palace', x - w, x + w, z - w, z + w, 0.35, 12.6, c, 4.8, 12.2); S.box('stoneF', x - w - 0.5, x + w + 0.5, 12.6, 13.4, z - w - 0.5, z + w + 0.5, '#f3e8d2', 2);
    [-1, 1].forEach(a => [-1, 1].forEach(b => { S.geo('stoneF', CYL, mx(x + a * w, 8, z + b * w, 0, 1.05, 16, 1.05), '#f3e8d2'); S.geo('lead', DOME, mx(x + a * w, 16, z + b * w, 0, 1.25), '#7f8c8d'); }));
    [[0, w, 0], [0, -w, Math.PI], [w, 0, Math.PI / 2], [-w, 0, -Math.PI / 2]].forEach(([a, b, r]) => { const sh = new THREE.Shape(); sh.moveTo(-5.6, 0); sh.absarc(0, 0, 5.6, Math.PI, 0, true); S.geo('stoneF', new THREE.ExtrudeGeometry(sh, { depth: 0.8, bevelEnabled: false }), mx(x + a, 13.3, z + b, r).multiply(mx(0, 0, -0.6)), '#f3e8d2'); });
    S.geo('stoneF', new THREE.CylinderGeometry(6.6, 6.9, 2.6, 30), mx(x, 15.4, z), '#f3e8d2'); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; S.box('white', x + Math.cos(a) * 6.75 - 0.25, x + Math.cos(a) * 6.75 + 0.25, 14.7, 16, z + Math.sin(a) * 6.75 - 0.25, z + Math.sin(a) * 6.75 + 0.25, '#fff', 1); }
    S.geo('lead', DOME, mx(x, 16.6, z, 0, 6.7), '#7f8c8d'); S.geo('steel', CYL6, mx(x, 24.4, z, 0, 0.08, 2.6, 0.08));
    [-1, 1].forEach(a => { const X = x + a * 6.4, Z = z + w + 3.4; S.geo('stoneF', new THREE.CylinderGeometry(0.72, 0.95, 26, 16), mx(X, 13.3, Z), '#f3e8d2'); S.geo('stoneF', new THREE.CylinderGeometry(1.35, 0.8, 1.6, 16), mx(X, 22, Z), '#f3e8d2'); S.geo('stoneF', new THREE.CylinderGeometry(0.55, 0.6, 5, 14), mx(X, 25.6, Z), '#f3e8d2'); S.geo('lead', CONE, mx(X, 30.4, Z, 0, 0.75, 4.8, 0.75), '#5f6d70'); S.geo('steel', CYL6, mx(X, 33.4, Z, 0, 0.04, 1.4, 0.04)); });
}
const BZ = -122, DECK = 27, TW = [-62, -212];
function bosphorusBridge(S, glow) {   // asma köprü: yolun üstünden geçip sağdaki yamaca oturur
    const c = '#8f949c', L = 120, x0 = -330; S.box('bridge', x0, L, DECK - 1.1, DECK, BZ - 7, BZ + 7, '#7d828a', 6); S.box('bridge', x0, L, DECK - 1.5, DECK - 1.1, BZ - 4.5, BZ + 4.5, '#6c7078', 6);
    TW.forEach(x => { [-6.3, 6.3].forEach(d => { const g = new THREE.CylinderGeometry(1.5, 2.3, 72, 4, 1); S.geo('bridge', g, mx(x, 34.5, BZ + d, Math.PI / 4), c); }); [[12, 2], [DECK - 3.2, 2.2], [50, 2], [68.5, 2.6]].forEach(([y, h]) => S.box('bridge', x - 1.3, x + 1.3, y - h / 2, y + h / 2, BZ - 6, BZ + 6, c, 4)); S.box('ashlar', x - 6, x + 6, -4, 3, BZ - 12, BZ + 12, '#a59c8c', 3); [-6.3, 6.3].forEach(d => { S.geo('tail', SPH, mx(x, 71.2, BZ + d, 0, 0.5)); glow.push([x, 71.4, BZ + d, 5, 1, 0.15, 0.1]); }); });
    const cab = x => { if (x > TW[0]) { const t = (x - TW[0]) / 110; return 70 - 42 * Math.min(1, t) - 0; } if (x < TW[1]) { const t = (TW[1] - x) / 110; return 70 - 42 * Math.min(1, t); } const u = (x - (TW[0] + TW[1]) / 2) / ((TW[0] - TW[1]) / 2); return 30 + 40 * u * u; };
    [-6.6, 6.6].forEach(d => { const P = []; for (let x = -322; x <= 48; x += 7.4) P.push(new THREE.Vector3(x, cab(x), BZ + d)); S.geo('bridge', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 150, 0.34, 6), mx(0, 0, 0), '#a9aeb6');
        for (let x = -318; x < 46; x += 6) { const y = cab(x); if (y - DECK < 0.8) continue; S.geo('bridge', CYL6, mx(x, (y + DECK) / 2, BZ + d, 0, 0.07, y - DECK, 0.07), '#a9aeb6'); }
        for (let x = -326; x < 118; x += 9) glow.push([x, DECK + 1.1, BZ + d, 1.5, 1, 0.72, 0.38]); for (let x = -318; x < 46; x += 11) glow.push([x, cab(x) + 0.4, BZ + d, 1.1, 0.75, 0.55, 1]); });
    for (let x = -318; x < 112; x += 7.5) { S.geo('car', roundGeo(4.2, 1.3, 1.9, 0.4), mx(x + rr(-2, 2), DECK + 0.75, BZ + pick([-4, -1.6, 1.6, 4])), pick(['#c9ccd0', '#7d1418', '#2b3a52', '#1c1e20', '#d8c79a'])); }
    [44, 74].forEach(x => [-5, 5].forEach(d => S.box('ashlar', x - 1.6, x + 1.6, -2, DECK - 1.4, BZ + d - 1.2, BZ + d + 1.2, '#a59c8c', 3)));
}
function maidenTower(S, x, z, glow) { S.geo('ashlar', new THREE.CylinderGeometry(11, 13, 4, 22), mx(x, -0.4, z), '#b8aa90'); S.box('stoneF', x - 7, x + 5, 1.6, 6.4, z - 5, z + 5, '#efe3cc', 2); gable(S, x - 7, x + 5, z - 5, z + 5, 6.4, 1.8, 'z', 0.5); faces(S, 'stoneF', x + 0.5, x + 6.5, z - 3, z + 3, 1.6, 15, '#efe3cc', 2, 2); S.box('stoneF', x - 0.3, x + 7.3, 15, 15.6, z - 3.8, z + 3.8, '#fff5e0', 2); S.geo('stoneF', new THREE.CylinderGeometry(2.4, 2.6, 4, 14), mx(x + 3.5, 17.5, z), '#efe3cc'); S.geo('lead', CONE, mx(x + 3.5, 22, z, 0, 3, 5, 3), '#5f6d70'); S.geo('steel', CYL6, mx(x + 3.5, 26, z, 0, 0.08, 4, 0.08)); glow.push([x + 3.5, 17.6, z, 6, 1, 0.75, 0.4]); }
export function boat(S, x, z, ry, s, col) {   // ahşap balıkçı teknesi
    const m = mx(x, SEA, z, ry, s), g = new THREE.CylinderGeometry(1, 0.62, 1, 20, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), k = Math.abs(Z); p.setXYZ(i, X * 0.95 * (1 - Math.pow(k, 5) * 0.4), Y * 0.9 + 0.3 + Math.pow(k, 2.4) * 0.55 * (Y > 0 ? 1 : 0.3), Z * 2.9); } g.computeVertexNormals();
    S.geo('paint', g, m, col); S.geo('paint', new THREE.TorusGeometry(1, 0.05, 5, 28), m.clone().multiply(mx(0, 0.86, 0, 0, 0.93, 1, 2.86, Math.PI / 2)), '#f2ead9'); S.geo('paint', roundGeo(1.1, 1.0, 1.4, 0.1), m.clone().multiply(mx(0, 1.35, 0.7)), '#f2ead9'); S.geo('cab', roundGeo(1.14, 0.4, 1.1, 0.05), m.clone().multiply(mx(0, 1.55, 0.62))); S.geo('wood', CYL6, m.clone().multiply(mx(0, 2.3, -0.5, 0, 0.04, 2.6, 0.04))); S.geo('white', SPH, m.clone().multiply(mx(0, 3.6, -0.5, 0, 0.08)));
}
export function ferry(S) {   // şehir hatları vapuru (yerinde kurulur, grup olarak yüzer)
    const h = '#f3efe4', hull = new THREE.CylinderGeometry(1, 0.86, 1, 26, 3), p = hull.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.abs(p.getZ(i)); p.setXYZ(i, p.getX(i) * 5 * (1 - Math.pow(k, 6) * 0.35), p.getY(i) * 2.6 + 1.1 + Math.pow(k, 3) * 0.7, p.getZ(i) * 26); } hull.computeVertexNormals(); S.geo('paint', hull, mx(0, 0, 0), '#23262b'); S.geo('paint', roundGeo(9.2, 0.35, 48, 0.15), mx(0, 2.6, 0), '#c9a24a');
    [[2.75, 40, 8.6, 2.5], [5.4, 32, 7.8, 2.3]].forEach(([y, l, w, t]) => { S.geo('paint', roundGeo(w, t, l, 0.4), mx(0, y + t / 2, 0), h); [-1, 1].forEach(s => { for (let i = 0; i < l / 1.6 - 2; i++) S.box('white', s * (w / 2 + 0.01) - 0.03, s * (w / 2 + 0.01) + 0.03, y + t * 0.42, y + t * 0.78, -l / 2 + 1.6 + i * 1.6, -l / 2 + 2.8 + i * 1.6, '#fff', 1); }); S.geo('paint', roundGeo(w + 0.7, 0.2, l + 2, 0.08), mx(0, y + t + 0.08, 0), h); });
    S.geo('paint', roundGeo(4.5, 2.2, 4, 0.3), mx(0, 9, -10), h); S.geo('cab', roundGeo(4.6, 0.8, 4.1, 0.1), mx(0, 9.4, -10)); S.geo('paint', CYL, mx(0, 10.4, 2, 0, 1.25, 5.4, 1.7), '#e3b02e'); S.geo('paint', CYL, mx(0, 12.6, 2, 0, 1.28, 1.2, 1.74), '#1c1e20'); S.geo('steel', CYL6, mx(0, 11.5, -13, 0, 0.08, 7, 0.08));
}

// ------------------------------------------------------------------ DENİZ
function sea(sky) {
    const g = new THREE.BufferGeometry(), P = [], I = [], add = (a, b, c, d) => { const i = P.length / 3; P.push(a, SEA, c, b, SEA, c, b, SEA, d, a, SEA, d); I.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    add(-700, QUAY, 500, SQUARE); add(-700, QUAY2, SQUARE, -900);
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, uniforms: { t: T, r: { value: rockTexture() }, s: { value: sky }, sun: { value: SUN } },
        vertexShader: 'varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
        fragmentShader: `uniform sampler2D r,s; uniform float t; uniform vec3 sun; varying vec3 w;
        vec3 sk(vec3 d){ return texture2D(s,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),1.).rgb; }
        void main(){ vec3 V=cameraPosition-w; float D=length(V); V/=D; vec2 p=w.xz;
            vec2 a=texture2D(r,p*.045+vec2(t*.012,t*.02)).rg-.5, b=texture2D(r,p*.11+vec2(-t*.03,t*.017)).rg-.5, c=texture2D(r,p*.012+vec2(t*.004,-t*.003)).rg-.5, e=texture2D(r,p*.31+vec2(t*.05,t*.06)).rg-.5;
            float n1=smoothstep(140.,8.,D), cl=mix(.34,1.,smoothstep(300.,20.,D)); vec2 q=(c*.8+a*.75+b*.5*n1+e*.35*n1*n1)*cl*.62;
            vec3 N=normalize(vec3(q.x,1.,q.y)), R=reflect(-V,N); R.y=abs(R.y)+.01; R=normalize(R);
            float f=.03+.97*pow(1.-max(dot(N,V),0.),4.5); vec3 deep=mix(vec3(.018,.045,.062),vec3(.05,.075,.085),clamp(q.x*1.4+.45,0.,1.));
            vec3 col=mix(deep,sk(R)*vec3(1.,.95,.96),clamp(f,0.,1.)); float g1=max(dot(R,sun),0.); col+=vec3(1.,.62,.28)*(pow(g1,180.)*2.4+pow(g1,28.)*.22);
            float foam=smoothstep(.10,.0,abs(w.x-(${QUAY.toFixed(1)}))-.25+a.x*.9)*step(${SQUARE.toFixed(1)},w.z); col=mix(col,vec3(.75,.62,.58),clamp(foam,0.,.5));
            float hz=1.-exp(-D*.0011); col=mix(col,sk(normalize(vec3(-V.x,.012,-V.z))),hz*.75);
            gl_FragColor=vec4(col,clamp(.90-smoothstep(25.,220.,D)*.34+(q.x+q.y)*.9,.45,1.));
            #include <colorspace_fragment>
        }` })); m.renderOrder = -1; return m;
}

// ------------------------------------------------------------------ KURULUM
function hillside(S, group, casters) {
    const B = S.get('hill'), col = new THREE.Color(), nz = 60, xs = [25, 27, 30, 34, 39, 45, 52, 60, 70, 82, 100], z0 = 17, dz = -7; const o = B.p.length / 3, nu = xs.length - 1;
    for (let j = 0; j <= nz; j++) xs.forEach(x => { const z = z0 + j * dz, n = new THREE.Vector3(-(hillY(x + 1, z) - hillY(x - 1, z)), 2, -(hillY(x, z + 1) - hillY(x, z - 1))).normalize(); B.p.push(x, hillY(x, z), z); B.n.push(n.x, n.y, n.z); B.u.push(x * 0.2, z * 0.2); col.set(pick(['#5a6630', '#69743a', '#4c5a2a', '#78743f'])); B.c.push(col.r, col.g, col.b); });
    for (let j = 0; j < nz; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, b = a + nu + 1; B.i.push(a, a + 1, b, b, a + 1, b + 1); }
    S.box('ashlar', 25.2, 101, -1, 3.0, 16.4, 17.2, '#c4b69c', 2.2); { const n = xs.length - 1; for (let i = 0; i < n; i++) S.quad('ashlar', [xs[i], 0, 17], [xs[i + 1], 0, 17], [xs[i + 1], hillY(xs[i + 1], 17) + 0.2, 17], [xs[i], hillY(xs[i], 17) + 0.2, 17], [0, 0, 1], (xs[i + 1] - xs[i]) / 2.2, hillY(xs[i], 17) / 2.2 + 0.5, '#c4b69c'); }   // yamacın sokağa bakan istinat duvarı
    S.box('ashlar', 24.4, 25.2, 0, 3.0, -300, 20, '#c4b69c', 2.2); S.box('plain', 24.2, 25.4, 3.0, 3.2, -300, 20, '#e6dac2', 2);
    const blocked = z => OPEN.some(([a, r]) => Math.abs(z - a) < r), houses = [];
    for (let z = 13; z > SQUARE - 60; z -= rr(12.5, 15)) { if (z > SQUARE + 4) { if (!blocked(z) && ![-48, -92, -160].some(b => Math.abs(z - b) < 4)) { villa(S, 15.2, z, rr(8.5, 10.5), rr(7, 8.4), 2, 0, 0); houses.push([19, z, 8]); } } }
    for (const [row, x] of [[0, 33], [1, 50], [2, 68]]) for (let z = 6 - row * 4; z > -290; z -= rr(15, 21)) { if (Math.abs(z - BZ) < 15) continue; const X = x + rr(-2, 3); villa(S, X, z, rr(9, 13), rr(8, 10), 2 + (R() < 0.4 ? 1 : 0), hillY(X, z) + 0.6, 4.2); houses.push([X + 4, z, 10]); }
    // ağaçlar: yapraklılar, serviler, fıstık çamları
    const free = (x, z, r) => !houses.some(([a, b, q]) => Math.abs(a - x) < q * 0.62 + r && Math.abs(b - z) < q * 0.62 + r) && !(Math.abs(z - BZ) < 9 && x > 24), spots = [];
    for (let i = 0; i < 900 && spots.length < (COARSE ? 70 : 120); i++) { const x = 27 + Math.pow(R(), 1.3) * 66, z = rr(-285, 12); if (free(x, z, 2)) spots.push([x, hillY(x, z), z, rr(0.75, 1.15)]); }
    [[12.4, 9], [12.6, -11.5], [13, -56], [12.6, -72], [12.8, -84], [13, -129], [12.7, -174], [23, -44], [22.6, -96], [22.8, -126], [23, -166]].forEach(([x, z]) => spots.push([x, 0, z, rr(0.75, 0.95)])); [[25, -192], [26, -206], [25, -220], [26, -232]].forEach(([x, z]) => spots.push([x, 0, z, 1]));
    const K = [treeGeo(COARSE ? 90 : 150, 5), treeGeo(COARSE ? 90 : 150, 91)], lm = foliageMat({ map: leafTex(), alphaTest: 0.42 }, '.10'), c2 = new THREE.Color();
    K.forEach((k, q) => [0, 1, 2, 3].forEach(cell => { const l = spots.filter((s, i) => i % 2 === q && Math.min(3, Math.max(0, Math.floor((15 - s[2]) / 75))) === cell); if (!l.length) return; const a = new THREE.InstancedMesh(k.wood, M.bark, l.length), b = new THREE.InstancedMesh(k.leaves, lm, l.length); l.forEach(([x, y, z, s], i) => { const m = mx(x, y - 0.2, z, R() * 6.28, s, s * rr(0.9, 1.1), s); a.setMatrixAt(i, m); b.setMatrixAt(i, m); b.setColorAt(i, c2.setHSL(rr(0.13, 0.24), 0.4, rr(0.62, 0.92))); }); [a, b].forEach(o => { o.computeBoundingSphere(); o.receiveShadow = true; group.add(o); casters.push(o); }); }));
    for (let i = 0; i < 420; i++) { const x = rr(26, 90), z = rr(-285, 13); if (free(x, z, 0.4)) S.geo('leafB', BUSH, mx(x, hillY(x, z) + 0.25, z, R() * 6, rr(0.6, 1.7), rr(0.5, 1.2), rr(0.6, 1.7)), pick(['#6a8a34', '#7f9a3e', '#5f7c2c', '#8f8a4a', '#a8706a'])); }   // çalılar
    const cy = new THREE.CylinderGeometry(0.12, 1, 1, 12, 9), P = cy.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i) + 0.5, a = Math.atan2(P.getZ(i), P.getX(i)), r = Math.pow(Math.sin(Math.min(1, y * 0.93 + 0.07) * Math.PI), 0.62) * (1 - y * 0.45) * (1 + Math.sin(a * 5 + y * 21) * 0.13 + Math.sin(a * 9 - y * 37) * 0.07), k = Math.hypot(P.getX(i), P.getZ(i)) > 0.01 ? 1 : 0; P.setXYZ(i, Math.cos(a) * r * k, y, Math.sin(a) * r * k); } cy.computeVertexNormals();
    const cp = [[11.8, 14], [12, 4.5], [12, -13.5], [12.2, -66], [12.1, -78], [12.1, -136], [12.2, -178], [12.2, -170]].map(([x, z]) => [x, 0, z]); for (let i = 0; i < 400 && cp.length < 60; i++) { const x = rr(27, 88), z = rr(-285, 12); if (free(x, z, 1)) cp.push([x, hillY(x, z), z]); } for (let z = SQUARE - 5; z > END; z -= 7.5) { cp.push([21.5, 0, z]); } [-19.9, -15, -10, 10, 15, 19.9].forEach(x => cp.push([x, 0, END - 3.4]));
    cp.forEach(([x, y, z]) => { const h = rr(6.5, 10.5); S.geo('leafB', cy, mx(x, y - 0.1, z, R() * 6, rr(0.95, 1.25), h, rr(0.95, 1.25)), pick(['#5d7a45', '#6a884c', '#54703e'])); S.geo('bark', CYL6, mx(x, y + 0.3, z, 0, 0.14, 0.8, 0.14)); });
}
function palaceHouse(S, cloths, glow) {   // avlunun arkasındaki saray gibi villa
    const z = END - 12, w = 32, h = 13.4; faces(S, 'palace', -w, w, z - 13, z, 1.2, h, '#fbf1de', 5, 6.1); S.box('ashlar', -w - 0.4, w + 0.4, 0, 1.2, z - 13.4, z + 0.4, '#d9ccb3', 2);
    faces(S, 'palace', -10, 10, z - 9, z + 2.4, 1.2, h + 1.6, '#fff6e4', 5, 7.4); S.box('stoneF', -10.6, 10.6, h + 1.6, h + 2.5, z - 9.5, z + 3, '#fff6e4', 2);
    { const sh = new THREE.Shape(); sh.moveTo(-10.6, 0); sh.lineTo(10.6, 0); sh.lineTo(0, 3.6); sh.closePath(); S.geo('stoneF', new THREE.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: false }), mx(0, h + 2.5, z + 1.8), '#fff6e4'); }
    S.box('stoneF', -w - 0.7, w + 0.7, h, h + 0.8, z - 13.6, z + 0.7, '#fff6e4', 2); for (let x = -w; x <= w; x += 1.05) if (Math.abs(x) > 10.8) S.geo('stoneF', CYL6, mx(x, h + 1.25, z + 0.4, 0, 0.12, 0.9, 0.12), '#fff6e4'); [-1, 1].forEach(s => S.box('stoneF', Math.min(s * 10.8, s * (w + 0.7)), Math.max(s * 10.8, s * (w + 0.7)), h + 1.7, h + 1.9, z + 0.15, z + 0.65, '#fff6e4', 2));
    for (let i = 0; i < 6; i++) { const x = -8.75 + i * 3.5; S.geo('stoneF', new THREE.CylinderGeometry(0.5, 0.6, 8.6, 18), mx(x, 5.9, z + 5), '#fff6e4'); S.box('stoneF', x - 0.75, x + 0.75, 10.2, 10.8, z + 4.25, z + 5.75, '#fff6e4', 1.5); S.box('stoneF', x - 0.75, x + 0.75, 1.2, 1.6, z + 4.25, z + 5.75, '#fff6e4', 1.5); } S.box('stoneF', -10, 10, 10.8, 11.8, z + 2.4, z + 5.9, '#fff6e4', 2); for (let i = 0; i < 5; i++) { S.geo('white', SPH, mx(-7 + i * 3.5, 9.4, z + 4, 0, 0.26)); glow.push([-7 + i * 3.5, 9.4, z + 4, 3, 1, 0.72, 0.38]); }
    for (let i = 0; i < 7; i++) S.box('ashlar', -10.6 - i * 0.35, 10.6 + i * 0.35, 0, 1.2 - i * 0.17, z + 2.4, z + 6.6 + i * 0.45, '#e9dfca', 1.8);
    S.geo('tile', DOME, mx(0, h + 5, z - 5, 0, 5.5, 4.4, 5.5), '#8fa3a0'); [-26, 26].forEach(x => S.geo('tile', new THREE.ConeGeometry(8, 4, 4), mx(x, h + 2.8, z - 6.5, Math.PI / 4)));
    [-14, 14].forEach(x => { S.geo('steel', CYL, mx(x, 9, END - 5, 0, 0.08, 18, 0.08)); const f = clothMesh(4.2, 2.8, flagTR, 14, 0.3); f.position.set(x + 2.15, 16.3, END - 5); f.material.emissive.set('#ffffff'); f.material.emissiveMap = f.material.map; f.material.emissiveIntensity = 0.3; cloths.add(f); });
}
let W0 = null, sky0 = null;
function make(J) {
    camBoxes.length = 0;
    mats(); M.lead = M.lead || std({ vertexColors: true, roughness: 0.5, metalness: 0.4 });
    const group = new THREE.Group(), cloths = new THREE.Group(), S = new Mesher(), F = new Mesher(), glow = [], casters = []; reseed(1713);
    const flat = (k, x0, x1, z0, z1, t, y = 0) => S.quad(k, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0], (x1 - x0) / t, (z0 - z1) / t, '#fff', x0 / t, -z0 / t);
    const segs = [[EXT, -34], [-37.5, -66], [-69.5, -104], [-107.5, -140], [-143.5, -184]];
    segs.forEach(([a, b]) => flat('cobble', -HW, HW, a, b, 3.2, 0.004)); flat('marble', -18, 18, SQUARE, END, 6, 0.004);
    flat('cobble', -24, HW, EXT + 45, EXT, 3.2, 0); flat('cobble', -24, -HW, EXT, SHORE, 3.2, -0.01); flat('granite', QUAY + 0.4, -HW, SHORE, SQUARE, 4, 0.01); flat('cobble', HW, 25, EXT + 45, SQUARE, 3.2, -0.01); flat('cobble', 25, 60, EXT + 45, SHORE, 3.2, -0.02); flat('marble', 18, 25, SQUARE, END - 40, 6, 0); flat('marble', QUAY2 + 0.4, -18, SQUARE, END - 40, 6, 0); flat('marble', -18, 18, END, END - 40, 6, 0);
    J.forEach(j => { const a = j.s * HW, b = j.s * (HW + j.len); flat('cobble', Math.min(a, b), Math.max(a, b), j.z + j.hw, j.z - j.hw, 3.2, 0.026); });
    // --- rıhtım ---
    const quay = (x, a, b) => { S.box('ashlar', x - 0.4, x + 0.4, -4, 0.14, b, a, '#c9bba0', 2.2); for (let z = a - 1.2; z > b + 0.5; z -= 2.4) { S.geo('iron', CYL6, mx(x, 0.6, z, 0, 0.045, 1.0, 0.045)); S.geo('iron', SPH, mx(x, 1.13, z, 0, 0.075)); } [0.55, 1.05].forEach(y => S.geo('iron', CYL6, mx(x, y, (a + b) / 2, 0, 0.03, a - b, 0.03, Math.PI / 2))); for (let z = a - 8; z > b; z -= 16) { S.geo('iron', CYL, mx(x + 0.05, 0.3, z, 0, 0.17, 0.45, 0.17)); S.geo('iron', SPH, mx(x + 0.05, 0.56, z, 0, 0.23, 0.12, 0.23)); } };
    quay(QUAY, SHORE, SQUARE); quay(QUAY2, SQUARE, END - 40); S.box('ashlar', QUAY2 - 0.4, QUAY + 0.4, -4, 0.14, SQUARE - 0.4, SQUARE + 0.4, '#c9bba0', 2.2); S.box('ashlar', -26, QUAY + 0.4, -4, 0.1, SHORE - 0.5, SHORE + 0.5, '#c9bba0', 2.2);
    // yol kenarı alçak taş duvar ve saksılar
    segs.forEach(([a, b]) => { const t = Math.min(a, SHORE); [-1, 1].forEach(s => { S.box('ashlar', s * 8.25 - 0.2, s * 8.25 + 0.2, 0, 0.46, b, t, '#cbbda2', 1.8); S.box('plain', s * 8.25 - 0.27, s * 8.25 + 0.27, 0.46, 0.55, b, t, '#efe4cd', 1.8); }); for (let z = t - 5; z > b + 2; z -= 9) { S.geo('plain', new THREE.CylinderGeometry(0.34, 0.24, 0.5, 16), mx(-8.25, 0.8, z), '#b0623e'); const fc = pick(['#c0566a', '#d98a3a', '#c84a3a', '#d8a0c0']); for (let q = 0; q < 16; q++) { const a = q * 2.4, r = 0.32 * Math.sqrt(q / 16); S.geo('leafB', LEAF, mx(-8.25 + Math.cos(a) * r, 1.28 - r * 0.6 + rr(-0.04, 0.04), z + Math.sin(a) * r, q, rr(0.11, 0.17)), q % 3 ? pick(['#7f9a3e', '#6a8a34']) : fc); } } });
    [-1, 1].forEach(s => { S.box('ashlar', s * 18.4 - 0.4, s * 18.4 + 0.4, 0, 0.55, END, SQUARE, '#e0d5bf', 1.6); S.box('plain', s * 18.4 - 0.5, s * 18.4 + 0.5, 0.55, 0.68, END, SQUARE, '#fbf3e0', 1.6); }); S.box('ashlar', -18.8, 18.8, 0, 0.55, END - 0.8, END, '#e0d5bf', 1.6);
    // --- sokak: ahşap evler ---
    [-1, 1].forEach(s => {
        const gaps = J.filter(j => j.s === s).map(j => [j.z + j.hw + 0.2, j.z - j.hw - 0.2]); let z = EXT + 24; const to = s < 0 ? SHORE + 1 : SHORE;
        while (z > to) { const g = gaps.find(([a, b]) => z <= a && z > b); if (g) { z = g[1]; continue; } const bl = gaps.filter(([a]) => a < z).sort((p, q) => q[0] - p[0])[0], lim = bl ? bl[0] : to; let e = z - rr(5.8, 8.4); if (e < lim + 3.5) e = lim; if (z - e < 2.2) { z = e - 0.01; continue; } const a = s * (HW + 1.3), b = s * (HW + 1.3 + rr(8, 10)); woodHouse(S, Math.min(a, b), Math.max(a, b), e + 0.04, z - 0.04, 2 + Math.floor(R() * 2.4), s < 0 ? 'X' : 'x'); z = e; }
    });
    woodHouse(S, -14, -1, EXT + 26, EXT + 36, 3, null); woodHouse(S, -0.6, 13, EXT + 26, EXT + 36, 4, null);
    J.forEach(j => { for (const q of [1, -1]) { let x = HW + 11.5; while (x < HW + j.len + 2) { const l = rr(6, 8), c = j.z + q * (j.hw + 0.3), d = j.z + q * (j.hw + 8.3); woodHouse(S, x, x + l, Math.min(c, d), Math.max(c, d), 2 + Math.floor(R() * 2), null); x += l + 0.1; } } const a = HW + j.len + 1.2; for (let i = 0; i < 3; i++) woodHouse(S, a, a + 8, j.z - 11 + i * 7.4, j.z - 3.8 + i * 7.4, 3, 'x'); });
    // --- yamaç, balkonlu köşkler, saray ---
    hillside(S, group, casters); palaceHouse(S, cloths, glow);
    camBox(24.6, 40, -300, 17, 4); camBox(HW + 4, HW + 13, -35, -25, 4); camBox(HW + 3.4, HW + 7, -113, -107, 2.8);
    [-48, -92, -160].forEach(z => { camBox(10.7, 15.5, z - 2.6, z + 2.6, 7.4);   // sinaypırcıların köşkleri: balkon tabliyesi y = 3.2
        faces(S, 'wooden:0', 10.7, 15.5, z - 2.6, z + 2.6, 0, 7.4, '#e9b9a4', 2.6, 3.7); gable(S, 10.7, 15.5, z - 2.6, z + 2.6, 7.4, 1.9, 'x'); S.box('plain', 8.4, 10.8, 3.0, 3.2, z - 1.35, z + 1.35, '#fffaf0', 1.5); [-1.2, 1.2].forEach(d => S.geo('plain', CYL, mx(8.62, 1.5, z + d, 0, 0.1, 3, 0.1), '#fffaf0'));
        S.quad('railing', [8.45, 3.2, z - 1.3], [8.45, 3.2, z + 1.3], [8.45, 4.05, z + 1.3], [8.45, 4.05, z - 1.3], [-1, 0, 0], 3, 1); [-1.3, 1.3].forEach(d => S.quad('railing', [8.45, 3.2, z + d], [10.7, 3.2, z + d], [10.7, 4.05, z + d], [8.45, 4.05, z + d], [0, 0, 1], 2.4, 1));
    });
    for (let k = -11; k < 6; k++) { const z = k * 18 + 9; if (z < SQUARE) { [-1, 1].forEach(s => streetLamp(S, s * 20.4, z, s, glow)); continue; } [-1, 1].forEach(s => streetLamp(S, s * (z > SHORE ? 7.6 : 9.2), z, s, glow)); }
    for (let z = 14; z > SQUARE + 6; z -= 13.5) S.geo('wood', roundGeo(0.5, 0.07, 1.9, 0.02), mx(-9.9, 0.46, z)), S.geo('wood', roundGeo(0.07, 0.42, 1.9, 0.02), mx(-9.6, 0.78, z)), [-0.7, 0.7].forEach(d => S.geo('iron', roundGeo(0.45, 0.46, 0.07, 0.02), mx(-9.9, 0.23, z + d)));   // denize bakan banklar
    // --- denizin üstü: F'deki her şey suya da yansır ---
    farShore(F); shoreMosque(F, -31, -70); bosphorusBridge(F, glow); maidenTower(F, -92, -26, glow);
    [[-14.6, 8, 0.1, 1, '#2f6f8f'], [-14.8, -16, 0, 1.1, '#a8322a'], [-15.2, -24, 0.12, 0.9, '#2f6b4a'], [-14.7, -98, 0, 1.15, '#d8a82e'], [-15, -107, -0.1, 1, '#2d5fa8'], [-14.8, -146, 0.08, 1.1, '#b5302b'], [-25.4, -200, 0, 1.3, '#f2ead9'], [-25.6, -214, 0.1, 1.2, '#2f6f8f'], [-46, -34, 1.1, 1.2, '#a8322a'], [-70, -150, 0.7, 1.2, '#2f6b4a']].forEach(b => boat(F, ...b));
    const skip = new Set(['cobble', 'marble', 'granite', 'white', 'railing', 'tail', 'signs', 'green', 'hill']);
    S.meshes().forEach(m => { group.add(m); if (!skip.has(m.userData.k)) casters.push(m); });
    const over = new THREE.Group(), mir = new THREE.Group(); F.meshes().forEach(m => { over.add(m); if (!['white', 'tail', 'hill', 'modern', 'leafB'].includes(m.userData.k)) casters.push(m); const c = new THREE.Mesh(m.geometry, m.material); mir.add(c); });
    mir.scale.y = -1; mir.position.y = SEA * 2; group.add(over, mir, cloths);
    // vapur: yavaşça geçer, yansıması altında
    const fs = new Mesher(); ferry(fs); const fe = new THREE.Group(), fa = new THREE.Group(), fb = new THREE.Group(); fs.meshes().forEach(m => { fa.add(m); fb.add(new THREE.Mesh(m.geometry, m.material)); }); fb.scale.y = -1; fe.add(fa, fb); fe.position.set(-118, SEA, -210); { const w = new THREE.Mesh(new THREE.PlaneGeometry(9, 46).rotateX(-Math.PI / 2), M.wake); w.position.set(0, 0.05, 46); fe.add(w); } group.add(fe);
    const halo = makeHalo(glow); group.add(halo);
    sky0 = bakeSky(G.renderer, SUN, 0, 2); const dome = skyDome(sky0), pm = new THREE.PMREMGenerator(G.renderer), env = pm.fromEquirectangular(sky0).texture; pm.dispose(); group.add(sea(sky0));
    // martılar: iki kanatlı küçük kuşlar, tek çizim
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.35, 0, 0, 0.35, -1.1, 0, 0.12, 0, 0, 0.35, 0, 0, -0.35, 1.1, 0, 0.12], 3)); const gn = 26, seedA = new Float32Array(gn * 4); for (let i = 0; i < seedA.length; i++) seedA[i] = R(); const ig = new THREE.InstancedBufferGeometry(); ig.setAttribute('position', gg.attributes.position); ig.setAttribute('aR', new THREE.InstancedBufferAttribute(seedA, 4)); ig.instanceCount = gn;
    const gulls = new THREE.Mesh(ig, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: T }, vertexShader: 'attribute vec4 aR; uniform float t; varying float v; void main(){ float a=t*(.12+aR.x*.12)+aR.y*6.28, r=9.+aR.z*22.; vec3 c=vec3(-26.-aR.w*20.,8.+aR.x*13.,-aR.y*190.+10.); vec3 f=vec3(-sin(a),0.,cos(a)), s=vec3(cos(a),0.,sin(a)); float w=sin(t*(6.+aR.z*3.)+aR.w*9.)*step(.3,fract(t*.13+aR.x)); vec3 p=c+s*r+f*position.z+s*position.x+vec3(0.,abs(position.x)*(.35+w*.55),0.); v=abs(position.x); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: 'varying float v; void main(){ gl_FragColor=vec4(mix(vec3(.93,.80,.74),vec3(.30,.26,.30),smoothstep(.8,1.1,v)),1.); }' })); gulls.frustumCulled = false; group.add(gulls);
    group.traverse(o => { o.updateMatrix(); if (o !== group && o !== fe) o.matrixAutoUpdate = false; });
    return { group, casters, dome, env, halo, ferry: fe };
}
export const BOGAZ = {
    ...HQ, sunDir: SUN, props: { ...HQ.props, ...VATAN.props }, mats: () => mats(),
    build(scene, Wd) {
        const w = W0 = W0 || make(Wd.plan.junctions); w.boxes = w.boxes || camBoxes.splice(0); Wd.camBoxes = w.boxes; scene.add(w.group, w.dome); scene.environment = w.env; scene.background = null;
        bakeStatic(G.renderer, w.casters, SUN, { x0: -36, x1: 36, z0: 112, z1: -262, h: 14 }, COARSE ? 1024 : 2048, COARSE ? 2048 : 4096);
        LOOK.uNight.value = 1; LOOK.uExpo.value = 1.0; LOOK.uLampC.value.set(62, 36, 16); LOOK.uLampP.value.set(18, 8.6, 5.9, 9); LOOK.uLampZ.value.set(108, -240, SQUARE, 20.4);
        scene.onBeforeRender = (r, s, cam) => { lookFrame(cam); w.dome.position.setFromMatrixPosition(cam.matrixWorld); haloFrame(w.halo, r, cam); };
        const sm = makeSmoke(scene, 0), police = policeLights(scene, sm, 26), p = new THREE.Vector3(), v = new THREE.Vector3(); let t = 0; Wd.smoke = sm;
        Wd.movers.push((dt, time) => {
            T.value = time % 1000; sm.update(dt); police(dt, time);
            w.ferry.position.z = 160 - (time * 3.2) % 620; w.ferry.position.y = SEA + Math.sin(time * 0.7) * 0.12; w.ferry.rotation.z = Math.sin(time * 0.5) * 0.008; w.ferry.updateMatrix();
            t -= dt; if (t > 0) return; t = 0.35; sm.emit(p.set(w.ferry.position.x, 12.4, w.ferry.position.z + 2), v.set(0.6, 1.3, 1.2), 1.4, 9, 7, [0.09, 0.07, 0.075], 0.4);
        });
    }
};
// Avlunun kapısı: taş ayaklar, mızrak uçlu demir parmaklık, altın kemer ve arma
export function villaGate(g) {
    mats(); const S = new Mesher(), au = '#d9a83a';
    [-1, 1].forEach(s => { const x = s * (HW - 0.6); S.box('ashlar', x - 0.6, x + 0.6, 0, 4.4, -0.6, 0.6, '#e6dac2', 1.6); S.box('plain', x - 0.8, x + 0.8, 4.4, 4.7, -0.8, 0.8, '#fff6e4', 1.6); S.box('plain', x - 0.75, x + 0.75, 0, 0.4, -0.75, 0.75, '#fff6e4', 1.6); S.geo('white', SPH, mx(x, 5.1, 0, 0, 0.36)); });
    for (let i = 0; i <= 38; i++) { const x = -6.65 + i * 0.35, y = 3.15 + 0.75 * Math.cos(x / 6.65 * 1.571); S.geo('iron', CYL6, mx(x, y / 2, 0, 0, 0.028, y, 0.028)); S.geo('gold', CONE, mx(x, y + 0.13, 0, 0, 0.055, 0.28, 0.055)); if (i % 2) S.geo('gold', new THREE.TorusGeometry(0.13, 0.016, 5, 14), mx(x, 0.75, 0)); }
    M.gold = M.gold || std({ color: au, roughness: 0.25, metalness: 0.95, envMapIntensity: 1.2 });
    [0.35, 1.15, 2.6].forEach(y => S.geo('iron', CYL6, mx(0, y, 0, 0, 0.045, 13.4, 0.045, 0, Math.PI / 2))); [-3.3, 3.3].forEach(x => { S.geo('gold', new THREE.TorusGeometry(0.62, 0.045, 7, 30), mx(x, 1.88, 0.03)); for (let i = 0; i < 8; i++) S.geo('gold', CYL6, mx(x, 1.88, 0.03, 0, 1, 1, 1, 0, i * 0.785).multiply(mx(0, 0.3, 0, 0, 0.018, 0.56, 0.018))); S.geo('gold', SPH, mx(x, 1.88, 0.05, 0, 0.13)); });
    addAll(g, S);
}
