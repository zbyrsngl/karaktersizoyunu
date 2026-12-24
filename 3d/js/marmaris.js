// HIRHIZ 3D — 4. bölümün dünyası: 15 Temmuz gecesi Marmaris. Beyaz badanalı çarşı sokağı → ahşap sahil yolu (solda kumsal, ay ışıklı
// koy, yatlar, kale ve çamlı dağlar; sağda palmiyeler ve balkonlu oteller) → büyük otelin önündeki meydan.
// Ölçüler ve çarpışmalar world.js / streets.js / level5.js'te. Koyun ötesindeki her şey suyun altına ters kopyayla yansır.
import * as THREE from '../vendor/three.module.min.js';
import { G } from './state.js?v=1.42';
import { canvasTex } from './util.js?v=1.42';
import { bakeSky, skyDome, rockTexture } from './canyon.js?v=1.42';
import { makeSmoke } from './jets.js?v=1.42';
import { poseCycle, looks, HOLD } from './decor.js?v=1.42';
import { LOOK, bakeStatic, lookFrame, roundGeo } from './look.js?v=1.42';
import { slot, camBox, camBoxes, Paint, Mesher, std, ground, litGlass, GLASSW, wall, clothMesh, flagTR, foliageMat, addAll, mx, CYL, rr, pick, reseed, rnd as R, T, HQ } from './taksim.js?v=1.42';
import { VATAN, mats as nightMats, flood, streetLamp, shopSign, makeHalo, haloFrame } from './vatan.js?v=1.42';
import { gable, LEAF, boat } from './bogaz.js?v=1.42';
import { KOPRU, heli, beam, boxUV } from './kopru.js?v=1.42';

const COARSE = matchMedia('(pointer: coarse)').matches;
const MOON = new THREE.Vector3(-0.66, 0.40, -0.64).normalize();
const HW = 8, EXT = 100, SHORE = 22, SQUARE = -184, END = -236, SEA = -0.55, QX = -27, HX = 20.6;
const SEGS = [[SHORE, -34], [-37.5, -66], [-69.5, -104], [-107.5, -140], [-143.5, SQUARE]];
const CYL6 = new THREE.CylinderGeometry(1, 1, 1, 7), SPH = new THREE.SphereGeometry(1, 14, 10), CONE = new THREE.ConeGeometry(1, 1, 16), PINE = new THREE.IcosahedronGeometry(1, 0);
const cc = new THREE.Color();

// ------------------------------------------------------------------ MALZEMELER
let M = null, K = null;
const pickMaps = m => ({ map: m.map, normalMap: m.normalMap, normalScale: m.normalScale, roughnessMap: m.roughnessMap, metalnessMap: m.metalnessMap, roughness: 1, metalness: 1 });
function mats() {
    if (K) return K;
    M = nightMats(); KOPRU.mats(); const S = COARSE ? 512 : 1024;
    {   // iskele tahtaları: enine kalaslar, damar, budak, çivi (4 m)
        const p = new Paint(S, S, '#1c1410', 20, 0.95), n = 20, h = S / n, u = S / 1024;
        for (let y = 0; y < n; y++) {
            const cuts = [0, rr(0.3, 0.7) * S, S]; for (let q = 0; q < 2; q++) {
                const x = cuts[q] + 1.5 * u, w = cuts[q + 1] - cuts[q] - 3 * u, k = 0.78 + R() * 0.42, c = pick([[150, 112, 78], [138, 106, 78], [160, 122, 86], [126, 100, 78]]).map(v => v * k | 0); p.rect(x, y * h + 2.2 * u, w, h - 4.4 * u, `rgb(${c})`, 150 + R() * 26, 0.62 + R() * 0.2);
                p.C.save(); p.C.beginPath(); p.C.rect(x, y * h + 2.2 * u, w, h - 4.4 * u); p.C.clip(); for (let i = 0; i < 9; i++) { const Y = y * h + R() * h; p.C.strokeStyle = `rgba(${R() < 0.6 ? '50,32,20' : '205,170,130'},${0.12 + R() * 0.26})`; p.C.lineWidth = (0.7 + R() * 1.6) * u; p.C.beginPath(); p.C.moveTo(x, Y); for (let j = 1; j <= 8; j++) p.C.lineTo(x + w * j / 8, Y + Math.sin(j * 1.3 + i) * 2.4 * u); p.C.stroke(); } if (R() < 0.4) { p.C.fillStyle = 'rgba(48,28,16,.6)'; p.C.beginPath(); p.C.ellipse(x + R() * w, y * h + h * 0.5, 9 * u, 5 * u, 0, 0, 7); p.C.fill(); } p.C.restore();
                [x + 11 * u, x + w - 11 * u].forEach(X => [0.28, 0.72].forEach(f => p.path(g => g.arc(X, y * h + h * f, 2.6 * u, 0, 7), '#2a2624', 90, 0.4, 0.6)));
            }
        }
        M.boards = ground(p.noise(0.08, 0.10, S / 8, 10).mats(2.0 * u), 0.22); M.boards.envMapIntensity = 0.8;
    }
    {   // kumsal: ince kum, ayak izleri, deniz kabukları
        const p = new Paint(512, 512, '#c9b48c', 128, 0.96); for (let i = 0; i < 240; i++) { const x = R() * 512, y = R() * 512; p.C.globalAlpha = 0.25; p.path(g => g.ellipse(x, y, 6 + R() * 8, 4 + R() * 4, R() * 3, 0, 7), '#8f7b58', 84, null); p.C.globalAlpha = 1; } for (let i = 0; i < 90; i++) p.rect(R() * 512, R() * 512, 2, 2, pick(['#f4ead4', '#7d6c50']), 180, null);
        M.sand = ground(p.noise(0.10, 0.10, 32, 34).mats(2.4), 0);
    }
    M.stone5 = ground(pickMaps(M.walk), 0.12); M.stone5.color.set('#f3ead8'); M.stone5.envMapIntensity = 0.6;
    M.room = litGlass(std(roomTile().mats(2.0, { vertexColors: true })), 0.55);
    M.lobby = litGlass(std(lobbyTile().mats(1.8, { vertexColors: true })), 'map');
    M.town = TOWN.map((f, i) => litGlass(std(f().mats(2.4, { vertexColors: true })), 0.48 + i * 0.05));
    M.white5 = flood(std({ vertexColors: true, roughness: 0.75 }), '.34,.24,.15', 3, 0.07, 'otel');
    M.pglass = new THREE.MeshStandardMaterial({ color: '#a9d4e6', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
    M.led = [new THREE.MeshBasicMaterial({ color: '#46d9ff' }), new THREE.MeshBasicMaterial({ color: '#ffb35c' }), new THREE.MeshBasicMaterial({ color: '#c77dff' })];
    M.leaf5 = foliageMat({ vertexColors: true, color: '#aebf8c' }, '.02');
    M.hill5 = std({ vertexColors: true, roughness: 1 }); M.pine5 = std({ vertexColors: true, roughness: 1, flatShading: true });
    M.castle = flood(std({ ...pickMaps(M.ashlar), vertexColors: true }), '1.25,.74,.36', 2, 0.05, 'kale');
    M.straw = std({ vertexColors: true, roughness: 1, side: THREE.DoubleSide });
    M.names = new THREE.MeshBasicMaterial({ alphaTest: 0.35, map: canvasTex(1024, 512, g => { ['MAVİ KOY OTEL', 'YAKAMOZ', 'ÇAM LİMANI', 'DENİZ YILDIZI', 'GRAND OTEL', 'YAT LİMANI'].forEach((t, i) => { g.fillStyle = ['#7fe3ff', '#ffd27a', '#8affc0', '#ff9ad5', '#ffdf8a', '#9ecbff'][i]; g.font = 'bold 62px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 512, 43 + i * 85.3, 980); }); }) });
    return K = { ...M, dirt: std({ ...pickMaps(M.ashlar), color: '#a89a82' }) };
}
function roomTile() {   // otel odası: boydan sürgülü cam, perde, klima (3.8 × 3.2 m)
    const p = new Paint(384, 324, '#efeae0', 150, 0.85); p.rect(40, 40, 304, 262, '#dcd6ca', 120, 0.7); GLASSW(p, 52, 50, 280, 250, 3, 1); p.rect(0, 300, 384, 24, '#d9d3c7', 170, 0.8); p.rect(0, 0, 384, 14, '#faf6ee', 190, 0.8); return p.noise(0.04, 0.08, 64, 6);
}
function lobbyTile() {   // giriş katı: yüksek cam, içeride avizeler, sütunlar ve bitkiler (5 × 4.4 m)
    const p = new Paint(512, 450, '#efe9de', 170, 0.6); p.rect(16, 40, 480, 380, '#1a1512', 40, 0.08, 0.6); const g = p.C.createLinearGradient(0, 40, 0, 420); g.addColorStop(0, '#ffe0a6'); g.addColorStop(0.4, '#c98f4c'); g.addColorStop(1, '#5d3b20'); p.C.fillStyle = g; p.C.fillRect(16, 40, 480, 380);
    for (const x of [90, 256, 420]) { p.C.fillStyle = '#fff3cf'; p.C.beginPath(); p.C.arc(x, 96, 20, 0, 7); p.C.fill(); p.C.fillRect(x - 1, 40, 2, 40); } p.C.fillStyle = '#7a5230'; p.C.fillRect(150, 300, 210, 84); p.C.fillStyle = '#e8cfa0'; p.C.fillRect(150, 292, 210, 10); [40, 440].forEach(x => { p.C.fillStyle = '#355a2c'; for (let i = 0; i < 9; i++) { p.C.beginPath(); p.C.ellipse(x + 14 + Math.sin(i) * 16, 320 - i * 9, 20, 7, i, 0, 7); p.C.fill(); } p.C.fillStyle = '#a4552f'; p.C.fillRect(x, 340, 30, 60); });
    [16, 176, 336, 496].forEach(x => p.rect(x - 5, 36, 10, 388, '#e9e4da', 210, 0.4, 0.2)); p.rect(12, 130, 488, 7, '#e9e4da', 200, 0.4, 0.2); p.rect(0, 420, 512, 30, '#b9b1a2', 190, 0.7); return p.noise(0.03, 0.05, 64, 4);
}
const shutter = (p, x, y, w, h, c, d) => { p.rect(x, y, w, h, c, 185, 0.7); for (let i = 0; i < h / 11 - 1; i++) p.rect(x + 4, y + 5 + i * 11, w - 8, 4, d, 130, null); };
const TOWN = [
    () => { const p = new Paint(384, 384, '#f0ebe0', 130, 0.92); for (const x of [84, 262]) { p.rect(x - 8, 92, 76, 190, '#fffaf0', 180, 0.8); GLASSW(p, x, 100, 60, 174, 2, 2); shutter(p, x - 44, 92, 34, 190, '#2f6f9c', '#1d4a6b'); shutter(p, x + 70, 92, 34, 190, '#2f6f9c', '#1d4a6b'); p.rect(x - 14, 282, 88, 12, '#fffaf0', 220, 0.8); } p.rect(0, 364, 384, 20, '#e2dac9', 190, 0.85); return p.noise(0.05, 0.12, 64, 12); },
    () => { const p = new Paint(384, 384, '#ece4d4', 130, 0.92), a = (x, y, w, h) => g => { g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); }; p.path(a(120, 60, 144, 250), '#d8c6a2', 190, 0.8); p.path(a(136, 78, 112, 224), '#1d2831', 40, 0.08, 0.75); p.rect(188, 78, 8, 224, '#f4f0e6', 120, 0.6); p.rect(136, 170, 112, 7, '#f4f0e6', 120, 0.6); shutter(p, 62, 130, 48, 176, '#3f7a5c', '#2a5540'); shutter(p, 274, 130, 48, 176, '#3f7a5c', '#2a5540'); p.rect(110, 304, 164, 14, '#fffaf0', 225, 0.8); for (let i = 0; i < 16; i++) p.rect((i % 2) * 6, i * 24, 34, 22, i % 2 ? '#cdb894' : '#d9c6a4', 175, 0.85); return p.noise(0.05, 0.12, 64, 12); }
];

// ------------------------------------------------------------------ BİNALAR
const ISL = ['#ffffff', '#fbf3e2', '#f6e6cf', '#e9f0f0', '#f3d9c4', '#fdf0c8'];
const faces = (S, k, x0, x1, z0, z1, y0, y1, col, bay, fl, skip = '') => [['Z', x0, z1, x1, z1, [0, 0, 1]], ['z', x1, z0, x0, z0, [0, 0, -1]], ['X', x1, z1, x1, z0, [1, 0, 0]], ['x', x0, z0, x0, z1, [-1, 0, 0]]].forEach(([f, a, b, c, d, n]) => { if (!skip.includes(f)) wall(S, k, a, b, c, d, y0, y1, n, col, bay, fl); });
const BK = COARSE ? 1.35 : 1, BOUG = ['#b8407c', '#9c3468', '#cc6a96', '#a8458a'];
function vine(S, x, y, z, w, h, d, n, cols) { for (let i = 0; i < n * (COARSE ? 0.9 : 2.6); i++) S.geo('leaf5', LEAF, mx(x + rr(-d, d), y + rr(-h, h) * (0.75 + R() * 0.25), z + rr(-w, w) * (0.6 + R() * 0.4), R() * 6, rr(0.05, 0.12) * BK, rr(0.04, 0.09) * BK, rr(0.05, 0.12) * BK, R() * 3), R() < 0.55 ? pick(cols) : pick(['#4f7a34', '#3f652a'])); }
function townHouse(S, x0, x1, z0, z1, fl, front) {   // badanalı çarşı evi: altında dükkân, ahşap balkon, begonvil
    const k = 'town:' + (R() * 2 | 0), col = pick(ISL), out = front === 'X' ? 1 : front === 'x' ? -1 : 0, G0 = out ? 3.9 : 0, h = G0 + fl * 3.2, fx = out > 0 ? x1 : x0, L = z1 - z0;
    faces(S, k, x0, x1, z0, z1, G0, h, col, 3.2, 3.2); camBox(x0, x1, z0, z1, h);
    if (out) {
        wall(S, 'shop', fx, out > 0 ? z1 : z0, fx, out > 0 ? z0 : z1, 0, G0 - 0.05, [out, 0, 0], pick(['#e4dccb', '#8fb4c2', '#c9a27a', '#efe6d4', '#7fa08c']), Math.max(3, L / Math.round(L / 3.6)), G0); faces(S, k, x0, x1, z0, z1, 0.6, G0, col, 3.2, 3.2, out > 0 ? 'X' : 'x'); faces(S, 'ashlar', x0, x1, z0, z1, 0, 0.6, '#d5c8ae', 2, 2, out > 0 ? 'X' : 'x');
        const B = (k, o0, o1, y0, y1, a, b, c, t = 1.5) => S.box(k, Math.min(fx + out * o0, fx + out * o1), Math.max(fx + out * o0, fx + out * o1), y0, y1, a, b, c, t);
        B('plain', 0, 0.3, G0 - 0.28, G0, z0, z1, '#fffaf0'); shopSign(S, -out, fx + out * 0.05, (z0 + z1) / 2, Math.min(4.4, L - 1));
        const m = (z0 + z1) / 2, w = Math.min(2.1, L * 0.36); for (let f = 0; f < fl; f++) { if (R() < 0.15) { slot(fx, G0 + f * 3.2, m, out, 0.6, 0.4, true); continue; } const y = G0 + f * 3.2 + 0.02; [-0.5, 0.5].forEach(q => slot(fx, y, m + q * w, out, w * 0.4, 1.1)); B('wood', 0, 1.1, y - 0.14, y, m - w, m + w, '#b08a62'); for (let i = 0; i <= 12; i++) B('wood', 1.02, 1.08, y, y + 0.95, m - w + i * w / 6 - 0.025, m - w + i * w / 6 + 0.025, '#9a764f'); B('wood', 1.0, 1.1, y + 0.95, y + 1.03, m - w, m + w, '#b08a62'); [m - w, m + w].forEach(z => { B('wood', 0, 1.1, y + 0.95, y + 1.03, z - 0.04, z + 0.04, '#b08a62'); B('wood', 1.0, 1.1, y, y + (f === fl - 1 ? 2.7 : 3.1), z - 0.05, z + 0.05, '#9a764f'); }); if (f === fl - 1) B('wood', 0, 1.25, y + 2.7, y + 2.8, m - w - 0.1, m + w + 0.1, '#9a764f'); }
        if (R() < 0.6) { const z = R() < 0.5 ? z0 + 0.9 : z1 - 0.9; vine(S, fx + out * 0.22, G0 + 0.7, z, 0.95, 1.6, 0.22, 90, BOUG); vine(S, fx + out * 0.18, 1.9, z, 0.3, 1.9, 0.12, 40, BOUG); }
        [z0 + 0.5, z1 - 0.5].forEach(z => { if (R() < 0.5) { S.geo('plain', new THREE.CylinderGeometry(0.3, 0.22, 0.5, 14), mx(fx + out * 0.55, 0.25, z), '#b5643e'); vine(S, fx + out * 0.55, 0.85, z, 0.25, 0.3, 0.25, 16, BOUG); } });
    }
    if (R() < 0.55) gable(S, x0, x1, z0, z1, h, rr(1.4, 2.1), 'z', 0.45); else { S.box('plain', x0, x1, h, h + 0.1, z0, z1, '#d8cdb8', 2); S.box('plain', x0 - 0.1, x1 + 0.1, h - 0.1, h + 0.75, z0 - 0.1, z0 + 0.2, '#fffaf0', 2); S.box('plain', x0 - 0.1, x1 + 0.1, h - 0.1, h + 0.75, z1 - 0.2, z1 + 0.1, '#fffaf0', 2); S.box('plain', x0 - 0.1, x0 + 0.2, h - 0.1, h + 0.75, z0, z1, '#fffaf0', 2); S.box('plain', x1 - 0.2, x1 + 0.1, h - 0.1, h + 0.75, z0, z1, '#fffaf0', 2); S.geo('white5', CYL, mx((x0 + x1) / 2, h + 1.3, (z0 + z1) / 2, 0, 0.55, 1.3, 0.55, 0, Math.PI / 2), '#e8eef0'); }
}
function hotel(S, front, a0, a1, face, depth, fl, st, name, glow) {   // balkonlu otel; front 'x': cephe -x'e, 'Z': +z'ye bakar; a: cephe boyunca
    const X = front === 'x', G0 = 4.6, FH = 3.2, h = G0 + fl * FH, n = Math.max(2, Math.round((a1 - a0) / 3.8)), bw = (a1 - a0) / n, col = pick(['#ffffff', '#fbf4e6', '#f4ece0']);
    const x0 = X ? face : a0, x1 = X ? face + depth : a1, z0 = X ? a0 : face - depth, z1 = X ? a1 : face, B = (k, u0, u1, y0, y1, o0, o1, c = '#ffffff', t = 2, f) => X ? S.box(k, face - o1, face - o0, y0, y1, u0, u1, c, t, f) : S.box(k, u0, u1, y0, y1, face + o0, face + o1, c, t, f);
    faces(S, 'room', x0, x1, z0, z1, G0, h, col, 3.8, FH); faces(S, 'lobby', x0, x1, z0, z1, 0, G0, '#ffffff', 5, G0); camBox(x0, x1, z0, z1, h);
    for (let f = 0; f <= fl; f++) { const y = G0 + f * FH; B('white5', a0 - 0.15, a1 + 0.15, y - 0.2, y, 0, f === fl ? 0.5 : 1.6, col); if (f === fl) break; B('led:' + st, a0, a1, y - 0.24, y - 0.2, 1.5, 1.56);
        if (st === 1) { B('white5', a0, a1, y, y + 0.5, 1.5, 1.6, col); B('steel', a0, a1, y + 0.92, y + 0.98, 1.52, 1.58); } else { B('pglass', a0, a1, y + 0.05, y + 0.95, 1.54, 1.55, '#fff', 2, X ? 'x' : 'Z'); B('steel', a0, a1, y + 0.95, y + 1.0, 1.5, 1.6); } }
    for (let i = 0; i <= n; i++) { const u = a0 + i * bw; B('white5', u - 0.09, u + 0.09, G0, h, 0, i % n ? 1.45 : 1.62, col); if (X && i < n) for (let f = 0; f < fl; f++) slot(face, G0 + f * FH, u + bw / 2, -1, 1.2, 1.5); if (i < n) for (let f = 0; f < fl; f++) if (R() < 0.3) { const y = G0 + f * FH, q = u + bw * rr(0.3, 0.7); B('white5', q - 0.35, q + 0.35, y + 0.35, y + 0.45, 0.5, 1.0, pick(['#e9e4da', '#c98f5c'])); if (R() < 0.5) B('straw', q - 0.4, q + 0.4, y + 0.6, y + 1.02, 1.46, 1.49, pick(['#d85c4a', '#f2ead9', '#3f8fb5', '#e8c04a'])); } }
    B('white5', a0 - 0.2, a1 + 0.2, h, h + 0.9, 0, 0.35, col); S.box('white5', x0, x1, h, h + 0.12, z0, z1, '#cfc8bb', 2, 'Y'); B('white5', a0, a1, h, h + 0.8, -depth, -depth + 0.3, col); B('white5', (a0 + a1) / 2 - 3, (a0 + a1) / 2 + 3, h, h + 2.8, -depth * 0.7, -depth * 0.4, '#e6dfd2');
    const m = (a0 + a1) / 2; B('white5', m - 3.4, m + 3.4, 3.7, 4.05, 0, 3.0, col); B('led:' + st, m - 3.4, m + 3.4, 3.66, 3.7, 2.9, 2.98); [-3, 3].forEach(q => B('white5', m + q - 0.15, m + q + 0.15, 0, 3.7, 2.5, 2.8, col)); for (let i = 0; i < 4; i++) B('white', m - 2.4 + i * 1.6 - 0.12, m - 2.4 + i * 1.6 + 0.12, 3.64, 3.69, 1.2, 1.44);
    if (name !== null) { const w = name === 4 ? 25 : 12.5, H = w / 7.2, y = h + 1.3, v0 = 1 - (name + 1) / 6, V = 1 / 6, o = 0.3; if (X) S.quad('names', [face - o, y, m - w / 2], [face - o, y, m + w / 2], [face - o, y + H, m + w / 2], [face - o, y + H, m - w / 2], [-1, 0, 0], 1, V, '#fff', 0, v0); else S.quad('names', [m - w / 2, y, face + o], [m + w / 2, y, face + o], [m + w / 2, y + H, face + o], [m - w / 2, y + H, face + o], [0, 0, 1], 1, V, '#fff', 0, v0); for (let i = -2; i <= 2; i++) { B('iron', m + i * w * 0.2 - 0.05, m + i * w * 0.2 + 0.05, h + 0.6, y + H * 0.5, 0.1, 0.2); glow.push(X ? [face - 1, y + H / 2, m + i * w * 0.2, 4, 0.35, 0.3, 0.25] : [m + i * w * 0.2, y + H / 2, face + 1, 4, 0.35, 0.3, 0.25]); } }
}

// ------------------------------------------------------------------ PALMİYE
let palmG = null;
function palms(list, group, casters) {
    if (!palmG) palmG = [3, 11].map(seed => {
        const S = new Mesher(), q = (a, b) => a + (b - a) * (Math.sin(seed++ * 127.1) * 43758.5 % 1 + 1) % 1; const bend = q(0.4, 1.1), P = [], H = 7; for (let i = 0; i <= 8; i++) { const t = i / 8; P.push(new THREE.Vector3(bend * t * t, H * t, 0)); }
        const cv = new THREE.CatmullRomCurve3(P), g = new THREE.TubeGeometry(cv, 34, 0.2, 9), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const t = u.getX(i), c = cv.getPointAt(Math.min(1, t)), r = (1.18 - 0.5 * t + (t < 0.05 ? 0.5 : 0)) * (1 + 0.13 * ((t * 34) % 1)); p.setXYZ(i, c.x + (p.getX(i) - c.x) * r, p.getY(i), p.getZ(i) * r); u.setXY(i, u.getY(i), t * 7); } g.computeVertexNormals(); S.geo('bark', g, mx(0, 0, 0), '#b59a78'); S.geo('bark', SPH, mx(bend, H, 0, 0, 0.3, 0.4, 0.3), '#8a6a48');
        for (let i = 0; i < 6; i++) S.geo('bark', SPH, mx(bend + Math.cos(i * 1.05) * 0.26, H - 0.22, Math.sin(i * 1.05) * 0.26, 0, 0.12), '#7a5a34');
        const V = [], N = [], U = [], C = [], I = []; const n = COARSE ? 15 : 21; for (let k = 0; k < n; k++) {   // yaprak: ortadan kırık, uca doğru sarkan şerit
            const a = k * 2.4 + q(-0.2, 0.2), up = 0.95 - (k / n) * 1.25, L = q(2.7, 3.4), sg = 7, o = V.length / 3, ca = Math.cos(a), sa = Math.sin(a); let r = 0.12, y = H + 0.18, an = up; for (let j = 0; j <= sg; j++) { const w = 0.62 * Math.sin(Math.PI * (0.12 + 0.86 * j / sg)) + 0.04, dr = w * 0.42; for (const s of [-1, 0, 1]) { V.push(bend + ca * r - sa * w * s, y - Math.abs(s) * dr, sa * r + ca * w * s); N.push(-Math.sin(an) * ca * 0.4 - sa * s * 0.4, 0.9, -Math.sin(an) * sa * 0.4 + ca * s * 0.4); U.push(j / sg, 0.5 + s * 0.5); const c = 0.75 + 0.35 * j / sg; C.push(c, c, c * 0.9); } r += Math.cos(an) * L / sg; y += Math.sin(an) * L / sg; an -= 0.27; }
            for (let j = 0; j < sg; j++) for (let s = 0; s < 2; s++) { const b = o + j * 3 + s; I.push(b, b + 1, b + 3, b + 1, b + 4, b + 3); } }
        const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); lg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); lg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); lg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); lg.setIndex(I);
        return { wood: S.meshes()[0].geometry, leaves: lg };
    });
    M.frond = M.frond || foliageMat({ alphaTest: 0.4, side: THREE.DoubleSide, vertexColors: true, map: canvasTex(256, 128, g => { g.clearRect(0, 0, 256, 128); g.lineCap = 'round'; for (let i = 0; i < 62; i++) { const x = 2 + i * 4.1; for (const s of [-1, 1]) { g.strokeStyle = pick(['#6f8f3c', '#5d7d32', '#86a04a', '#4e6c2a']); g.lineWidth = 3.1; g.beginPath(); g.moveTo(x, 64); g.quadraticCurveTo(x + 10, 64 + s * 26, x + 17, 64 + s * 62); g.stroke(); } } g.strokeStyle = '#a3a55a'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 64); g.lineTo(254, 64); g.stroke(); }) }, '.05');
    palmG.forEach((k, q) => [0, 1, 2].forEach(cell => { const l = list.filter((s, i) => i % 2 === q && Math.min(2, Math.max(0, Math.floor((20 - s[1]) / 90))) === cell); if (!l.length) return; const a = new THREE.InstancedMesh(k.wood, M.bark, l.length), b = new THREE.InstancedMesh(k.leaves, M.frond, l.length); l.forEach(([x, z, s], i) => { const m = mx(x, -0.05, z, R() * 6.28, s, s * rr(0.9, 1.15), s); a.setMatrixAt(i, m); b.setMatrixAt(i, m); }); [a, b].forEach(o => { o.computeBoundingSphere(); o.receiveShadow = true; group.add(o); casters.push(o); }); }));
}

// ------------------------------------------------------------------ KOY (suda yansıyanlar)
function ring(F, cx, cz, a0, a1, rx, rz, y0, H, glow, pines, homes) {   // çamlı dağ halkası
    const B = F.get('hill5'), col = new THREE.Color(), us = [0, 5, 14, 28, 46, 70, 100, 135, 175, 230], na = 80, o = B.p.length / 3, hy = (a, u) => { const n = Math.sin(a * 5 + cx) * 0.22 + Math.sin(a * 13) * 0.13 + Math.sin(a * 29 + u * 0.03) * 0.05; return y0 + Math.pow(Math.min(1, u / 190), 0.85) * H * (0.85 + n) + Math.sin(a * 41 + u * 0.07) * Math.min(5, u * 0.05); }, P = (a, u) => [cx + Math.cos(a) * (rx + u), hy(a, u), cz + Math.sin(a) * (rz + u)];
    for (let i = 0; i <= na; i++) us.forEach(u => { const a = a0 + (a1 - a0) * i / na, p = P(a, u), q = P(a + 0.01, u), r = P(a, u + 2), n = new THREE.Vector3(...q).sub(new THREE.Vector3(...p)).cross(new THREE.Vector3(...r).sub(new THREE.Vector3(...p))).normalize(); if (n.y < 0) n.negate(); B.p.push(...p); B.n.push(n.x, n.y, n.z); B.u.push(0, 0); col.set(pick(['#3a5230', '#445c38', '#344a2a', '#4f5f3e'])); B.c.push(col.r, col.g, col.b); });
    const nu = us.length; for (let i = 0; i < na; i++) for (let j = 0; j < nu - 1; j++) { const a = o + i * nu + j, b = a + nu; B.i.push(a, b, a + 1, b, b + 1, a + 1); }
    for (let i = 0; i < pines; i++) { const a = rr(a0, a1), u = Math.pow(R(), 1.3) * 190 + 4, [x, y, z] = P(a, u), s = rr(2.2, 4.4); F.geo('pine5', PINE, mx(x, y + s * 0.6, z, R() * 6, s, s * rr(0.8, 1.3), s), pick(['#3f5f2e', '#4a6c3a', '#365226', '#567442'])); }
    for (let i = 0; i < homes; i++) { const a = rr(a0, a1), u = Math.pow(R(), 1.8) * 90 + 3, [x, y, z] = P(a, u), w = rr(7, 12), h = 3.2 * (1 + (R() * 3 | 0)); faces(F, 'room', x - w / 2, x + w / 2, z - 4, z + 4, y - 3, y + h, pick(['#e9e2d4', '#d9d0c0']), 3.8, 3.2); F.box('plain', x - w / 2 - 0.3, x + w / 2 + 0.3, y + h, y + h + 0.6, z - 4.3, z + 4.3, pick(['#7a4030', '#d8d0c0']), 3, 'xXYzZ'); if (i % 2) glow.push([x, y + 3, z + 5, rr(1.8, 3), 1, 0.72, 0.4]); }
    for (let i = 0; i < 70; i++) { const a = a0 + (a1 - a0) * i / 70, [x, , z] = P(a, 2); glow.push([x, 3.4, z, 2.6, 1, 0.68, 0.34]); }
}
const hullGeo = (w, h, l, sheer) => { const g = new THREE.CylinderGeometry(1, 0.8, 1, 26, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const Z = p.getZ(i), k = Math.abs(Z), f = Z < 0 ? 1 : 0; p.setXYZ(i, p.getX(i) * w / 2 * (1 - Math.pow(k, 5) * 0.4), p.getY(i) * h + h * 0.28 + Math.pow(k, 2.2) * sheer * (f ? 1 : 0.35) * (p.getY(i) > 0 ? 1 : 0.2), Z * l / 2 * (Z > 0 ? 0.92 : 1)); } g.computeVertexNormals(); return g; };
function yacht(F, x, z, ry, s, glow) {   // motoryat: üç kat, koyu camlar, ışıklı güverte (burnu -z)
    const m = mx(x, SEA, z, ry, s), g = (k, q, m2, c) => F.geo(k, q, m.clone().multiply(m2), c), w = '#f6f6f2'; g('car', hullGeo(4.6, 2.2, 19, 1.0), mx(0, 0.2, 0), w); g('car', hullGeo(4.66, 0.25, 19.1, 0.4), mx(0, 0.75, 0), pick(['#1c3a5e', '#23262b', '#7d1418']));
    [[2.0, 11.5, 3.7, 1.5, 1], [3.6, 8.4, 3.2, 1.35, 1.5], [5.0, 4.2, 2.4, 0.9, 1.8]].forEach(([y, l, W, t, o]) => { g('car', roundGeo(W, t, l, 0.5), mx(0, y + t / 2, o), w); g('cab', roundGeo(W + 0.05, t * 0.46, l * 0.86, 0.2), mx(0, y + t * 0.6, o)); g('car', roundGeo(W + 0.5, 0.14, l + 1.6, 0.06), mx(0, y + t + 0.05, o + 0.4), w); g('white', roundGeo(W * 0.8, 0.04, 0.1, 0.02), mx(0, y + t - 0.06, o + l / 2 + 0.7)); });
    g('steel', CYL6, mx(0, 7, 2.4, 0, 0.05, 2.6, 0.05)); [-0.9, 0.9].forEach(q => g('led:0', roundGeo(0.03, 0.05, 11, 0.01), mx(q * 2.38, 0.35, 0.5))); const c = Math.cos(ry), d = Math.sin(ry); [-4, 0, 4, 7].forEach(q => glow.push([x + d * q * s, SEA + 3.4 * s, z + c * q * s, 2.2, 1, 0.82, 0.55])); glow.push([x, SEA + 8.4 * s, z, 1.6, 1, 1, 1]);
}
function sail(F, x, z, ry, s, glow, wood) {   // yelkenli ya da ahşap gulet
    const m = mx(x, SEA, z, ry, s), g = (k, q, m2, c) => F.geo(k, q, m.clone().multiply(m2), c), L = wood ? 17 : 12; g(wood ? 'car' : 'car', hullGeo(wood ? 4.4 : 3.2, 1.5, L, wood ? 1.4 : 0.6), mx(0, 0.25, 0), wood ? '#7a4524' : pick(['#f4f4f0', '#22395c', '#f4f4f0'])); g('wood', roundGeo(wood ? 3.4 : 2.3, 0.08, L * 0.72, 0.03), mx(0, 1.05, 0.4), '#c69a66'); g('car', roundGeo(wood ? 2.5 : 1.6, 0.7, L * 0.34, 0.2), mx(0, 1.45, 0.6), wood ? '#8c5530' : '#f4f4f0'); g('cab', roundGeo(wood ? 2.54 : 1.64, 0.3, L * 0.3, 0.08), mx(0, 1.5, 0.6));
    (wood ? [[-2.6, 15], [3, 12]] : [[-1, 16]]).forEach(([q, h]) => { g('white5', CYL6, mx(0, 1 + h / 2, q, 0, 0.085, h, 0.085), wood ? '#b98a56' : '#d9dde0'); g('white5', CYL6, mx(0, 2.5, q + 2.3, 0, 0.07, 4.6, 0.07, Math.PI / 2), wood ? '#b98a56' : '#d9dde0'); g('white5', roundGeo(0.3, 0.34, 4.2, 0.12), mx(0, 2.75, q + 2.3), '#e6e0d2'); [[0, L * 0.48], [0, -L * 0.46]].forEach(([, e]) => { const l = Math.hypot(h, e - q); g('iron', CYL6, mx(0, 1 + h / 2, (q + e) / 2, 0, 0.018, l, 0.018, -Math.atan2(e - q, h))); }); const c = Math.cos(ry), d = Math.sin(ry); glow.push([x + d * q * s, SEA + (h + 1.2) * s, z + c * q * s, 1.7, 1, 0.95, 0.85]); });
    if (wood) for (let i = 0; i < 12; i++) { const c = Math.cos(ry), d = Math.sin(ry), q = -5.5 + i; glow.push([x + d * q * s, SEA + (3.6 + Math.abs(Math.sin(i * 0.5)) * 3) * s, z + c * q * s, 0.9, 1, 0.75, 0.4]); }
}
function castle(F, x, z, glow) {   // Marmaris Kalesi: kayalık tepede surlar ve burçlar; eteğinde beyaz evler
    const B = new THREE.ConeGeometry(1, 1, 34, 7, true), p = B.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.5, a = Math.atan2(p.getZ(i), p.getX(i)), r = Math.max(0.36, 1 - Math.pow(y, 0.8) * 0.75) * (1 + Math.sin(a * 5) * 0.05 + Math.sin(a * 11 + y * 9) * 0.03); p.setXYZ(i, Math.cos(a) * r, Math.min(y, 0.86), Math.sin(a) * r); } B.computeVertexNormals(); F.geo('hill5', B, mx(x, -1, z, 0, 50, 21, 34), '#3a4428');
    for (let i = 0; i < 90; i++) { const a = R() * 6.28, r = rr(0.45, 0.95); F.geo('pine5', PINE, mx(x + Math.cos(a) * 50 * r, (1 - r) * 20 + 0.5, z + Math.sin(a) * 34 * r, R() * 6, rr(1.2, 2.4)), pick(['#2c4420', '#35502a', '#3f5930'])); }
    const y = 15, W = 15, D = 9, c = '#d9c49a', cren = (x0, x1, z0, z1, t) => { const L = Math.max(x1 - x0, z1 - z0), n = Math.round(L / 1.5); for (let i = 0; i < n; i += 2) { const f = i / n, g = (i + 1) / n; F.box('castle', x0 + (x1 - x0 > z1 - z0 ? (x1 - x0) * f : 0), x1 - (x1 - x0 > z1 - z0 ? (x1 - x0) * (1 - g) : 0), t, t + 0.9, z0 + (z1 - z0 >= x1 - x0 ? (z1 - z0) * f : 0), z1 - (z1 - z0 >= x1 - x0 ? (z1 - z0) * (1 - g) : 0), c, 2); } };
    [[x - W, x + W, z + D - 0.9, z + D], [x - W, x + W, z - D, z - D + 0.9], [x - W, x - W + 0.9, z - D, z + D], [x + W - 0.9, x + W, z - D, z + D]].forEach(([a, b, e, f]) => { F.box('castle', a, b, 6, y + 7, e, f, c, 2.4); cren(a, b, e, f, y + 7); });
    [[-W, D, 3.2, 11], [W, D, 2.8, 9.5], [-W, -D, 2.8, 9], [W, -D, 3.2, 12]].forEach(([a, b, r, h]) => { F.geo('castle', new THREE.CylinderGeometry(r, r * 1.12, h + 9, 20), mx(x + a, y + h / 2 - 4.5, z + b), c); F.geo('castle', new THREE.CylinderGeometry(r + 0.35, r + 0.35, 0.7, 20), mx(x + a, y + h, z + b), c); for (let i = 0; i < 10; i++) F.geo('castle', roundGeo(0.9, 1.1, 0.7, 0.05), mx(x + a + Math.sin(i * 0.628) * r, y + h + 0.8, z + b + Math.cos(i * 0.628) * r, i * 0.628), c); });
    F.box('castle', x - 5, x + 5, y, y + 10, z - 4, z + 3, c, 2.4); cren(x - 5, x + 5, z + 2.4, z + 3, y + 10); F.geo('steel', CYL6, mx(x, y + 15, z, 0, 0.09, 11, 0.09)); [-10, 0, 10].forEach(q => glow.push([x + q, 13, z + 13, 6, 0.9, 0.5, 0.22]));
    const f = clothMesh(5.4, 3.6, flagTR, 14, 0.3); f.position.set(x + 2.75, y + 18.4, z); f.material.emissive.set('#ffffff'); f.material.emissiveMap = f.material.map; f.material.emissiveIntensity = 0.4; return f;
}
function sea(sky) {
    const P = [], I = [], add = (a, b, c, d, y = SEA) => { const i = P.length / 3; P.push(a, y, c, b, y, c, b, y, d, a, y, d); I.push(i, i + 1, i + 2, i, i + 2, i + 3); }; add(-620, -14, 460, SQUARE); add(-620, QX, SQUARE, -640); SEGS.slice(0, -1).forEach(([, b], i) => add(-HW, HW, b, SEGS[i + 1][0], -1.2));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, uniforms: { t: T, r: { value: rockTexture() }, s: { value: sky }, sun: { value: MOON } }, vertexShader: 'varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
        fragmentShader: `uniform sampler2D r,s; uniform float t; uniform vec3 sun; varying vec3 w;
        vec3 sk(vec3 d){ return texture2D(s,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),1.).rgb; }
        void main(){ vec3 V=cameraPosition-w; float D=length(V); V/=D; vec2 p=w.xz;
            vec2 a=texture2D(r,p*.045+vec2(t*.010,t*.016)).rg-.5, b=texture2D(r,p*.11+vec2(-t*.024,t*.014)).rg-.5, c=texture2D(r,p*.012+vec2(t*.003,-t*.002)).rg-.5, e=texture2D(r,p*.31+vec2(t*.04,t*.05)).rg-.5;
            float n1=smoothstep(140.,8.,D); vec2 q=(c*.8+a*.75+b*.55*n1+e*.4*n1*n1)*mix(.42,1.,smoothstep(320.,20.,D))*.5;
            vec3 N=normalize(vec3(q.x,1.,q.y)), R=reflect(-V,N); R.y=abs(R.y)+.01; R=normalize(R); float f=.03+.97*pow(1.-max(dot(N,V),0.),4.5);
            float sh=smoothstep(-34.,-17.,w.x)*step(${SQUARE.toFixed(1)},w.z)*step(w.x,-9.); vec3 deep=mix(vec3(.006,.022,.040),vec3(.030,.085,.090),sh);
            vec3 col=mix(deep,sk(R)*1.25,clamp(f,0.,1.)); float g=max(dot(R,sun),0.); col+=vec3(.95,.95,.86)*(pow(g,260.)*2.6+pow(g,36.)*.20);
            float X=-17.4+sin(w.z*.23+t*.5)*.35+sin(w.z*.71-t*.8)*.18+sin(t*.9)*.45, fo=smoothstep(.55,.0,abs(w.x-X)+a.x*.7)+smoothstep(.35,.0,abs(w.x-X+2.6+sin(t*.6+w.z*.1))+a.y*1.2)*.5; col=mix(col,vec3(.42,.48,.56),clamp(fo,0.,1.)*.75*step(${SQUARE.toFixed(1)},w.z)*step(w.x,-12.));
            gl_FragColor=vec4(col,clamp(.90-smoothstep(25.,260.,D)*.40+(q.x+q.y)*.9,.42,1.));
            #include <colorspace_fragment>
        }` })); m.renderOrder = -1; return m;
}

// ------------------------------------------------------------------ KURULUM
let W0 = null;
const SCREENS = [[10.2, -14], [-10.2, -70], [10.2, -126], [12, -36]];
function make(J) {
    camBoxes.length = 0; mats(); reseed(1548);
    const group = new THREE.Group(), S = new Mesher(), F = new Mesher(), glow = [], casters = [], cloths = new THREE.Group();
    const flat = (k, x0, x1, z0, z1, t, y = 0) => S.quad(k, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0], (x1 - x0) / t, (z0 - z1) / t, '#fff', x0 / t, -z0 / t);
    // --- zemin ---
    flat('stone5', -HW, HW, EXT + 45, SHORE, 4, 0.004); SEGS.forEach(([a, b]) => flat('boards', -HW, HW, a, b, 4, 0.004)); flat('stone5', -18, 18, SQUARE, END, 4, 0.004);
    flat('stone5', -60, -HW, EXT + 45, SHORE - 0.4, 4, -0.01); flat('stone5', HW, 62, EXT + 45, SQUARE, 4, -0.01); flat('stone5', 18, 62, SQUARE, END - 60, 4, -0.005); flat('stone5', QX + 0.4, -18, SQUARE, END - 60, 4, -0.005); flat('stone5', -18, 18, END, END - 60, 4, -0.005); flat('stone5', -140, QX + 0.4, -243, END - 60, 4, -0.02);
    J.forEach(j => { const a = j.s * HW, b = j.s * (HW + j.len); flat('stone5', Math.min(a, b), Math.max(a, b), j.z + j.hw, j.z - j.hw, 4, 0.026); });
    {   // kumsal: düz, sonra denize iner
        const xs = [-8.2, -11, -14, -15.5, -17, -19, -23], ys = [-0.02, -0.01, -0.04, -0.2, -0.45, -0.8, -1.6]; for (let i = 0; i < xs.length - 1; i++) { const n = new THREE.Vector3(-(ys[i] - ys[i + 1]), xs[i] - xs[i + 1], 0).normalize(); S.quad('sand', [xs[i + 1], ys[i + 1], SHORE - 0.4], [xs[i], ys[i], SHORE - 0.4], [xs[i], ys[i], SQUARE], [xs[i + 1], ys[i + 1], SQUARE], [n.x, n.y, 0], (xs[i] - xs[i + 1]) / 3, 68, '#fff', xs[i + 1] / 3, 0); }
        S.box('ashlar', -60, -HW, -3, 0.0, SHORE - 0.9, SHORE - 0.4, '#d8ccb2', 2.2); S.box('ashlar', QX, -18.2, -3, 0.12, SQUARE, SQUARE + 0.5, '#d8ccb2', 2.2); S.box('ashlar', QX - 0.4, QX + 0.4, -3, 0.14, -243, SQUARE + 0.5, '#d8ccb2', 2.2); S.box('ashlar', -140, QX + 0.4, -3, 0.14, -243.4, -242.6, '#d8ccb2', 2.2);
    }
    // --- iskelenin kenarı: alçak beyaz duvar, halatlı babalar; altta ışık şeridi ---
    SEGS.forEach(([a, b]) => { [-1, 1].forEach(s => { S.box('white5', s * 8.15 - 0.15, s * 8.15 + 0.15, 0, 0.52, b, a, '#efe9dc', 2); S.box('wood', s * 8.15 - 0.2, s * 8.15 + 0.2, 0.52, 0.6, b, a, '#c79a68', 1.4); S.box('led:1', s * 7.985 - 0.012, s * 7.985 + 0.012, 0.44, 0.48, b, a, '#fff', 2); }); for (let z = a - 1; z > b; z -= 6) S.box('wood', -HW, HW, -0.5, -0.05, z - 0.12, z + 0.12, '#6b4a30', 1.4); });
    for (let z = SHORE - 2; z > SQUARE; z -= 6.75) { S.geo('wood', CYL, mx(-8.75, 0.5, z, 0, 0.13, 1.1, 0.13), '#8a6444'); S.geo('white5', CYL, mx(-8.75, 0.98, z, 0, 0.15, 0.09, 0.15), '#f4f4f0'); }
    [-1, 1].forEach(s => { S.box('ashlar', s * 18.4 - 0.4, s * 18.4 + 0.4, 0, 0.55, END, SQUARE, '#e6dcc6', 1.6); S.box('white5', s * 18.4 - 0.5, s * 18.4 + 0.5, 0.55, 0.68, END, SQUARE, '#fbf6ea', 1.6); }); S.box('ashlar', -18.8, 18.8, 0, 0.55, END - 0.8, END, '#e6dcc6', 1.6);
    // --- çarşı ---
    [-1, 1].forEach(s => { const gaps = J.filter(j => j.s === s).map(j => [j.z + j.hw + 0.2, j.z - j.hw - 0.2]); let z = EXT + 24; while (z > SHORE) { const g = gaps.find(([a, b]) => z <= a && z > b); if (g) { z = g[1]; continue; } const bl = gaps.filter(([a]) => a < z).sort((p, q) => q[0] - p[0])[0], lim = bl ? bl[0] : SHORE; let e = z - rr(6.2, 9); if (e < lim + 3.5) e = lim; if (z - e < 2.2) { z = e - 0.01; continue; } const a = s * (HW + 1.3), b = s * (HW + 1.3 + rr(8, 10)); townHouse(S, Math.min(a, b), Math.max(a, b), e + 0.04, z - 0.04, 1 + (R() * 2.3 | 0), s < 0 ? 'X' : 'x'); z = e; } });
    townHouse(S, -14, -0.5, EXT + 26, EXT + 36, 3, null); townHouse(S, 0, 14, EXT + 26, EXT + 36, 2, null);
    J.forEach(j => { for (const q of [1, -1]) { let x = HW + 11.5; while (x < HW + j.len + 2) { const l = rr(6, 8.5), a = j.s * x, b = j.s * (x + l), c = j.z + q * (j.hw + 0.3), d = j.z + q * (j.hw + 8.3); townHouse(S, Math.min(a, b), Math.max(a, b), Math.min(c, d), Math.max(c, d), 2 + (R() * 2 | 0), null); x += l + 0.1; } } const a = j.s * (HW + j.len + 1.2), b = a + j.s * 8; for (let i = 0; i < 3; i++) townHouse(S, Math.min(a, b), Math.max(a, b), j.z - 11 + i * 7.4, j.z - 3.8 + i * 7.4, 2, j.s > 0 ? 'x' : 'X'); });
    // --- oteller ---
    let nm = 0; for (let z = 20; z > SQUARE + 6;) { const w = rr(17, 23), e = Math.max(SQUARE - 1, z - w); hotel(S, 'x', e, z, HX, rr(12, 15), 4 + (R() * 3.4 | 0), nm % 3, nm % 4, glow); nm++; z = e - rr(2.6, 4.2); }
    hotel(S, 'x', -212, -188, 33, 14, 6, 0, 1, glow); hotel(S, 'x', -240, -215.5, 33, 14, 5, 2, 3, glow); const SG = new Mesher(); hotel(SG, 'Z', -31, 31, -244.4, 16, 6, 1, 4, glow);
    camBox(-11, 11, -243, -241, 13, 4.5);
    // --- palmiyeler, şemsiyeler, şezlonglar, saksılar ---
    const P = [], busy = (x, z, r) => SCREENS.some(([a, b]) => Math.abs(a - x) < 4.5 && Math.abs(b - z) < r); for (let z = 14; z > SQUARE + 3; z -= 9) { if (!busy(10.9, z, 4)) P.push([10.9, z, rr(0.85, 1.05)]); if (R() < 0.75 && !busy(-11, z, 6)) P.push([rr(-11.4, -9.8), z + rr(-2, 2), rr(0.75, 1.0)]); } for (let z = SQUARE - 5; z > END; z -= 9) [-1, 1].forEach(s => P.push([s * 21.5, z, rr(0.95, 1.15)])); [-24, -17, 17, 24].forEach(x => P.push([x, -240.5, 1])); [[14.5, -50], [15.5, -66], [15, -84], [14.6, -176], [28, -196], [28, -226], [-40, -247], [-60, -246], [-80, -247]].forEach(([x, z]) => P.push([x, z, rr(0.9, 1.2)])); palms(P, group, casters);
    P.forEach(([x, z]) => { if (Math.abs(x) > 9.7 && x > 0 && x < 13) { S.geo('ashlar', new THREE.CylinderGeometry(0.85, 0.9, 0.42, 20), mx(x, 0.2, z), '#e6dcc6'); vine(S, x, 0.5, z, 0.6, 0.1, 0.6, 26, BOUG); } });
    for (let z = 15; z > SQUARE + 5; z -= 6.2) { if (Math.abs(z + 70) < 6) continue; const x = -13.4, c = pick(['#d9b878', '#cfae6c', '#e2c48a']); S.geo('wood', CYL6, mx(x, 1.2, z, 0, 0.05, 2.4, 0.05), '#8a6444'); S.geo('straw', new THREE.ConeGeometry(1.75, 0.75, 18, 1, true), mx(x, 2.45, z), c); S.geo('straw', new THREE.ConeGeometry(1.5, 0.62, 18, 1, true), mx(x, 2.68, z), c); for (const q of [-1.05, 1.05]) { const cl = pick(['#f4f0e6', '#3f8fb5', '#f4f0e6', '#d86a4a']); S.geo('white5', roundGeo(1.25, 0.08, 0.62, 0.03), mx(x - 0.35, 0.36, z + q), '#f4f4f0'); S.geo('straw', roundGeo(1.2, 0.09, 0.56, 0.04), mx(x - 0.35, 0.43, z + q), cl); S.geo('straw', roundGeo(0.75, 0.09, 0.56, 0.04), mx(x + 0.55, 0.62, z + q, 0, 1, 1, 1, 0, 0.62), cl); [-0.85, 0.2].forEach(a => [-0.25, 0.25].forEach(b => S.geo('white5', CYL6, mx(x + a, 0.18, z + q + b, 0, 0.03, 0.36, 0.03), '#f4f4f0'))); } }
    // --- lambalar, ampul dizileri ---
    for (let k = -13; k < 6; k++) { const z = k * 18 + 9; if (z < END) continue; [-1, 1].forEach(s => streetLamp(S, s * (z < SQUARE ? 19.8 : z > SHORE ? 7.6 : 9.2), z, s, glow)); }
    for (let z = 19; z > SQUARE + 9; z -= 9) for (let i = 0; i < 12; i++) { const t = i / 12, y = 5.4 - Math.sin(t * Math.PI) * 1.0, c = [[1, 0.75, 0.4], [1, 0.5, 0.35], [0.5, 0.85, 1], [0.7, 1, 0.6]][i % 4]; glow.push([12.9, y, z - t * 9, 0.62, ...c]); S.geo('white', LEAF, mx(12.9, y, z - t * 9, 0, 0.05)); }
    for (let z = 19; z > SQUARE; z -= 9) { S.geo('wood', CYL6, mx(12.9, 2.7, z, 0, 0.06, 5.4, 0.06), '#8a6444'); }
    // --- koy ---
    ring(F, -120, -90, Math.PI * 0.42, Math.PI * 1.56, 190, 175, SEA - 1, 88, glow, COARSE ? 260 : 620, COARSE ? 26 : 48); ring(F, 10, -80, -Math.PI * 0.62, Math.PI * 0.6, 66, 232, 0, 120, glow, COARSE ? 220 : 480, COARSE ? 16 : 34);
    cloths.add(castle(F, -84, -272, glow));
    for (let x = -30; x > -136; x -= rr(8, 10)) { const w = rr(7, 9), z = -249 - (Math.abs(x + 84) < 30 ? 0 : rr(0, 3)); townHouse(F, x - w, x, z - 8, z, 2 + (R() * 2 | 0), null); glow.push([x - 3, 3.2, -246, 2.6, 1, 0.72, 0.4]); }
    for (let i = 0; i < 3; i++) { const x = -46 - i * 24; F.box('wood', x - 1.1, x + 1.1, -0.2, 0.0, -243, -206, '#a8845c', 1.6); for (let z = -208; z > -243; z -= 7) [-1, 1].forEach(s => { F.geo('wood', CYL6, mx(x + s * 1.1, -0.3, z, 0, 0.14, 2.4, 0.14), '#6b4a30'); glow.push([x + s * 1.1, 1.0, z, 0.9, 0.8, 0.9, 1]); if (R() < 0.86) { const t = R(); t < 0.35 ? yacht(F, x + s * 10.2, z, s * -Math.PI / 2, 0.75, glow) : sail(F, x + s * 8.2, z, s * -Math.PI / 2, rr(0.85, 1.05), glow, t > 0.86); } }); }
    yacht(F, -58, -96, 0.5, 1.25, glow); yacht(F, -86, -30, 2.3, 1.1, glow); sail(F, -40, -44, 0.8, 1, glow, true); sail(F, -70, -140, -0.5, 1.1, glow, true); sail(F, -46, 6, 2.4, 1, glow, false); sail(F, -112, -84, 0.2, 1.1, glow, false); sail(F, -36, -152, 1.9, 0.9, glow, false);
    boxUV(F, 'wood', 1.6); boxUV(F, 'castle', 2.6);
    const skip = new Set(['boards', 'stone5', 'sand', 'white', 'pglass', 'names', 'led:0', 'led:1', 'led:2', 'railing', 'signs', 'green', 'hill5', 'pine5', 'room']);
    S.meshes().forEach(m => { group.add(m); if (!skip.has(m.userData.k) || m.userData.k === 'room') casters.push(m); });
    SG.meshes().forEach(m => group.add(m));   // büyük otel gölge düşürmez: meydan ay ışığında kalsın
    const over = new THREE.Group(), mir = new THREE.Group(); F.meshes().forEach(m => { over.add(m); mir.add(new THREE.Mesh(m.geometry, m.material)); }); mir.scale.y = -1; mir.position.y = SEA * 2; group.add(over, mir, cloths);
    const gl2 = []; glow.forEach(([x, y, z, s, r, g, b]) => { if (x < QX - 4) for (let i = 1; i < 3; i++) gl2.push([x + (x < -40 ? 3 : 0) * i, SEA - (y - SEA) * (0.3 + i * 0.45), z, s * (1.1 - i * 0.22), r * 0.4, g * 0.4, b * 0.4]); });
    const halo = makeHalo(glow.concat(gl2)); group.add(halo);
    const sky = bakeSky(G.renderer, MOON, 0, 3), dome = skyDome(sky), pm = new THREE.PMREMGenerator(G.renderer), env = pm.fromEquirectangular(sky).texture; pm.dispose(); group.add(sea(sky));
    group.traverse(o => { o.updateMatrix(); if (o !== group) o.matrixAutoUpdate = false; });
    return { group, casters, dome, env, halo, boxes: camBoxes.splice(0) };
}
export const MARMARIS = {
    ...HQ, sunDir: MOON, mats: () => mats(), props: { ...HQ.props, ...VATAN.props, ...KOPRU.props },
    build(scene, Wd) {
        const w = W0 = W0 || make(Wd.plan.junctions); Wd.camBoxes = w.boxes; scene.add(w.group, w.dome); scene.environment = w.env; scene.background = null;
        bakeStatic(G.renderer, w.casters, MOON, { x0: -30, x1: 34, z0: 112, z1: -262, h: 14 }, COARSE ? 1024 : 2048, 4096);
        LOOK.uNight.value = 1; LOOK.uExpo.value = 1.2; LOOK.uLampC.value.set(105, 68, 36); LOOK.uLampP.value.set(18, 8.6, 5.9, 9); LOOK.uLampZ.value.set(108, END, SQUARE, 19.4);
        scene.onBeforeRender = (r, s, cam) => { lookFrame(cam); w.dome.position.setFromMatrixPosition(cam.matrixWorld); haloFrame(w.halo, r, cam); };
        const Q = (a, b) => a + Math.random() * (b - a), folk = (n, f) => Array.from({ length: COARSE ? Math.ceil(n * 0.6) : n }, () => ({ ...(Math.random() < 0.6 ? looks.man() : looks.woman()), s: 0.94 + Math.random() * 0.12, hold: Math.random() < 0.35 ? HOLD.flag : Math.random() < 0.3 ? HOLD.phone : undefined, ...f() })), pose = o => o.hold === HOLD.phone ? 'phone' : o.hold ? 'cheer' : 'clap', p2 = o => o.hold === HOLD.phone ? 'phone' : o.hold ? 'cheer' : 'stand';
        [[-1, -205, 12], [1, -205, 12], [-1, -224, 10], [1, -224, 10]].forEach(([s, z, n], i) => poseCycle(scene, Wd, folk(n, () => ({ x: s * Q(19.4, 24), z: z + Q(-8, 8), yaw: -s * Math.PI / 2 + Q(-0.6, 0.6) })), [pose, p2], [1.8, 1.4], { offset: i }));
        const h = heli(), hb = beam(scene); scene.add(h.g); const sm = makeSmoke(scene, 0), p = new THREE.Vector3(), tg = new THREE.Vector3(), PP = LOOK.uPolP.value, PC = LOOK.uPolC.value; Wd.smoke = sm;
        Wd.movers.push((dt, time) => {
            T.value = time % 1000; sm.update(dt); const c = G.player.pos, a = time * 0.13;
            h.g.position.set(-26 + Math.sin(a) * 16, 23 + Math.sin(time * 0.5) * 1.2, c.z - 34 + Math.cos(a) * 18); h.g.rotation.set(0.1, -Math.PI / 2 + a, Math.sin(time * 0.6) * 0.06); h.rot.rotation.y = time * 23; h.red.visible = (time * 1.4) % 1 < 0.4;
            tg.set(-3 + Math.sin(time * 0.5) * 7, 0, c.z - 12 + Math.sin(time * 0.33) * 9); p.copy(h.g.position); p.y -= 1.2; hb.position.copy(p); hb.lookAt(tg); hb.scale.set(3.2, 3.2, p.distanceTo(tg) + 0.6); PP[0].set(tg.x, 4.4, tg.z); PC[0].set(30, 34, 40);
            const f = SCREENS.reduce((m, q) => Math.abs(q[1] - c.z) < Math.abs(m[1] - c.z) ? q : m), k = 9 + Math.sin(time * 7) * 1.5 + Math.sin(time * 2.3) * 2; PP[1].set(f[0] * 0.93, 3.4, f[1]); PC[1].set(k * 0.6, k * 0.8, k * 1.5); if (c.z < SQUARE + 4) { PP[1].set(c.x * 0.6, 7, Math.max(-226, c.z - 6) + 5); PC[1].set(70, 52, 32); }   // ekranın mavi ışığı
        });
    }
};
// Kontrol noktası: kum torbaları, dikenli tel, kırmızı-beyaz bariyer
export function checkpoint(g) {
    mats(); const S = new Mesher(), sack = (x, y, z, r) => S.geo('sack', roundGeo(1.42, 0.46, 0.9, 0.2), mx(x, y, z, r), pick(['#a08e64', '#8d7c55', '#b09d72', '#978659'])); reseed(77);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 11; i++) sack(-HW + 0.8 + i * 1.45 + (r % 2) * 0.35, 0.22 + r * 0.41, rr(-0.05, 0.05), rr(-0.06, 0.06));
    for (let i = 0; i < 16; i++) S.geo('steel', new THREE.TorusGeometry(0.42, 0.018, 4, 18), mx(-7.4 + i * 0.98, 2.08, 0, 1.2 + (i % 2) * 0.5));
    [-1, 1].forEach(s => { S.geo('iron', CYL, mx(s * (HW - 0.5), 1.4, 0.55, 0, 0.09, 2.8, 0.09)); S.geo('amber', SPH, mx(s * (HW - 0.5), 2.95, 0.55, 0, 0.14)); }); S.box('stripe', -HW + 0.4, HW - 0.4, 2.52, 2.7, 0.46, 0.64, '#fff', 1.6);
    addAll(g, S);
}
