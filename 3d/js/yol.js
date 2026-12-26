// HIRHIZ 3D: 12. bölümün yolu: GARANTİLİ KÖPRÜ (bomboş, ücretli) ve koyun çevresinden dolanan bedava sahil yolu (tıklım tıklım). Kapalı halka.
// Yol koordinatı: d = yol boyunca metre (halka, LEN'de başa döner), x = yolun ortasından sağa metre, y = asfalttan yukarı metre.
//   at(d, x, y, hedef) dünyadaki yer · yawAt(d) yolun yönü (three.js: -Z'ye bakan nesnenin rotation.y'si) · pitchAt(d) eğim · curvAt(d) kavis (sağa +)
// Oyun surus.js'te bu koordinatlarla döner; burada yalnız yolun biçimi ve görünen dünya var. Köprü, şirket ve levhalar uydurmadır.
import * as THREE from '../vendor/three.module.min.js';
import { G } from './state.js?v=1.49';
import { canvasTex, fitText, clamp } from './util.js?v=1.49';
import { tr, tf } from './i18n.js?v=1.49';
import { bakeSky, bakeEnv, skyDome, rockTexture } from './canyon.js?v=1.49';
import { LOOK, bakeStatic, lookFrame, roundGeo } from './look.js?v=1.49';
import { SUN, T, Mesher, Paint, std, ground, mx, CYL, CYL6, SPH, CONE, camBoxes, reseed, rnd as R, rr, pick, treeGeo, foliageMat, leafTex, clothMesh, slogan } from './taksim.js?v=1.49';
import { mats as vmats } from './vatan.js?v=1.49';
import { gable, BUSH } from './bogaz.js?v=1.49';

const COARSE = matchMedia('(pointer: coarse)').matches;
export const HALF = 8.0;                         // arabanın gidebildiği yarı genişlik (bariyerin içi)
export const LANES = [-5.1, -1.7, 1.7, 5.1];     // şeritlerin ortası
export const GATES = [-5.2, 0, 5.2];             // gişenin üç geçidi

// ------------------------------------------------------------------ YOLUN BİÇİMİ
const RAW = (() => {   // kabaca çiz: düz köprü yolu → büyük kavis → kıvrılan sahil → büyük kavis
    const P = [], add = (x, z) => P.push([x, z]);
    for (let z = 220; z > -620; z -= 6) add(0, z);
    for (let i = 0; i < 80; i++) { const a = i / 80 * Math.PI; add(150 - Math.cos(a) * 150, -620 - Math.sin(a) * 150); }
    for (let z = -620; z < 220; z += 6) { const u = (z + 620) / 840, w = Math.pow(Math.sin(u * Math.PI), 0.8); add(300 + w * (17 * Math.sin(u * 21) + 7 * Math.sin(u * 37 + 1)), z); }
    for (let i = 0; i < 80; i++) { const a = i / 80 * Math.PI; add(150 + Math.cos(a) * 150, 220 + Math.sin(a) * 150); }
    return P;
})();
const smoothLoop = (P, n) => { const N = P.length, o = P.map((_, i) => { let a = 0, b = 0, k = 0; for (let j = -n; j <= n; j++) { const q = P[(i + j + N) % N], w = n + 1 - Math.abs(j); a += q[0] * w; b += q[1] * w; k += w; } return [a / k, b / k]; }); return o; };
const TR = (() => {
    const P = smoothLoop(RAW, 5), n = P.length, L = [0]; for (let i = 1; i <= n; i++) { const a = P[i - 1], b = P[i % n]; L.push(L[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const len = L[n], N = Math.round(len / 4), st = len / N, X = new Float32Array(N + 1), Z = new Float32Array(N + 1); let k = 0;
    for (let i = 0; i <= N; i++) { const d = Math.min(len - 1e-6, i * st); while (L[k + 1] < d) k++; const t = (d - L[k]) / (L[k + 1] - L[k] || 1), a = P[k % n], b = P[(k + 1) % n]; X[i] = a[0] + (b[0] - a[0]) * t; Z[i] = a[1] + (b[1] - a[1]) * t; }
    X[N] = X[0]; Z[N] = Z[0];
    return { N, st, len, X, Z };
})();
export const LEN = TR.len;
export const wrap = d => ((d % LEN) + LEN) % LEN;
// z'si verilen yere köprü tarafında karşılık gelen d (düz parça x = 0 iken)
const dOfZ = z => { let b = 0, bd = 1e9; for (let i = 0; i < TR.N; i++) if (Math.abs(TR.X[i]) < 2) { const q = Math.abs(TR.Z[i] - z); if (q < bd) { bd = q; b = i; } } return b * TR.st; };
export const PLAZA = dOfZ(124);                  // gişelerin çizgisi
export const BRIDGE = [dOfZ(44), dOfZ(-560)];    // köprünün başı ve sonu
export const COAST = [dOfZ(-620) + 470, LEN - 520];     // sahil yolunun başı ve sonu
const easeIO = t => t * t * (3 - 2 * t);
const heightOf = d => {
    const [a, b] = BRIDGE, [c, e] = COAST;
    if (d <= a) return 27; if (d < b) return 27 + Math.sin((d - a) / (b - a) * Math.PI) * 6.5;
    if (d < c) return 27 - 15 * easeIO((d - b) / (c - b));
    if (d < e) { const u = (d - c) / (e - c); return 12 + Math.sin(u * Math.PI) * -3.2 + Math.sin(u * 15) * 1.5 * Math.sin(u * Math.PI); }
    return 12 + 15 * easeIO(Math.min(1, (d - e) / (LEN - e - 60)));
};
{
    const { N, X, Z, st } = TR, Y = new Float32Array(N + 1), A = new Float32Array(N + 1), C = new Float32Array(N + 1), Pt = new Float32Array(N + 1); let prev = 0;
    for (let i = 0; i <= N; i++) Y[i] = heightOf(i === N ? 0 : i * st);
    const raw = i => { const a = (i - 1 + N) % N, b = (i + 1) % N; return [X[b] - X[a], Z[b] - Z[a]]; };
    for (let i = 0; i <= N; i++) { const [dx, dz] = raw(i % N); let y = Math.atan2(-dx, -dz); if (i) { while (y - prev > Math.PI) y -= Math.PI * 2; while (y - prev < -Math.PI) y += Math.PI * 2; } A[i] = prev = y; Pt[i] = Math.atan2(Y[(i + 1) % N] - Y[(i - 1 + N) % N], 2 * st); }
    for (let i = 0; i <= N; i++) { const a = i ? A[i - 1] : A[N - 1] + Math.PI * 2, b = i < N ? A[i + 1] : A[1] - Math.PI * 2; C[i] = -(b - a) / (2 * st); }
    Object.assign(TR, { Y, A, C, Pt });
}
const lerpT = (T0, d) => { const q = wrap(d) / TR.st, i = Math.min(TR.N - 1, q | 0), f = q - i; return T0[i] + (T0[i + 1] - T0[i]) * f; };
export const yawAt = d => lerpT(TR.A, d), pitchAt = d => lerpT(TR.Pt, d), curvAt = d => lerpT(TR.C, d), roadY = d => lerpT(TR.Y, d);
export function at(d, x = 0, y = 0, out = new THREE.Vector3()) { const a = yawAt(d); return out.set(lerpT(TR.X, d) + Math.cos(a) * x, lerpT(TR.Y, d) + y, lerpT(TR.Z, d) - Math.sin(a) * x); }
// Dünyadaki noktaya en yakın yol örneği: [uzaklık, d, yolun yüksekliği]
function nearRoad(x, z) { let b = 1e9, k = 0; for (let i = 0; i < TR.N; i += 2) { const q = (TR.X[i] - x) ** 2 + (TR.Z[i] - z) ** 2; if (q < b) { b = q; k = i; } } return [Math.sqrt(b), k * TR.st, TR.Y[k]]; }

// ------------------------------------------------------------------ MALZEMELER
let M = null;
function mats() {
    if (M) return M; M = vmats(); const S = COARSE ? 512 : 1024;
    {   // kuru asfalt: açık gri, ince çakıl, tekerlek izi
        const p = new Paint(S, S, '#6b6c6e', 120, 0.92); for (let i = 0; i < 26; i++) { p.C.globalAlpha = 0.10; p.path(g => { const x = R() * S, y = R() * S, w = S * rr(0.02, 0.09); g.rect(x, y, w, w * rr(0.4, 2)); }, pick(['#4b4c4e', '#808184']), null, null); p.C.globalAlpha = 1; }
        for (let i = 0; i < 9; i++) { p.C.strokeStyle = 'rgba(38,38,40,.55)'; p.C.lineWidth = 1.6; p.C.beginPath(); let x = R() * S, y = R() * S; p.C.moveTo(x, y); for (let k = 0; k < 9; k++) { x += rr(-16, 16); y += rr(4, 26); p.C.lineTo(x, y); } p.C.stroke(); }
        M.yol = ground(p.noise(0.16, 0.10, S / 8, 26).mats(1.2), 0);
    }
    M.cizgi = std({ color: '#f2f0e8', roughness: 0.7 }); M.sari = std({ color: '#f0b81e', roughness: 0.7 });
    M.beton = std({ vertexColors: true, roughness: 0.85, metalness: 0 }); M.boya = std({ vertexColors: true, roughness: 0.42, metalness: 0.15 });
    M.toprak = ground((() => { const p = new Paint(S, S, '#8f9a58', 110, 1); for (let i = 0; i < 900; i++) { p.C.globalAlpha = 0.35; p.path(g => g.ellipse(R() * S, R() * S, S * rr(0.004, 0.016), S * rr(0.002, 0.007), R() * 3, 0, 7), pick(['#6f8040', '#a7a765', '#b5a06a', '#5f7236', '#c2b27c']), null, null); p.C.globalAlpha = 1; } return { ...p.noise(0.16, 0.22, 64, 30).mats(1.5), vertexColors: true }; })());
    M.kiremit = M.tile; M.leafB = M.leafB || foliageMat({ vertexColors: true, color: '#b4c48c' }, '.02'); return M;
}

// ------------------------------------------------------------------ YOL BOYUNCA ÇEKİLEN KESİT
// sec: [[x, y], ...] (soldan sağa; üst yüz yukarı bakar); d0..d1 arası step adımla; tu, tv: doku boyu (m)
const va = new THREE.Vector3(), vb = new THREE.Vector3(), cc = new THREE.Color();
function sweep(S, k, sec, d0, d1, { step = TR.st * 2, col = '#fff', tu = 4, tv = 4 } = {}) {
    const n = Math.max(1, Math.round((d1 - d0) / step)), B = S.get(k); cc.set(col);
    for (let e = 0; e < sec.length - 1; e++) {
        const [xa, ya] = sec[e], [xb, yb] = sec[e + 1], l = Math.hypot(xb - xa, yb - ya) || 1, nx = -(yb - ya) / l, ny = (xb - xa) / l, o = B.p.length / 3;
        for (let i = 0; i <= n; i++) { const d = d0 + (d1 - d0) * i / n, a = yawAt(d), c = Math.cos(a), s = Math.sin(a); at(d, xa, ya, va); at(d, xb, yb, vb); B.p.push(va.x, va.y, va.z, vb.x, vb.y, vb.z); for (let q = 0; q < 2; q++) { B.n.push(c * nx, ny, -s * nx); B.c.push(cc.r, cc.g, cc.b); } B.u.push(xa / tu, d / tv, xa / tu + l / tu, d / tv); }
        for (let i = 0; i < n; i++) { const a = o + i * 2; B.i.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    }
}
// Yolun d noktasına oturan yerel matris (x sağ, y yukarı, -z ileri)
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
export function frame(d, x = 0, y = 0, ry = 0, tilt = true) { return new THREE.Matrix4().compose(at(d, x, y), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt ? pitchAt(d) : 0, yawAt(d) + ry, 0, 'YXZ')), new THREE.Vector3(1, 1, 1)); }

// ------------------------------------------------------------------ ARAZİ
const SEA0 = 0;                                   // deniz yüzeyi
const inBay = (x, z) => {                         // koyun içindeysek kıyıya uzaklık (+ deniz, - kara)
    const wob = Math.sin(z * 0.021) * 9 + Math.sin(z * 0.053 + 1) * 5, wob2 = Math.sin(x * 0.026) * 9;
    return Math.min(258 + wob - x, 26 + wob2 - z, z + 548 + wob2);
};
const hillN = (x, z) => Math.sin(x * 0.011 + 1.3) * Math.cos(z * 0.0093) * 0.5 + Math.sin(x * 0.023 + z * 0.017) * 0.28 + Math.sin(x * 0.047 - z * 0.039 + 2) * 0.13;
export function landAt(x, z, nr = nearRoad(x, z)) {
    const sea = inBay(x, z), [dist, d, ry] = nr, onBridge = d > BRIDGE[0] - 4 && d < BRIDGE[1] + 4;
    let h; if (sea > 0) h = -Math.min(14, 1.2 + sea * 0.35); else { const k = clamp(-sea / 55, 0, 1); h = 1.2 + easeIO(k) * 9 + Math.max(0, -sea - 40) * 0.085 * (1 + 0.6 * hillN(x, z)) + hillN(x, z) * 13 * k; h = Math.max(0.8, h); }
    if (onBridge && sea > 0) return h;
    const t = clamp((dist - 20) / 62, 0, 1), road = ry - 0.9; return dist < 20 ? Math.min(road, onBridge ? h : road) : road + (h - road) * easeIO(t);
}
function terrain(S) {   // kareli ağ: yola yakın yerde yolun yüksekliğine iner
    const x0 = -420, x1 = 900, z0 = -1180, z1 = 780, s = COARSE ? 17 : 12, nx = Math.round((x1 - x0) / s), nz = Math.round((z1 - z0) / s), H = new Float32Array((nx + 1) * (nz + 1)), col = new THREE.Color(), c2 = new THREE.Color();
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) H[j * (nx + 1) + i] = landAt(x0 + i * s, z0 + j * s);
    const h = (i, j) => H[clamp(j, 0, nz) * (nx + 1) + clamp(i, 0, nx)], CH = 14;
    for (let cj = 0; cj < nz; cj += CH) for (let ci = 0; ci < nx; ci += CH) {   // görünmeyen parça çizilmesin
        const w = Math.min(CH, nx - ci), l = Math.min(CH, nz - cj); let top = -99; for (let j = 0; j <= l; j++) for (let i = 0; i <= w; i++) top = Math.max(top, h(ci + i, cj + j)); if (top < -1) continue;
        const B = S.get('toprak#' + ci + '_' + cj);
        for (let j = 0; j <= l; j++) for (let i = 0; i <= w; i++) {
            const a = ci + i, b = cj + j, y = h(a, b), x = x0 + a * s, z = z0 + b * s, n = va.set(h(a - 1, b) - h(a + 1, b), 2 * s, h(a, b - 1) - h(a, b + 1)).normalize(); B.p.push(x, y, z); B.n.push(n.x, n.y, n.z); B.u.push(x / 7, z / 7);
            const g = hillN(x * 1.7, z * 1.7), beach = clamp(1 - (y - 0.6) / 3.2, 0, 1), rock = clamp((0.86 - n.y) * 6, 0, 1); col.set(g > 0.15 ? '#a8b26a' : g > -0.2 ? '#8ea35a' : '#74904e').lerp(c2.set('#e2cf9f'), beach).lerp(c2.set('#b09a7c'), rock); B.c.push(col.r, col.g, col.b);
        }
        for (let j = 0; j < l; j++) for (let i = 0; i < w; i++) { const a = j * (w + 1) + i, b = a + w + 1; B.i.push(a, b, a + 1, b, b + 1, a + 1); }
    }
}

// ------------------------------------------------------------------ KÖPRÜ
const TOWERS = [-60, -460];
function bridge(S) {
    const [a, b] = BRIDGE, W = '#eef0ee', RED = '#d1392b';
    for (let d = a; d < b - 1; d += 60) { const e = Math.min(b, d + 60);
        sweep(S, 'beton', [[10.6, -0.25], [10.4, -1.2], [7.5, -2.9], [-7.5, -2.9], [-10.4, -1.2], [-10.6, -0.25]], d, e, { step: 12, col: '#c7ccd0', tu: 3 });
        [-1, 1].forEach(s => { const o = [[s * 8.75, 0], [s * 8.78, 0.95], [s * 9.05, 1.02], [s * 9.2, 0]]; sweep(S, 'beton', s < 0 ? o.slice().reverse() : o, d, e, { step: 8, col: '#d9dcdc' }); const r = [[s * 9.0, 1.42], [s * 9.12, 1.42]]; sweep(S, 'boya', s < 0 ? r.slice().reverse() : r, d, e, { step: 8, col: '#e9ecec' }); }); }
    for (let d = a; d < b; d += 5) [-1, 1].forEach(s => S.geo('boya', new THREE.BoxGeometry(0.09, 0.5, 0.09), frame(d, s * 9.06, 1.2), '#e9ecec'));
    const topY = 27 + 74, legs = [], px = 12.6;
    TOWERS.forEach(z => {   // A biçimli beyaz kuleler, uçları kırmızı
        const d = dOfZ(z); legs.push(d); [-1, 1].forEach(s => { [[-6, 27 + 4, 17.4, 13.6, 4.4, 3.6], [27 + 4, topY - 14, 13.6, 11.2, 3.6, 2.6], [topY - 14, topY, 11.2, 10.6, 2.6, 2.4]].forEach(([y0, y1, xa, xb, wa, wb], q) => { const g = new THREE.CylinderGeometry(wb * 0.7071, wa * 0.7071, y1 - y0, 4, 1); g.rotateY(Math.PI / 4); const m = mx((xa + xb) / 2 * s, (y0 + y1) / 2, z, 0, 1, 1, 1.25, 0, s * Math.atan2(xa - xb, y1 - y0)); S.geo('boya', g, m, q === 2 ? RED : W); }); S.geo('beton', new THREE.CylinderGeometry(6, 7, 7, 12), mx(s * 17.6, -2.2, z), '#a9adad'); });
        [[27 - 5.2, 14.2, 3.2], [topY - 16.5, 11.4, 3.4], [27 + 34, 12.6, 2.6]].forEach(([y, w, h]) => S.box('boya', -w, w, y, y + h, z - 1.5, z + 1.5, W, 3)); [-1, 1].forEach(s => S.geo('kor', SPH, mx(s * 10.6, topY + 0.7, z, 0, 0.55)));
    });
    // ana halatlar: kule tepesinden ortaya ve uçlara; askı halatları
    const za = 44, zb = -560, [t0, t1] = TOWERS, yC = z => { const d = roadY(dOfZ(z)); if (z > t0) return d + 1.5 + (topY - d - 1.5) * Math.pow(Math.max(0, (za - z) / (za - t0)), 1.25); if (z < t1) return d + 1.5 + (topY - d - 1.5) * Math.pow(Math.max(0, (z - zb) / (t1 - zb)), 1.25); const u = (2 * z - t0 - t1) / (t0 - t1); return d + 5 + (topY - d - 5) * u * u; };
    [-1, 1].forEach(s => { const P = []; for (let z = za; z >= zb; z -= 12) P.push(new THREE.Vector3(s * (9.6 + clamp((yC(z) - 30) / 75, 0, 1) * 1.2), yC(z), z)); for (let q = 0; q < P.length - 1; q += 8) { const seg = P.slice(q, q + 9); if (seg.length < 2) continue; S.geo('boya', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seg), seg.length * 2, 0.34, 6), mx(0, 0, 0), '#f4f5f3'); }
        for (let z = za - 10; z > zb + 8; z -= COARSE ? 14 : 10) { const y0 = roadY(dOfZ(z)) + 0.6, y1 = yC(z), h = y1 - y0; if (h < 2.5) continue; S.geo('boya', new THREE.CylinderGeometry(0.07, 0.07, h, 4, 1, true), mx(s * (9.5 + clamp((y1 - 30) / 75, 0, 1) * 0.6), (y0 + y1) / 2, z), '#e4e7e8'); } });
    // ana halatların gömüldüğü ankraj blokları: kıyıda uçurumun kesik kenarını da kapatır
    [[44, 30, 52], [-560, -572, -548]].forEach(([z, z0, z1]) => { const y = roadY(dOfZ(z)), bx = (x0, x1, y0, y1, p, q, c) => [-1, 1].forEach(s => S.box('beton', Math.min(s * x0, s * x1), Math.max(s * x0, s * x1), y0, y1, p, q, c, 4)); bx(9.7, 27, y - 24, y + 0.25, z0, z1, '#878d8f'); bx(9.5, 27.3, y + 0.25, y + 0.6, z0 - 0.3, z1 + 0.3, '#9ea4a5'); bx(9.6, 13.4, y + 0.6, y + 2.3, (z0 + z1) / 2 - 4, (z0 + z1) / 2 + 4, '#b9bfc0'); });
    for (let d = a + 15; d < b; d += 45) [-1, 1].forEach(s => lamp(S, d, s));
    return { topY };
}
const lamp = (S, d, s) => { const m = frame(d, s * 9.5, 0, 0, false), g = (k, q, n, c) => S.geo(k, q, m.clone().multiply(n), c); g('steel', CYL6, mx(0, 4.4, 0, 0, 0.09, 8.8, 0.09)); g('steel', CYL6, mx(-s * 1.1, 8.85, 0, 0, 0.05, 2.3, 0.05, 0, Math.PI / 2)); g('iron', roundGeo(1.0, 0.13, 0.36, 0.05), mx(-s * 2.0, 8.8, 0)); };

// ------------------------------------------------------------------ GİŞELER VE LEVHALAR
export const BOARD = { tex: null, draw: null };   // sayaç tabelası: surus.js her geçişte yazdırır
function board(group) {   // yolun üstündeki dev sayaç: GEÇEN ARAÇ / GARANTİ
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const g = cv.getContext('2d'), t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    BOARD.tex = t; BOARD.draw = (n, hot = false) => {
        g.fillStyle = '#0b1220'; g.fillRect(0, 0, 1024, 256); g.strokeStyle = '#f2c230'; g.lineWidth = 10; g.strokeRect(8, 8, 1008, 240); g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#f8fafc'; fitText(g, tr('GEÇEN ARAÇ'), 38, 80, 470, 62); g.fillStyle = '#fca5a5'; fitText(g, tr('GARANTİ'), 38, 186, 470, 62);
        g.textAlign = 'right'; g.font = 'bold 88px "Courier New", monospace'; g.fillStyle = hot ? '#4ade80' : '#fde047'; g.fillText(String(Math.min(9999999, n)).padStart(7, '0'), 985, 80); g.fillStyle = '#f87171'; g.fillText('1000000', 985, 186); t.needsUpdate = true;
    };
    BOARD.draw(0); const m = new THREE.Mesh(new THREE.PlaneGeometry(17.6, 4.4), new THREE.MeshBasicMaterial({ map: t })); m.applyMatrix4(frame(PLAZA, 0, 13.7, 0, false).multiply(mx(0, 0, 1.6))); group.add(m);
}
function plaza(S, group) {
    const f = (x, y, z) => frame(PLAZA, 0, 0, 0, false).multiply(mx(x, y, z)), W = '#f1f3f2', B = '#1f5fa8';
    // saçak: iki ayak sırası, dalgalı beyaz çatı, mavi kuşak
    [-10.6, 10.6].forEach(x => [-6, 6].forEach(z => S.geo('boya', CYL, f(x, 4.3, z).multiply(mx(0, 0, 0, 0, 0.32, 8.6, 0.32)), W)));
    for (let i = 0; i < 8; i++) { const x = -11.4 + i * 3.257; S.geo('boya', new THREE.CylinderGeometry(1.95, 1.95, 17, 14, 1, false, Math.PI * 0.75, Math.PI * 0.5), f(x + 0, 7.75, 0).multiply(mx(0, 0, 0, 0, 1, 1, 1, Math.PI / 2)), W); }
    S.geo('boya', new THREE.BoxGeometry(26.6, 0.9, 17.4), f(0, 8.7, 0), W); S.geo('boya', new THREE.BoxGeometry(26.9, 0.46, 17.7), f(0, 9.25, 0), B); S.geo('boya', new THREE.BoxGeometry(18.6, 5.2, 1.2), f(0, 13.7, 0.9), '#0f2f57'); [-7, 7].forEach(x => S.geo('steel', CYL6, f(x, 10.6, 0).multiply(mx(0, 0, 0, 0, 0.18, 3.2, 0.18))));
    [-1, 1].forEach(s => { for (let i = 0; i < 3; i++) S.geo('beton', new THREE.BoxGeometry(5, 3.6 + i * 0.01, 9), f(s * 15.4, 1.8, -2 + i * 0.01), '#e8e2d4'); S.geo('cab', new THREE.BoxGeometry(5.05, 1.2, 7), f(s * 15.4, 2.2, -2)); S.geo('boya', new THREE.BoxGeometry(5.6, 0.3, 9.6), f(s * 15.4, 3.75, -2), B); });
    [-2.6, 2.6].forEach(x => {
        S.geo('beton', roundGeo(1.05, 0.34, 17, 0.12), f(x, 0.17, 0), '#d8d6cc'); for (let i = 0; i < 6; i++) S.geo('boya', roundGeo(1.07, 0.2, 0.5, 0.06), f(x, 0.26, 8.3 - i * 1.0), i % 2 ? '#1d1f22' : '#f2b51d');
        [0, 1, 2].forEach(i => S.geo('boya', CYL, f(x, 0.62, 7.6 - i * 0.62).multiply(mx(0, 0, 0, 0, 0.42 - i * 0.03, 0.9, 0.42 - i * 0.03)), i % 2 ? '#f4f4f0' : '#d92626'));
        S.geo('boya', roundGeo(1.1, 1.05, 2.6, 0.08), f(x, 0.86, 0), W); S.geo('cab', roundGeo(1.02, 1.0, 2.4, 0.05), f(x, 1.86, 0)); [-1, 1].forEach(a => [-1, 1].forEach(b => S.geo('boya', roundGeo(0.1, 1.04, 0.1, 0.03), f(x + a * 0.5, 1.86, b * 1.22), W))); S.geo('boya', roundGeo(1.3, 0.2, 3.0, 0.08), f(x, 2.45, 0), B); S.geo('steel', CYL6, f(x, 5.0, 0).multiply(mx(0, 0, 0, 0, 0.1, 5.2, 0.1)));
    });
    board(group);
}
// Bedava yolun giriş ve çıkışı: sivil arabalar tünelden gelir, köprüden önceki son çıkıştan yine tünele girer (yerleri surus.js ile aynı)
export const EXITS = [COAST[0] - 20, COAST[1] + 6];
export const exitX = u => { u = clamp(u, 0, 1); return 5.1 + 17.5 * u * u * (3 - 2 * u); };
function exits(S, group) {
    const strip = (d0, d1, fx) => { const n = 26, A = new THREE.Vector3(), B = new THREE.Vector3(); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, da = d0 + (d1 - d0) * a, db = d0 + (d1 - d0) * b, q = (d, x, y) => at(d, x, y, new THREE.Vector3()).toArray(), xa = fx(a), xb = fx(b);
        S.quad('yol', q(da, xa - 2.7, 0.035), q(da, xa + 2.7, 0.035), q(db, xb + 2.7, 0.035), q(db, xb - 2.7, 0.035), [0, 1, 0], 0.9, 0.7, '#fff', 0, da / 6); if (xa > 9) S.quad('cizgi', q(da, xa - 2.5, 0.06), q(da, xa - 2.33, 0.06), q(db, xb - 2.33, 0.06), q(db, xb - 2.5, 0.06), [0, 1, 0], 1, 1); S.quad('cizgi', q(da, xa + 2.33, 0.06), q(da, xa + 2.5, 0.06), q(db, xb + 2.5, 0.06), q(db, xb + 2.33, 0.06), [0, 1, 0], 1, 1);
        if (xa > 8.5) { S.quad('beton', q(da, xa + 2.7, 0.035), q(da, xa + 2.95, -3.4), q(db, xb + 2.95, -3.4), q(db, xb + 2.7, 0.035), [0.9, 0.4, 0], 1, 1, '#cfcabd'); if (xa > 13) S.quad('beton', q(da, xa - 2.95, -2.4), q(da, xa - 2.7, 0.035), q(db, xb - 2.7, 0.035), q(db, xb - 2.95, -2.4), [-0.9, 0.4, 0], 1, 1, '#cfcabd'); } } };
    const portal = (d, back) => { const m = frame(d, 22.6, 0, back ? Math.PI : 0, false), g = (k, q, n, c) => S.geo(k, q, m.clone().multiply(n), c); [-1, 1].forEach(s => g('beton', new THREE.BoxGeometry(1.5, 9, 3), mx(s * 3.75, 2.0, -1.4), '#d9d3c4')); g('beton', new THREE.BoxGeometry(9.6, 1.7, 3), mx(0, 6.6, -1.4), '#d9d3c4'); g('beton', new THREE.BoxGeometry(10.4, 0.4, 3.5), mx(0, 7.6, -1.4), '#c4bdac'); g('kara', new THREE.BoxGeometry(6.1, 6.2, 0.2), mx(0, 2.9, -2.6)); g('kara', new THREE.BoxGeometry(6.4, 0.1, 3), mx(0, -0.02, -1.4));
        const h = new THREE.SphereGeometry(1, 26, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), P = h.attributes.position; for (let i = 0; i < P.count; i++) { const k = 1 + 0.09 * Math.sin(P.getX(i) * 5 + P.getZ(i) * 4) + 0.05 * Math.sin(P.getZ(i) * 11); P.setXYZ(i, P.getX(i) * k, P.getY(i) * k, P.getZ(i) * k); } h.computeVertexNormals(); g('toprak', h, mx(0, -2.4, -13.2, 0, 14.5, 11.6, 11.6), '#94a95c'); };
    const [a0, a1] = EXITS; strip(a1, a1 + 108, exitX); strip(a0 - 44, a0 + 60, u => 22.6 + (5.1 - 22.6) * (u => u * u * (3 - 2 * u))(clamp((u * 104 - 4) / 100, 0, 1))); portal(a1 + 108, false); portal(a0 - 44, true);
    sign(group, S, a1 - 70, 1, 6.4, 3.2, '#166534', [['SON BEDAVA ÇIKIŞ', '#ffffff', 1.05], ['HERKES BURADAN ÇIKAR →', '#fde047']]);
}
// Koyda demirli tekneler, yelkenliler
function boats(S) {
    for (const [x, z, k, r] of [[62, -120, 1, 0.6], [118, -250, 1.25, 2.1], [205, -92, 0.9, 1.2], [170, -400, 1.1, 0.3], [88, -470, 0.9, 2.6], [228, -300, 0.8, 1.7], [-120, -200, 1.5, 0.9], [-190, -420, 1.3, 2.4], [-95, -20, 1, 0.2], [150, -160, 0.7, 2.9], [236, -200, 0.7, 0.5]]) {
        const m = mx(x, 0, z, r, k), g = (q, n, c, w = 'boya') => S.geo(w, q, m.clone().multiply(n), c), H = new THREE.CylinderGeometry(1, 0.62, 1, 20, 1), sail = k > 0.95; g(H, mx(0, 0.35, 0, 0, 1.25, 1.5, 4.4), '#f6f5f0'); g(new THREE.CylinderGeometry(1.01, 1.0, 0.16, 20, 1), mx(0, 0.95, 0, 0, 1.27, 1, 4.45), pick(['#1f4f94', '#b3202a', '#2f7f6f'])); g(roundGeo(1.3, 0.8, 2.6, 0.2), mx(0, 1.35, 0.5), '#ffffff');
        if (sail) { g(CYL6, mx(0, 5.6, -0.8, 0, 0.07, 10, 0.07), '#e8e4d8'); const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute([0, 1.9, -0.7, 0, 10.2, -0.7, 0.5, 2.1, 3.7, 0, 1.9, -0.9, 0, 9.4, -0.9, -0.35, 1.8, -4.4], 3)); t.setAttribute('normal', new THREE.Float32BufferAttribute([1, 0.1, 0, 1, 0.1, 0, 1, 0.1, 0, 1, 0.1, 0, 1, 0.1, 0, 1, 0.1, 0], 3)); t.setIndex([0, 1, 2, 2, 1, 0, 3, 4, 5, 5, 4, 3]); g(t, mx(0, 0, 0), '#fffdf6', 'yelken'); }
        else g(roundGeo(1.1, 0.7, 1.4, 0.15), mx(0, 2.0, 0.6), '#dfe7ee');
    }
}
// Hız kamerası: direk, sarı-gri kutu, mercek (yerleri surus.js CAMS ile aynı)
export const RADAR = [BRIDGE[0] + 262, COAST[0] + 430];
function radar(S, d) { const m = frame(d, 9.75, 0, 0, false), g = (k, q, n, c) => S.geo(k, q, m.clone().multiply(n), c); g('steel', CYL6, mx(0, 2.4, 0, 0, 0.09, 5.6, 0.09)); g('steel', CYL6, mx(-1.0, 5.3, 0, 0, 0.06, 2.1, 0.06, 0, Math.PI / 2)); g('boya', roundGeo(0.75, 0.6, 0.95, 0.1), mx(-2.05, 5.3, 0), '#e9b21c'); g('iron', CYL, mx(-2.05, 5.3, 0.5, 0, 0.19, 0.1, 0.19, Math.PI / 2)); g('kor', SPH, mx(-1.78, 5.5, 0.5, 0, 0.05)); }
// Yol kenarındaki satıcı: çizgili şemsiye, tezgâh, karpuz ya da kasa
function stand(S, d, s, col, melon) {
    const m = frame(d, s * 13.2, 0, 0, false), p = at(d, s * 13.2, 0, va), y = landAt(p.x, p.z) - p.y + 0.12, g = (k, q, n, c) => S.geo(k, q, m.clone().multiply(mx(0, y, 0)).multiply(n), c); g('steel', CYL6, mx(0, 1.5, 0, 0, 0.05, 3.1, 0.05)); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g('beton', new THREE.ConeGeometry(2.2, 0.8, 5, 1, true, a, Math.PI / 4), mx(0, 3.05, 0), i % 2 ? '#f7f4ea' : col); }
    g('beton', roundGeo(3.0, 0.12, 1.2, 0.05), mx(0, 0.92, 0.2), '#a57a4c'); [-1.3, 1.3].forEach(x => [-0.3, 0.7].forEach(z => g('beton', roundGeo(0.1, 0.92, 0.1, 0.03), mx(x, 0.46, z), '#7d5a36')));
    if (melon) for (let i = 0; i < 15; i++) g('beton', SPH, mx(-1.2 + (i % 5) * 0.58, 1.16 + (i > 9 ? 0.36 : 0), -0.05 + (i / 5 | 0) % 2 * 0.5, i, 0.27, 0.25, 0.27), i % 3 ? '#2f6b2f' : '#4a8a3a'); else for (let i = 0; i < 6; i++) g('beton', roundGeo(0.8, 0.3, 0.5, 0.05), mx(-0.95 + (i % 3) * 0.95, 1.13, -0.05 + (i / 3 | 0) * 0.55), ['#c98a4a', '#d9b36a', '#b56a3a'][i % 3]);
}
// Yol kenarı levhası: iki ayaklı, kahverengi / mavi / yeşil; yazıyı tuvale çizer
function sign(group, S, d, s, w, h, bg, lines, { y = 2.6, over = false } = {}) {
    const x = over ? 0 : s * (10.6 + w / 2), m = frame(d, x, 0, over ? 0 : -s * 0.12, false); if (!over) { const g0 = at(d, x, 0, va), base = Math.min(-0.5, landAt(g0.x, g0.z) - g0.y); [-w * 0.34, w * 0.34].forEach(a => S.geo('steel', CYL6, m.clone().multiply(mx(a, (y + h * 0.3 + base) / 2, -0.12, 0, 0.09, y + h * 0.3 - base, 0.09)))); }
    else { [-10, 10].forEach(a => S.geo('steel', CYL, m.clone().multiply(mx(a, 4.1, -0.3, 0, 0.2, 8.2, 0.2)))); S.geo('steel', CYL, m.clone().multiply(mx(0, 7.8, -0.3, 0, 0.16, 20, 0.16, 0, Math.PI / 2))); y = 5.7; }
    const t = canvasTex(Math.round(120 * w), Math.round(120 * h), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = '#f8fafc'; g.lineWidth = 9; g.strokeRect(12, 12, W - 24, H - 24); g.textAlign = 'center'; g.textBaseline = 'middle'; const n = lines.length; lines.forEach(([txt, col, k = 1], i) => { g.fillStyle = col; fitText(g, tr(txt), W / 2, H * (i + 0.5) / n * 0.86 + H * 0.07, W - 60, H / n * 0.56 * k); }); });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t })); o.applyMatrix4(m.clone().multiply(mx(0, y + h / 2, 0))); o.receiveShadow = true; group.add(o); S.geo('steel', new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.08), m.clone().multiply(mx(0, y + h / 2, -0.06)));
}

// ------------------------------------------------------------------ KÖY, AĞAÇLAR
function house(S, x, z, ry, y, w, l, fl, col) {   // kiremit çatılı sahil evi; kendi yönünde
    const m = mx(x, y, z, ry), h = fl * 3, g = (k, q, n, c) => S.geo(k, q, m.clone().multiply(n), c), L = new Mesher(); gable(L, -w / 2, w / 2, -l / 2, l / 2, h, Math.min(w, l) * 0.3, R() < 0.5 ? 'x' : 'z', 0.45);
    g('beton', new THREE.BoxGeometry(w, h + 3, l), mx(0, h / 2 - 1.5, 0), col); L.b.forEach((B, k) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2)); q.setIndex(B.i); g(k === 'tile' ? 'kiremit' : 'beton', q, mx(0, 0, 0), k === 'tile' ? pick(['#c8603c', '#b9533a', '#d47a4c']) : '#f7f1e4'); });
    const win = pick(['#2f6f9f', '#3f7f5f', '#8a4a3a', '#5a6f8f']); for (let f = 0; f < fl; f++) for (const s of [-1, 1]) { for (let q = -w / 2 + 1.1; q < w / 2 - 0.8; q += 2.1) { g('cab', new THREE.BoxGeometry(0.9, 1.15, 0.06), mx(q, f * 3 + 1.7, s * (l / 2 + 0.01))); g('boya', new THREE.BoxGeometry(0.32, 1.2, 0.08), mx(q - 0.64, f * 3 + 1.7, s * (l / 2 + 0.02)), win); g('boya', new THREE.BoxGeometry(0.32, 1.2, 0.08), mx(q + 0.64, f * 3 + 1.7, s * (l / 2 + 0.02)), win); } for (let q = -l / 2 + 1.2; q < l / 2 - 0.9; q += 2.4) g('cab', new THREE.BoxGeometry(0.06, 1.15, 0.9), mx(s * (w / 2 + 0.01), f * 3 + 1.7, q)); }
}
function forest(group, casters, spots) {
    const n = COARSE ? 70 : 120, kinds = [treeGeo(n, 5), treeGeo(n, 91), treeGeo(COARSE ? 50 : 80, 40)], lm = foliageMat({ map: leafTex(), alphaTest: 0.42 }, '.10'), col = new THREE.Color(), cells = new Map();
    spots.forEach(([x, y, z, s], i) => { const k = (i % 3) + ':' + Math.floor(x / 170) + ':' + Math.floor(z / 170); if (!cells.has(k)) cells.set(k, []); cells.get(k).push([x, y, z, s]); });
    cells.forEach((l, k) => { const q = kinds[+k[0]], a = new THREE.InstancedMesh(q.wood, M.bark, l.length), b = new THREE.InstancedMesh(q.leaves, lm, l.length); l.forEach(([x, y, z, s], i) => { const m = mx(x, y - 0.25, z, R() * 6.28, s, s * rr(0.86, 1.12), s); a.setMatrixAt(i, m); b.setMatrixAt(i, m); b.setColorAt(i, col.setHSL(rr(0.17, 0.27), 0.38, rr(0.72, 0.95))); }); [a, b].forEach(o => { o.computeBoundingSphere(); o.receiveShadow = true; group.add(o); casters.push(o); }); });
}

// ------------------------------------------------------------------ DENİZ
function sea(sky) {
    const g = new THREE.PlaneGeometry(4200, 4200).rotateX(-Math.PI / 2).translate(-300, SEA0, -260);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { t: T, r: { value: rockTexture() }, s: { value: sky }, sun: { value: SUN } },
        vertexShader: 'varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
        fragmentShader: `uniform sampler2D r,s; uniform float t; uniform vec3 sun; varying vec3 w;
        vec3 sk(vec3 d){ return texture2D(s,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),1.).rgb; }
        void main(){ vec3 V=cameraPosition-w; float D=length(V); V/=D; vec2 p=w.xz;
            vec2 a=texture2D(r,p*.035+vec2(t*.012,t*.02)).rg-.5, b=texture2D(r,p*.09+vec2(-t*.03,t*.017)).rg-.5, c=texture2D(r,p*.009+vec2(t*.004,-t*.003)).rg-.5;
            float n1=smoothstep(220.,20.,D), cl=mix(.30,1.,smoothstep(500.,40.,D)); vec2 q=(c*.8+a*.75+b*.55*n1)*cl*.5;
            vec3 N=normalize(vec3(q.x,1.,q.y)), R=reflect(-V,N); R.y=abs(R.y)+.01; R=normalize(R);
            float f=.03+.97*pow(1.-max(dot(N,V),0.),4.6); vec3 deep=mix(vec3(.012,.12,.19),vec3(.03,.27,.32),clamp(q.x*1.6+.5,0.,1.));
            float sh=min(min(258.-w.x,26.-w.z),w.z+548.); deep=mix(vec3(.10,.44,.44),deep,smoothstep(-8.,34.,sh+a.x*8.));   // kıyıda turkuaz
            vec3 col=mix(deep,sk(R),clamp(f,0.,1.)); float g1=max(dot(R,sun),0.); col+=vec3(1.,.92,.75)*(pow(g1,260.)*2.6+pow(g1,40.)*.10);
            col=mix(col,vec3(.92,.96,.96),smoothstep(.17,.23,a.x*b.y*4.+c.x*.35)*.55*n1);
            float hz=1.-exp(-D*.00085); col=mix(col,sk(normalize(vec3(-V.x,.03,-V.z))),hz*.8);
            gl_FragColor=vec4(col,1.);
            #include <colorspace_fragment>
        }` })); m.renderOrder = -1; m.matrixAutoUpdate = false; return m;
}
function far(S) {   // ufukta kat kat mavi dağlar; denizin açıldığı yönde (batı) alçalır
    const f = (a, k) => { let v = 0, m = 0.5; for (let i = 0; i < 6; i++) { const w = Math.round(3 * 2 ** i * 1.3); v += Math.sin(a * w + k * (i * 1.7 + 1)) * m * (i ? 1 : 1.2); m *= 0.54; } return v; };
    for (const [n, r0, h0, c0, c1, k] of [[220, 2050, 330, '#a9c4d8', '#c4d6e3', 3.1], [200, 1620, 205, '#8fb1c4', '#a9c6d4', 7.7], [170, 1240, 92, '#7fa08c', '#95b39c', 12.4]]) {
        const B = S.get('ufuk'), o = B.p.length / 3, A = new THREE.Color(c0), D = new THREE.Color(c1), H = i => { const a = i / n * Math.PI * 2, open = Math.max(0, Math.cos(a - Math.PI)) ** 3; return Math.max(2, h0 * (0.42 + 0.5 * f(a, k)) * (1 - open * 0.94)); };
        for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, h = H(i), sl = (H(i + 1) - H(i - 1)) / h0; [[-8, D, 1], [h * 0.55, A, 1 + sl * 0.5], [h, A, 1.05 + sl * 0.9]].forEach(([y, c, q], j) => { const r = r0 + j * 46; B.p.push(Math.cos(a) * r, y, -260 + Math.sin(a) * r); B.n.push(0, 1, 0); B.u.push(0, 0); B.c.push(Math.min(1, c.r * q), Math.min(1, c.g * q), Math.min(1, c.b * q)); }); }
        for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = o + i * 3 + j; B.i.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
    }
}

// ------------------------------------------------------------------ KURULUM
let W0 = null;
function make() {
    mats(); camBoxes.length = 0; reseed(1212); M.kor = new THREE.MeshBasicMaterial({ color: '#ff3b2f' }); M.kara = new THREE.MeshBasicMaterial({ color: '#07080a' }); M.yelken = std({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }); M.ufuk = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const group = new THREE.Group(), casters = [], NS = 14, S = Array.from({ length: NS }, () => new Mesher()), X = new Mesher(), sec = d => S[Math.min(NS - 1, Math.floor(wrap(d) / LEN * NS))];
    // --- yol: asfalt, çizgiler, banket; kesimlere ayrılır (görünmeyen çizilmesin) ---
    for (let q = 0; q < NS; q++) {
        const a = q / NS * LEN, b = (q + 1) / NS * LEN, K = S[q]; sweep(K, 'yol', [[-9.2, 0], [-4.6, 0.03], [0, 0.05], [4.6, 0.03], [9.2, 0]], a, b, { step: 8, tu: 6, tv: 6 });
        [-6.85, 6.85].forEach(x => sweep(K, 'cizgi', [[x - 0.09, 0.055], [x + 0.09, 0.055]], a, b, { step: 8 })); for (let d = a; d < b; d += 9) [-3.4, 0, 3.4].forEach(x => sweep(K, 'cizgi', [[x - 0.075, 0.075], [x + 0.075, 0.075]], d, d + 3.4, { step: 3.4 }));
        for (let d = a; d < b; d += 24) { if (d > BRIDGE[0] - 12 && d < BRIDGE[1]) continue; const e = Math.min(b, d + 24); if (e > BRIDGE[0] && d < BRIDGE[0]) continue;
            [-1, 1].forEach(s => { const o = [[s * 9.2, 0], [s * 11.5, -0.22], [s * 20, -1.0], [s * 24, -9]]; sweep(K, 'toprak', s < 0 ? o.slice().reverse() : o, d, e, { step: 12, col: '#9fae66', tu: 7, tv: 7 });
                if (Math.abs(d - PLAZA) < 40 || (s > 0 && ((d > EXITS[1] + 2 && d < EXITS[1] + 72) || (d > EXITS[0] - 12 && d < EXITS[0] + 42)))) return; const r = [[s * 8.95, 0.42], [s * 8.86, 0.52], [s * 8.95, 0.62], [s * 8.86, 0.72], [s * 8.95, 0.82]]; sweep(K, 'ray', s > 0 ? r.slice().reverse() : r, d, e, { step: 8, col: '#a9afb4' }); for (let p = d; p < e; p += 6) K.geo('steel', new THREE.BoxGeometry(0.12, 0.85, 0.12), frame(p, s * 9.06, 0.4)); }); }
    }
    bridge(X); terrain(X); far(X); plaza(sec(PLAZA), group);
    // --- ışıklar, köy evleri, ağaçlar ---
    const free = [], spots = [];
    for (let d = BRIDGE[1] + 40; d < LEN + PLAZA - 60; d += 45) lamp(sec(d), d, d % 90 < 45 ? 1 : -1);
    const COL = ['#f6efe0', '#f3e2c4', '#e9d5c4', '#dfe7e4', '#f7f4ec', '#efd9b8'];
    for (let i = 0; i < 260 && free.length < (COARSE ? 34 : 52); i++) { const d = rr(COAST[0] + 30, COAST[1] - 30), s = R() < 0.72 ? 1 : -1, x = s * (s > 0 ? rr(21, 74) : rr(19, 26)), p = at(d, x, 0, new THREE.Vector3()), nr = nearRoad(p.x, p.z); if (nr[0] < 18 || inBay(p.x, p.z) > -9 || free.some(q => Math.hypot(q[0] - p.x, q[1] - p.z) < 13)) continue; const y = landAt(p.x, p.z, nr); free.push([p.x, p.z, 8]); house(sec(d), p.x, p.z, yawAt(d) + (s > 0 ? -1 : 1) * Math.PI / 2 + rr(-0.2, 0.2), y, rr(7, 10), rr(6.5, 8.5), R() < 0.55 ? 1 : 2, pick(COL)); }
    for (let i = 0; i < 4200 && spots.length < (COARSE ? 230 : 430); i++) { const d = rr(BRIDGE[1] + 10, LEN + BRIDGE[0] - 10), s = R() < 0.5 ? 1 : -1, x = s * (16 + Math.pow(R(), 1.6) * 130), p = at(d, x, 0, new THREE.Vector3()), nr = nearRoad(p.x, p.z); if (nr[0] < 14.5 || inBay(p.x, p.z) > -7 || free.some(q => Math.hypot(q[0] - p.x, q[1] - p.z) < q[2] + 1.5) || spots.some(q => Math.hypot(q[0] - p.x, q[2] - p.z) < 4.6)) continue; if (Math.abs(wrap(d) - PLAZA) < 45 && nr[0] < 22) continue; spots.push([p.x, landAt(p.x, p.z, nr), p.z, rr(0.75, 1.25)]); }
    forest(group, casters, spots);
    for (let i = 0; i < (COARSE ? 300 : 620); i++) { const d = rr(BRIDGE[1] + 5, LEN + BRIDGE[0] - 6), s = R() < 0.5 ? 1 : -1, x = s * (12 + R() * R() * 50), p = at(d, x, 0, va), nr = nearRoad(p.x, p.z); if (nr[0] < 11.6 || inBay(p.x, p.z) > -4) continue; const k = rr(0.45, 1.5), y = nr[0] < 20 ? roadY(nr[1]) - 0.3 - (nr[0] - 11) * 0.09 : landAt(p.x, p.z, nr); sec(d).geo('leafB', BUSH, mx(p.x, y + k * 0.25, p.z, R() * 6, k, k * rr(0.6, 0.9), k), pick(['#6f8f3a', '#86a548', '#5e7c30', '#9aa85a', '#c77a9a', '#d9b04a'])); }
    // --- levhalar ---
    const mz = z => dOfZ(z); sign(group, sec(mz(214)), mz(214), 1, 6.4, 3.2, '#1d4f91', [['GARANTİLİ KÖPRÜ', '#ffffff', 1.1], ['ÜCRETLİ · BOMBOŞ', '#fde047']], { over: true });
    sign(group, sec(mz(70)), mz(70), 1, 5.2, 2.8, '#1c7a4a', [['HOŞ GELDİNİZ', '#ffffff'], ['GEÇMESENİZ DE ÖDERSİNİZ!', '#fde047']]); sign(group, sec(COAST[0] - 190), COAST[0] - 190, 1, 5.6, 3, '#1d4f91', [['SAHİL YOLU', '#ffffff', 1.1], ['BEDAVA · TIKLIM TIKLIM', '#fde047']]);
    [[0.12, 1, '#8a3b12', [['KARPUZ', '#ffffff', 1.15], ['KESMECE!', '#fde047']]], [0.36, 1, '#0f766e', [['BALIK EKMEK', '#ffffff', 1.1], ['500 m', '#fde047', 0.8]]], [0.6, 1, '#7c2d12', [['GÖZLEME · AYRAN', '#ffffff', 1.05], ['KÖPRÜDEN UCUZ!', '#fde047']]], [0.86, 1, '#1d4f91', [['KÖPRÜYE GİT', '#ffffff', 1.1], ['KİMSE GİTMİYOR', '#fde047']]]].forEach(([u, s, bg, l]) => { const d = COAST[0] + (COAST[1] - COAST[0]) * u; sign(group, sec(d), d, s, 5, 2.7, bg, l); });
    { const d = LEN - 250; sign(group, sec(d), d, 1, 6, 3, '#7f1d1d', [['MÜTEAHHİT: HAVUZ A.Ş.', '#ffffff'], ['GARANTİMİZ SİZSİNİZ', '#fde047', 1.05]]); }
    exits(X, group); boats(X); RADAR.forEach(d => radar(sec(d), d)); [[0.12, '#d42a2a', true], [0.36, '#1f6fae', false], [0.6, '#c2571a', false]].forEach(([u, c, k]) => { const d = COAST[0] + (COAST[1] - COAST[0]) * u + 14; stand(sec(d), d, 1, c, k); });
    // --- birleştir ---
    const noCast = new Set(['yol', 'cizgi', 'toprak', 'ufuk', 'kor']); const put = (K, name) => { const keys = [...K.b.keys()]; keys.forEach(k => { if (k.includes('#')) { const b = K.b.get(k), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, M[k.split('#')[0]]); m.receiveShadow = true; group.add(m); K.b.delete(k); } }); K.meshes().forEach(m => { group.add(m); if (!noCast.has(m.userData.k)) casters.push(m); }); };
    M.ray = std({ vertexColors: true, roughness: 0.55, metalness: 0.55, side: THREE.DoubleSide }); M.beton.side = THREE.DoubleSide; S.forEach(put); put(X);
    const sky = bakeSky(G.renderer, SUN, 0.12), dome = skyDome(sky), env = bakeEnv(G.renderer, sky); dome.scale.setScalar(2.2); group.add(sea(sky));
    // bayraklar ve pankart: köprünün başında
    const cl = new THREE.Group(); [[-1, 0], [1, 1]].forEach(([s, i]) => { for (let k = 0; k < 3; k++) { const d = BRIDGE[0] + 4 + k * 16, o = clothMesh(2.6, 1.6, (g, W, H) => { if (!i) { g.translate(W, 0); g.scale(-1, 1); } /* soldaki bayrak ters asılı, yazısı sürücüye düz görünsün */ g.fillStyle = i ? '#1f5fa8' : '#d1392b'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, '%100', W / 2, H * 0.4, W - 60, H * 0.5); fitText(g, tr('GARANTİ'), W / 2, H * 0.78, W - 80, H * 0.24); }, 10, 0.22); o.applyMatrix4(frame(d, s * 10.2, 6.6, s > 0 ? 0 : Math.PI, false).multiply(mx(1.3, 0, 0))); cl.add(o); X.b.size; } });
    const bn = clothMesh(16, 2.1, slogan(tr('GEÇEN ÖDER, GEÇMEYEN DE ÖDER!'), '#1f5fa8', '#ffffff'), 22, 0.16); bn.applyMatrix4(frame(dOfZ(-60), 0, 27, 0, false).multiply(mx(0, 0, 1.9))); cl.add(bn); group.add(cl);
    group.traverse(o => { if (o.matrixAutoUpdate) o.updateMatrix(); if (o !== group) o.matrixAutoUpdate = false; });
    return { group, casters, dome, env };
}
export function buildRoad(scene) {
    const w = W0 = W0 || make(); scene.add(w.group, w.dome); scene.environment = w.env; scene.background = null; scene.fog = new THREE.Fog('#c3d8e8', 260, 1750);
    bakeStatic(G.renderer, w.casters, SUN, { x0: -40, x1: 400, z0: 430, z1: -830, h: 104, D: 760 }, COARSE ? 1024 : 2048, COARSE ? 2048 : 4096); LOOK.uExpo.value = 0.95;
    scene.onBeforeRender = (r, s, cam) => { lookFrame(cam); w.dome.position.setFromMatrixPosition(cam.matrixWorld); };
    return w;
}
export const roadTime = t => { T.value = t % 1000; };
