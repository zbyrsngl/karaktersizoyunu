// HIRHIZ 3D — 5. bölümün dünyası: 15 Temmuz gecesi Boğaz Köprüsü. Asfalt tabliye, çelik kuleler, ışıklı halatlar; 35 m aşağıda
// deniz, iki yakada binlerce ışık (suya yansır); tanklar, projektörlü helikopter, alçak uçan F-16'lar, yanan araçlar, bayraklı kalabalık.
// Köprünün sonu: gişeler ve ışıklandırılmış cami. Ölçüler ve çarpışmalar world.js / streets.js / level4.js'te.
import * as THREE from '../vendor/three.module.min.js';
import { G } from './state.js?v=1.41';
import { canvasTex, fitText } from './util.js?v=1.41';
import { tr } from './i18n.js?v=1.41';
import { bakeSky, skyDome, rockTexture } from './canyon.js?v=1.41';
import { makeSmoke, buildFighter } from './jets.js?v=1.41';
import { playSfx } from './audio.js?v=1.41';
import { poseCycle, looks, HOLD } from './decor.js?v=1.41';
import { LOOK, bakeStatic, lookFrame, roundGeo } from './look.js?v=1.41';
import { Paint, Mesher, std, ground, wall, clothMesh, flagTR, addAll, mx, CYL, rr, pick, reseed, rnd as R, T, HQ, wreck } from './taksim.js?v=1.41';
import { VATAN, mats as nightMats, streetLamp, makeHalo, haloFrame, mosque, flood } from './vatan.js?v=1.41';
import { ferry, boat } from './bogaz.js?v=1.41';

const COARSE = matchMedia('(pointer: coarse)').matches;
const MOON = new THREE.Vector3(-0.42, 0.52, -0.62).normalize();
const HW = 8, EXT = 100, SQUARE = -184, END = -236, SEA = -20, CX = 9.6, W0X = HW + 2.3, W1X = HW + 7.6;
const TW = [-20, -150], TOP = 60;
const LINK = new THREE.BoxGeometry(0.56, 0.075, 0.13), CYL6 = new THREE.CylinderGeometry(1, 1, 1, 7), SPH = new THREE.SphereGeometry(1, 14, 10), CONE = new THREE.ConeGeometry(1, 1, 14);
const SEGS = [[175, -34], [-37.5, -66], [-69.5, -104], [-107.5, -140], [-143.5, SQUARE]];

// ------------------------------------------------------------------ MALZEMELER
let M = null, K = null;
const pickMaps = m => ({ map: m.map, normalMap: m.normalMap, normalScale: m.normalScale, roughnessMap: m.roughnessMap, metalnessMap: m.metalnessMap, roughness: 1, metalness: 1 });
function mats() {
    if (K) return K;
    M = nightMats();
    M.road4 = ground(pickMaps(M.asphalt), 0.5); M.road4.envMapIntensity = 0.7;
    M.walk4 = ground(pickMaps(M.walk), 0.3); M.walk4.envMapIntensity = 0.6;
    M.mark = std({ color: '#d9d6ca', roughness: 0.6 }); M.markY = std({ color: '#d0a024', roughness: 0.6 });
    M.girder = std({ vertexColors: true, roughness: 0.5, metalness: 0.45, envMapIntensity: 1.2 });
    M.tower = flood(std({ vertexColors: true, roughness: 0.5, metalness: 0.25 }), '.30,.07,.06', 0, 0.03, 'kule');   // kuleler kırmızı aydınlatılır
    M.ctower = flood(std({ vertexColors: true, roughness: 0.6 }), '.06,.13,.34', 0, 0.004, 'cam');
    M.flood3 = flood(std({ ...pickMaps(M.ashlar), vertexColors: true }), '.95,.58,.28', 6, 0.035, 'cami');
    M.land = std({ vertexColors: true, roughness: 1 });
    {   // tank boyası: üç renk kamuflaj, çizik ve toz
        const p = new Paint(512, 512, '#5a6438', 140, 0.75); for (let i = 0; i < 70; i++) { const x = R() * 512, y = R() * 512, c = pick(['#39411f', '#6f6a42', '#2b2c1d']), n = 9, r = 26 + R() * 44; for (const [ox, oy] of [[0, 0], [512, 0], [0, 512], [-512, 0], [0, -512]]) p.path(g => { for (let k = 0; k <= n; k++) { const a = k / n * 6.283, q = r * (0.7 + 0.35 * Math.sin(a * 3 + i)); g.lineTo(x + ox + Math.cos(a) * q * 1.5, y + oy + Math.sin(a) * q * 0.8); } g.closePath(); }, c, null, null); }
        for (let i = 0; i < 260; i++) { p.C.globalAlpha = 0.35; p.rect(R() * 512, R() * 512, 2 + R() * 14, 1 + R() * 2, pick(['#8a8468', '#23241a']), 120 + R() * 40, null); p.C.globalAlpha = 1; }
        M.camo = std(p.noise(0.1, 0.1, 64, 9).mats(1.1, { vertexColors: true }));
    }
    M.warmW = new THREE.MeshBasicMaterial({ color: '#c98a44' });
    M.track = std({ color: '#26272a', roughness: 0.6, metalness: 0.6 });
    M.sack = std({ vertexColors: true, roughness: 1 });
    return K = { ...M, dirt: std({ ...pickMaps(M.plain), color: '#8b8f94' }) };
}
// Yüzeye göre kutu izdüşümü: yuvarlatılmış parçalara da doku otursun
export function boxUV(S, k, t) { const B = S.b.get(k); if (!B) return; for (let i = 0; i < B.p.length / 3; i++) { const x = B.p[i * 3], y = B.p[i * 3 + 1], z = B.p[i * 3 + 2], a = Math.abs(B.n[i * 3]), b = Math.abs(B.n[i * 3 + 1]), c = Math.abs(B.n[i * 3 + 2]); const [u, v] = b > a && b > c ? [x, z] : a > c ? [z, y] : [x, y]; B.u[i * 2] = u / t; B.u[i * 2 + 1] = v / t; } }

// ------------------------------------------------------------------ TANK (önü +Z; gövde üstü 1.5, kule üstü 2.3)
let tankG = null;
export function tankParts() {   // { hull, turret, gun }: her biri [geometri, malzeme] listesi
    mats();
    if (!tankG) {
        const S = new Mesher(), U = new Mesher(), N = new Mesher(), c = '#ffffff', d = '#c9c9b8', ex = (pts, w, k, col) => { const sh = new THREE.Shape(); pts.forEach(([z, y], i) => i ? sh.lineTo(z, y) : sh.moveTo(z, y)); const e = new THREE.ExtrudeGeometry(sh, { depth: w - 0.08, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 }); S.geo(k, e, mx((w - 0.08) / 2, 0, 0, -Math.PI / 2), col); };
        ex([[-2.95, 0.6], [-2.7, 1.42], [1.7, 1.46], [2.95, 0.98], [2.6, 0.5], [-2.6, 0.42]], 1.9, 'camo', c);               // gövde: eğik ön zırh
        [-1, 1].forEach(s => {
            const x = s * 1.2; S.geo('camo', roundGeo(0.68, 0.09, 5.7, 0.03), mx(x, 1.4, -0.05), d);                          // çamurluk
            S.geo('camo', roundGeo(0.05, 0.42, 4.7, 0.02), mx(s * 1.52, 1.17, -0.1), c);                                     // etek
            const P = [[-2.55, 0.78, 0.36], [2.5, 0.82, 0.34]]; for (let i = 0; i < 6; i++) P.push([-1.95 + i * 0.78, 0.4, 0.36]);
            P.forEach(([z, y, r]) => { S.geo('camo', CYL, mx(x, y, z, 0, r, 0.5, r, 0, Math.PI / 2), d); S.geo('track', CYL, mx(x, y, z, 0, r * 0.45, 0.56, r * 0.45, 0, Math.PI / 2)); });
            const L = [], arc = (z, y, r, a, b) => { for (let k = 0; k <= 7; k++) { const q = a + (b - a) * k / 7; L.push([z + Math.cos(q) * r, y + Math.sin(q) * r]); } }; arc(2.5, 0.82, 0.42, 1.57, -0.9); arc(1.95, 0.42, 0.4, -0.9, -1.57); arc(-1.95, 0.42, 0.4, -1.57, -2.3); arc(-2.55, 0.78, 0.44, -2.3, -4.71); L.push(L[0]);
            for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], [e, f] = L[i], n = Math.max(1, Math.round(Math.hypot(e - a, f - b) / 0.17)), an = Math.atan2(f - b, e - a); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; S.geo('track', LINK, mx(x, b + (f - b) * t, a + (e - a) * t, 0, 1, 1, 1, -an)); } }
        });
        {   // kule: dökme, ezik kubbe
            const t = new THREE.SphereGeometry(1, 26, 14), p = t.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, Math.sign(x) * Math.pow(Math.abs(x), 0.8) * 1.12, Math.sign(y) * Math.pow(Math.abs(y), 0.62) * 0.4, Math.sign(z) * Math.pow(Math.abs(z), 0.85) * (z > 0 ? 1.15 : 1.35)); } t.computeVertexNormals(); U.geo('camo', t, mx(0, 1.88, -0.4), c);
            U.geo('track', CYL, mx(0, 1.5, -0.4, 0, 0.95, 0.12, 0.95)); U.geo('camo', roundGeo(0.75, 0.44, 0.5, 0.14), mx(0, 1.9, 0.72), d);
            N.geo('camo', CYL, mx(0, 1.95, 2.35, 0, 0.085, 3.3, 0.085, Math.PI / 2), c); N.geo('camo', CYL, mx(0, 1.95, 2.9, 0, 0.14, 0.6, 0.14, Math.PI / 2), d); N.geo('track', CYL, mx(0, 1.95, 4.05, 0, 0.13, 0.3, 0.13, Math.PI / 2)); U.geo('track', CYL, mx(0.45, 2.0, 0.95, 0, 0.03, 0.7, 0.03, Math.PI / 2));
            U.geo('camo', CYL, mx(0.5, 2.27, -0.75, 0, 0.3, 0.14, 0.3), d); U.geo('track', CYL, mx(0.5, 2.35, -0.75, 0, 0.24, 0.05, 0.24)); U.geo('track', roundGeo(0.09, 0.12, 0.7, 0.03), mx(0.5, 2.52, -0.35)); U.geo('track', CYL, mx(0.5, 2.53, 0.2, 0, 0.022, 0.7, 0.022, Math.PI / 2));   // makineli
            for (let i = 0; i < 3; i++) U.geo('camo', roundGeo(0.5, 0.3, 0.34, 0.06), mx(-0.62 + i * 0.6, 1.85, -1.82), pick([d, '#b7ab86', c])); U.geo('track', CYL6, mx(-0.7, 3.1, -1.1, 0, 0.012, 1.9, 0.012));
            [-1, 1].forEach(s => { for (let i = 0; i < 3; i++) U.geo('track', CYL, mx(s * 0.98, 2.0, 0.35 + i * 0.16, s * 0.5, 0.05, 0.3, 0.05, 0.9)); });
        }
        [-1, 1].forEach(s => { S.geo('track', CYL, mx(s * 0.95, 1.36, 2.3, 0, 0.13, 0.16, 0.13, Math.PI / 2)); S.geo('head', CYL, mx(s * 0.95, 1.36, 2.39, 0, 0.1, 0.02, 0.1, Math.PI / 2)); S.geo('tail', roundGeo(0.16, 0.07, 0.04, 0.02), mx(s * 0.75, 1.2, -2.93)); });
        S.geo('camo', roundGeo(0.6, 0.12, 0.5, 0.04), mx(-0.4, 1.5, 1.45), d); for (let i = 0; i < 7; i++) S.geo('track', roundGeo(1.5, 0.03, 0.08, 0.01), mx(0, 1.46, -1.75 - i * 0.13));   // sürücü kapağı, motor ızgarası
        [S, U, N].forEach(q => boxUV(q, 'camo', 2.6)); const L = q => q.meshes().map(m => [m.geometry, m.material]); tankG = { hull: L(S), turret: L(U), gun: L(N) };
    }
    return tankG;
}
export const tankMeshes = (g, list, m4) => { list.forEach(([a, m]) => { const o = new THREE.Mesh(a, m); o.castShadow = o.receiveShadow = true; if (m4) o.applyMatrix4(m4); g.add(o); }); return g; };
export function makeTank() { const g = new THREE.Group(), p = tankParts(); [p.hull, p.turret, p.gun].forEach(l => tankMeshes(g, l)); return g; }

// ------------------------------------------------------------------ KÖPRÜ
const cab = z => { if (z > TW[0]) return 2 + (TOP - 2) * Math.pow(Math.max(0, 1 - (z - TW[0]) / 172), 1.12); if (z < TW[1]) return 1 + (TOP - 1) * Math.pow(Math.max(0, 1 - (TW[1] - z) / 46), 1.05); const u = (2 * z - TW[0] - TW[1]) / (TW[0] - TW[1]); return 7 + (TOP - 7) * u * u; };
function bridge(S, F, glow, flat) {
    SEGS.forEach(([a, b]) => {
        flat('road4', -HW, HW, a, b, 5, 0.004); [-7.35, 7.35].forEach(x => flat('mark', x - 0.07, x + 0.07, a, b, 1, 0.009)); [-3.7, 3.7].forEach(x => { for (let z = Math.ceil(a / 6) * 6; z - 2.5 > b; z -= 6) if (z < a) flat('mark', x - 0.07, x + 0.07, z, z - 2.5, 1, 0.009); }); [-0.16, 0.16].forEach(x => flat('markY', x - 0.06, x + 0.06, a, b, 1, 0.009));
        // altta çelik kutu kiriş; kesik uçlarda kırık beton ve çıkmış demirler
        F.box('girder', -7.6, 7.6, -3.4, -0.6, b + 0.1, Math.min(a, 175) - 0.1, '#6d757e', 3);
        [[a, 1], [b, -1]].forEach(([z, s]) => { if (z > 100 || z === SQUARE) return; for (let i = 0; i < 40; i++) { const l = rr(0.3, 0.8); S.geo('girder', CYL6, mx(-7.7 + i * 0.395, -0.3 - (i % 2) * 0.3, z + s * -l * 0.4, rr(-0.25, 0.25), 0.016, l, 0.016, Math.PI / 2 + rr(-0.5, 0.2)), '#4a3a32'); } for (let i = 0; i < 16; i++) { const q = rr(0.12, 0.4); S.geo('plain', new THREE.IcosahedronGeometry(1, 0), mx(rr(-7.6, 7.6), -0.1 - q * 0.6, z + s * rr(-0.05, 0.16), R() * 6, q, q * 0.6, q * 0.7), '#8f8d88'); } });
        for (let z = Math.min(a, 110) - 1; z > b + 0.3; z -= 2) [-1, 1].forEach(s => S.box('girder', s * 8.02 - 0.06, s * 8.02 + 0.06, 0, 1.02, z - 0.07, z + 0.07, '#8a929b', 1));
        [-1, 1].forEach(s => { [0.42, 0.78].forEach(y => S.box('girder', Math.min(s * 7.9, s * 8.0), Math.max(s * 7.9, s * 8.0), y, y + 0.22, b, a, '#b9c0c8', 2)); S.box('girder', s * 8.02 - 0.08, s * 8.02 + 0.08, 1.02, 1.1, b, a, '#c6ccd3', 2); });
    });
    [-1, 1].forEach(s => {
        const lo = Math.min(s * W0X, s * W1X), hi = Math.max(s * W0X, s * W1X); flat('walk4', lo, hi, 175, SQUARE, 4, 0.0); F.box('girder', lo - 0.2, hi + 0.2, -1.0, -0.04, SQUARE, 175, '#747c86', 3); F.box('girder', Math.min(s * HW, s * W0X), Math.max(s * HW, s * W0X), -0.7, -0.35, SQUARE, 175, '#4d545c', 3);
        const X = s * W1X; for (let z = 110; z > SQUARE; z -= 2.2) S.box('girder', X - 0.05, X + 0.05, 0, 1.35, z - 0.05, z + 0.05, '#9aa2ab', 1); [0.28, 0.55, 0.82, 1.09, 1.35].forEach(y => S.box('girder', X - 0.03, X + 0.03, y - 0.03, y + 0.03, SQUARE, 110, '#b9c0c8', 2)); S.box('girder', s * W0X - 0.06, s * W0X + 0.06, 0, 0.3, SQUARE, 175, '#8a929b', 2);
        // halat, askılar, ışıklar
        const P = []; for (let z = 160; z >= -196; z -= 4) P.push(new THREE.Vector3(s * CX, cab(z), z)); F.geo('girder', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 170, 0.3, 7), mx(0, 0, 0), '#aeb5bd');
        for (let z = 140, i = 0; z > -190; z -= 4, i++) { if (TW.some(t => Math.abs(z - t) < 2.6)) continue; const y = cab(z); if (y < 3) continue; const q = (i % 2 ? 1 : -1) * Math.min(1.9, y * 0.06), len = Math.hypot(y, q); F.geo('girder', CYL6, mx(s * CX, y / 2, z + q / 2, 0, 0.042, len, 0.042, Math.atan2(-q, y)), '#c4cad1'); S.geo('girder', roundGeo(0.24, 0.5, 0.3, 0.05), mx(s * CX, 0.1, z + q), '#8a929b'); }
        for (let z = 156, i = 0; z > -194; z -= 3.6, i++) glow.push(i % 3 ? [s * CX, cab(z) + 0.36, z, 1.15, 0.62, 0.72, 1] : [s * CX, cab(z) + 0.36, z, 1.4, 1, 0.2, 0.16]);
        for (let z = 168; z > SQUARE; z -= 6) { S.geo('white', roundGeo(0.05, 0.06, 0.6, 0.02), mx(s * (W1X - 0.07), 0.2, z)); }
    });
    TW.forEach(z => {
        [-1, 1].forEach(s => { const g = new THREE.CylinderGeometry(0.80, 1, 1, 4, 14); g.rotateY(Math.PI / 4); F.geo('tower', g, mx(s * CX, (TOP + 1 - 30) / 2, z, 0, 1.55, TOP + 1 + 30, 2.5), '#a9b0b8'); F.box('tower', s * CX - 1.25, s * CX + 1.25, TOP + 0.8, TOP + 2, z - 2, z + 2, '#a9b0b8', 3); F.geo('tail', SPH, mx(s * CX, TOP + 2.5, z, 0, 0.4)); glow.push([s * CX, TOP + 2.6, z, 5, 1, 0.12, 0.08]); F.box('ashlar', s * CX - 7, s * CX + 7, -30, -17, z - 9, z + 9, '#8e8a80', 3); });
        [[13.5, 2.2], [31, 2], [48, 2], [TOP, 2.4]].forEach(([y, h]) => F.box('tower', -CX, CX, y - h / 2, y + h / 2, z - 1.2, z + 1.2, '#a9b0b8', 3)); F.box('tower', -CX, CX, -9, -6, z - 1.6, z + 1.6, '#a9b0b8', 3);
        [-1, 1].forEach(s => { for (let y = 3; y < TOP - 2; y += 4) glow.push([s * (CX - 1.3), y, z + 1.9, 1.3, 1, 0.25, 0.2]); });
    });
}
// ------------------------------------------------------------------ YAKALAR
const shA = x => -198 + Math.pow(Math.min(1, Math.abs(x) / 620), 2) * 120 + Math.max(0, Math.abs(x) - 430) * 0.8, shE = x => 172 - Math.pow(Math.min(1, Math.abs(x) / 620), 2) * 70 - Math.max(0, Math.abs(x) - 430) * 0.5;
const st = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
function landY(d, x, u) {   // d: -1 Asya (kameranın baktığı yön), 1 Avrupa; u: kıyıdan içeri
    const n = Math.sin(x * 0.013 + d) * 15 + Math.sin(x * 0.037 + u * 0.02) * 7 + Math.sin(x * 0.09 + u * 0.05) * 2.5, h = SEA - 1.5 + Math.pow(Math.min(1, u / 210), 0.72) * (74 + n) + (u > 210 ? Math.sin(u * 0.02) * 4 : 0), a = Math.abs(x);
    if (d < 0) { const p = st(62, 34, a) * st(34, 46, u); return h + (-0.35 - h) * p; } const p = st(40, 16, a) * st(2, 14, u); return h + (-0.35 - h) * p;
}
function shore(F, d, glow) {
    const B = F.get('land'), col = new THREE.Color(), xs = [], us = [0, 4, 10, 20, 32, 40, 48, 60, 76, 95, 120, 150, 185, 230]; for (let x = -720; x <= 720; x += Math.abs(x) < 110 ? 10 : 24) xs.push(x);
    const Z = (x, u) => (d < 0 ? shA(x) - u : shE(x) + u), o = B.p.length / 3, nu = us.length, P = (x, u) => [x, landY(d, x, u), Z(x, u)];
    xs.forEach(x => us.forEach(u => { const p = P(x, u), n = new THREE.Vector3(-(landY(d, x + 3, u) - landY(d, x - 3, u)) / 6, 1, -(landY(d, x, u + 3) - landY(d, x, Math.max(0, u - 3))) / 6 * d).normalize(); B.p.push(...p); B.n.push(n.x, n.y, n.z); B.u.push(x * 0.1, u * 0.1); col.set(pick(['#1f2a1c', '#28321f', '#1b2419'])); B.c.push(col.r, col.g, col.b); }));
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < nu - 1; j++) { const a = o + i * nu + j, b = a + nu; d < 0 ? B.i.push(a, b, a + 1, b, b + 1, a + 1) : B.i.push(a, a + 1, b, b, a + 1, b + 1); }
    const n = COARSE ? 230 : 430;
    for (let i = 0; i < n; i++) {
        const x = Math.sign(R() - 0.5) * (i % 3 ? rr(24, 330) : rr(200, 700)), u = Math.pow(R(), 1.3) * 205 + 3; if (Math.abs(x) < 48 && u > 26) continue; if (Math.abs(x) < 30 && d > 0) continue;
        const [, y, z] = P(x, u), w = rr(10, 20), D = rr(8, 13), h = 3.4 * Math.floor(rr(2, u > 120 ? 7 : 5)), y0 = y - 5, y1 = y + h, a = x - w / 2, b = x + w / 2, zf = z - d * D / 2, zb = z + d * D / 2, k = R() < 0.6 ? 'modern' : 'apts:' + Math.floor(R() * 3), c = pick(['#a99c8c', '#bdb0a0', '#94897d', '#b39c8c', '#8d9096']), m = Math.max(zf, zb), q = Math.min(zf, zb);
        if (d < 0) wall(F, k, a, m, b, m, y0, y1, [0, 0, 1], c, 3.4, 3.4); else wall(F, k, b, q, a, q, y0, y1, [0, 0, -1], c, 3.4, 3.4);
        if (x > 0) wall(F, k, a, q, a, m, y0, y1, [-1, 0, 0], c, 3.4, 3.4); else wall(F, k, b, m, b, q, y0, y1, [1, 0, 0], c, 3.4, 3.4); F.box('plain', a - 0.4, b + 0.4, y1, y1 + 0.7, q - 0.4, m + 0.4, '#5d3a30', 4, 'xXYzZ');
        if (i % 2 === 0) glow.push([x + w * 0.6, y + 5, zf - d * 1.5, rr(2, 3.4), 1, rr(0.55, 0.8), rr(0.25, 0.5)]);
    }
    for (let x = -700; x <= 700; x += 13) { if (Math.abs(x) < 12) continue; const [, , z] = P(x, 1); glow.push([x, SEA + 5, z + d * 2, 3.2, 1, 0.66, 0.32]); F.geo('steel', CYL6, mx(x, SEA + 2.3, z + d * 2, 0, 0.12, 5, 0.12)); }   // sahil yolu lambaları
    for (let x = -700; x < 700; x += 24) { const a = P(x, 0.5), b = P(x + 24, 0.5), nx = 0, q = [a[0], SEA - 1, a[2]], w = [b[0], SEA - 1, b[2]], e = [b[0], SEA + 1.6, b[2]], f = [a[0], SEA + 1.6, a[2]]; d < 0 ? F.quad('ashlar', q, w, e, f, [nx, 0, 1], 10, 1.2, '#8e8a80') : F.quad('ashlar', w, q, f, e, [nx, 0, -1], 10, 1.2, '#8e8a80'); }
}
function towers(S, glow) {   // Çamlıca kulesi ve tepedeki vericiler
    const x = 205, z = -430; S.geo('ctower', new THREE.CylinderGeometry(5, 11, 90, 18), mx(x, 80, z), '#c9ced4'); [[118, 13, 30], [138, 9, 14]].forEach(([y, r, h]) => S.geo('ctower', new THREE.SphereGeometry(1, 20, 12), mx(x, y, z, 0, r, h, r), '#c9ced4')); S.geo('steel', CONE, mx(x, 176, z, 0, 2.4, 62, 2.4)); for (let i = 0; i < 9; i++) glow.push([x, 96 + i * 8, z + 13, 7, 0.35, 0.55, 1]); glow.push([x, 207, z, 9, 1, 0.1, 0.1]);
    [[-150, -420, 62], [-168, -430, 78], [-133, -428, 50]].forEach(([a, b, h]) => { S.geo('steel', CONE, mx(a, 30 + h / 2, b, 0, 1.8, h, 1.8)); [0.4, 0.7, 1].forEach(q => glow.push([a, 30 + h * q, b, 5, 1, 0.12, 0.1])); });
}
function plaza(S, glow, flat) {   // köprünün Anadolu ucu: beton alan, gişeler, viyadük ayakları
    flat('walk4', -18, 18, SQUARE, END, 4, 0.004); flat('road4', -34, 34, END, -282, 5, 0); [-1, 1].forEach(s => { flat('walk4', Math.min(s * 18, s * 24), Math.max(s * 18, s * 24), SQUARE, END, 4, -0.004); });
    S.box('girder', -24, 24, -2.4, -0.03, END, SQUARE + 0.2, '#747c86', 3, 'xXyzZ'); [-196, -214, -232].forEach(z => [-14, 14].forEach(x => S.box('ashlar', x - 1.6, x + 1.6, -40, -2.2, z - 1.6, z + 1.6, '#8e8a80', 3)));
    [-1, 1].forEach(s => { S.box('ashlar', s * 18.3 - 0.3, s * 18.3 + 0.3, 0, 0.72, END, SQUARE, '#b9b4a6', 1.6); S.box('plain', s * 18.3 - 0.38, s * 18.3 + 0.38, 0.72, 0.82, END, SQUARE, '#d8d2c2', 1.6); for (let z = SQUARE; z > END; z -= 2.2) S.box('girder', s * 23.9 - 0.05, s * 23.9 + 0.05, 0, 1.3, z - 0.05, z + 0.05, '#9aa2ab', 1); [0.5, 0.9, 1.3].forEach(y => S.box('girder', s * 23.9 - 0.03, s * 23.9 + 0.03, y - 0.03, y + 0.03, END, SQUARE, '#b9c0c8', 2)); S.box('girder', Math.min(s * 8, s * 24), Math.max(s * 8, s * 24), 0, 0.5, SQUARE - 0.2, SQUARE + 0.2, '#8a929b', 2); });
    S.box('ashlar', -18.6, 18.6, 0, 0.72, END - 0.6, END, '#b9b4a6', 1.6);
    const z = -249; S.box('girder', -30, 30, 6.2, 7.6, z - 5, z + 5, '#d5dbe2', 3); S.box('tail', -30.05, 30.05, 6.7, 7.05, z - 5.06, z + 5.06, '#fff', 3); for (let i = 0; i <= 10; i++) { const x = -28 + i * 5.6; S.geo('girder', CYL, mx(x, 3.1, z, 0, 0.22, 6.2, 0.22), '#aeb5bd'); S.geo('car', roundGeo(1.5, 2.5, 3.4, 0.15), mx(x, 1.4, z), '#cfd6dd'); S.geo('white', roundGeo(1.2, 0.9, 3.0, 0.05), mx(x, 1.95, z + 0.24)); S.geo('white', roundGeo(3.2, 0.05, 0.4, 0.02), mx(x + 2.8, 6.17, z + 2)); glow.push([x + 2.8, 6.0, z + 2.4, 3.2, 0.9, 0.95, 1]); if (i < 10) { const ok = i % 3 === 1; S.geo(ok ? 'green' : 'tail', roundGeo(0.75, 0.75, 0.1, 0.1), mx(x + 2.8, 7.0 - 1.3, z + 5)); glow.push([x + 2.8, 5.7, z + 5.2, 1.8, ok ? 0.1 : 1, ok ? 1 : 0.1, 0.12]); } }
    mosque(S, 0, -318);
    {   // caminin ön yüzü: taş kaplama, üç sıra kemerli pencere, son cemaat yeri
        const Z = -299.9, c = '#cbbb9b', arch = (x, y, w, h, k, o, col) => { const sh = new THREE.Shape(); sh.moveTo(-w, 0); sh.lineTo(-w, h - w); sh.absarc(0, h - w, w, Math.PI, 0, true); sh.lineTo(w, 0); sh.closePath(); S.geo(k, new THREE.ShapeGeometry(sh, 10), mx(x, y, Z + o), col); };
        S.box('flood3', -20.1, 20.1, 0, 34.1, Z - 0.3, Z, c, 2.4, 'ZxX'); [11.4, 20.4, 29.2, 33.6].forEach(y => S.box('flood3', -20.5, 20.5, y, y + 0.55, Z - 0.2, Z + 0.5, '#e6d8ba', 2.4)); [-20, -12.4, 12.4, 20].forEach(x => S.box('flood3', x - 0.7, x + 0.7, 0, 35, Z - 0.2, Z + 0.7, '#ddcfb0', 2.4));
        [13, 22].forEach((y, r) => { for (let i = -5; i <= 5; i++) { if (Math.abs(i) === 4) continue; const x = i * 3.1; arch(x, y - 0.3, 1.18, 6.4, 'flood3', 0.06, '#efe2c4'); arch(x, y, 0.9, 5.8, 'cab', 0.1); arch(x, y + 0.2, 0.72, 5.3, (i + r) % 3 ? 'warmW' : 'cab', 0.13); [-0.3, 0.3].forEach(q => S.box('iron', x + q - 0.04, x + q + 0.04, y, y + 5, Z + 0.15, Z + 0.2, '#fff', 1)); } });
        for (let i = -3; i <= 3; i++) { const x = i * 5.2; arch(x, 0, 2.1, 8.6, 'cab', 2.62); arch(x, 0, 1.6, 7.4, 'warmW', 2.6); S.geo('flood2', new THREE.SphereGeometry(2.4, 18, 8, 0, 6.29, 0, 1.571), mx(x, 10.2, Z + 1.3), '#7d8a8c'); } S.box('flood3', -18.4, 18.4, 8.9, 10.3, Z, Z + 2.9, '#e6d8ba', 2.4); for (let i = -4; i <= 3; i++) S.geo('flood3', CYL, mx(i * 5.2 + 2.6, 4.4, Z + 2.8, 0, 0.42, 9, 0.42), '#efe2c4');
    } S.geo('flood2', new THREE.CylinderGeometry(1.7, 2, 62, 16), mx(-34, 31, -330), '#e2d4b8'); S.geo('flood2', new THREE.CylinderGeometry(1.7, 2, 62, 16), mx(34, 31, -330), '#e2d4b8'); [-34, 34].forEach(x => { S.geo('flood2', new THREE.ConeGeometry(1.9, 11, 16), mx(x, 67.5, -330), '#6d7a7c'); [40, 51].forEach(y => S.geo('flood2', new THREE.CylinderGeometry(2.8, 2, 2, 16), mx(x, y, -330), '#e2d4b8')); });
    [-34, -25, 25, 34].forEach(x => [41.2, 52.2].forEach(y => glow.push([x, y, x % 5 ? -329 : -303, 6, 0.4, 1, 0.55])));   // şerefe ışıkları
}
function sea(sky) {
    const g = new THREE.PlaneGeometry(1500, 760).rotateX(-Math.PI / 2); g.translate(0, SEA, -10);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, uniforms: { t: T, r: { value: rockTexture() }, s: { value: sky }, sun: { value: MOON } },
        vertexShader: 'varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
        fragmentShader: `uniform sampler2D r,s; uniform float t; uniform vec3 sun; varying vec3 w;
        vec3 sk(vec3 d){ return texture2D(s,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),1.).rgb; }
        void main(){ vec3 V=cameraPosition-w; float D=length(V); V/=D; vec2 p=w.xz;
            vec2 a=texture2D(r,p*.022+vec2(t*.009,t*.014)).rg-.5, b=texture2D(r,p*.061+vec2(-t*.02,t*.012)).rg-.5, c=texture2D(r,p*.007+vec2(t*.003,-t*.002)).rg-.5;
            vec2 q=(c*.8+a*.8+b*.6*smoothstep(260.,40.,D))*mix(.3,1.,smoothstep(520.,60.,D))*.6;
            vec3 N=normalize(vec3(q.x,1.,q.y)), R=reflect(-V,N); R.y=abs(R.y)+.01; R=normalize(R); float f=.03+.97*pow(1.-max(dot(N,V),0.),4.5);
            vec3 col=mix(vec3(.006,.016,.034)+vec3(.012,.020,.034)*clamp(q.x*2.+.5,0.,1.),sk(R)*1.15,clamp(f,0.,1.)); float g=max(dot(R,sun),0.); col+=vec3(.62,.74,1.)*(pow(g,220.)*2.2+pow(g,30.)*.12);
            float e=min(abs(w.z-(-85.)),200.); col+=vec3(.20,.12,.05)*smoothstep(.06,.34,q.x+q.y)*smoothstep(60.,150.,e)*.5;                     // kıyı ışıklarının pırıltısı
            gl_FragColor=vec4(col,clamp(.86-smoothstep(60.,420.,D)*.40+(q.x+q.y)*1.1,.38,1.));
            #include <colorspace_fragment>
        }` })); m.renderOrder = -1; return m;
}
// ------------------------------------------------------------------ HELİKOPTER (önü -Z)
let heliG = null;
export function heli() {
    const g = new THREE.Group();
    if (!heliG) {
        const S = new Mesher(), c = '#3c4632'; S.geo('car', SPH, mx(0, 0, -0.6, 0, 1.15, 1.2, 2.6), c); S.geo('car', roundGeo(2.0, 1.7, 3.2, 0.5), mx(0, 0.05, 0.6), c); S.geo('cab', SPH, mx(0, 0.18, -1.35, 0, 1.0, 0.95, 1.95)); S.geo('car', new THREE.CylinderGeometry(0.24, 0.62, 5.6, 14), mx(0, 0.35, 4.6, 0, 1, 1, 1, Math.PI / 2), c); S.geo('car', roundGeo(1.2, 0.6, 2.6, 0.25), mx(0, 1.2, 0.5), c);
        S.geo('car', roundGeo(0.12, 1.9, 0.9, 0.05), mx(0, 1.05, 7.3, 0, 1, 1, 1, -0.35), c); S.geo('car', roundGeo(2.4, 0.08, 0.6, 0.03), mx(0, 0.4, 6.7), c); S.geo('iron', CYL, mx(0, 1.75, 0.3, 0, 0.12, 0.7, 0.12)); [-1, 1].forEach(s => { S.geo('iron', CYL6, mx(s * 1.05, -1.45, 0, 0, 0.05, 4, 0.05, Math.PI / 2)); [-0.9, 1].forEach(z => S.geo('iron', CYL6, mx(s * 0.85, -1.1, z, 0, 0.04, 0.9, 0.04, 0, s * 0.5))); });
        S.geo('iron', CYL, mx(0, -1.15, -1.5, 0, 0.25, 0.4, 0.25)); heliG = S.meshes().map(m => [m.geometry, m.material]);
    }
    heliG.forEach(([a, m]) => g.add(new THREE.Mesh(a, m)));
    const disc = new THREE.MeshBasicMaterial({ color: '#b9c4d6', transparent: true, opacity: 0.10, side: THREE.DoubleSide, depthWrite: false }), rot = new THREE.Group(); rot.position.set(0, 2.1, 0.3); rot.add(new THREE.Mesh(new THREE.CircleGeometry(6, 40).rotateX(-Math.PI / 2), disc)); for (let i = 0; i < 2; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(12, 0.05, 0.32), M.iron); b.rotation.y = i * Math.PI / 2; rot.add(b); } g.add(rot);
    const tail = new THREE.Group(); tail.position.set(0.18, 1.5, 7.5); tail.add(new THREE.Mesh(new THREE.CircleGeometry(1, 20).rotateY(Math.PI / 2), disc)); g.add(tail);
    const red = new THREE.Mesh(SPH, M.tail); red.scale.setScalar(0.12); red.position.set(0, -1.2, 1.2); g.add(red);
    return { g, rot, red };
}
const beamMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0.16 } }, vertexShader: 'varying vec2 u; varying vec3 n,v; void main(){ u=uv; n=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform float k; varying vec2 u; varying vec3 n,v; void main(){ float e=pow(abs(dot(normalize(n),v)),1.6); gl_FragColor=vec4(vec3(.80,.90,1.)*k*e*mix(.25,1.5,u.y*u.y),1.); }' });
const beamGeo = new THREE.CylinderGeometry(0.02, 1, 1, 30, 1, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2);   // ucu 0'da, +Z'ye açılır
export function beam(scene) { const b = new THREE.Mesh(beamGeo, beamMat()); b.frustumCulled = false; b.renderOrder = 4; scene.add(b); return b; }

// ------------------------------------------------------------------ KURULUM
let W0 = null;
function make() {
    mats(); M.flood2 = M.flood2 || flood(std({ vertexColors: true, roughness: 0.9 }), '1.05,.62,.30', 20, 0.016, 'far');
    const group = new THREE.Group(), S = new Mesher(), F = new Mesher(), glow = [], casters = []; reseed(1507);
    const flat = (k, x0, x1, z0, z1, t, y = 0) => S.quad(k, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0], (x1 - x0) / t, (z0 - z1) / t, '#fff', x0 / t, -z0 / t);
    bridge(S, F, glow, flat); plaza(F, glow, flat); shore(F, -1, glow); if (!COARSE) shore(F, 1, glow); else shore(F, 1, []); towers(F, glow);
    for (let k = -13; k < 9; k++) { const z = k * 18 + 9; if (z < END) continue; [-1, 1].forEach(s => streetLamp(S, s * (z < SQUARE ? 19.4 : 8.7), z, s, glow)); }
    [[-60, -40, 0.6], [85, -110, -0.4], [-130, 30, 1.4], [46, 60, 0.2], [160, -60, 2]].forEach(([x, z, r], i) => { const q = new Mesher(); boat(q, 0, 0, 0, 1.6, pick(['#a8322a', '#2f6f8f', '#f2ead9'])); q.b.forEach((B, k) => { const t = F.get(k), o = t.p.length / 3, c = Math.cos(r), s = Math.sin(r); for (let j = 0; j < B.p.length; j += 3) { t.p.push(B.p[j] * c + B.p[j + 2] * s + x, B.p[j + 1] + 1.3 + SEA, -B.p[j] * s + B.p[j + 2] * c + z); t.n.push(B.n[j] * c + B.n[j + 2] * s, B.n[j + 1], -B.n[j] * s + B.n[j + 2] * c); } t.c.push(...B.c); t.u.push(...B.u); B.i.forEach(v => t.i.push(v + o)); }); glow.push([x, SEA + 7, z, 4, 1, i % 2 ? 0.9 : 0.3, i % 2 ? 0.8 : 0.2]); });
    boxUV(F, 'girder', 3); boxUV(F, 'tower', 3);
    const skip = new Set(['road4', 'walk4', 'mark', 'markY', 'white', 'tail', 'green', 'land', 'modern', 'flood2', 'flood3', 'ctower', 'warmW', 'head', 'apts:0', 'apts:1', 'apts:2']);
    const over = new THREE.Group(), mir = new THREE.Group(); S.meshes().forEach(m => { group.add(m); if (!skip.has(m.userData.k)) casters.push(m); });
    F.meshes().forEach(m => { over.add(m); if (!skip.has(m.userData.k)) casters.push(m); mir.add(new THREE.Mesh(m.geometry, m.material)); }); mir.scale.y = -1; mir.position.y = SEA * 2; group.add(over, mir);
    // ışıkların sudaki uzamış yansıması
    const gl2 = []; glow.forEach(([x, y, z, s, r, g, b]) => { if (y < SEA + 60 && s > 1.7 && Math.abs(x) > 20) for (let i = 1; i < 4; i++) gl2.push([x, SEA - (y - SEA) * (0.25 + i * 0.4), z - Math.sign(z + 10) * i * 3, s * (1.1 - i * 0.2), r * 0.42, g * 0.42, b * 0.42]); });
    const halo = makeHalo(glow.concat(gl2)); group.add(halo);
    // kulelerin arasına asılı dev bayrak
    const flag = clothMesh(13, 8.7, flagTR, 22, 0.35); flag.position.set(0, 23, TW[0] + 1.5); flag.material.emissive.set('#ffffff'); flag.material.emissiveMap = flag.material.map; flag.material.emissiveIntensity = 0.42; group.add(flag);
    const f2 = flag.clone(); f2.position.z = TW[1] + 1.5; group.add(f2);
    const fs = new Mesher(); ferry(fs); const fe = new THREE.Group(), fa = new THREE.Group(), fb = new THREE.Group(); fs.meshes().forEach(m => { fa.add(m); fb.add(new THREE.Mesh(m.geometry, m.material)); }); fb.scale.y = -1; fe.add(fa, fb); fe.rotation.y = Math.PI / 2; fe.position.set(-90, SEA, -88); group.add(fe);
    const sky = bakeSky(G.renderer, MOON, 0, 1), dome = skyDome(sky), pm = new THREE.PMREMGenerator(G.renderer), env = pm.fromEquirectangular(sky).texture; pm.dispose(); group.add(sea(sky));
    group.traverse(o => { o.updateMatrix(); if (o !== group && o !== fe) o.matrixAutoUpdate = false; });
    return { group, casters, dome, env, halo, ferry: fe };
}
const FIRES = [[-12.9, -57], [13.1, -128], [12.8, 14], [-13, -172]];   // yaya yolunda yanan araçlar
// Arka plandaki büyük caminin ışıklı adı: revakın üstünde, meydandan ve köprüden okunur
function camiAdi(scene) {
    const t = canvasTex(1536, 200, (g, w, h) => { g.fillStyle = '#0d2b22'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d8b45a'; g.lineWidth = 10; g.strokeRect(12, 12, w - 24, h - 24); g.lineWidth = 3; g.strokeRect(26, 26, w - 52, h - 52); g.shadowColor = '#ffcf6a'; g.shadowBlur = 26; g.fillStyle = '#ffe9b0'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, tr('BÜYÜK ÇAMLICA CAMİİ'), w / 2, h / 2 + 6, w - 130, 122, 'Georgia, serif'); g.shadowBlur = 0; fitText(g, tr('BÜYÜK ÇAMLICA CAMİİ'), w / 2, h / 2 + 6, w - 130, 122, 'Georgia, serif'); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(27, 3.5), new THREE.MeshBasicMaterial({ map: t, fog: false })); m.position.set(0, 12.6, -298.9); scene.add(m);
    // yolun üstündeki büyük ışıklı harfler: uzaktan da okunur
    const t2 = canvasTex(2048, 220, (g, w, h) => { g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = 'rgba(48,26,4,0.95)'; g.fillStyle = '#fff1c4'; const s = tr('BÜYÜK ÇAMLICA CAMİİ'); let f = 170; g.font = `bold ${f}px Georgia, serif`; f = Math.min(f, f * (w - 60) / g.measureText(s).width); g.font = `bold ${f}px Georgia, serif`; g.shadowColor = '#ffb648'; g.shadowBlur = 30; g.strokeText(s, w / 2, h / 2); g.fillText(s, w / 2, h / 2); g.shadowBlur = 0; g.fillText(s, w / 2, h / 2); });
    const n = new THREE.Mesh(new THREE.PlaneGeometry(33, 3.55), new THREE.MeshBasicMaterial({ map: t2, transparent: true, fog: false, depthWrite: false })); n.position.set(0, 9.7, -247.6); n.renderOrder = 2; scene.add(n);
    const b = new THREE.Mesh(new THREE.BoxGeometry(27.5, 4, 0.5), new THREE.MeshLambertMaterial({ color: '#6b5a34' })); b.position.set(0, 12.6, -299.2); scene.add(b);
}
export const KOPRU = {
    ...HQ, sunDir: MOON, mats: () => mats(),
    props: { ...HQ.props, ...VATAN.props, sandbags: { build: g => { mats(); const S = new Mesher(); for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - (r === 2 ? 1 : 0); i++) S.geo('sack', roundGeo(0.78, 0.32, 0.62, 0.15), mx(-1.1 + i * 0.73 + (r % 2) * 0.18 + (r === 2 ? 0.3 : 0), 0.16 + r * 0.28, (i % 2 ? 0.05 : -0.05), (i * 7 + r) % 3 * 0.08 - 0.08), ['#a08e64', '#8d7c55', '#b09d72'][(i + r) % 3]); addAll(g, S); } } },
    build(scene, Wd) {
        const w = W0 = W0 || make(); scene.add(w.group, w.dome); scene.environment = w.env; scene.background = null;
        FIRES.forEach(([x, z]) => { const g = new THREE.Group(); wreck(g); g.position.set(x, 0, z); g.rotation.y = 0.15; scene.add(g); });
        bakeStatic(G.renderer, w.casters, MOON, { x0: -26, x1: 26, z0: 112, z1: -262, h: 24 }, COARSE ? 1024 : 1536, 4096);
        LOOK.uNight.value = 1; LOOK.uExpo.value = 1.2; LOOK.uLampC.value.set(120, 76, 40); LOOK.uLampP.value.set(18, 8.3, 5.9, 9); LOOK.uLampZ.value.set(172, END, SQUARE, 19);
        scene.onBeforeRender = (r, s, cam) => { lookFrame(cam); w.dome.position.setFromMatrixPosition(cam.matrixWorld); haloFrame(w.halo, r, cam); };
        // bayraklı kalabalık: yolun kenarı, yaya yolları, meydanın iki yanı
        const Q = (a, b) => a + Math.random() * (b - a), folk = (n, f) => Array.from({ length: COARSE ? Math.ceil(n * 0.6) : n }, () => ({ ...(Math.random() < 0.65 ? looks.press() : looks.man()), hair: Math.random() < 0.5 ? '#292524' : '#6b4a2c', s: 0.94 + Math.random() * 0.12, hold: Math.random() < 0.45 ? HOLD.flag : Math.random() < 0.15 ? HOLD.phone : undefined, ...f() })), pose = o => o.hold === HOLD.phone ? 'phone' : o.hold ? 'cheer' : 'clap', p2 = o => o.hold === HOLD.phone ? 'phone' : o.hold ? 'cheer' : 'point';
        [[-1, 6.4, 7.4, 0, 6, 7], [1, 6.4, 7.4, 0, 6, 7], [-1, 11, 15, -10, 9, 12], [1, 11, 15, -34, 9, 12], [-1, 11, 15, -88, 11, 12], [1, 11, 15, -100, 10, 12], [-1, 15.2, 17.2, -210, 23, 16], [1, 15.2, 17.2, -210, 23, 16], [-1, 19.6, 23, -210, 23, 18], [1, 19.6, 23, -210, 23, 18]].forEach(([s, a, b, z, d, n], i) => poseCycle(scene, Wd, folk(n, () => ({ hd: i < (COARSE ? 2 : 6), x: s * Q(a, b), z: z + Q(-d, d), yaw: -s * Math.PI / 2 + Q(-0.6, 0.6) })), [pose, p2], [1.8, 1.2], { offset: i * 0.7 }));
        poseCycle(scene, Wd, folk(16, () => ({ x: Q(-15, 15), z: END - Q(1.5, 5), yaw: Q(-0.5, 0.5) })), [pose, p2], [1.6, 1.4], {});
        camiAdi(scene);
        // helikopter, ışığı oyuncunun çevresini tarar; uzakta gökyüzünü tarayan projektörler
        const h = heli(), hb = beam(scene); scene.add(h.g); const bg = [[-120, -20, -300], [150, -8, -330], [-60, -18, -380]].map(([x, y, z]) => { const b = beam(scene); b.position.set(x, y, z); b.material.uniforms.k.value = 0.075; b.scale.set(13, 13, 320); return b; });
        const jets = [0, 1].map(() => { const j = buildFighter('foe', true); j.root.visible = false; scene.add(j.root); return j; });
        const sm = makeSmoke(scene, 0), p = new THREE.Vector3(), v = new THREE.Vector3(), tg = new THREE.Vector3(), PP = LOOK.uPolP.value, PC = LOOK.uPolC.value; let t = 0, jt = 5, jz = null, jx = 0, roared = false, tr = 0; Wd.smoke = sm;
        const FLAME = [3, 0.95, 0.18], CORE = [3, 2, 0.7], SMOKE = [0.10, 0.085, 0.08], rnd = (a, b) => a + Math.random() * (b - a);
        Wd.movers.push((dt, time) => {
            T.value = time % 1000; sm.update(dt); const c = G.player.pos;
            w.ferry.position.x = -260 + (time * 3) % 560; w.ferry.position.y = SEA + Math.sin(time * 0.7) * 0.12; w.ferry.updateMatrix();
            const a = time * 0.16; h.g.position.set(c.x * 0.3 + Math.sin(a) * 30, 25 + Math.sin(time * 0.5) * 1.2, c.z - 36 + Math.cos(a) * 14); h.g.rotation.set(0.10, -Math.PI / 2 + a + Math.sin(a) * 0.3, Math.sin(time * 0.6) * 0.06); h.rot.rotation.y = time * 23; h.red.visible = (time * 1.4) % 1 < 0.4;
            tg.set(Math.sin(time * 0.55) * 6, 0, c.z - 11 + Math.sin(time * 0.37) * 9); p.copy(h.g.position); p.y -= 1.2; hb.position.copy(p); hb.lookAt(tg); hb.scale.set(3.4, 3.4, p.distanceTo(tg) + 0.6); PP[0].set(tg.x, 4.4, tg.z); PC[0].set(34, 38, 44);
            const fi = FIRES.reduce((m, f) => Math.abs(f[1] - c.z) < Math.abs(m[1] - c.z) ? f : m), fk = 15 + Math.sin(time * 13) * 3 + Math.sin(time * 23) * 3; PP[1].set(fi[0], 2, fi[1]); PC[1].set(fk * 1.7, fk * 0.7, fk * 0.18);
            bg.forEach((b, i) => { const q = time * (0.16 + i * 0.05) + i * 2; b.lookAt(b.position.x + Math.sin(q) * 60, b.position.y + 130, b.position.z + 30 + Math.cos(q * 0.7) * 50); });
            // alçak uçan F-16 çifti
            jt -= dt; if (jt < 0) { jt = rnd(11, 16); jx = rnd(-26, 26); jz = c.z + 150; roared = false; }
            if (jz !== null) { jz -= dt * 115; jets.forEach((j, i) => { j.root.visible = true; j.root.position.set(jx + i * 17, 74 + i * 5, jz + i * 22); j.root.rotation.set(0.03, 0, Math.sin(time * 1.4 + i) * 0.22); j.root.scale.setScalar(1.9); j.flames.forEach(f => f.scale.set(1.3, 1 + Math.random() * 0.4, 1.3)); }); if (!roared && Math.abs(jz - c.z) < 25) { roared = true; playSfx('boom', { rate: 0.35, vol: 0.3 }); } if (jz < c.z - 330) { jz = null; jets.forEach(j => { j.root.visible = false; }); } }
            tr -= dt; if (tr < 0) { tr = Math.random() < 0.85 ? 0.12 : rnd(1.5, 4); const s = Math.sin(time * 0.3) > 0 ? 1 : -1; p.set(s * 120, 12, -330); sm.emit(p, v.set(s * -34 + rnd(-3, 3), 62, rnd(-6, 6)), 1.3, 1.1, 2.6, [3, 0.7, 0.25], 0.9, 1); }   // uzakta izli mermiler
            t -= dt; if (t > 0) return; t = 0.09;
            for (const [x, z] of FIRES) { if (Math.abs(z - c.z) > 85) continue; for (let i = 0; i < 3; i++) sm.emit(p.set(x + rnd(-0.55, 0.55), rnd(1.0, 1.6), z + rnd(-1.5, 1.5)), v.set(rnd(-0.3, 0.3), rnd(1.6, 3.2), rnd(-0.2, 0.2)), rnd(1.3, 2.0), 0.5, rnd(0.6, 1.0), i ? FLAME : CORE, 0.95, 0.95);
                if (Math.random() < 0.7) sm.emit(p.set(x + rnd(-0.5, 0.5), 3, z + rnd(-1, 1)), v.set(rnd(0.1, 0.7), rnd(1.8, 2.8), rnd(-0.2, 0.3)), 1.4, 6.4, 6, SMOKE, 0.75); }
        });
    }
};
