// HIRHIZ 3D: 12. bölümün araçları ve yoldaki eşyalar. Hepsinin önü -Z'ye bakar, tekerleği y = 0'dadır; ölçüler metre.
// makamArabasi (HIRHIZ'ın siyah arabası, çakar ışıkları) · trafik (kopya çizilen sivil arabalar) · hafriyat (moloz döken kamyon) · dolmus ·
// gisePulu (tekerlekli gişe kulübesi ve gişeci) · kaya, fatura, para, etiket, rampa, bariyer. DEV GİŞE boss_gise.js'tedir. Markalar uydurmadır.
import * as THREE from '../vendor/three.module.min.js';
import { canvasTex, fitText } from './util.js?v=1.49';
import { tr } from './i18n.js?v=1.49';
import { roundGeo } from './look.js?v=1.49';
import { Mesher, std, mx, CYL, CYL6, SPH } from './taksim.js?v=1.49';
import { mats as vmats } from './vatan.js?v=1.49';

const PI = Math.PI, COARSE = matchMedia('(pointer: coarse)').matches;
let M = null;
export function amats() {
    if (M) return M; M = vmats();
    M.kaporta = std({ vertexColors: true, roughness: 0.2, metalness: 0.4, envMapIntensity: 1.15 });          // boyalı sac
    M.camlar = std({ color: '#141b21', roughness: 0.06, metalness: 0.5, envMapIntensity: 2.0 });
    M.parca = std({ vertexColors: true, roughness: 0.5, metalness: 0.3 });                                    // lastik, krom, plastik
    M.mat = std({ vertexColors: true, roughness: 0.85, metalness: 0 });
    M.far = new THREE.MeshBasicMaterial({ color: '#fff8e6' }); M.stop = new THREE.MeshBasicMaterial({ color: '#e0202a' }); M.sinyal = new THREE.MeshBasicMaterial({ color: '#ffb020' });
    M.trafik = std({ vertexColors: true, roughness: 0.4, metalness: 0.2, envMapIntensity: 0.9 });
    return M;
}

// ------------------------------------------------------------------ KESİTLERDEN ÖRÜLEN GÖVDE
// secs: önden arkaya [z, [[x, y], ...]]; noktalar sağ yarının alttan üste çevresi, sol yarı aynasıdır
function loft(S, k, secs, col = '#fff', m4 = null) {
    const n = secs[0][1].length, R = n * 2, P = [], I = [];
    secs.forEach(([z, q]) => { q.forEach(([x, y]) => P.push(x, y, z)); for (let i = n - 1; i >= 0; i--) P.push(-q[i][0], q[i][1], z); });
    for (let s = 0; s < secs.length - 1; s++) for (let i = 0; i < R; i++) { const a = s * R + i, b = s * R + (i + 1) % R; I.push(a, b, b + R, a, b + R, a + R); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); S.geo(k, g, m4 || mx(0, 0, 0), col);
    [[0, -1], [secs.length - 1, 1]].forEach(([s, d]) => {   // ön ve arka kapak
        const q = [], N = [], J = []; let cy = 0; for (let i = 0; i < R; i++) { const o = (s * R + i) * 3; q.push(P[o], P[o + 1], P[o + 2]); N.push(0, 0, d); cy += P[o + 1] / R; } q.push(0, cy, P[s * R * 3 + 2]); N.push(0, 0, d);
        for (let i = 0; i < R; i++) { const a = i, b = (i + 1) % R; if (d > 0) J.push(R, a, b); else J.push(R, b, a); }
        const c = new THREE.BufferGeometry(); c.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); c.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); c.setIndex(J); S.geo(k, c, m4 || mx(0, 0, 0), col);
    });
}
const low = (w, y0, ys, y1, cr = 0.03) => [[0, y0], [w * 0.8, y0], [w * 0.95, y0 + 0.05], [w, y0 + 0.2], [w, ys - 0.07], [w * 0.985, ys], [w * 0.93, y1 - 0.016], [w * 0.85, y1], [w * 0.45, y1 + cr * 0.7], [0, y1 + cr]];
const top = (w, wt, y0, y1, cr = 0.03) => [[0, y0], [w, y0], [w * 0.985, y0 + (y1 - y0) * 0.2], [w + (wt - w) * 0.8, y0 + (y1 - y0) * 0.84], [wt, y1 - 0.02], [wt * 0.9, y1], [wt * 0.45, y1 + cr * 0.7], [0, y1 + cr]];
const bar = (S, k, a, b, r, col) => { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A); S.geo(k, CYL6, new THREE.Matrix4().compose(A.clone().addScaledVector(D, 0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.clone().normalize()), new THREE.Vector3(r, D.length(), r)), col); };
const TIRE = '#141516', RIM = '#aeb4ba', DARK = '#1b1d20', CHROME = '#c9ced3';
function wheel(S, k, x, z, r, w, rim = RIM, m4 = null) {   // jantı görünen tekerlek; x'in işareti dış yüzü verir
    const s = Math.sign(x) || 1, P = q => m4 ? m4.clone().multiply(q) : q;
    S.geo(k, new THREE.TorusGeometry(r * 0.74, r * 0.27, 9, COARSE ? 16 : 24), P(mx(x, r, z, PI / 2, 1, 1, w / (r * 0.54))), TIRE); S.geo(k, new THREE.CylinderGeometry(r * 0.6, r * 0.6, w * 0.7, 18), P(mx(x, r, z, 0, 1, 1, 1, 0, PI / 2)), DARK);
    for (let i = 0; i < 6; i++) S.geo(k, roundGeo(0.02, r * 0.52, r * 0.17, 0.008), P(mx(x + s * w * 0.37, r, z, 0, 1, 1, 1, i * PI / 3).multiply(mx(0, r * 0.31, 0))), rim); S.geo(k, CYL, P(mx(x + s * w * 0.36, r, z, 0, r * 0.15, 0.03, r * 0.15, 0, PI / 2)), rim);
}
const arch = (S, k, x, z, r, y) => S.geo(k, new THREE.CircleGeometry(r, 20, -0.12, PI + 0.24), mx(x + Math.sign(x) * 0.012, y, z, Math.sign(x) * PI / 2), '#0c0d0e');   // tekerlek yuvası: yalnız üst yarı
const meshes = (S, g, cast = () => true) => { S.meshes().forEach(o => { o.castShadow = cast(o.userData.k); g.add(o); }); return g; };
const cache = {}, once = (k, f) => cache[k] || (cache[k] = f());
const share = parts => { const g = new THREE.Group(); parts.children.forEach(o => { const c = new THREE.Mesh(o.geometry, o.material); c.castShadow = o.castShadow; c.receiveShadow = true; c.position.copy(o.position); c.rotation.copy(o.rotation); g.add(c); }); return g; };   // geometri ortak, sahne nesnesi yeni
// Yazılı düz levha
export function plate(w, h, bg, lines, { px = 110, border = null, basic = false, font } = {}) {
    const t = canvasTex(Math.round(px * w), Math.round(px * h), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); if (border) { g.strokeStyle = border; g.lineWidth = Math.max(4, H * 0.05); g.strokeRect(g.lineWidth, g.lineWidth, W - g.lineWidth * 2, H - g.lineWidth * 2); } g.textAlign = 'center'; g.textBaseline = 'middle'; const n = lines.length; lines.forEach(([txt, col, k = 1], i) => { g.fillStyle = col; fitText(g, tr(txt), W / 2, H * ((i + 0.5) / n * 0.86 + 0.07) + H * 0.02, W * 0.9, H / n * 0.62 * k, font); }); });
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic ? new THREE.MeshBasicMaterial({ map: t }) : new THREE.MeshLambertMaterial({ map: t }));
}
// Yumuşak ışık lekesi (çakar, far, stop parlaması)
let glowT = null;
export const glowTex = () => glowT || (glowT = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }));
export function glow(color, s, o = 0.9) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending })); m.scale.set(s, s, 1); return m; }

// ------------------------------------------------------------------ MAKAM ARABASI
export const SEAT = [0, 0.80, 0.18];   // HIRHIZ'ın ayakları (açılır tavandan beline kadar çıkar)
export function makamArabasi() {
    amats(); const g = new THREE.Group(), S = new Mesher(), C = '#0b0d10', body = new THREE.Group(); g.add(body);
    const L = [[-2.66, 0.66, 0.36, 0.54, 0.60], [-2.60, 0.82, 0.30, 0.62, 0.70], [-2.40, 0.915, 0.25, 0.69, 0.79], [-1.70, 0.955, 0.22, 0.76, 0.88], [-1.05, 0.965, 0.22, 0.81, 0.94], [0, 0.97, 0.22, 0.83, 0.96], [1.2, 0.97, 0.22, 0.84, 0.97], [1.95, 0.955, 0.23, 0.84, 0.98], [2.42, 0.92, 0.27, 0.82, 0.965], [2.62, 0.85, 0.32, 0.76, 0.91], [2.68, 0.74, 0.38, 0.68, 0.84]];
    loft(S, 'kaporta', L.map(([z, w, a, b, c]) => [z, low(w, a, b, c)]), C);
    loft(S, 'camlar', [[-1.12, top(0.80, 0.78, 0.9, 0.955, 0.01)], [-0.32, top(0.82, 0.63, 0.92, 1.42)], [0.2, top(0.83, 0.65, 0.92, 1.47)], [0.95, top(0.83, 0.645, 0.92, 1.45)], [1.3, top(0.82, 0.62, 0.92, 1.36)], [2.0, top(0.79, 0.76, 0.93, 0.985, 0.01)]]);
    loft(S, 'kaporta', [[-0.38, [[0, 1.37], [0.6, 1.37], [0.645, 1.40], [0.6, 1.43], [0, 1.455]]], [0.2, [[0, 1.42], [0.62, 1.42], [0.67, 1.455], [0.62, 1.492], [0, 1.52]]], [1.0, [[0, 1.40], [0.61, 1.40], [0.66, 1.435], [0.61, 1.47], [0, 1.50]]], [1.32, [[0, 1.32], [0.58, 1.32], [0.63, 1.35], [0.58, 1.38], [0, 1.41]]]], C);
    [-1, 1].forEach(s => { bar(S, 'kaporta', [s * 0.80, 0.95, -1.04], [s * 0.635, 1.42, -0.32], 0.032, C); bar(S, 'kaporta', [s * 0.835, 0.95, 0.42], [s * 0.655, 1.45, 0.42], 0.034, C); bar(S, 'kaporta', [s * 0.80, 0.97, 1.92], [s * 0.625, 1.38, 1.27], 0.05, C);
        S.geo('parca', roundGeo(0.02, 0.026, 3.0, 0.008), mx(s * 0.916, 0.93, 0.45), CHROME); S.geo('parca', roundGeo(0.02, 0.05, 2.5, 0.01), mx(s * 0.975, 0.36, 0), CHROME); S.geo('parca', roundGeo(0.02, 0.025, 0.2, 0.008), mx(s * 0.975, 0.80, -0.05), CHROME); S.geo('parca', roundGeo(0.02, 0.025, 0.2, 0.008), mx(s * 0.975, 0.80, 1.0), CHROME);
        S.geo('kaporta', roundGeo(0.2, 0.13, 0.12, 0.05), mx(s * 1.02, 1.02, -0.78), C); [-1.62, 1.6].forEach(z => arch(S, 'parca', s * 0.962, z, 0.435, 0.37));
        S.geo('far', roundGeo(0.36, 0.1, 0.1, 0.04), mx(s * 0.62, 0.655, -2.56, -s * 0.22)); S.geo('stop', roundGeo(0.46, 0.085, 0.08, 0.03), mx(s * 0.6, 0.80, 2.63, s * 0.16)); S.geo('stop', roundGeo(0.06, 0.06, 0.05, 0.02), mx(s * 0.8, 0.46, 2.60));
        S.geo('parca', CYL, mx(s * 0.56, 0.34, 2.64, 0, 0.055, 0.16, 0.055, PI / 2), CHROME); S.geo('parca', CYL, mx(s * 0.56, 0.34, 2.70, 0, 0.042, 0.06, 0.042, PI / 2), '#050505');
        S.geo('parca', CYL6, mx(s * 0.84, 1.16, -2.0, 0, 0.012, 0.62, 0.012), CHROME); });
    S.geo('stop', roundGeo(0.8, 0.03, 0.05, 0.012), mx(0, 0.80, 2.69)); S.geo('parca', roundGeo(1.5, 0.1, 0.1, 0.04), mx(0, 0.40, 2.64), '#111317'); S.geo('parca', roundGeo(0.9, 0.2, 0.08, 0.03), mx(0, 0.52, -2.66), '#15171a'); for (let i = 0; i < 9; i++) S.geo('parca', roundGeo(0.02, 0.18, 0.05, 0.008), mx(-0.38 + i * 0.095, 0.52, -2.70), CHROME); S.geo('parca', roundGeo(0.98, 0.03, 0.06, 0.01), mx(0, 0.635, -2.68), CHROME);
    S.geo('parca', roundGeo(1.22, 0.035, 0.5, 0.015), mx(0, 0.985, 2.32, 0, 1, 1, 1, 0.05), '#14161a');                                  // bagaj kapağının kenarı
    S.geo('parca', roundGeo(0.98, 0.03, 0.92, 0.012), mx(0, 1.512, SEAT[2] + 0.02), '#2a2d31'); S.geo('parca', roundGeo(0.84, 0.034, 0.78, 0.012), mx(0, 1.514, SEAT[2] + 0.02), '#050607');   // açılır tavan
    S.geo('parca', roundGeo(0.98, 0.05, 0.3, 0.02), mx(0, 1.50, -0.32, 0, 1, 1, 1, 0.1), '#15171a');                                          // çakar tabanı
    meshes(S, body, k => k === 'kaporta' || k === 'camlar');
    const pl = plate(0.62, 0.15, '#f4f4f0', [['HRZ · 001', '#111827']], { px: 300 }); pl.position.set(0, 0.60, 2.705); body.add(pl); const pf = plate(0.62, 0.15, '#f4f4f0', [['HRZ · 001', '#111827']], { px: 300 }); pf.position.set(0, 0.37, -2.70); pf.rotation.y = PI; body.add(pf);
    // çakar: önde kırmızı-mavi, ızgarada ve arka camda küçükler
    const cR = new THREE.MeshBasicMaterial({ color: '#7f1d1d' }), cB = new THREE.MeshBasicMaterial({ color: '#1e3a8a' }), lamps = [], halos = [];
    [[-0.27, 1.555, -0.33, 0.44, 0.1, 0.2, 0], [0.27, 1.555, -0.33, 0.44, 0.1, 0.2, 1], [-0.3, 0.52, -2.72, 0.16, 0.06, 0.03, 0], [0.3, 0.52, -2.72, 0.16, 0.06, 0.03, 1], [-0.5, 1.0, 2.5, 0.2, 0.05, 0.08, 1], [0.5, 1.0, 2.5, 0.2, 0.05, 0.08, 0]].forEach(([x, y, z, w, h, d, b]) => { const o = new THREE.Mesh(roundGeo(w, h, d, 0.02), b ? cB : cR); o.position.set(x, y, z); body.add(o); lamps.push(o); const q = glow(b ? '#3b82ff' : '#ff2a2a', w > 0.3 ? 2.4 : 1.3, 0); q.position.set(x, y + 0.03, z + (z > 0 ? 0.1 : -0.05)); body.add(q); halos.push([q, b]); });
    // çamurluk bayrakları: düz kırmızı flama
    const flags = [-1, 1].map(s => { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.24, 6, 1).translate(0.21, 0, 0), new THREE.MeshLambertMaterial({ map: canvasTex(128, 72, (c, W, H) => { c.fillStyle = '#c81e1e'; c.fillRect(0, 0, W, H); c.fillStyle = '#fde047'; c.font = '900 52px Arial Black, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('H', W / 2, H / 2 + 4); }), side: THREE.DoubleSide })); f.position.set(s * 0.84, 1.33, -2.0); f.rotation.y = -PI / 2; body.add(f); return f; });
    const wheels = [[-0.875, -1.62], [0.875, -1.62], [-0.875, 1.6], [0.875, 1.6]].map(([x, z]) => { const W = new Mesher(), o = new THREE.Group(), i = new THREE.Group(); wheel(W, 'parca', Math.sign(x) * 0.0001, 0, 0.36, 0.23); meshes(W, i); i.children.forEach(c => c.position.y = -0.36); o.position.set(x, 0.36, z); o.add(i); g.add(o); return { o, i, front: z < 0 }; });
    // fren izi, stop parlaması
    const stop = [-0.6, 0.6].map(x => { const q = glow('#ff2020', 0.9, 0); q.position.set(x, 0.8, 2.74); body.add(q); return q; });
    const flash = (on, t) => { const a = on && Math.floor(t * 14) % 4 < 2, b = on && !a; cR.color.set(a ? '#ff4a3a' : on ? '#7f1d1d' : '#6b1a1a'); cB.color.set(b ? '#5a9bff' : on ? '#1e3a8a' : '#1b3170'); halos.forEach(([q, k]) => { q.material.opacity = (k ? b : a) ? 0.95 : 0; }); };
    flash(false, 0); return { g, body, wheels, flags, stop, flash };
}

// ------------------------------------------------------------------ SİVİL TRAFİK (kopya çizim: tür başına iki çizim)
// Boya kopyanın rengiyle çarpılır; cam, lastik, farlar kendi rengindedir
const GLASS = '#1c262e';
function sedan(B, D, { L = 4.4, w = 0.87, roof = 1.42, front = -0.62, back = 1.45, rear = 0.75, belt = 0.9, r = 0.32 } = {}) {
    const h = L / 2; loft(B, 'trafik', [[-h, 0.62 * w / 0.87, 0.36, 0.52, 0.58], [-h + 0.06, 0.77 * w / 0.87, 0.3, 0.6, 0.67], [-h + 0.3, w * 0.96, 0.24, 0.66, 0.75], [front - 0.25, w, 0.22, belt - 0.12, belt - 0.01], [0.3, w, 0.22, belt - 0.1, belt + 0.01], [h - 0.6, w * 0.99, 0.23, belt - 0.1, belt + (back > h - 0.3 ? 0.04 : 0.02)], [h - 0.14, w * 0.94, 0.28, belt - 0.14, belt - 0.03], [h, 0.78 * w / 0.87, 0.36, belt - 0.24, belt - 0.12]].map(([z, a, b, c, d]) => [z, low(a, b, c, d)]));
    const T = w * 0.93, t = w * 0.74, m = (front + rear) / 2; loft(D, 'trafik', [[front - 0.42, top(T * 0.97, T * 0.94, belt - 0.04, belt + 0.015, 0.01)], [front + 0.32, top(T, t, belt - 0.02, roof - 0.05)], [m, top(T, t + 0.02, belt - 0.02, roof - 0.015)], [rear, top(T, t, belt - 0.02, roof - 0.05)], [back, top(T * 0.96, T * 0.93, belt - 0.02, belt + 0.03, 0.01)]], GLASS);
    loft(B, 'trafik', [[front + 0.24, [[0, roof - 0.09], [t * 0.96, roof - 0.09], [t + 0.03, roof - 0.05], [t * 0.95, roof - 0.02], [0, roof]]], [m, [[0, roof - 0.04], [t * 0.98, roof - 0.04], [t + 0.05, roof], [t * 0.96, roof + 0.03], [0, roof + 0.055]]], [rear + 0.06, [[0, roof - 0.09], [t * 0.96, roof - 0.09], [t + 0.03, roof - 0.05], [t * 0.95, roof - 0.02], [0, roof]]]]);
    [-1, 1].forEach(s => { bar(B, 'trafik', [s * T * 0.97, belt, front - 0.36], [s * t, roof - 0.05, front + 0.32], 0.03); bar(B, 'trafik', [s * (T + 0.01), belt, m + 0.05], [s * (t + 0.02), roof - 0.02, m + 0.05], 0.034); bar(B, 'trafik', [s * T * 0.96, belt, back - 0.06], [s * t, roof - 0.06, rear], 0.045); B.geo('trafik', roundGeo(0.17, 0.12, 0.1, 0.04), mx(s * (w + 0.06), belt + 0.08, front - 0.12));
        [-h + 0.86, h - 0.86].forEach(z => { arch(D, 'trafik', s * (w - 0.005), z, r * 1.2, r); wheel(D, 'trafik', s * (w - 0.09), z, r, 0.2); });
        D.geo('trafik', roundGeo(0.36, 0.13, 0.1, 0.04), mx(s * w * 0.66, 0.62, -h + 0.06, -s * 0.2), '#ffffff'); D.geo('trafik', roundGeo(0.34, 0.14, 0.08, 0.03), mx(s * w * 0.68, belt - 0.16, h - 0.04, s * 0.16), '#e01c22'); });
    D.geo('trafik', roundGeo(w * 1.5, 0.1, 0.1, 0.03), mx(0, 0.38, h - 0.03), '#26282b'); D.geo('trafik', roundGeo(w * 1.5, 0.12, 0.1, 0.03), mx(0, 0.4, -h + 0.03), '#26282b'); D.geo('trafik', roundGeo(0.52, 0.12, 0.02, 0.005), mx(0, belt - 0.24, h + 0.01), '#f1f1ec');
}
function vanBody(B, D, L, w, h, r, glassZ, cargo) {   // kutu gövdeli: minibüs, panelvan, otobüs; önü eğimli
    const e = L / 2, y0 = r * 0.8; loft(B, 'trafik', [[-e, [w * 0.8, 0.62]], [-e + 0.1, [w * 0.93, 0.72]], [-e + (glassZ || 0.9), [w, 0.95]], [-e + (glassZ || 0.9) + 0.5, [w, 1]], [e - 0.25, [w, 1]], [e - 0.05, [w * 0.97, 0.98]], [e, [w * 0.9, 0.95]]].map(([z, [a, k]]) => { const H = y0 + (h - y0) * k; return [z, [[0, y0], [a * 0.9, y0], [a, y0 + 0.14], [a, H * 0.55], [a * 0.985, H - 0.3], [a * 0.93, H - 0.08], [a * 0.8, H], [0, H + 0.05]]]; }));
    const gy = h * 0.66, gh = h * 0.27; D.geo('trafik', roundGeo(w * 1.7, gh, 0.06, 0.03), mx(0, gy + 0.02, e + 0.0), GLASS); D.geo('trafik', roundGeo(w * 1.76, gh * 1.15, 0.1, 0.04), mx(0, gy - 0.02, -e + (glassZ || 0.9) * 0.55, 0, 1, 1, 1, -0.72), GLASS);
    const n = cargo ? 1 : Math.max(2, Math.round((L - 1.2) / 1.25)), len = cargo ? 1.1 : (L - 1.5) / n; [-1, 1].forEach(s => { for (let i = 0; i < n; i++) D.geo('trafik', roundGeo(0.05, gh, len * 0.9, 0.02), mx(s * (w * 0.992), gy, -e + 1.25 + len * (i + 0.5) - (cargo ? 0.1 : 0)), GLASS);
        [-e + r * 2.4, e - r * 2.8].forEach(z => { arch(D, 'trafik', s * (w + 0.004), z, r * 1.18, r); wheel(D, 'trafik', s * (w - 0.1), z, r, 0.24); }); D.geo('trafik', roundGeo(0.3, 0.17, 0.08, 0.04), mx(s * w * 0.72, y0 + 0.42, -e + 0.03), '#ffffff'); D.geo('trafik', roundGeo(0.17, 0.42, 0.06, 0.03), mx(s * w * 0.84, y0 + 0.62, e + 0.0), '#e01c22'); D.geo('trafik', roundGeo(0.14, 0.24, 0.1, 0.04), mx(s * (w + 0.14), gy, -e + 0.75), '#26282b'); });
    D.geo('trafik', roundGeo(w * 1.86, 0.16, 0.14, 0.05), mx(0, y0 + 0.08, e + 0.02), '#2b2d30'); D.geo('trafik', roundGeo(w * 1.8, 0.2, 0.14, 0.05), mx(0, y0 + 0.1, -e + 0.02), '#2b2d30'); D.geo('trafik', roundGeo(0.52, 0.12, 0.02, 0.005), mx(0, y0 + 0.3, e + 0.04), '#f1f1ec');
}
// Tür: [yarı en, yarı boy, yükseklik, kuran]
export const KINDS = [
    [0.90, 2.20, 1.5, (B, D) => sedan(B, D)],
    [0.86, 1.95, 1.5, (B, D) => sedan(B, D, { L: 3.85, w: 0.84, roof: 1.47, front: -0.55, rear: 1.05, back: 1.78, belt: 0.92 })],
    [0.95, 2.30, 1.75, (B, D) => sedan(B, D, { L: 4.55, w: 0.93, roof: 1.70, front: -0.6, rear: 1.45, back: 2.12, belt: 1.05, r: 0.37 })],
    [1.00, 2.45, 2.1, (B, D) => vanBody(B, D, 4.9, 0.97, 2.05, 0.34, 1.1, false)],
    [1.08, 2.75, 2.4, (B, D) => {   // kasalı kamyonet: tahta kasada karpuz
        vanBody(B, D, 2.1, 0.95, 1.95, 0.36, 0.8, true); const q = new Mesher(); [[B, 'trafik'], [D, 'trafik']].forEach(([s]) => { const b = s.b.get('trafik'); for (let i = 2; i < b.p.length; i += 3) b.p[i] -= 1.65; });
        D.box('trafik', -1.0, 1.0, 0.62, 0.78, -0.6, 2.72, '#5b4632', 1); [-1, 1].forEach(s => { for (let k = 0; k < 3; k++) D.box('trafik', s * 1.0 - 0.03, s * 1.0 + 0.03, 0.82 + k * 0.24, 1.0 + k * 0.24, -0.6, 2.72, k % 2 ? '#8a6a45' : '#9c7a50', 1); wheel(D, 'trafik', s * 0.86, 1.9, 0.36, 0.26); D.geo('trafik', roundGeo(0.2, 0.12, 0.05, 0.02), mx(s * 0.8, 0.7, 2.74), '#e01c22'); });
        for (let k = 0; k < 3; k++) D.box('trafik', -1.0, 1.0, 0.82 + k * 0.24, 1.0 + k * 0.24, 2.66, 2.72, k % 2 ? '#8a6a45' : '#9c7a50', 1); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.2 + (i % 5) * 0.16; D.geo('trafik', new THREE.SphereGeometry(0.25, 9, 7), mx(Math.sin(a) * r * 0.9, 1.35 + (i % 3) * 0.16 + (i > 18 ? 0.22 : 0), 1.05 + Math.cos(a) * r * 1.7, a), i % 3 ? '#2f6b2f' : '#4f8f3c'); }
    }],
    [1.25, 4.70, 2.95, (B, D) => vanBody(B, D, 9.4, 1.22, 2.95, 0.46, 0.5, false)]
];
const PAINT = ['#e8e9ea', '#c4c9ce', '#6f757c', '#2a2e33', '#b3202a', '#1f4f94', '#7fa6c4', '#d8c9a4', '#3f6b52', '#d97a2a', '#f1f1ee', '#8e98a3'];
export class Trafik {
    constructor(scene, per = [9, 9, 7, 6, 5, 3]) {
        amats(); this.sets = KINDS.map(([hw, hl, h, f], i) => {
            const [bg, dg] = once('trafik' + i, () => { const B = new Mesher(), D = new Mesher(); f(B, D); return [B.meshes()[0].geometry, D.meshes()[0].geometry]; });
            const a = new THREE.InstancedMesh(bg, M.trafik, per[i]), b = new THREE.InstancedMesh(dg, M.trafik, per[i]); [a, b].forEach(o => { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.count = per[i]; scene.add(o); });
            const col = new THREE.Color(); for (let k = 0; k < per[i]; k++) { a.setColorAt(k, col.set(i === 5 ? ['#d9dde0', '#2f7fb8', '#e2b23a'][k % 3] : PAINT[(k * 5 + i * 3) % PAINT.length])); a.setMatrixAt(k, HIDE); b.setMatrixAt(k, HIDE); }
            return { a, b, hw, hl, h, n: per[i] };
        });
        this.slots = this.sets.flatMap((s, k) => Array.from({ length: s.n }, (_, i) => ({ k, i, hw: s.hw, hl: s.hl, h: s.h })));
    }
    put(c, m4) { const s = this.sets[c.k]; s.a.setMatrixAt(c.i, m4); s.b.setMatrixAt(c.i, m4); }
    hide(c) { this.put(c, HIDE); }
    show(on) { this.sets.forEach(s => { s.a.visible = s.b.visible = on; }); }
    flush() { this.sets.forEach(s => { s.a.instanceMatrix.needsUpdate = s.b.instanceMatrix.needsUpdate = true; }); }
}
const HIDE = new THREE.Matrix4().makeScale(0, 0, 0).setPosition(0, -500, 0);

// ------------------------------------------------------------------ DÜŞMANLAR
function kisi(S, x, y, z, { shirt = '#7fb0dc', vest = null, hair = '#2a211c', skin = '#dca983', cap = null, mus = true } = {}) {   // belden yukarı insan; yüzü +Z'ye (oyuncuya) bakar
    const P = (k, g, m, c) => S.geo(k, g, mx(x, y, z).multiply(m), c); P('mat', roundGeo(0.52, 0.62, 0.3, 0.12), mx(0, 0.3, 0), shirt); if (vest) { P('mat', roundGeo(0.56, 0.46, 0.33, 0.1), mx(0, 0.26, 0), vest); P('mat', roundGeo(0.12, 0.44, 0.02, 0.008), mx(0, 0.28, 0.17), shirt); }
    P('mat', CYL, mx(0, 0.65, 0, 0, 0.075, 0.12, 0.075), skin); P('mat', SPH, mx(0, 0.84, 0.01, 0, 0.165, 0.2, 0.175), skin); P('mat', SPH, mx(0, 0.92, -0.035, 0, 0.178, 0.15, 0.17), hair); P('mat', SPH, mx(0, 0.82, 0.18, 0, 0.032, 0.042, 0.04), skin); [-1, 1].forEach(s => { P('mat', SPH, mx(s * 0.06, 0.865, 0.16, 0, 0.022), '#ffffff'); P('mat', SPH, mx(s * 0.06, 0.865, 0.178, 0, 0.012), '#111111'); P('mat', roundGeo(0.07, 0.016, 0.02, 0.006), mx(s * 0.06, 0.905, 0.165, 0, 1, 1, 1, 0, s * 0.18), hair); });
    if (mus) P('mat', roundGeo(0.15, 0.035, 0.04, 0.014), mx(0, 0.775, 0.165), hair); if (cap) { P('mat', new THREE.SphereGeometry(0.19, 16, 8, 0, PI * 2, 0, PI / 2), mx(0, 0.93, 0, 0, 1, 0.62, 1), cap); P('mat', roundGeo(0.26, 0.02, 0.16, 0.008), mx(0, 0.935, 0.2, 0, 1, 1, 1, 0.12), cap); }
}
function kol(shirt = '#7fb0dc', skin = '#dca983') { const g = new THREE.Group(), S = new Mesher(); S.geo('mat', roundGeo(0.13, 0.42, 0.14, 0.055), mx(0, -0.18, 0), shirt); S.geo('mat', SPH, mx(0, -0.43, 0, 0, 0.07), skin); return meshes(S, g); }

// Hafriyat kamyonu: turuncu kabin, damperi arkadan kalkar
export function hafriyat() {
    amats(); const g = new THREE.Group(), bed = new THREE.Group(), base = once('hafriyat', () => {
        const S = new Mesher(), B = new Mesher(), O = '#e07a1c', G2 = '#8d5a1c';
        loft(S, 'kaporta', [[-4.0, [[0, 0.62], [1.05, 0.62], [1.12, 0.8], [1.12, 1.5], [1.1, 2.4], [0.98, 2.62], [0, 2.68]]], [-3.88, [[0, 0.55], [1.16, 0.55], [1.22, 0.75], [1.22, 1.6], [1.2, 2.55], [1.06, 2.8], [0, 2.86]]], [-2.4, [[0, 0.55], [1.16, 0.55], [1.22, 0.75], [1.22, 1.6], [1.2, 2.6], [1.06, 2.86], [0, 2.92]]], [-2.28, [[0, 0.62], [1.05, 0.62], [1.12, 0.8], [1.12, 1.5], [1.1, 2.45], [0.98, 2.7], [0, 2.76]]]], O);
        S.geo('camlar', roundGeo(2.1, 0.86, 0.06, 0.03), mx(0, 2.05, -3.985)); [-1, 1].forEach(s => { S.geo('camlar', roundGeo(0.05, 0.7, 0.95, 0.02), mx(s * 1.205, 2.05, -3.2)); S.geo('parca', roundGeo(0.16, 0.5, 0.12, 0.04), mx(s * 1.42, 2.1, -3.85), DARK); S.geo('far', roundGeo(0.4, 0.2, 0.06, 0.03), mx(s * 0.86, 0.92, -4.03)); S.geo('parca', CYL, mx(s * 1.0, 2.3, -2.12, 0, 0.09, 2.2, 0.09), CHROME); S.geo('stop', roundGeo(0.34, 0.16, 0.06, 0.02), mx(s * 0.98, 0.98, 3.83)); S.geo('sinyal', roundGeo(0.16, 0.16, 0.06, 0.02), mx(s * 0.70, 0.98, 3.83));
            [-3.1, 1.35, 2.75].forEach((z, i) => { wheel(S, 'parca', s * 1.02, z, 0.54, 0.34, '#8f959b'); if (i) wheel(S, 'parca', s * 0.70, z, 0.54, 0.3, '#8f959b'); }); S.geo('mat', roundGeo(0.7, 0.62, 0.03, 0.012), mx(s * 0.86, 0.56, 3.5), '#17191b'); });
        S.geo('parca', roundGeo(1.0, 0.3, 7.4, 0.06), mx(0, 0.92, 0), '#33373b'); S.geo('parca', roundGeo(2.3, 0.2, 0.14, 0.05), mx(0, 0.98, 3.76), '#2a2d30'); S.geo('parca', roundGeo(2.3, 0.4, 0.2, 0.06), mx(0, 0.62, -4.0), '#2a2d30'); S.geo('parca', CYL, mx(0, 1.05, -0.2, 0, 0.14, 1.4, 0.14, 1.0), CHROME);
        // damper: menteşe (0, 0, 0) = arka alt kenar
        const q = (x0, x1, y0, y1, z0, z1, c) => B.box('mat', x0, x1, y0, y1, z0, z1, c, 1); q(-1.25, 1.25, 0, 0.12, -5.7, 0, '#6d7378'); [-1, 1].forEach(s => { q(s > 0 ? 1.17 : -1.25, s > 0 ? 1.25 : -1.17, 0.1, 1.45, -5.7, 0, '#d2901e'); for (let i = 0; i < 7; i++) B.geo('mat', roundGeo(0.09, 1.3, 0.12, 0.03), mx(s * 1.28, 0.75, -5.4 + i * 0.86), G2); B.geo('mat', roundGeo(0.13, 0.11, 5.74, 0.04), mx(s * 1.22, 1.47, -2.85), G2); }); q(-1.25, 1.25, 0.1, 1.75, -5.75, -5.62, '#d2901e');
        for (let i = 0; i < 34; i++) { const a = i * 2.399, r = Math.sqrt(i / 34); B.geo('mat', kayaGeo(i % 3), mx(Math.sin(a) * r * 0.86, 1.2 + (1 - r) * 0.62, -2.9 + Math.cos(a) * r * 2.35, a, 0.34 + (i % 4) * 0.05), ['#8b8378', '#a0978a', '#776f65', '#96826a'][i % 4]); }
        const t = new Mesher(); t.box('mat', -1.2, 1.2, 0, 1.4, -0.05, 0.05, '#d2901e', 1); t.geo('mat', roundGeo(2.5, 0.12, 0.14, 0.04), mx(0, 1.4, 0), G2);
        const a = meshes(S, new THREE.Group(), k => k === 'kaporta' || k === 'parca'), b = meshes(B, new THREE.Group()), c = meshes(t, new THREE.Group()); return [a, b, c];
    });
    g.add(share(base[0])); bed.add(share(base[1])); const gate = share(base[2]); gate.position.set(0, 1.42, 0.02); gate.children.forEach(o => o.position.y = -1.4); bed.add(gate); bed.position.set(0, 1.12, 3.7); g.add(bed);
    const s = plate(2.2, 1.0, '#d2901e', [['HAVUZ HAFRİYAT', '#1f2937', 1.05], ['NASIL SÜRÜYORUM? SORMA!', '#7f1d1d', 0.8]], { px: 130, border: '#8d5a1c' }); s.position.set(0, -0.68, 0.075); gate.add(s);
    const blink = [-0.7, 0.7].map(x => { const q = glow('#ffae20', 0.9, 0); q.position.set(x, 0.98, 3.95); g.add(q); return q; });
    return { g, bed, gate, blink, hw: 1.3, hl: 4.0, h: 3.0 };
}
// Dolmuş: mavi minibüs; frenlemeden önce sinyalleri yanar
export function dolmus() {
    amats(); const g = new THREE.Group(), base = once('dolmus', () => {
        const S = new Mesher(), C = '#1f7fc4', sec = (z, w, h, y0 = 0.36) => [z, [[0, y0], [w * 0.9, y0], [w, y0 + 0.16], [w * 1.01, 1.1], [w * 0.985, h - 0.34], [w * 0.92, h - 0.1], [w * 0.78, h], [0, h + 0.06]]];
        loft(S, 'kaporta', [sec(-2.85, 0.78, 1.15, 0.42), sec(-2.74, 0.92, 1.28, 0.38), sec(-2.2, 1.0, 1.45), sec(-1.55, 1.02, 2.28), sec(-1.0, 1.02, 2.42), sec(2.55, 1.02, 2.42), sec(2.78, 0.99, 2.36), sec(2.85, 0.9, 2.26, 0.42)], C);
        S.geo('camlar', roundGeo(1.74, 0.95, 0.06, 0.03), mx(0, 1.84, -1.98, 0, 1, 1, 1, -0.68)); S.geo('camlar', roundGeo(1.62, 0.66, 0.06, 0.03), mx(0, 1.78, 2.85)); [-1, 1].forEach(s => { for (let i = 0; i < 4; i++) S.geo('camlar', roundGeo(0.05, 0.62, 0.82, 0.02), mx(s * 1.0, 1.78, -0.95 + i * 0.94)); S.geo('kaporta', roundGeo(0.03, 0.2, 5.0, 0.012), mx(s * 1.03, 1.12, 0.2), '#f3f4f2');
            [-1.95, 1.75].forEach(z => { arch(S, 'parca', s * 1.026, z, 0.44, 0.37); wheel(S, 'parca', s * 0.93, z, 0.37, 0.25); }); S.geo('far', roundGeo(0.34, 0.2, 0.08, 0.04), mx(s * 0.66, 0.86, -2.82)); S.geo('stop', roundGeo(0.17, 0.4, 0.06, 0.03), mx(s * 0.86, 1.12, 2.86)); S.geo('parca', roundGeo(0.14, 0.3, 0.12, 0.04), mx(s * 1.18, 1.72, -1.75), DARK); });
        S.geo('kaporta', roundGeo(1.9, 0.2, 0.03, 0.012), mx(0, 1.12, 2.87), '#f3f4f2'); S.geo('parca', roundGeo(1.96, 0.18, 0.14, 0.05), mx(0, 0.5, 2.86), '#2b2d30'); S.geo('parca', roundGeo(1.9, 0.24, 0.14, 0.05), mx(0, 0.52, -2.84), '#2b2d30'); S.geo('parca', roundGeo(1.0, 0.05, 2.6, 0.02), mx(0, 2.5, 0.6), '#9aa0a6'); for (const [x, z, c, k] of [[-0.3, 0.2, '#8a4a2a', 0.5], [0.25, 0.9, '#3f5f3a', 0.6], [-0.1, 1.5, '#a03a3a', 0.45]]) S.geo('mat', roundGeo(0.6, 0.34, k, 0.1), mx(x, 2.68, z, x), c);
        return meshes(S, new THREE.Group(), k => k === 'kaporta');
    });
    g.add(share(base)); const s = plate(1.5, 0.3, '#f3f4f2', [['KÖPRÜDEN GEÇMEZ', '#b91c1c']], { px: 260 }); s.position.set(0, 0.86, 2.88); g.add(s); const d = plate(1.1, 0.3, '#fde047', [['DOLMUŞ', '#111827']], { px: 260 }); d.position.set(0, 2.66, 2.4); g.add(d);
    const blink = [-0.86, 0.86].map(x => { const q = glow('#ff3a20', 1.6, 0); q.position.set(x, 1.12, 3.0); g.add(q); return q; });
    return { g, blink, hw: 1.05, hl: 2.9, h: 2.5 };
}
// Tekerlekli gişe kulübesi: penceresinden gişeci fatura fırlatır
export function gisePulu() {
    amats(); const g = new THREE.Group(), base = once('gise', () => {
        const S = new Mesher(), W = '#f2f4f3', B = '#1f5fa8'; S.geo('kaporta', roundGeo(2.3, 0.3, 2.5, 0.1), mx(0, 0.62, 0), '#33373b'); [-1, 1].forEach(s => [-0.85, 0.85].forEach(z => wheel(S, 'parca', s * 1.0, z, 0.36, 0.24))); S.geo('kaporta', roundGeo(2.1, 1.0, 2.1, 0.09), mx(0, 1.27, 0), W); for (let i = 0; i < 6; i++) S.geo('kaporta', roundGeo(0.2, 0.98, 2.13, 0.03), mx(-0.9 + i * 0.36, 1.27, 0), i % 2 ? '#d42a2a' : W);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => S.geo('kaporta', roundGeo(0.13, 1.2, 0.13, 0.04), mx(a * 0.96, 2.3, b * 0.96), W)); S.geo('camlar', roundGeo(1.8, 1.0, 0.05, 0.02), mx(0, 2.3, -0.98)); [-1, 1].forEach(s => S.geo('camlar', roundGeo(0.05, 1.0, 1.8, 0.02), mx(s * 0.98, 2.3, 0))); S.geo('kaporta', roundGeo(2.6, 0.2, 2.6, 0.08), mx(0, 2.98, 0), B); S.geo('parca', roundGeo(1.9, 0.07, 0.42, 0.03), mx(0, 1.80, 1.12), CHROME); S.geo('stop', roundGeo(0.2, 0.12, 0.05, 0.02), mx(-0.8, 0.66, 1.27)); S.geo('stop', roundGeo(0.2, 0.12, 0.05, 0.02), mx(0.8, 0.66, 1.27)); S.geo('parca', CYL, mx(0.7, 0.8, -1.35, 0, 0.1, 0.5, 0.1, 0.4), CHROME);
        kisi(S, 0, 1.72, 0.55, { shirt: '#9ec4e6', vest: '#16305c', cap: '#16305c' }); return meshes(S, new THREE.Group(), k => k === 'kaporta');
    });
    g.add(share(base)); const s = plate(1.9, 0.5, '#0b1220', [['GİŞE', '#fde047']], { px: 160, border: '#fde047', basic: true }); s.position.set(0, 3.36, 1.1); g.add(s); const arms = [-1, 1].map(a => { const k = kol('#9ec4e6'); k.position.set(a * 0.33, 2.26, 0.6); k.rotation.x = -1.2; g.add(k); return k; });
    const blink = [-0.95, 0.95].map(x => { const q = glow('#ff3a20', 1.1, 0); q.position.set(x, 3.0, 1.35); g.add(q); return q; });
    return { g, arms, blink, hw: 1.3, hl: 1.35, h: 3.2 };
}

// ------------------------------------------------------------------ YOLDAKİLER
const KG = {};
export function kayaGeo(i = 0) {   // yontulmamış moloz
    if (KG[i]) return KG[i]; const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), q = 0.86 + 0.16 * Math.sin(x * 3.1 + i * 2) * Math.cos(y * 2.7 - i) + 0.1 * Math.sin(z * 5.3 + i * 4 + x * 2); p.setXYZ(k, x * q * 1.05, y * q * 0.88, z * q); }
    const f = g.index ? g.toNonIndexed() : g; f.computeVertexNormals(); return KG[i] = f;
}
export function kaya(r) { amats(); const g = new THREE.Group(), b = once('kaya', () => [0, 1, 2].map(i => { const S = new Mesher(); S.geo('mat', kayaGeo(i), mx(0, 0, 0), ['#8b7f70', '#9a8f82', '#7b7065'][i]); return S.meshes()[0].geometry; })), o = new THREE.Mesh(b[Math.random() * 3 | 0], M.mat); o.castShadow = o.receiveShadow = true; o.scale.setScalar(r); g.add(o); return { g, o }; }
let billM = null;
export function fatura(s = 1) {   // uçan fatura: iki yüzü de okunur, uzaktan seçilsin diye ışıktan etkilenmez
    billM = billM || new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: canvasTex(192, 256, (g, W, H) => { g.fillStyle = '#fffdf5'; g.fillRect(0, 0, W, H); g.strokeStyle = '#dc2626'; g.lineWidth = 14; g.strokeRect(7, 7, W - 14, H - 14); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#dc2626'; fitText(g, tr('FATURA'), W / 2, 50, W - 44, 46); g.fillStyle = '#6b7280'; for (let i = 0; i < 5; i++) g.fillRect(30, 88 + i * 20, 132 - (i % 3) * 22, 7); g.fillStyle = '#111827'; fitText(g, tr('ÖDE!'), W / 2, 216, W - 50, 48); }) });
    const g = new THREE.Group(), o = new THREE.Mesh(once('fatura', () => { const q = new THREE.PlaneGeometry(1.15, 1.5, 6, 1), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 3.2) * 0.12); return q; }), billM); o.scale.setScalar(s); g.add(o); return { g, o };
}
export function para(r = 0.95) {   // yuvarlanan dev bozuk para
    const g = new THREE.Group(), side = std({ color: '#d9a520', roughness: 0.3, metalness: 0.8 }), face = once('paraM', () => std({ map: canvasTex(128, 128, (c, W) => { c.fillStyle = '#eab830'; c.fillRect(0, 0, W, W); c.strokeStyle = '#a87812'; c.lineWidth = 8; c.beginPath(); c.arc(64, 64, 54, 0, 7); c.stroke(); c.fillStyle = '#8a5f0c'; c.font = '900 66px Arial Black, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('₺', 64, 70); }), roughness: 0.35, metalness: 0.6 }));
    const o = new THREE.Mesh(once('paraG', () => new THREE.CylinderGeometry(1, 1, 0.24, 28).rotateZ(PI / 2)), [once('paraS', () => side), face, face]); o.scale.setScalar(r); o.castShadow = true; g.add(o); return { g, o };
}
// Geçiş etiketi: ön cama yapışan kart (toplanacak)
export function etiket() {
    const g = new THREE.Group(), m = once('etiketM', () => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: canvasTex(256, 176, (c, W, H) => { c.fillStyle = '#0f5fbf'; c.fillRect(0, 0, W, H); c.fillStyle = '#ffffff'; c.fillRect(12, 58, W - 24, H - 70); c.fillStyle = '#fde047'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, tr('GEÇİŞ ETİKETİ'), W / 2, 32, W - 24, 38); c.fillStyle = '#111827'; for (let i = 0, x = 26; x < W - 30; i++) { const w = 3 + (i * 7 % 5) * 1.6; c.fillRect(x, 72, w, 62); x += w + 4 + (i * 3 % 4); } c.font = 'bold 20px Arial'; c.fillText('0000 0001', W / 2, 150); }) }));
    const o = new THREE.Mesh(once('etiketG', () => new THREE.PlaneGeometry(1.5, 1.03)), m); g.add(o); const h = glow('#ffd84a', 3.4, 0.5); g.add(h); return { g, o, h };
}
// Rampa: yarım kalmış yolun çelik levhası (oyuncu önden çıkar: ön kenarı +Z tarafında, y = 0)
export const RAMP = { w: 1.85, l: 8, h: 1.55 };
export function rampa() {
    amats(); const S = new Mesher(), { w, l, h } = RAMP, k = Math.hypot(l, h), n = [0, l / k, h / k], N = 8;
    for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N; S.quad('mat', [-w, a * h, l / 2 - a * l], [w, a * h, l / 2 - a * l], [w, b * h, l / 2 - b * l], [-w, b * h, l / 2 - b * l], n, 1, 1, i % 2 ? '#f2b51d' : '#1f2023'); }
    [-1, 1].forEach(s => { const B = S.get('mat'), i = B.p.length / 3; [[s * w, 0, l / 2], [s * w, 0, -l / 2], [s * w, h, -l / 2]].forEach(q => { B.p.push(...q); B.n.push(s, 0, 0); B.c.push(0.2, 0.21, 0.23); B.u.push(0, 0); }); B.i.push(...(s > 0 ? [i, i + 1, i + 2] : [i, i + 2, i + 1])); }); S.quad('mat', [w, 0, -l / 2], [-w, 0, -l / 2], [-w, h, -l / 2], [w, h, -l / 2], [0, 0, -1], 1, 1, '#3a3d42');
    return meshes(S, new THREE.Group());
}
// Bariyer kolu: menteşe solda (0, 0, 0), kol +X'e uzanır; rotation.z ile kalkar
export function bariyer(len = 4.2, r = 0.09) { amats(); const S = new Mesher(), n = Math.max(3, Math.round(len / 0.6)); for (let i = 0; i < n; i++) S.geo('mat', roundGeo(len / n, r * 2, r * 1.5, r * 0.5), mx((i + 0.5) * len / n, 0, 0), i % 2 ? '#f8fafc' : '#d92626'); return meshes(S, new THREE.Group()); }
export { loft, low, top, bar, wheel, meshes, kisi, kol, once, share };
