// HIRHIZ 3D: 11. bölümün dünyası: seçim gecesi, elektriği kesik mahalle. Beton direkler ve sarkan teller, mumlu pencereler, uydurma partilerin
// afişleri, oy verme yeri olan okul, mum satıcısı, arıza ekibinin aracı; çukurlarda kablo kanalı; sonunda KEDAŞ trafo merkezi (canavar meydanı).
// Hangi sokağın yandığını fener.js tutar; pencereler, tabelalar ve haleler ona bakar. Ölçüler ve çarpışmalar world.js / streets.js / level11.js'te.
// Asfalt, apartman ve arabalar vatan.js'ten; gök canyon.js'ten.
import * as THREE from '../vendor/three.module.min.js';
import { G } from './state.js?v=1.49';
import { canvasTex, fitText } from './util.js?v=1.49';
import { tr } from './i18n.js?v=1.49';
import { loadCrowd } from './audio.js?v=1.49';
import { bakeSky, bakeEnv, skyDome } from './canyon.js?v=1.49';
import { makeSmoke } from './jets.js?v=1.49';
import { LOOK, bakeStatic, patchLook, lookFrame, roundGeo } from './look.js?v=1.49';
import { camBoxes, camBox, Mesher, std, wall, clothMesh, slogan, mx, CYL, CYL6, SPH, CONE, rr, pick, reseed, rnd as R, T, HQ, addAll } from './taksim.js?v=1.49';
import { VATAN, queueElev, apartment, mats as vmats, van, haloFrame } from './vatan.js?v=1.49';
import { Batch, crowd, poseCycle, looks, HOLD, table, chair, mat4 } from './decor.js?v=1.49';
import { initElektrik, hangWire, arc, glow, BLUE } from './elektrik.js?v=1.49';
import { initFener, bakeLit, lampZ, lampAt, sectAt, sectLive, extraEyes, fenerPts } from './fener.js?v=1.49';

const COARSE = matchMedia('(pointer: coarse)').matches;
const MOON = new THREE.Vector3(-0.42, 0.74, 0.52).normalize(), MOONSKY = new THREE.Vector3(-0.34, 0.42, -0.84).normalize();
const HW = 8, EXT = 100, SQUARE = -184, END = -236, FRONT = END - 26, WALK = 12.4;   // WALK: 22'den sonra binaların başladığı x
export const SEGS = [[10, -30], [-33.5, -62], [-65.5, -98], [-101.5, -136], [-139.5, SQUARE]], PITS = [-31.75, -63.75, -99.75, -137.75];
export const TRAFOS = [[-10, -198], [10, -198], [-10, -223], [10, -223]], TR = { w: 2.6, d: 2.4, h: 2.3 };   // meydandaki trafo kutuları (canavar bunlara çekilir)
// Kopup sarkan teller: [x, z, yarıçap, faz]
export const WIRES = [[-4.4, 47, 1.3, 0], [3.8, 45, 1.3, 0.5], [3.8, -21, 1.3, 0.1], [-4.0, -52, 1.3, 0.4], [-6.0, -90, 1.4, 0.2], [4.6, -89, 1.3, 0.7], [-5.4, -119, 1.4, 0.3], [-5.0, -152, 1.3, 0.6], [5.0, -155, 1.3, 0.1]];

// ------------------------------------------------------------------ MALZEMELER
let M = null;
// Işıklı ama şebekeye bağlı malzeme: sokağın elektriği yoksa söner (floor: karanlıkta kalan parlaklık)
export function powered(m, floor = 0.03) {
    m.onBeforeCompile = sh => {
        for (const k of ['uLampT', 'uLampP', 'uNight']) sh.uniforms[k] = LOOK[k];
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vWz;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvWz=(modelMatrix*q).z; }');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWz; uniform sampler2D uLampT; uniform vec4 uLampP; uniform float uNight;')
            .replace('#include <color_fragment>', `#include <color_fragment>\nif(uNight>1.5){ float po=texture2D(uLampT,vec2((clamp(floor((vWz-uLampP.w)/uLampP.x+.5)+14.,0.,19.)+.5)/32.,.5)).r; diffuseColor.rgb*=mix(${floor.toFixed(3)},1.,po); }`);
    };
    m.customProgramCacheKey = () => 'powered' + floor; return m;
}
const POSTERS = [   // uydurma adaylar
    ['HIRHIZ', 'ÇALIŞIYOR!', '#0b3b8c', '#ffd23f', 'torba'], ['KEDİ PARTİSİ', 'MİYAV!', '#e0531f', '#fff3dc', 'kedi'],
    ['BAĞIMSIZ ADAY: MUM', 'ERİYENE KADAR YANINIZDAYIM', '#5b1a6e', '#ffe9b0', 'mum'], ['TRAFO PARTİSİ', 'ENERJİMİZ YÜKSEK!', '#12633a', '#fdf06a', 'simsek']];
function posterArt(g, kind, x, y, s, fg) {
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = g.strokeStyle = fg; g.lineCap = g.lineJoin = 'round';
    if (kind === 'torba') { g.beginPath(); g.ellipse(0, 12, 34, 38, 0, 0, 7); g.fill(); g.fillRect(-12, -40, 24, 20); g.fillStyle = '#7a3d0c'; g.font = '900 44px Arial Black, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('₺', 0, 14); }
    else if (kind === 'kedi') { g.beginPath(); g.ellipse(0, 4, 38, 33, 0, 0, 7); g.fill(); [-1, 1].forEach(k => { g.beginPath(); g.moveTo(k * 36, -4); g.lineTo(k * 34, -46); g.lineTo(k * 8, -26); g.fill(); }); g.fillStyle = '#3a1406'; [-15, 15].forEach(k => { g.beginPath(); g.ellipse(k, -2, 5, 8, 0, 0, 7); g.fill(); }); g.lineWidth = 3; g.strokeStyle = '#3a1406'; [-1, 1].forEach(k => [6, 13].forEach(q => { g.beginPath(); g.moveTo(k * 16, q); g.lineTo(k * 46, q + (q - 9) * 1.2); g.stroke(); })); g.beginPath(); g.arc(0, 12, 4, 0, 7); g.fill(); }
    else if (kind === 'mum') { g.fillRect(-13, -14, 26, 60); g.fillStyle = '#ffb02e'; g.beginPath(); g.moveTo(0, -54); g.quadraticCurveTo(20, -26, 0, -16); g.quadraticCurveTo(-20, -26, 0, -54); g.fill(); }
    else { g.beginPath(); g.moveTo(10, -50); g.lineTo(-24, 8); g.lineTo(-2, 8); g.lineTo(-12, 50); g.lineTo(26, -12); g.lineTo(3, -12); g.closePath(); g.fill(); }
    g.restore();
}
function mats() {
    if (M) return M;
    M = vmats();   // ortak malzeme sözlüğü: yeni adlar buna eklenir
    M.signs11 = powered(new THREE.MeshBasicMaterial({ map: M.signs.map })); M.lampOn = powered(new THREE.MeshBasicMaterial({ color: '#fff1d2' }), 0.05);
    M.flame = new THREE.MeshBasicMaterial({ color: '#ffb648' }); M.red = new THREE.MeshBasicMaterial({ color: '#ff3b2f' });
    M.poster = std({ roughness: 0.8, metalness: 0, map: canvasTex(1024, 384, (g, W, H) => POSTERS.forEach(([a, b, bg, fg, art], i) => {
        const w = W / 4, x = i * w; g.fillStyle = bg; g.fillRect(x, 0, w, H); g.fillStyle = 'rgba(255,255,255,0.10)'; for (let k = -2; k < 9; k++) { g.beginPath(); g.moveTo(x + w / 2, H * 0.44); g.lineTo(x + w / 2 + Math.cos(k * 0.7) * 300, H * 0.44 + Math.sin(k * 0.7) * 300); g.lineTo(x + w / 2 + Math.cos(k * 0.7 + 0.32) * 300, H * 0.44 + Math.sin(k * 0.7 + 0.32) * 300); g.fill(); }
        g.save(); g.beginPath(); g.rect(x, 0, w, H); g.clip(); posterArt(g, art, x + w / 2, H * 0.45, 1.75, fg); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, H - 92, w, 92); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, tr(a), x + w / 2, 42, w - 26, 46, 'Impact, Arial Narrow, Arial');
        const t = tr(b); if (t.length > 14) { const q = t.split(' '), m = Math.ceil(q.length / 2); fitText(g, q.slice(0, m).join(' '), x + w / 2, H - 64, w - 24, 34, 'Arial Black, Arial'); fitText(g, q.slice(m).join(' '), x + w / 2, H - 27, w - 24, 34, 'Arial Black, Arial'); } else fitText(g, t, x + w / 2, H - 46, w - 24, 50, 'Arial Black, Arial'); g.restore(); g.fillStyle = '#e9e4d6'; g.fillRect(x + w - 3, 0, 3, H);
    })) });
    M.tehlike = std({ roughness: 0.5, metalness: 0.1, map: canvasTex(256, 256, (g, W) => { g.fillStyle = '#f7c600'; g.fillRect(0, 0, W, W); g.strokeStyle = '#141414'; g.lineWidth = 12; g.strokeRect(9, 9, W - 18, W - 18); g.fillStyle = '#141414'; g.beginPath(); g.moveTo(140, 26); g.lineTo(84, 112); g.lineTo(124, 112); g.lineTo(108, 172); g.lineTo(172, 82); g.lineTo(132, 82); g.closePath(); g.fill(); g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, tr('ÖLÜM TEHLİKESİ'), W / 2, 200, W - 40, 34, 'Arial Black, Arial'); fitText(g, tr('YÜKSEK GERİLİM'), W / 2, 228, W - 60, 20, 'Arial'); }) });
    M.izo = std({ vertexColors: true, roughness: 0.25, metalness: 0.1 });   // porselen izolatör
    M.orgu = std({ color: '#9aa2a8', roughness: 0.4, metalness: 0.7, side: THREE.DoubleSide, alphaTest: 0.35, map: canvasTex(64, 64, g => { g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); for (const [a, b, c, d] of [[-8, 24, 24, -8], [-8, 72, 72, -8], [40, 72, 72, 40], [-8, 40, 24, 72], [-8, -8, 72, 72], [40, -8, 72, 24]]) { g.moveTo(a, b); g.lineTo(c, d); } g.stroke(); }, { repeat: [1, 1] }) });   // tel örgü
    return M;
}

// ------------------------------------------------------------------ PARÇALAR
const lines = [];   // teller: [a, b, sarkma]
const tel = (a, b, sag = 0.6) => lines.push([a, b, sag]);
function direk(S, x, z, s, glow) {   // beton direk: travers, izolatörler, yola uzanan eski lamba
    S.geo('plain', new THREE.CylinderGeometry(0.11, 0.19, 8.4, 8), mx(x + s * 0.75, 4.2, z), '#a7a39a'); S.box('wood', x + s * 0.75 - 0.75, x + s * 0.75 + 0.75, 7.62, 7.76, z - 0.06, z + 0.06, '#6d5a44', 1.2);
    [-0.62, 0, 0.62].forEach(q => S.geo('izo', CYL6, mx(x + s * 0.75 + q, 7.86, z, 0, 0.055, 0.2, 0.055), '#d8d2c2'));
    S.geo('steel', CYL6, mx(x + s * 0.3, 6.32, z, 0, 0.04, 1.02, 0.04, 0, s * 1.33)); S.geo('iron', roundGeo(0.62, 0.13, 0.3, 0.05), mx(x - s * 0.14, 6.2, z)); S.geo('lampOn', roundGeo(0.44, 0.05, 0.2, 0.02), mx(x - s * 0.14, 6.12, z)); glow.push([x - s * 0.14, 6.05, z, 2.7, 1, 0.68, 0.34, 1]);
    S.geo('paint', roundGeo(0.3, 0.44, 0.2, 0.03), mx(x + s * 0.55, 1.9, z), '#8a9096');   // sigorta kutusu
    if (R() < 0.5) S.quad('poster', [x + s * 0.53, 2.3, z - s * 0.32], [x + s * 0.53, 2.3, z + s * 0.32], [x + s * 0.53, 3.25, z + s * 0.32], [x + s * 0.53, 3.25, z - s * 0.32], [-s, 0, 0], 0.25, 1, '#fff', (R() * 4 | 0) / 4);
}
function afis(S, x, z, ry, n = 3) {   // sokak panosu: yan yana seçim afişleri
    const P = (k, a, b, c, X, Y, Z, col, r = 0.03) => S.geo(k, roundGeo(a, b, c, r), mx(x, 0, z, ry).multiply(mx(X, Y, Z)), col), W = n * 1.24;
    P('wood', W + 0.16, 1.9, 0.07, 0, 1.55, 0, '#7d6a52'); [-W / 2 + 0.1, W / 2 - 0.1].forEach(q => P('wood', 0.1, 2.5, 0.1, q, 1.25, -0.06, '#5f503d')); const o = R() * 4 | 0;
    const m = mx(x, 0, z, ry), v = (a, b) => { const p = new THREE.Vector3(a, b, 0.045).applyMatrix4(m); return [p.x, p.y, p.z]; }, nn = new THREE.Vector3(0, 0, 1).transformDirection(m).toArray();
    for (let i = 0; i < n; i++) { const a = -W / 2 + i * 1.24 + 0.03, b = a + 1.18, k = ((o + i) % 4) / 4; S.quad('poster', v(a, 0.68), v(b, 0.68), v(b, 2.42), v(a, 2.42), nn, 0.25, 1, '#fff', k); }
}
function mum(S, glow, x, y, z, h = 0.16) { S.geo('plain', CYL6, mx(x, y + h / 2, z, 0, 0.03, h, 0.03), '#f3ead2'); S.geo('flame', SPH, mx(x, y + h + 0.045, z, 0, 0.018, 0.05, 0.018)); glow.push([x, y + h + 0.05, z, 0.75, 1, 0.52, 0.16, 0]); }
function mumcu(S, glow, x, z, ry) {   // mum satıcısının tezgâhı
    const m = mx(x, 0, z, ry), B = (k, a, b, c, X, Y, Z, col, r = 0.04) => S.geo(k, roundGeo(a, b, c, r), m.clone().multiply(mx(X, Y, Z)), col); B('wood', 2.3, 0.08, 1.1, 0, 0.92, 0, '#8d6b45'); [[-1.05, -0.45], [1.05, -0.45], [-1.05, 0.45], [1.05, 0.45]].forEach(([a, b]) => B('wood', 0.08, 0.92, 0.08, a, 0.46, b, '#6a4f33')); B('cloth', 2.32, 0.42, 0.04, 0, 0.7, 0.55, '#a3231d');
    for (let i = 0; i < 15; i++) { const v = new THREE.Vector3(-1.0 + (i % 5) * 0.5, 0, -0.34 + Math.floor(i / 5) * 0.32).applyMatrix4(m); mum(S, glow, v.x, 0.96, v.z, 0.12 + R() * 0.2); }
}
// Oy verme yeri: okul. Yola bakan yüzü x, ortası z; önünde bahçe duvarı ve kapı
function okul(S, group, s, z, glow) {
    const x = s * (WALK + 4.6), x2 = s * (WALK + 16), a = Math.min(x, x2), b = Math.max(x, x2), z0 = z - 12, z1 = z + 12, n = -s; camBox(a, b, z0, z1, 11);
    wall(S, 'modern', x, s > 0 ? z0 : z1, x, s > 0 ? z1 : z0, 0.9, 10.4, [n, 0, 0], '#d9c9a2', 3.0, 3.2); wall(S, 'modern', a, z1, b, z1, 0.9, 10.4, [0, 0, 1], '#d9c9a2', 3.0, 3.2); wall(S, 'modern', b, z0, a, z0, 0.9, 10.4, [0, 0, -1], '#d9c9a2', 3.0, 3.2);
    S.box('ashlar', a - 0.1, b + 0.1, 0, 0.9, z0 - 0.1, z1 + 0.1, '#a8a08e', 2); S.box('plain', a - 0.3, b + 0.3, 10.4, 11, z0 - 0.3, z1 + 0.3, '#e9e3d3', 3); S.box('plain', Math.min(x, x + n * 2.4), Math.max(x, x + n * 2.4), 3.5, 3.75, z - 3, z + 3, '#e9e3d3', 2); [-2.6, 2.6].forEach(q => S.geo('plain', CYL, mx(x + n * 2.1, 1.75, z + q, 0, 0.13, 3.5, 0.13), '#e0d8c4'));
    S.box('wood', Math.min(x, x + n * 0.1), Math.max(x, x + n * 0.1), 0, 3.0, z - 1.3, z + 1.3, '#5b3a22', 1.4); for (let i = 0; i < 3; i++) S.box('ashlar', Math.min(x, x + n * (1.9 - i * 0.45)), Math.max(x, x + n * (1.9 - i * 0.45)), i * 0.15, (i + 1) * 0.15, z - 2.2, z + 2.2, '#bdb5a2', 1.6);
    const o = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 1.5), new THREE.MeshLambertMaterial({ map: canvasTex(1024, 180, (g, W, H) => { g.fillStyle = '#f5f1e4'; g.fillRect(0, 0, W, H); g.strokeStyle = '#b3141b'; g.lineWidth = 12; g.strokeRect(8, 8, W - 16, H - 16); g.fillStyle = '#b3141b'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, tr('OY VERME YERİ · SANDIK 1-24'), W / 2, H / 2 + 4, W - 60, 96, 'Arial Black, Arial'); }) })); o.position.set(x + n * 0.14, 5.0, z); o.rotation.y = n * Math.PI / 2; group.add(o);
    [-9, -5.2, 5.2, 9].forEach((q, i) => { mum(S, glow, x + n * 0.12, 1.75 + (i % 2) * 3.2, z + q, 0.18); });
}
// ------------------------------------------------------------------ TRAFO MERKEZİ
const seg = (S, k, a, b, r, col) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), D = B.clone().sub(A), l = D.length(); S.geo(k, CYL6, new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()), new THREE.Vector3(r, l, r)), col); };
function izolator(S, x, y, z, h = 0.9, n = 5) { for (let i = 0; i < n; i++) S.geo('izo', CYL6, mx(x, y + (i + 0.5) * h / n, z, 0, 0.12 - (i % 2) * 0.02, h / n * 0.62, 0.12 - (i % 2) * 0.02), '#7c3b22'); S.geo('steel', CYL6, mx(x, y + h / 2, z, 0, 0.035, h + 0.1, 0.035)); }
function kafes(S, x, z, h, w) {   // yüksek gerilim direği: çelik kafes, üç kollu
    const q = (y, a, b) => { const k = w * (1 - 0.82 * y / h) / 2; return [x + a * k, y, z + b * k]; }, C = [[1, 1], [-1, 1], [-1, -1], [1, -1]], n = 7;
    C.forEach(([a, b], i) => { const [c, d] = C[(i + 1) % 4]; for (let j = 0; j < n; j++) { const y0 = h * Math.pow(j / n, 0.85), y1 = h * Math.pow((j + 1) / n, 0.85); seg(S, 'steel', q(y0, a, b), q(y1, a, b), 0.06); seg(S, 'steel', q(y0, a, b), q(y1, c, d), 0.035); seg(S, 'steel', q(y1, a, b), q(y1, c, d), 0.03); } });
    [[0.72, 4.4], [0.84, 3.6], [0.95, 2.8]].forEach(([k, l]) => [-1, 1].forEach(s => { const y = h * k; seg(S, 'steel', q(y, s, 0), [x + s * l, y + 0.1, z], 0.05); seg(S, 'steel', q(y + h * 0.05, s, 0), [x + s * l, y + 0.1, z], 0.04); izolator(S, x + s * l, y - 1.05, z, 1.1, 5); }));
}
const telUc = (x, z, h) => [[0.72, 4.4], [0.84, 3.6], [0.95, 2.8]].flatMap(([k, l]) => [-1, 1].map(s => [x + s * l, h * k - 1.1, z]));
function buyukTrafo(S, x, z, ry = 0) {   // güç trafosu: gövde, radyatörler, yağ deposu, buşingler
    const m = mx(x, 0, z, ry), B = (k, a, b, c, X, Y, Z, col, r = 0.05) => S.geo(k, roundGeo(a, b, c, r), m.clone().multiply(mx(X, Y, Z)), col), G1 = '#6f7f7a'; B('plain', 5.8, 0.35, 4, 0, 0.17, 0, '#8d8a82', 0.04); B('paint', 4.2, 2.6, 2.1, 0, 1.75, 0, G1, 0.08);
    for (let i = 0; i < 12; i++) [-1, 1].forEach(s => B('paint', 0.05, 2.0, 0.62, -1.9 + i * 0.345, 1.7, s * 1.4, '#7d8d88', 0.02)); S.geo('paint', new THREE.CylinderGeometry(0.42, 0.42, 3.2, 16), m.clone().multiply(mx(0, 4.0, -0.5, 0, 1, 1, 1, 0, Math.PI / 2)), G1); [-1.2, 1.2].forEach(q => B('steel', 0.09, 0.8, 0.09, q, 3.3, -0.5));
    [-1.3, 0, 1.3].forEach(q => { const v = new THREE.Vector3(q, 3.05, 0.55).applyMatrix4(m); izolator(S, v.x, v.y, v.z, 1.5, 7); });
}
function merkez(S, group, glow) {
    const Z = END;
    // kutular: canavarın çekildiği dört dağıtım trafosu (çarpışmaları level11.js solids)
    TRAFOS.forEach(([x, z], i) => {
        const B = (k, a, b, c, X, Y, Zz, col, r = 0.05) => S.geo(k, roundGeo(a, b, c, r), mx(x + X, Y, z + Zz), col); B('plain', TR.w + 0.5, 0.14, TR.d + 0.5, 0, 0.05, 0, '#9a968c', 0.03); B('paint', TR.w, 1.72, TR.d, 0, 0.98, 0, '#5d7a52', 0.07); B('paint', TR.w + 0.14, 0.12, TR.d + 0.14, 0, 1.9, 0, '#4a6342', 0.04);
        [-1, 1].forEach(s => { for (let q = 0; q < 7; q++) B('iron', 0.9, 0.035, 0.03, s * 0.62, 0.55 + q * 0.09, TR.d / 2 + 0.005, '#fff', 0.01); B('steel', 0.05, 0.24, 0.05, s * 0.12, 1.1, TR.d / 2 + 0.03); }); B('iron', 0.02, 1.6, 0.02, 0, 0.98, TR.d / 2 + 0.004);
        [[0, 0, 1], [Math.PI, 0, -1], [Math.PI / 2, 1, 0], [-Math.PI / 2, -1, 0]].forEach(([ry, a, b]) => { const g = new THREE.PlaneGeometry(0.62, 0.62); S.geo('tehlike', g, mx(x + a * (TR.w / 2 + 0.012) + (b ? 0.72 * b : 0), 1.42, z + b * (TR.d / 2 + 0.018) + (a ? -0.6 * a : 0), ry)); });
        [-0.7, 0, 0.7].forEach(q => izolator(S, x + q, 1.94, z, 0.55, 4)); if (i < 2) tel([x, 2.6, z], [Math.sign(x) * 15, 8.4, Z - 4], 0.7); else tel([x, 2.6, z], [Math.sign(x) * 8, 8.4, Z - 4], 0.5);
        [-1, 1].forEach(s => { S.box('line2', x + s * 2.0 - 0.06, x + s * 2.0 + 0.06, 0.004, 0.012, z - 1.95, z + 1.95, '#fff', 1); S.box('line2', x - 2.0, x + 2.0, 0.004, 0.012, z + s * 1.95 - 0.06, z + s * 1.95 + 0.06, '#fff', 1); });
    });
    // tel örgü, üstünde jiletli tel; uyarı levhaları
    for (let z = SQUARE - 0.6; z > Z; z -= 2.4) [-1, 1].forEach(s => { S.quad('orgu', [s * 18.5, 0.3, z], [s * 18.5, 0.3, z - 2.4], [s * 18.5, 2.7, z - 2.4], [s * 18.5, 2.7, z], [-s, 0, 0], 9, 9); S.geo('steel', CYL6, mx(s * 18.5, 1.4, z, 0, 0.045, 2.9, 0.045)); });
    for (let x = -18.5; x < 18.4; x += 2.4) { S.quad('orgu', [x, 0.3, Z - 0.5], [x + 2.4, 0.3, Z - 0.5], [x + 2.4, 2.7, Z - 0.5], [x, 2.7, Z - 0.5], [0, 0, 1], 9, 9); S.geo('steel', CYL6, mx(x, 1.4, Z - 0.5, 0, 0.045, 2.9, 0.045)); }
    [-1, 1].forEach(s => S.box('ashlar', s * 18.5 - 0.25, s * 18.5 + 0.25, 0, 0.32, Z, SQUARE, '#a7a294', 1.6)); S.box('ashlar', -18.8, 18.8, 0, 0.32, Z - 0.75, Z - 0.25, '#a7a294', 1.6);
    [[-18.35, -193, Math.PI / 2], [18.35, -204, -Math.PI / 2], [-18.35, -214, Math.PI / 2], [18.35, -229, -Math.PI / 2], [-6, Z - 0.35, 0], [6, Z - 0.35, 0]].forEach(([x, z, r]) => S.geo('tehlike', new THREE.PlaneGeometry(1.15, 1.15), mx(x, 1.6, z, r)));
    // arkada güç trafoları, çelik portaller, kafes direkler
    [[-12, Z - 8.5], [0, Z - 9.5], [12, Z - 8.5]].forEach(([x, z]) => buyukTrafo(S, x, z)); [-1, 1].forEach(s => buyukTrafo(S, s * 24, -203, Math.PI / 2));
    [[Z - 4, 8.6], [Z - 15, 10.4]].forEach(([z, y]) => { [-20, -10, 0, 10, 20].forEach(x => { [-0.3, 0.3].forEach(q => S.geo('steel', CYL6, mx(x + q, y / 2, z, 0, 0.06, y, 0.06))); for (let i = 0; i < 6; i++) seg(S, 'steel', [x - 0.3, i * y / 6, z], [x + 0.3, (i + 1) * y / 6, z], 0.03); }); [0, 0.5].forEach(q => S.box('steel', -20.6, 20.6, y - q - 0.05, y - q + 0.05, z - 0.06, z + 0.06, '#fff', 2)); for (let x = -17.5; x < 19; x += 2.5) izolator(S, x, y - 1.5, z, 0.9, 5); });
    for (let x = -17.5; x < 19; x += 2.5) tel([x, 7.1, Z - 4], [x, 8.9, Z - 15], 0.5);
    const P = [[-27, Z - 12, 30], [27, Z - 12, 30], [-52, Z - 70, 34], [46, Z - 78, 34], [-31, -186, 27]]; P.forEach(([x, z, h]) => kafes(S, x, z, h, 4.6));
    const T0 = telUc(...P[0]), T1 = telUc(...P[1]), T2 = telUc(...P[2]), T3 = telUc(...P[3]), T4 = telUc(...P[4]); T0.forEach((a, i) => { tel(a, T2[i], 3); tel(a, T4[i], 2.4); }); T1.forEach((a, i) => { tel(a, T3[i], 3); tel(a, [a[0] + 60, a[1] + 1, 40], 6); }); [0, 1, 2].forEach(i => { tel(T0[i * 2 + 1], [-17.5 + i * 2.5, 10.4, Z - 15], 1.2); tel(T1[i * 2], [17.5 - i * 2.5, 10.4, Z - 15], 1.2); });
    // kumanda binası: ışıklı tabelası canavar yenilince yanar
    const z = FRONT, w = 17; wall(S, 'modern', -w, z, w, z, 0, 9.6, [0, 0, 1], '#b9b3a2', 3.4, 3.2); [-1, 1].forEach(s => S.box('plain', Math.min(s * w, s * (w - 0.6)), Math.max(s * w, s * (w - 0.6)), 0, 10.2, z - 9, z + 0.2, '#cfc8b6', 3)); S.box('plain', -w - 0.4, w + 0.4, 9.6, 10.3, z - 9.4, z + 0.5, '#d8d1c0', 3); camBox(-w, w, z - 9, z, 10);
    const lit = (W0, H0, x, y, zz, draw, floor) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(W0, H0), powered(new THREE.MeshBasicMaterial({ map: canvasTex(1024, Math.round(1024 * H0 / W0), draw), fog: false }), floor)); o.position.set(x, y, zz); group.add(o); };
    lit(24, 2.6, 0, 11.8, z + 0.55, (g, W, H) => { g.fillStyle = '#0a2230'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffd23f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#ffd23f'; g.shadowBlur = 14; fitText(g, tr('KEDAŞ TRAFO MERKEZİ'), W / 2, H / 2 + 3, W - 60, H * 0.7, 'Arial Black, Arial'); }, 0.12);
}

// ------------------------------------------------------------------ HALELER (tek çizim): glow = [x, y, z, boy, r, g, b, tür] tür 1: şebekeden, 0: mum (titrer), 2: uyarı lambası (yanıp söner), 3: hep açık
function haloMesh(list) {
    const g = new THREE.BufferGeometry(), f = (k, n, q) => g.setAttribute(k, new THREE.Float32BufferAttribute(list.flatMap(q), n)); f('position', 3, a => a.slice(0, 3)); f('color', 3, a => a.slice(4, 7)); f('aS', 1, a => [a[3]]); f('aK', 1, a => [a[7]]);
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { h: { value: 700 }, t: T, uLampT: LOOK.uLampT, uLampP: LOOK.uLampP },
        vertexShader: `attribute float aS,aK; attribute vec3 color; varying vec3 c; uniform float h,t; uniform sampler2D uLampT; uniform vec4 uLampP; void main(){ float k=1.;
            if(aK>.5&&aK<1.5) k=texture2D(uLampT,vec2((clamp(floor((position.z-uLampP.w)/uLampP.x+.5)+14.,0.,19.)+.5)/32.,.5)).r; else if(aK<.5) k=.78+.22*sin(t*9.+position.z*7.)*sin(t*5.3+position.x*5.); else if(aK<2.5) k=step(.45,fract(t*.9+position.z*.071));
            c=color*k; vec4 p=modelViewMatrix*vec4(position,1.); gl_PointSize=k<.01?0.:min(aS*h/-p.z,420.); gl_Position=projectionMatrix*p; }`,
        fragmentShader: 'varying vec3 c; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=exp(-d*d*5.)*.55+exp(-d*d*60.)*.9; a*=smoothstep(1.,.8,d); gl_FragColor=vec4(c*a,a); }' }));
    m.renderOrder = 3; m.frustumCulled = false; return m;
}
function wireMesh() {   // bütün teller tek çizim
    const P = []; lines.forEach(([a, b, sag]) => { const n = 9; let q = a; for (let i = 1; i <= n; i++) { const t = i / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t]; P.push(...q, ...p); q = p; } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#07080b', transparent: true, opacity: 0.9 })); m.frustumCulled = false; return m;
}

// ------------------------------------------------------------------ KURULUM
let W0 = null;
function make(J) {
    camBoxes.length = 0; lines.length = 0; mats(); reseed(3014); const group = new THREE.Group(), grp = new THREE.Group(), S = new Mesher(), glowL = [], casters = [];
    const flat = (k, x0, x1, z0, z1, t, y = 0) => S.quad(k, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0], (x1 - x0) / t, (z0 - z1) / t, '#fff', x0 / t, -z0 / t), q2 = (s, a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
    // --- zemin ---
    [[EXT, 10], ...SEGS].forEach(([a, b]) => { flat('asphalt', -5.4, 5.4, a, b, 5, 0.004); [-1, 1].forEach(s => { flat('walk', ...q2(s, 5.4, HW), a, b, 4, 0.004); S.box('plain', s * 5.4 - 0.09, s * 5.4 + 0.09, 0, 0.035, b, a, '#a9a497', 1.5); }); for (let z = Math.floor(a / 5) * 5 - 1; z - 2.6 > b; z -= 5) flat('line', -0.075, 0.075, z, z - 2.4, 1, 0.008); });
    [83, 51, 24, -42, -112, -176].forEach(z => { for (let i = 0; i < 9; i++) flat('line', -4.3 + i, -3.75 + i, z, z - 3, 1, 0.009); });
    flat('walk', -18.6, 18.6, SQUARE, END - 0.6, 4, 0.004); flat('walk', -60, 60, END - 0.6, FRONT - 1, 4, -0.01); flat('asphalt', -HW, HW, EXT + 45, EXT, 5, 0);
    [-1, 1].forEach(s => { flat('walk', ...q2(s, HW, 60), EXT + 45, SQUARE, 4, -0.01); flat('walk', ...q2(s, 18.6, 60), SQUARE, END - 0.6, 4, -0.01); });
    J.forEach(j => { const a = j.s * HW, b = j.s * (HW + j.len); flat('asphalt', Math.min(a, b), Math.max(a, b), j.z + j.hw, j.z - j.hw, 5, 0.026); });
    // --- apartmanlar: mahallede dar sokak, sonra biraz geniş; sağda okul için boşluk ---
    const side = (s, from, to, gaps, X, lens, fls) => { let z = from; while (z > to) { const g = gaps.find(([a, b]) => z <= a && z > b); if (g) { z = g[1]; continue; } const below = gaps.filter(([a]) => a < z).sort((p, q) => q[0] - p[0])[0], lim = below ? below[0] : to; let e = z - rr(...lens); if (e < lim + lens[0] * 0.5) e = lim; if (z - e < 2) { z = e - 0.01; continue; } const a = s * X, b = s * (X + rr(11, 13)); apartment(S, grp, Math.min(a, b), Math.max(a, b), e + 0.02, z, fls[Math.floor(R() * fls.length)], s < 0 ? 'X' : 'x'); z = e; } };
    const SCH = -82;   // okulun ortası (sağda)
    [-1, 1].forEach(s => { side(s, EXT + 26, 24, J.filter(j => j.s === s).map(j => [j.z + j.hw + 0.2, j.z - j.hw - 0.2]), HW + 1.3, [8, 12], [3, 4, 5, 5]); side(s, 12, SQUARE - 1, s > 0 ? [[SCH + 14, SCH - 14]] : [], WALK, [10, 15], [3, 4, 4, 5, 6]); });
    okul(S, group, 1, SCH, glowL); apartment(S, grp, -22, 22, EXT + 30, EXT + 40, 6, null);
    J.forEach(j => { const s = j.s; for (const q of [1, -1]) { let x = HW + 14.5; while (x < HW + j.len + 2) { const l = rr(7, 10), a = s * x, b = s * (x + l), c = j.z + q * (j.hw + 0.3), d = j.z + q * (j.hw + 9.3); apartment(S, grp, Math.min(a, b), Math.max(a, b), Math.min(c, d), Math.max(c, d), 3 + Math.floor(R() * 2), null); x += l + 0.05; } } const a = s * (HW + j.len + 1.2), b = a + s * 9; apartment(S, grp, Math.min(a, b), Math.max(a, b), j.z - j.hw - 9.5, j.z + j.hw + 9.5, 4, s > 0 ? 'x' : 'X'); });
    // uzakta karanlık şehir: bölüm sonunda pencereleri yanar
    for (let i = 0; i < 34; i++) { const a = -2.95 + i / 33 * 2.76, r = rr(108, 190), x = Math.cos(a) * r, z = -170 + Math.sin(a) * r; if (Math.abs(x) < 24 && z > -330) continue; const w = rr(14, 26), h = 3.4 * Math.floor(rr(5, 13)); [[x - w / 2, z + 8, x + w / 2, z + 8, [0, 0, 1]], [x + w / 2, z + 8, x + w / 2, z - 8, [1, 0, 0]], [x - w / 2, z - 8, x - w / 2, z + 8, [-1, 0, 0]]].forEach(([p, b, c, d, n]) => wall(S, 'modern', p, b, c, d, 0, h, n, pick(['#4b4f55', '#57524a', '#43484f']), 3.4, 3.4)); }
    // --- direkler, teller ---
    for (let i = 4; i < 20; i++) [-1, 1].forEach(s => { const z = lampZ(i), x = s * 7.6; direk(S, x, z, s, glowL); if (i < 19) [-0.62, 0, 0.62].forEach((q, k) => tel([x + s * 0.75 + q, 7.98, z], [x + s * 0.75 + q, 7.98, z + 18], 0.55 + k * 0.12)); if (i % 2 && s > 0) { tel([-8.35, 7.9, z], [8.35, 7.9, z - (i % 4 ? 0 : 6)], 0.9); tel([-8.35, 7.6, z], [8.35, 7.5, z + 2], 1.3); } });
    for (let i = 3; i >= 0; i--) [-1, 1].forEach(s => { const x = s * 22.5, z = lampZ(i); if (z < -240) return; S.geo('steel', CYL, mx(x, 3.5, z, 0, 0.07, 7, 0.07)); S.geo('iron', roundGeo(1.1, 0.16, 0.5, 0.05), mx(x - s * 0.5, 7.0, z)); S.geo('lampOn', roundGeo(0.9, 0.05, 0.36, 0.02), mx(x - s * 0.5, 6.9, z)); glowL.push([x - s * 0.5, 6.85, z, 4, 1, 0.86, 0.62, 1]); });
    // --- seçim süsleri: ipe dizili bayrakçıklar, pankartlar, afiş panoları ---
    const COL = ['#d23b2c', '#f0b429', '#2f7fc1', '#2f9e5a', '#e9e4d6']; for (let i = 0; i < 15; i++) { const z = 90 - i * 18.4; if (z < -170) break; const n = 22; for (let k = 0; k < n; k++) { const t = k / n, x = -8.4 + 16.8 * t, y = 6.4 - Math.sin(t * Math.PI) * 0.8, c = COL[(k + i) % 5], g = new THREE.BufferGeometry(); S.quad('cloth', [x, y, z], [x + 0.5, y - 0.02, z], [x + 0.27, y - 0.52, z], [x + 0.23, y - 0.52, z], [0, 0, 1], 1, 1, c); g.dispose(); } tel([-8.4, 6.42, z], [8.4, 6.42, z], 0.8); }
    [[60, 'KEDAŞ: KESİNTİSİZ KESİNTİ!', '#123f6b', '#f6efd9'], [-8, 'OYUNA SAHİP ÇIK, MUMUNU UNUTMA!', '#9a1b1b', '#f3ecd6'], [-122, 'KEDİ PARTİSİ: 9 CAN, 1 OY!', '#c2461a', '#fff1d8']].forEach(([z, t, c, bg]) => { const o = clothMesh(11.5, 1.35, slogan(tr(t), c, bg), 16, 0.12); o.position.set(0, 5.6, z); group.add(o); [-1, 1].forEach(s => tel([s * 5.75, 6.2, z], [s * 8.4, 7.2, z], 0.1)); });
    [[-1, 95], [1, 57], [-1, 18], [1, 2], [-1, -26], [1, -46], [-1, -74], [-1, -106], [1, -118], [-1, -144], [1, -166]].forEach(([s, z], i) => afis(S, s * 9.1, z, -s * Math.PI / 2, 2 + i % 2));
    // --- yol kenarı: beton babalar ve zincir yerine tel; çukurlarda yanıp sönen uyarı lambaları ---
    SEGS.forEach(([a, b]) => { for (let z = Math.min(a, 12) - 0.6; z > b + 0.5; z -= 2.6) [-1, 1].forEach(s => { S.geo('plain', CYL, mx(s * 8.3, 0.34, z, 0, 0.13, 0.68, 0.13), '#8f8b80'); S.geo('plain', SPH, mx(s * 8.3, 0.68, z, 0, 0.13), '#8f8b80'); if (z - 2.6 > b + 0.5) tel([s * 8.3, 0.6, z], [s * 8.3, 0.6, z - 2.6], 0.14); }); });
    PITS.forEach((p, i) => { const h = 1.75; [-1, 1].forEach(s => [-1, 1].forEach(q => { const x = s * 6.9, z = p + q * (h + 0.55); S.geo('amber', roundGeo(0.2, 0.2, 0.2, 0.06), mx(x, 1.12, z)); S.geo('steel', CYL6, mx(x, 0.55, z, 0, 0.03, 1.1, 0.03)); glowL.push([x, 1.14, z, 1.5, 1, 0.55, 0.12, 2]); }));   // çukur iki yakadan da seçilsin
        for (let q = -1; q < 2; q += 2) { const z = p + q * h; for (let x = -7.6; x < 7.7; x += 0.95) S.box('stripe', x - 0.4, x + 0.4, 0.004, 0.02, Math.min(z, z + q * 0.2), Math.max(z, z + q * 0.2), '#fff', 0.8); }
        // kablo kanalı: turuncu borular, siyah kablolar, dipte su
        flat('asphalt', -HW, HW, p + h, p - h, 4, -3.1); [[-0.9, '#c25a14', 0.16], [-0.45, '#c25a14', 0.16], [0.15, '#17181a', 0.09], [0.42, '#17181a', 0.09], [0.68, '#a3201a', 0.07]].forEach(([d, c, r]) => S.geo('paint', new THREE.CylinderGeometry(r, r, 16, 8), mx(0, -2.5 - (i % 2) * 0.1, p + d, 0, 1, 1, 1, 0, Math.PI / 2), c)); });
    // --- sokağın insanları için sabit eşya: mumcu, arıza ekibi, sayım masaları ---
    mumcu(S, glowL, -10.4, -16, Math.PI / 2); mumcu(S, glowL, 10.5, -128, -Math.PI / 2);
    van(S, 10.4, -8, 0, '#e8a90c'); van(S, -10.3, -152, Math.PI, '#e8a90c'); [[10.4, -8], [-10.3, -152]].forEach(([x, z]) => { S.geo('amber', roundGeo(0.5, 0.16, 0.24, 0.05), mx(x, 2.6, z)); glowL.push([x, 2.66, z, 2.4, 1, 0.6, 0.15, 2]); for (let i = 0; i < 9; i++) S.box('steel', x - 0.35, x + 0.35, 2.62, 2.67, z - 2.2 + i * 0.4, z - 2.14 + i * 0.4, '#fff', 1); [-0.36, 0.36].forEach(q => S.box('steel', x + q - 0.03, x + q + 0.03, 2.6, 2.68, z - 2.4, z + 1.2, '#fff', 2)); });
    [[-1, -40], [1, -56], [-1, -116], [1, -148]].forEach(([s, z]) => { for (let i = 0; i < 4; i++) mum(S, glowL, s * (9.0 + R() * 0.6), 0.0, z + i * 0.5, 0.14); });
    // --- meydan ---
    merkez(S, group, glowL);
    // duvarların üstünde sokak kedileri: karanlıkta yalnız gözleri (fener.js)
    extraEyes.length = 0; [[-9.2, 3.95, 66], [9.2, 3.95, 47], [-12.2, 3.95, -36], [12.2, 3.95, -30], [-12.2, 3.95, -92], [12.2, 3.95, -140], [-12.2, 3.95, -160], [17.5, 2.9, -192], [-17.8, 2.9, -218], [9.2, 0.5, 30], [-9.4, 0.4, -58]].forEach(([x, y, z], i) => extraEyes.push([x, y, z, -Math.sign(x) * Math.PI / 2 + (i % 3 - 1) * 0.4, i * 0.21]));
    [-1, 1].forEach(s => apartment(S, grp, ...q2(s, 27, 37), 2, 34, 5, s > 0 ? 'x' : 'X'));   // mahalle ile cadde arasındaki yan açıklığın arkası boş kalmasın
    const skip = new Set(['asphalt', 'walk', 'line', 'line2', 'white', 'railing', 'fence', 'orgu', 'amber', 'head', 'tail', 'signs', 'green', 'lampOn', 'flame', 'poster', 'tehlike', 'cloth']);
    S.meshes().forEach(m => { if (m.userData.k === 'signs') m.material = M.signs11; group.add(m); if (!skip.has(m.userData.k)) casters.push(m); }); group.add(grp, wireMesh());
    const halo = haloMesh(glowL); group.add(halo);
    const sky = bakeSky(G.renderer, MOONSKY, 0, 3), dm = skyDome(sky), env = bakeEnv(G.renderer, sky);
    group.traverse(o => { o.updateMatrix(); if (o !== group) o.matrixAutoUpdate = false; });
    return { group, casters, dome: dm, env, halo, boxes: camBoxes.splice(0) };
}

// Sokaktaki insanlar: mum tutanlar, oy kuyruğu, sayım masası, uyuyan arıza ekibi
function halk(scene, W, flames) {
    const F = (a, b) => a + Math.random() * (b - a), who = () => ({ ...(Math.random() < 0.5 ? looks.man() : looks.woman()), s: F(0.93, 1.06) }), n = k => COARSE ? Math.ceil(k * 0.6) : k;
    // mum tutan: kolu öne uzanır, mum dik durur; alevin yeri flames'e yazılır
    const POSE = { hip: 0.86, tilt: 0.03, thigh: 0, knee: 0, armL: [0, 0.08], armR: [-1.15, -0.25] }, MUM = (b, sh) => { b.box(sh, 0.035, 0.2, 0.035, '#f3ead2', 0, -0.54, 0.11, 1.15); b.box(sh, 0.026, 0.06, 0.026, '#ffb648', 0, -0.485, 0.235, 1.15); };
    const hand = o => { const q = o.s || 1, c = Math.cos(o.yaw), n = Math.sin(o.yaw); flames.push([o.x + (c * 0.16 + n * 0.54) * q, 1.45 * q, o.z + (c * 0.54 - n * 0.16) * q]); return { ...o, pose: POSE, hold: MUM }; };
    // oy kuyruğu: okulun kapısından sokağa; köşelerde mumla bekleyen mahalleli
    crowd(scene, Array.from({ length: n(16) }, (_, i) => hand({ ...who(), x: 15.6 - (i < 5 ? i * 0.75 : 3.4 + Math.sin(i) * 0.25), z: -82 + (i < 5 ? 0 : (i - 4) * 0.95), yaw: i < 5 ? Math.PI / 2 : Math.PI })));
    [[-10.6, -17.6, 5, 1], [10.6, -126, 5, -1], [-10.9, -42, 6, 1], [10.8, -58, 4, -1], [-10.8, -114, 6, 1], [10.9, -146, 5, -1], [-10.9, -172, 5, 1], [9.6, 14, 3, -1]].forEach(([x, z, k, s]) => crowd(scene, Array.from({ length: n(k) }, () => hand({ ...who(), x: x + F(-0.8, 0.8), z: z + F(-2, 2), yaw: s * Math.PI / 2 + F(-0.5, 0.5) }))));
    {   // sayım masası: mum ışığında oy sayanlar
        const b = new Batch(), x = 13.6, z = -91; table(b, x, z, Math.PI / 2, { w: 3.2, d: 1, top: '#8d6b45' }); const I = mat4(0, 0, 0); for (let i = 0; i < 14; i++) b.box(I, 0.22, 0.02 + (i % 4) * 0.03, 0.15, ['#f1e4c2', '#ead9b0', '#f8f0dc'][i % 3], x + F(-0.3, 0.3), 0.78, z + F(-1.3, 1.3)); b.box(I, 0.6, 0.55, 0.6, '#dfe9ef', x + 0.1, 1.04, z + 2.2); b.box(I, 0.3, 0.04, 0.05, '#23303a', x + 0.1, 1.33, z + 2.2); scene.add(b.mesh());
        const l = [-1.1, 0, 1.1].map((q, i) => ({ ...who(), pose: 'stand', x: x + 0.95, z: z + q, yaw: -Math.PI / 2, hold: i % 2 ? HOLD.book : null })); poseCycle(scene, W, l, ['mic', 'point', 'mic'], [2.4, 1.1, 1.8]); [-0.8, 0.5].forEach(q => flames.push([x, 1.0, z + q]));
    }
    {   // arıza ekibi: aracın yanında çay molası
        const b = new Batch(); chair(b, 9.4, -12.2, Math.PI, '#5b6470'); chair(b, 10.6, -12.6, Math.PI - 0.4, '#5b6470'); scene.add(b.mesh()); crowd(scene, [{ shirt: '#e8a90c', pants: '#1f2937', cap: '#e8a90c', pose: 'chair', x: 9.4, z: -12.2, yaw: Math.PI, hold: HOLD.cup }, { shirt: '#e8a90c', pants: '#1f2937', cap: '#e8a90c', pose: 'chair', x: 10.6, z: -12.6, yaw: Math.PI - 0.4, hold: HOLD.cup }]);
    }
}
function flameMesh(list) {   // insanların elindeki mumların alevi: tek çizim, titrer
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { h: { value: 700 }, t: T }, vertexShader: 'uniform float h,t; varying float k; void main(){ k=.75+.25*sin(t*11.+position.z*9.)*sin(t*6.1+position.x*7.); vec4 p=modelViewMatrix*vec4(position,1.); gl_PointSize=min(.95*h/-p.z,160.); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying float k; void main(){ vec2 q=gl_PointCoord-.5; float d=length(q)*2., f=length(q*vec2(1.7,1.))*2.; gl_FragColor=vec4((vec3(1.,.50,.16)*exp(-d*d*6.)*.5+vec3(1.,.86,.5)*smoothstep(.22,.05,f))*k*smoothstep(1.,.7,d),1.); }' }));
    m.renderOrder = 3; m.frustumCulled = false; return m;
}

export const KARANLIK = {
    ...HQ, sunDir: MOON, mats: () => mats(), dark: true,   // dark: elektriği kesik bölüm (fener.js)
    build(scene, W) {
        const w = W0 = W0 || make(W.plan.junctions); W.camBoxes = w.boxes; scene.add(w.group, w.dome); scene.environment = w.env; scene.background = null;
        bakeStatic(G.renderer, w.casters, MOON, { x0: -34, x1: 34, z0: 112, z1: -262, h: 24 }, COARSE ? 1024 : 1536, 4096);
        LOOK.uNight.value = 2; LOOK.uExpo.value = 1.2; LOOK.uLampZ.value.set(108, -250, SQUARE, 22); LOOK.uLampC.value.set(150, 94, 46);
        const sm = W.smoke = makeSmoke(scene, 0); initElektrik(scene, W); loadCrowd(1); initFener(scene, W);
        const flames = []; halk(scene, W, flames); const fl = flameMesh(flames); scene.add(fl);
        const pts = [w.halo, fl, ...fenerPts()], p = new THREE.Vector3(), v = new THREE.Vector3(), STEAM = [0.05, 0.055, 0.07]; let t = 0;
        scene.onBeforeRender = (r, s, cam) => { lookFrame(cam); w.dome.position.setFromMatrixPosition(cam.matrixWorld); pts.forEach(q => haloFrame(q, r, cam)); };
        queueElev(scene, 'karanlik', pts, bakeLit);
        WIRES.forEach(([x, z, r, ph]) => hangWire(scene, W, { x, z, r, ph, live: () => !sectLive(sectAt(z)) }));
        W.movers.push((dt, time) => {
            T.value = time % 1000; sm.update(dt); t -= dt; if (t > 0) return; t = 0.08; const c = G.player.pos;
            if (Math.random() < 0.25) { const q = PITS[Math.random() * 4 | 0]; if (Math.abs(q - c.z) < 40) { const x = -6 + Math.random() * 12; arc(p.set(x, -2.4, q), v.set(x + Math.random() - 0.5, -2.95, q + Math.random() - 0.5), { life: 0.1, w: 0.03, amp: 0.2 }); if (Math.random() < 0.4) glow(p, 1.5, BLUE, 0.1, 0.7); } }   // kopuk kablolar
            if (Math.random() < 0.3) { const z = Math.round((c.z - 12) / 21) * 21 + 6; sm.emit(p.set((Math.round(z / 21) % 2 ? 1 : -1) * 3.4, 0.1, z), v.set(0.15, 0.8, 0), 0.6, 3.2, 3.2, STEAM, 0.2); }
        });
    },
    props: {
        ...VATAN.props,
        makara: { build: (g, r) => {   // kablo makarası: siper
            mats(); const S = new Mesher(), c = ['#9a7a50', '#8a6b44', '#a4845a'][Math.floor(r() * 3)], L = 0.62; [-1, 1].forEach(s => { S.geo('wood', new THREE.CylinderGeometry(0.85, 0.85, 0.11, 26), mx(s * L, 0.85, 0, 0, 1, 1, 1, 0, Math.PI / 2), c); for (let i = 0; i < 6; i++) S.geo('steel', CYL6, mx(s * (L + 0.06), 0.85 + Math.sin(i * 1.047) * 0.5, Math.cos(i * 1.047) * 0.5, 0, 0.035, 0.04, 0.035, 0, Math.PI / 2)); });
            S.geo('rubber', new THREE.CylinderGeometry(0.62, 0.62, L * 2 - 0.12, 26), mx(0, 0.85, 0, 0, 1, 1, 1, 0, Math.PI / 2)); for (let i = 0; i < 7; i++) S.geo('iron', new THREE.TorusGeometry(0.625, 0.045, 5, 26), mx(-0.45 + i * 0.15, 0.85, 0, Math.PI / 2)); addAll(g, S);
        } },
        pano: { build: (g) => {   // sokak dağıtım panosu
            mats(); const S = new Mesher(), B = (k, a, b, c, x, y, z, col, q = 0.03) => S.geo(k, roundGeo(a, b, c, q), mx(x, y, z), col); B('plain', 1.72, 0.16, 0.86, 0, 0.08, 0, '#8f8b80'); B('paint', 1.6, 1.42, 0.72, 0, 0.87, 0, '#7b8a86', 0.05); B('paint', 1.7, 0.08, 0.82, 0, 1.61, 0, '#66746f'); B('iron', 0.02, 1.3, 0.02, 0, 0.87, 0.362); [-1, 1].forEach(s => { B('steel', 0.04, 0.2, 0.05, s * 0.1, 0.95, 0.38); for (let i = 0; i < 6; i++) B('iron', 0.5, 0.025, 0.02, s * 0.42, 0.4 + i * 0.07, 0.362); });
            addAll(g, S); [0, Math.PI].forEach(r => { const o = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.44), M.tehlike); o.position.set(r ? -0.42 : 0.42, 1.22, r ? -0.366 : 0.366); o.rotation.y = r; g.add(o); });
        } },
        cuval: { build: (g, r) => {   // oy çuvalları
            mats(); const S = new Mesher(); [[-0.85, 0], [0, 0], [0.85, 0], [-0.42, 0.52], [0.42, 0.52]].forEach(([x, y], i) => { S.geo('cloth', roundGeo(0.86, 0.6, 0.8, 0.24), mx(x + (r() - 0.5) * 0.06, y + 0.3, (r() - 0.5) * 0.08, (r() - 0.5) * 0.3), i % 2 ? '#d9cfb4' : '#cfc3a4'); S.geo('cloth', CONE, mx(x, y + 0.66, 0, 0, 0.13, 0.18, 0.13), '#b3141b'); });
            const o = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.3), new THREE.MeshLambertMaterial({ transparent: true, map: canvasTex(256, 52, (c, W, H) => { c.fillStyle = '#7c1a14'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, tr('OY ÇUVALI'), W / 2, H / 2, W - 10, 44, 'Arial Black, Arial'); }) })); o.position.set(0, 0.3, 0.42); g.add(o); addAll(g, S);
        } }
    }
};
export { lampAt };
