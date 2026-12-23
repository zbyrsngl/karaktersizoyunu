// HIRHIZ 3D — 9. bölümün dünyası: karlı zirvelerin arasında soğuk, güneşli bir sonbahar sabahı. Taş evli dağ köyü → kayalık geçit
// (çamlar, sarı melezler, uçurumlardan akan dereler, şelaleler, mağaralar) → tepedeki kamp. Oyunun ölçüleri ve çarpışmaları
// world.js / streets.js / mountain.js'te kalır; burası yalnız görünen yüzü kurar. Bir kez kurulur, bölüm yeniden açılınca aynısı kullanılır.
import * as THREE from '../vendor/three.module.min.js';
import { G } from './state.js?v=1.41';
import { bakeSky, skyDome, rockTexture } from './canyon.js?v=1.41';
import { makeSmoke } from './jets.js?v=1.41';
import { LOOK, bakeStatic, patchLook, lookFrame } from './look.js?v=1.41';
import { slot, camBox, camBoxes, Paint, Mesher, materials, std, ground, GLASSW, foliageMat, addAll, mx, CYL, CYL6, SPH, rr, pick, reseed, rnd as R, T, HQ } from './taksim.js?v=1.41';
import { frame, quad, roof, faces, spruceGeo, needleTex } from './ciftlik.js?v=1.41';
import { heightAt } from './mountain.js?v=1.41';
import { soft } from './sculpt.js?v=1.41';

const COARSE = matchMedia('(pointer: coarse)').matches;
const SUN = new THREE.Vector3(-0.50, 0.66, 0.56).normalize();
const HW = 8, EXT = 100, TOP = 14, SQUARE = -184, END = -236, WATER = -2.35;
const PITS = [-37.75, -71.75, -107.75, -143.75], RAVINE = 1.55;
export const CAMPS = [[1, -16], [-1, -66], [1, -104], [-1, -140]], CAVES = [[-1, -40.5], [1, -86], [-1, -128], [1, -170]];
const FALLS = [1, -1, 1, -1];   // şelalenin olduğu yan (her uçurumda)

// ------------------------------------------------------------------ ARAZİ
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const L = new Float32Array(65536); { let s = 90210; for (let i = 0; i < 65536; i++) { s = (Math.imul(s, 1664525) + 1013904223) | 0; L[i] = (s >>> 8) / 16777216; } }
const at = (x, y) => L[((x * 157) ^ (y * 4129)) & 65535];
const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x, y, o = 3) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * (n2(x + i * 31, y) - 0.5); x *= 2.03; y *= 2.03; a *= 0.5; } return s * 2; };   // yaklaşık -1..1
const ridge = (x, y, o = 4) => { let s = 0, a = 0.55, w = 1; for (let i = 0; i < o; i++) { const r = 1 - Math.abs(n2(x + i * 17, y + i * 9) * 2 - 1), q = r * r; s += a * q * w; w = Math.min(1, q * 1.6); x *= 2.1; y *= 2.1; a *= 0.5; } return s; };
const PROF = [[-9, 0], [0, 0], [1.0, 1.9], [2.2, 6.0], [3.4, 7.6], [6.2, 8.6], [7.4, 12.6], [9.4, 15.4], [13, 16.8], [15, 22], [21, 25], [30, 31], [50, 39], [90, 50], [180, 60]];
const prof = q => { if (q <= 0) return 0; for (let i = 2; i < PROF.length; i++) if (q < PROF[i][0]) { const a = PROF[i - 1], b = PROF[i]; return a[1] + (b[1] - a[1]) * (q - a[0]) / (b[0] - a[0]); } return 60; };
const bump = (z, c, r, e) => 1 - ss(r, r + e, Math.abs(z - c));
const campAt = (s, z) => CAMPS.reduce((m, [q, c]) => q === s ? Math.max(m, bump(z, c - 2, 7.5, 5)) : m, 0);
const caveAt = (s, z) => CAVES.reduce((m, [q, c]) => q === s ? Math.max(m, bump(z, c, 2.6, 3)) : m, 0);
function shelfW(s, z) {   // yolun kenarından kayaya kadar olan pay
    let w = 3.6 + n2(z / 13 + s * 40, 3.3) * 6.5; const c = campAt(s, z); w += (Math.max(w, 11.5) - w) * c; const v = caveAt(s, z); w += (4.4 - w) * v;
    return w + (40 - w) * ss(13, 27, z);
}
function cliff(x, z) {
    const s = x < 0 ? -1 : 1, a = Math.abs(x), d = a - HW, w = shelfW(s, z), k = 1 - 0.75 * Math.max(campAt(s, z), caveAt(s, z));
    let q = d - w + fbm(x / 9 + 5, z / 9, 3) * 3.4 * ss(1, 5, d) * k; q += (n2(z / 4.6 + s * 9, x / 22) - 0.5) * 2.6 * ss(0, 2, q);
    let h = prof(q) * (0.74 + 0.55 * n2(z / 31 + s * 70, 1.5)) + fbm(x / 4.2, z / 4.2, 3) * 1.5 * ss(0.4, 4, q);
    h += ridge(x / 58 + 3, z / 58) * 34 * (1 - Math.exp(-Math.max(0, q - 14) / 60)) + fbm(x / 13, z / 13, 3) * 5 * ss(10, 30, q);
    if (z < 14) h += (0.10 + n2(x / 2.3, z / 2.3) * 0.34 * k) * ss(0.4, 3.5, d) * (1 - campAt(s, z)) + d * 0.02 * (1 - campAt(s, z));
    if (z > EXT + 40) h += (1 - Math.exp(-(z - EXT - 40) / 40)) * (16 + ridge(x / 58, z / 58) * 40);
    for (const p of PITS) { const e = Math.abs(z - p); if (e < 3.4) { const c = 1 - ss(RAVINE, RAVINE + 1.3, e); h = h + (-3.1 + n2(x, z) * 0.3 - h) * c * (1 - ss(w - 0.6, w + 1.2, d)); } }
    return h;
}
// Bütün bölümün yüksekliği (kamera da bunu okur). Yürünen meydanda mountain.js ile birebir aynıdır
export function landAt(x, z) {
    const a = Math.abs(x);
    if (z > SQUARE) { if (a <= HW) return 0.02; const h = cliff(x, z), k = ss(-170, SQUARE, z); return h + (heightAt(x, SQUARE) + Math.max(0, h - 8) * ss(20, 34, a) - h) * (1 - k > 0 ? 1 - ss(SQUARE, -170, z) : 0); }
    const o = Math.max(ss(19, 33, a), ss(-END + 3, -END + 22, -z)), h = heightAt(x, z); if (o <= 0) return h;
    const q = Math.max(a - 22, -z + END - 6, 0); return h + o * (Math.max(0, cliff(a < 30 ? Math.sign(x || 1) * 30 : x, z) - 14) * ss(20, 40, a) * 0.6 + (1 - Math.exp(-q / 26)) * (10 + ridge(x / 46 + 9, z / 46) * 42) + fbm(x / 8, z / 8, 3) * 2.4);
}

// ------------------------------------------------------------------ KAYA / TOPRAK / KAR MALZEMESİ (dünya konumundan; örnekli kayalar da aynı)
let RT = null; const rockTex = () => RT || (RT = rockTexture());
function rockMat(o = {}) {
    const m = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.95, metalness: 0, envMapIntensity: 0.55, ...o.mat });
    m.onBeforeCompile = sh => {
        sh.uniforms.tR = { value: rockTex() };
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aK; varying vec2 vK; varying vec3 vW, vWN;').replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
mat4 wm=modelMatrix;
#ifdef USE_INSTANCING
wm=modelMatrix*instanceMatrix;
#endif
vWN=mat3(wm)*(objectNormal/vec3(dot(wm[0].xyz,wm[0].xyz),dot(wm[1].xyz,wm[1].xyz),dot(wm[2].xyz,wm[2].xyz))); vK=aK;`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(wm*vec4(transformed,1.)).xyz;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tR; varying vec2 vK; varying vec3 vW, vWN; vec3 gN; float gR;').replace('#include <map_fragment>', `
{ vec3 wn=normalize(vWN), b=pow(abs(wn),vec3(5.)); b/=b.x+b.y+b.z;
  vec4 X=texture2D(tR,vW.zy*.17), Y=texture2D(tR,vW.xz*.17), Z=texture2D(tR,vW.xy*.17), t=X*b.x+Y*b.y+Z*b.z;
  vec3 g=vec3(0.,X.g-.5,X.r-.5)*b.x+vec3(Y.r-.5,0.,Y.g-.5)*b.y+vec3(Z.r-.5,Z.g-.5,0.)*b.z; float hi=t.b;
${COARSE ? '' : `  vec4 X2=texture2D(tR,vW.zy*.71+.3), Y2=texture2D(tR,vW.xz*.71+.3), Z2=texture2D(tR,vW.xy*.71+.3), t2=X2*b.x+Y2*b.y+Z2*b.z; g+=.7*(vec3(0.,X2.g-.5,X2.r-.5)*b.x+vec3(Y2.r-.5,0.,Y2.g-.5)*b.y+vec3(Z2.r-.5,Z2.g-.5,0.)*b.z); hi=hi*.62+t2.b*.38;`}
  vec4 B=texture2D(tR,vW.xz*.021+vW.y*.013); float far=smoothstep(60.,260.,length(vViewPosition));
  float st=sin(vW.y*1.15+B.a*9.+hi*2.)*.5+.5;
  vec3 rock=mix(vec3(.085,.078,.072),vec3(.46,.42,.365),smoothstep(.12,.85,hi)); rock*=mix(vec3(1.),vec3(1.12,.94,.76),st*.75); rock*=mix(.72,1.2,B.b); rock=mix(rock,rock*vec3(.72,.80,.62),smoothstep(.62,.8,B.a)*.5);
  vec3 grass=mix(vec3(.075,.085,.022),vec3(.36,.27,.085),smoothstep(.2,.8,hi*.6+B.a*.45)); grass=mix(grass,vec3(.13,.17,.04),smoothstep(.5,.75,B.b)*.55);
  vec3 dirt=mix(vec3(.095,.066,.043),vec3(.36,.275,.19),smoothstep(.15,.85,hi));
  float flatk=smoothstep(.70,.88,wn.y+(hi-.5)*.22), gr=flatk*${(o.grass ?? 1).toFixed(2)}*(1.-smoothstep(30.,52.,vW.y+B.a*14.));
  vec3 c=mix(rock,grass,gr); c=mix(c,dirt,clamp(vK.y*smoothstep(.35,.6,vK.y+(hi-.5)*.7),0.,1.)*smoothstep(.45,.7,wn.y));
  float am=smoothstep(4.,${(o.snowY ?? 46).toFixed(1)},vW.y)+(B.a-.5)*.9+(hi-.5)*.28+${(o.snow ?? 0).toFixed(2)}-vK.y*.5, sn=smoothstep(.42,.56,am)*smoothstep(mix(.62,.40,smoothstep(20.,90.,vW.y)),mix(.78,.60,smoothstep(20.,90.,vW.y)),wn.y+(hi-.5)*.2);
  c=mix(c,vec3(.80,.86,.95)*(.88+hi*.2),sn); g*=mix(1.,.3,sn);
  c*=1.-.72*clamp(vK.x,0.,1.); diffuseColor.rgb*=c; gR=mix(.94,.55,sn); vec3 k=g*${(o.bump ?? 2.6).toFixed(2)}*mix(1.,.55,flatk)*(1.-far*.4); gN=normalize(wn-(k-wn*dot(k,wn))); }`)
            .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);');
        patchLook(sh);
    };
    m.customProgramCacheKey = () => 'dag' + JSON.stringify(o); return m;
}
// Izgara ağ: h(x, z) yükseklik; köşelere oyuk karartması ve patika payı yazılır
function gridMesh(xs, zs, h, path, mat, skip) {
    const nx = xs.length, nz = zs.length, H = new Float32Array(nx * nz), P = new Float32Array(nx * nz * 3), K = new Float32Array(nx * nz * 2), I = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const o = j * nx + i, y = h(xs[i], zs[j]); H[o] = y; P[o * 3] = xs[i]; P[o * 3 + 1] = y; P[o * 3 + 2] = zs[j]; }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const o = j * nx + i; let ao = 0; for (const r of [2, 5]) for (const [p, q] of [[r, 0], [-r, 0], [0, r], [0, -r]]) { const a = Math.min(nx - 1, Math.max(0, i + p)), b = Math.min(nz - 1, Math.max(0, j + q)), D = Math.hypot(xs[a] - xs[i], zs[b] - zs[j]) || 1, t = Math.max(0, (H[b * nx + a] - H[o]) / D); ao += t / Math.hypot(1, t) / 8; }
        K[o * 2] = Math.min(0.9, ao * 1.35); K[o * 2 + 1] = path(xs[i], zs[j]);
        if (i < nx - 1 && j < nz - 1 && !(skip && skip(xs[i], xs[i + 1], zs[j], zs[j + 1]))) I.push(o, o + 1, o + nx, o + 1, o + nx + 1, o + nx);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.BufferAttribute(K, 2)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}
function land(group, M9) {
    const half = []; for (let x = 0; x <= 24; x++) half.push(x); for (let x = 25.2, k = 1.2; x < 215; x += k, k *= COARSE ? 1.12 : 1.07) half.push(x); const xs = [...half.slice(1).reverse().map(v => -v), ...half];
    const zs = new Set(); for (let z = SQUARE; z >= -256; z--) zs.add(z); for (let z = -257.5, k = 1.5; z > -430; z -= k, k *= 1.08) zs.add(z); for (let z = SQUARE + 1; z < 22; z += COARSE ? 1.5 : 1) zs.add(z); for (let z = 23; z < EXT + 45; z += 3) zs.add(z); for (let z = EXT + 48, k = 4; z < 330; z += k, k *= 1.12) zs.add(z);
    PITS.forEach(p => [-2.9, -2.2, -RAVINE, 0, RAVINE, 2.2, 2.9].forEach(e => zs.add(p + e))); const Z = [...zs].sort((a, b) => b - a);
    const path = (x, z) => { const a = Math.abs(x), s = x < 0 ? -1 : 1; if (z > SQUARE) { const w = (n2(x / 3, z / 3) - 0.5) * 0.7; return Math.max(1 - ss(8.6, 11.5, a) + w * 0.6, ss(8, 20, z) * (1 - ss(34, 48, a)), campAt(s, z) * (1 - ss(17, 20, a))) * 0.95; } const c = Math.sin(z * 0.16) * 2.2; return Math.max(0, 1 - ss(1.6, 4.6, Math.abs(x - c * ss(SQUARE, -200, -z * -1)) + (n2(x / 2, z / 2) - 0.5) * 2.5)) * (1 - ss(-END - 2, -END + 4, -z)); };
    const cut = Math.max(1, Z.findIndex(z => z <= -80)), one = (a, m) => { const g = gridMesh(xs, a, landAt, path, m, (x0, x1, z0, z1) => x0 >= -HW && x1 <= HW && z1 >= SQUARE && z0 <= EXT + 45); group.add(g); return g; };
    return [one(Z.slice(0, cut + 1), M9.land), one(Z.slice(cut), M9.land)];
}
function peaks(group, mat) {   // ufuktaki karlı zirveler (halka)
    const na = COARSE ? 150 : 260, us = [0, 26, 55, 88, 124, 163, 205, 250, 298, 350, 410, 480], nu = us.length, P = [], K = [], I = [];
    for (let i = 0; i <= na; i++) us.forEach((u, j) => { const a = i / na * 6.28319, r = 285 + u, x = Math.cos(a) * r, z = -90 + Math.sin(a) * (r + 60), k = Math.sin(Math.min(1, u / 300) * Math.PI * 0.5), A = i === na ? 0 : i / na * 6.28319, X = Math.cos(A) * r, Zz = Math.sin(A) * r; P.push(x, -20 + k * (62 + ridge(X / 120 + 20, Zz / 120 + 20, 5) * 235 + fbm(X / 40, Zz / 40, 3) * 14), z); K.push(0, 0); });
    for (let i = 0; i < na; i++) for (let j = 0; j < nu - 1; j++) { const a = i * nu + j, b = a + nu; I.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 2)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); if (g.attributes.normal.getY(5) < 0) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) { const t = x[i]; x[i] = x[i + 1]; x[i + 1] = t; } g.computeVertexNormals(); }
    const m = new THREE.Mesh(g, mat); group.add(m); return m;
}
function rockGeo(sd, det) {   // kırık yüzlü kaya
    const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, pl = []; reseed(sd); for (let i = 0; i < 9; i++) pl.push([new THREE.Vector3(rr(-1, 1), rr(-0.8, 1), rr(-1, 1)).normalize(), rr(0.62, 0.9)]);
    const v = new THREE.Vector3(), nr = new Float32Array(p.count * 3), f = q => { let r = 1.05; for (const [n, d] of pl) { const c = q.dot(n); if (c > 0.01) r = Math.min(r, d / c); } return r * (1 + (n2(q.x * 3 + sd, q.y * 3 + q.z * 2) - 0.5) * 0.16); }, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), t = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); t.set(Math.abs(v.y) < 0.9 ? 0 : 1, Math.abs(v.y) < 0.9 ? 1 : 0, 0).cross(v).normalize(); const w = new THREE.Vector3().crossVectors(v, t), e = 0.12; a.copy(v).multiplyScalar(f(v)); b.copy(v).addScaledVector(t, e).normalize(); b.multiplyScalar(f(b)); c.copy(v).addScaledVector(w, e).normalize(); c.multiplyScalar(f(c)); b.sub(a); c.sub(a); b.cross(c).normalize(); if (b.dot(v) < 0) b.negate(); nr.set([b.x, b.y, b.z], i * 3); p.setXYZ(i, a.x, a.y, a.z); }
    g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); g.deleteAttribute('uv'); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2)); return g;
}

// ------------------------------------------------------------------ KÖY VE YOL MALZEMELERİ
let M = null, K = null, M9 = null;
const PEP = new THREE.SphereGeometry(1, 6, 4);
function rubble(p, W, H, base) {   // moloz taş duvar: düzensiz taşlar, derz
    for (let y = 0; y < H;) { const h = rr(26, 44), hh = Math.min(h, H - y); let x = 0; while (x < W) { const w = Math.min(rr(34, 78), W - x), k = rr(0.72, 1.16), c = pick(base).map(v => Math.min(255, v * k) | 0); p.path(g => { const e = 4, q = () => rr(-3, 3); g.moveTo(x + e + q(), y + e); g.lineTo(x + w - e + q(), y + e + q()); g.lineTo(x + w - e, y + hh - e + q()); g.lineTo(x + e, y + hh - e + q()); g.closePath(); }, `rgb(${c})`, 140 + R() * 70, 0.9); x += w; } y += hh; }
}
function mats() {
    if (K) return K;
    HQ.mats(); M = materials(); const S = COARSE ? 512 : 1024, st = [[158, 148, 132], [138, 130, 120], [172, 158, 136], [124, 118, 112], [150, 134, 114]];
    {   // dağ yolu: tekerlek izleri, çakıl, taşlar (u yolun eni)
        const p = new Paint(S, S, '#7d6650', 120, 0.96); for (let i = 0; i < 240; i++) { p.C.globalAlpha = 0.16; p.path(g => g.ellipse(R() * S, R() * S, 20 + R() * 70, 14 + R() * 60, R() * 3, 0, 7), pick(['#5a4735', '#97806a', '#6a5440', '#a48d74']), null, null); p.C.globalAlpha = 1; }
        [0.2, 0.33, 0.67, 0.8].forEach(u => { for (let y = -10; y < S; y += 6) { const x = u * S + Math.sin(y / S * 6.283) * S * 0.012; p.C.globalAlpha = 0.3; p.H.globalAlpha = 0.5; p.rect(x - S * 0.022, y, S * 0.044, 7, '#4a3a2b', 74, null); p.C.globalAlpha = p.H.globalAlpha = 1; if (R() < 0.3) p.rect(x - S * 0.019, y, S * rr(0.01, 0.038), 2, null, 62, null); } });
        for (let i = 0; i < (COARSE ? 1300 : 3600); i++) { const r = (1 + Math.pow(R(), 6) * 7) * S / 1024, x = R() * S, y = R() * S, k = rr(0.55, 0.92); p.path(g => g.ellipse(x, y, r, r * rr(0.6, 0.95), R() * 3, 0, 7), `rgb(${168 * k | 0},${156 * k | 0},${140 * k | 0})`, 128 + r * 10, 0.9); }
        M.trail = ground(p.noise(0.16, 0.2, S / 10, 26).mats(2.8), 0.12);
    }
    M.stoneW = [0, 1, 2].map(i => { const p = new Paint(512, 512, '#6e6255', 60, 0.98); rubble(p, 512, 512, st); if (i < 2) (i ? [96, 316] : [196]).forEach(x => { const w = i ? 100 : 120, y = 150, h = 176; p.rect(x - 16, y - 20, w + 32, h + 38, '#5a3d26', 205, 0.8); GLASSW(p, x, y, w, h, 2, 3); p.rect(x - 28, y + h + 14, w + 56, 16, '#c3b7a2', 235, 0.85); p.rect(x - 32, y - 40, w + 64, 24, '#6b4a30', 225, 0.85); [x - 62, x + w + 18].forEach(X => { p.rect(X, y - 12, 44, h + 24, i ? '#3f6b6e' : '#456a8a', 200, 0.75); for (let q = 0; q < 3; q++) p.rect(X + 14 * q + 13, y - 12, 2, h + 24, '#243840', 150, null); [16, h - 18].forEach(Y => p.rect(X, y + Y, 44, 9, '#2c4a58', 225, null)); }); }); p.rect(0, 0, 512, 12, '#5a3d26', 170, 0.85); return std(p.noise(0.1, 0.16, 64, 14).mats(3.0, { vertexColors: true })); });
    { const p = new Paint(512, 512, '#d9d6cf', 128, 0.55); for (let i = 0; i < 32; i++) for (let q = 0; q < 16; q++) p.rect(i * 16 + q, 0, 1, 512, null, 128 + Math.sin(q / 16 * 6.283) * 90, null); for (let i = 0; i < 260; i++) { p.C.globalAlpha = 0.14; const x = R() * 512, y = R() * 512; p.rect(x, y, rr(3, 26), rr(40, 200), pick(['#8a4a24', '#a86a3c', '#6c4a34', '#ffffff']), null, null); p.C.globalAlpha = 1; } [0, 256].forEach(y => { p.rect(0, y, 512, 4, '#77706a', 60, null); for (let i = 0; i < 16; i++) p.rect(i * 32 + 6, y + 12, 5, 5, '#5c5550', 220, null); }); M.tin = std(p.noise(0.05, 0.1, 64, 0).mats(2.0, { vertexColors: true })); }
    M.trunk = std({ map: M.wood.map, normalMap: M.bark.normalMap, color: new THREE.Color(0.85, 0.85, 0.8), roughness: 0.95 }); M.bark9 = std({ map: M.wood.map, normalMap: M.bark.normalMap, color: '#5d4836', roughness: 1 });
    M.beam = std({ map: M.wood.map, normalMap: M.wood.normalMap, vertexColors: true, color: new THREE.Color(1.45, 1.55, 1.6), roughness: 0.9 }); M.rag = std({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
    M9 = { land: rockMat({}), peak: rockMat({ snowY: 70, snow: 0.45, bump: 3.4, grass: 0.5 }), rock: rockMat({ grass: 0.25, bump: 2.4, snow: -0.1 }) };
    return K = { ...M, dirt: rockMat({ grass: 0, snow: -9 }) };
}
const ALIAS = { shingle: 'tin', white8: 'beam', siding: 'stoneW:2' };
class DM extends Mesher { get(k) { return super.get(ALIAS[k] || k); } }

// ------------------------------------------------------------------ KÖY
const ROOFC = ['#8c4a38', '#7d8488', '#96604a', '#6d7a72', '#a3a5a4', '#7b3d30'];
function house(S, x0, x1, z0, z1, fl, front, sm) {   // taş ev: ahşap balkon, saç çatı, baca, odun yığını
    const h = fl * 3.1, col = pick(['#ffffff', '#efe6d8', '#dcd6cc', '#f3e4cc']), k = 'stoneW:' + (R() * 2 | 0), ax = R() < 0.5 ? 'x' : 'z', H = rr(1.7, 2.5); faces(S, k, x0, x1, z0, z1, 0, h, col, 3.1, 3.1); roof(S, x0, x1, z0, z1, h, H, ax, pick(ROOFC), 'stoneW:2', col, 0.65); camBox(x0, x1, z0, z1, h + H * 0.7); camBox(x0 - 0.75, x1 + 0.75, z0 - 0.75, z1 + 0.75, h + H * 0.5, h - 0.6);
    [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].forEach(([x, z]) => S.box('ashlar', x - 0.17, x + 0.17, 0, h, z - 0.17, z + 0.17, '#cfc4b0', 1.2));
    const cx = x0 + (x1 - x0) * rr(0.25, 0.4), cz = z0 + (z1 - z0) * rr(0.25, 0.4); S.box('stoneW:2', cx - 0.35, cx + 0.35, h, h + H + 0.9, cz - 0.35, cz + 0.35, '#c9bca8', 2); S.box('ashlar', cx - 0.45, cx + 0.45, h + H + 0.9, h + H + 1.05, cz - 0.45, cz + 0.45, '#8f867a', 1); if (sm && R() < 0.75) sm.push([cx, h + H + 1.2, cz]);
    if (!front) return; const X = front !== 'Z', f = front === 'X' ? x1 : front === 'x' ? x0 : z1, a = X ? z0 : x0, b = X ? z1 : x1, F = frame(S, front, f), m = (a + b) / 2 + rr(-1, 1);
    F.B('ashlar', m - 0.75, m + 0.75, 0, 2.55, 0, 0.1, '#bdb09a', 1.2); F.B('wood', m - 0.55, m + 0.55, 0.06, 2.35, 0.1, 0.16, pick(['#7a4a2a', '#4d6b6a', '#8a3b2a', '#5c5a3a']), 1); F.B('ashlar', m - 0.8, m + 0.8, 0, 0.14, 0, 0.5, '#a89d8c', 1); F.B('iron', m + 0.36, m + 0.42, 1.0, 1.2, 0.16, 0.2);
    if (fl > 1) {   // ahşap balkon
        const p = a + 0.4, q = b - 0.4, y = 3.1; F.B('wood', p, q, y - 0.16, y, 0, 1.25, '#9a7350', 1.4); for (let i = 0; i <= 3; i++) { const u = p + 0.1 + i * (q - p - 0.2) / 3; F.B('beam', u - 0.07, u + 0.07, y, y + 2.55, 1.1, 1.24, '#b39a7e', 1); const A = F.P(u, y - 0.6, 0.05), B = F.P(u, y - 0.12, 1.0), d = new THREE.Vector3(...B).sub(new THREE.Vector3(...A)), l = d.length(); S.geo('beam', new THREE.BoxGeometry(0.1, l, 0.1), new THREE.Matrix4().compose(new THREE.Vector3(...A).addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), new THREE.Vector3(1, 1, 1)), '#9c8468'); }
        F.B('beam', p, q, y + 0.98, y + 1.06, 1.12, 1.22, '#b39a7e', 1); for (let u = p + 0.2; u < q; u += 0.2) F.B('beam', u - 0.02, u + 0.02, y, y + 1.0, 1.15, 1.19, '#bda388', 1); const y1 = y + 2.55; quad(S, 'tin', F.P(p - 0.2, y1, 1.5), F.P(q + 0.2, y1, 1.5), F.P(q + 0.2, y1 + 0.45, 0), F.P(p - 0.2, y1 + 0.45, 0), F.n(0.3, 0.95), (q - p) / 3, 0.5, pick(ROOFC)); quad(S, 'beam', F.P(p - 0.2, y1 - 0.03, 1.5), F.P(q + 0.2, y1 - 0.03, 1.5), F.P(q + 0.2, y1 + 0.42, 0), F.P(p - 0.2, y1 + 0.42, 0), F.n(-0.3, -0.95), 3, 1, '#9c8468');
        if (R() < 0.7) { const c = pick([['#a8322a', '#e8d9b8', '#2f4a7a'], ['#7a2a4a', '#d8a03a', '#e9e0cc']]), u = rr(p + 0.6, q - 2.4), w = 1.5; c.concat(c).forEach((q2, i) => F.B('rag', u + i * w / 6, u + (i + 1) * w / 6, y + 0.12, y + 1.08, 1.225, 1.245, q2, 1)); }   // korkuluğa asılı kilim
        const o = p + 0.4; for (let i = 0; i < 14; i++) S.geo('rag', PEP, mx(...F.P(o + (i % 3) * 0.07, y1 - 0.25 - i * 0.07, 1.1), 0, 0.05, 0.075, 0.05), i % 2 ? '#b3261c' : '#c9462a'); camBoxF(F, p, q, 1.6, y + 3.1, y - 0.3); if (X) [0.25, 0.5, 0.75].forEach(k => slot(f, y, p + (q - p) * k, front === 'X' ? 1 : -1, 0.7, 1.15)); if (X && fl > 2) [0.3, 0.7].forEach(k => slot(f, 6.2, a + (b - a) * k, front === 'X' ? 1 : -1, 0.6, 0.4, true));
    }
    if (R() < 0.8) { const u0 = m > (a + b) / 2 ? a + 0.4 : b - 2.6; for (let y = 0; y < 5; y++) for (let i = 0; i < 11 - (y % 2); i++) { const c = F.P(u0 + 0.1 + i * 0.2 + (y % 2) * 0.1, 0.1 + y * 0.175, 0.32); S.geo('beam', CYL6, X ? mx(c[0], c[1], c[2], 0, 0.1, 0.5, 0.1, 0, Math.PI / 2) : mx(c[0], c[1], c[2], 0, 0.1, 0.5, 0.1, Math.PI / 2), pick(['#d3ab78', '#b98d5a', '#ab9070', '#c79c68'])); } }
}
function camBoxF(F, a, b, o, h, y) { const p = F.P(a - 0.3, 0, 0), q = F.P(b + 0.3, 0, o); camBox(Math.min(p[0], q[0]), Math.max(p[0], q[0]), Math.min(p[2], q[2]), Math.max(p[2], q[2]), h, y); }
function lookout(S, x, z, y) {   // kütük gözetleme kulesi: döşeme y'de (çarpışması level9.js solids)
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { S.geo('trunk', CYL, mx(x + a * 0.92, y / 2 - 0.1, z + b * 0.92, 0, 0.13, y - 0.1, 0.13)); }); S.box('wood', x - 1.1, x + 1.1, y - 0.1, y, z - 1.1, z + 1.1, '#b08a60', 1.3); [-1, 1].forEach(s => { S.geo('trunk', CYL6, mx(x, y - 0.2, z + s * 0.92, 0, 0.1, 2.3, 0.1, 0, Math.PI / 2)); S.geo('trunk', CYL6, mx(x + s * 0.92, y - 0.2, z, 0, 0.1, 2.3, 0.1, Math.PI / 2)); for (const q of [-1, 1]) { S.geo('beam', CYL6, mx(x, y / 2, z + s * 0.98, 0, 0.055, 2.9, 0.055, 0, q * 0.68), '#ab9070'); S.geo('beam', CYL6, mx(x + s * 0.98, y / 2, z, 0, 0.055, 2.9, 0.055, q * 0.68), '#98805f'); } });
    [-0.3, 0.3].forEach(q => S.geo('beam', CYL6, mx(x - 1.32, y / 2, z + q, 0, 0.045, y + 0.5, 0.045, 0, -0.14), '#ab9070')); for (let i = 0; i < 7; i++) S.geo('beam', CYL6, mx(x - 1.5 + i * 0.055, 0.35 + i * 0.4, z, 0, 0.032, 0.7, 0.032, Math.PI / 2), '#a07c52'); camBox(x - 1.2, x + 1.2, z - 1.2, z + 1.2, y + 0.05, y - 0.4);
}

// ------------------------------------------------------------------ BİTKİLER, SU
function trees(group, casters, list, kinds, lm) {
    const cells = new Map(); list.forEach(t => { const k = t[4] + ':' + Math.floor(t[2] / 55); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(t); }); const c = new THREE.Color();
    cells.forEach((l, k) => { const q = kinds[+k[0]], a = new THREE.InstancedMesh(q.wood, M.bark9, l.length), b = new THREE.InstancedMesh(q.leaves, lm[+k[0]], l.length); l.forEach(([x, y, z, s, t], i) => { const m = mx(x, y - 0.15, z, R() * 6.28, s, s * rr(0.95, 1.25), s); a.setMatrixAt(i, m); b.setMatrixAt(i, m); b.setColorAt(i, t % 2 ? c.setHSL(rr(0.07, 0.14), 0.3, rr(0.72, 0.95)) : c.setHSL(rr(0.28, 0.45), 0.18, rr(0.72, 1))); }); [a, b].forEach(o => { o.computeBoundingSphere(); o.receiveShadow = true; group.add(o); casters.push(o); }); });
}
function tufts(group, blocked) {   // sararmış dağ otları
    const P = [], N = [], C = [], I = []; for (let i = 0; i < 9; i++) { const a = R() * 6.28, r = rr(0, 0.12), x = Math.cos(a) * r, z = Math.sin(a) * r, h = rr(0.2, 0.5), w = 0.016, o = P.length / 3; P.push(x - Math.sin(a) * w, 0, z + Math.cos(a) * w, x + Math.sin(a) * w, 0, z - Math.cos(a) * w, x + Math.cos(a) * h * 0.55, h, z + Math.sin(a) * h * 0.55); N.push(0, 1, 0, 0, 1, 0, 0, 1, 0); C.push(0.3, 0.26, 0.12, 0.3, 0.26, 0.12, 1, 0.86, 0.5); I.push(o, o + 1, o + 2, o, o + 2, o + 1); }
    const g = new THREE.BufferGeometry(); [['position', P], ['normal', N], ['color', C]].forEach(([k, v]) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3))); g.setIndex(I); const m = foliageMat({ vertexColors: true, color: '#c2a45c' }, '.09*position.y*3.'), out = [], per = COARSE ? 170 : 480;
    const add = (fx, x, z) => { const im = new THREE.InstancedMesh(g, m, per); let c = 0; for (let i = 0; i < per; i++) { const [a, b, s] = fx(); const y = landAt(a, b); if (blocked(a, b) || Math.abs(landAt(a + 0.5, b) - y) > 0.45 || y < -0.3) continue; im.setMatrixAt(c++, mx(a, y - 0.03, b, R() * 6.28, s)); } im.count = c; im.computeBoundingSphere(); im.receiveShadow = true; group.add(im); out.push({ o: im, x, z }); };
    for (let z = 12; z > SQUARE + 6; z -= 16) [-1, 1].forEach(s => add(() => { const u = R(); return [s * (8.9 + u * u * 9), z - R() * 16, rr(0.7, 1.5)]; }, s * 11, z - 8)); for (let i = 0; i < 6; i++) add(() => [(i % 2 ? 1 : -1) * rr(1, 19), SQUARE - 2 - Math.floor(i / 2) * 18 - R() * 18, rr(0.5, 1.1)], (i % 2 ? 1 : -1) * 9, SQUARE - 10 - Math.floor(i / 2) * 18);
    return out;
}
const WV = 'varying vec3 w; varying vec2 vU; void main(){ w=position; vU=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }';
function streams(group, sky) {   // uçurumların dibindeki dereler ve şelaleler
    const V = [], U = [], I = [], FV = [], FU = [], FI = [], falls = [];
    PITS.forEach((p, i) => { const s = FALLS[i], xf = s * (HW + shelfW(s, p) + 0.9), xe = -s * (HW + shelfW(-s, p) + 1.5), n = 26, o = V.length / 3; for (let k = 0; k <= n; k++) { const x = xf + (xe - xf) * k / n; V.push(x, WATER, p - 2.4, x, WATER, p + 2.4); U.push(Math.abs(x - xf), 0, Math.abs(x - xf), 1); if (k < n) { const a = o + k * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
        const h = 7.2, q = FV.length / 3, m = 14; for (let k = 0; k <= m; k++) { const t = k / m, y = h + (WATER - h) * t, x = xf + s * (1.5 * Math.pow(1 - t, 2.2) - 0.55), wd = 0.75 + t * 0.55; FV.push(x, y, p - wd, x - s * 0.18, y, p, x, y, p + wd); FU.push(0, y, 0.5, y, 1, y); if (k < m) { const a = q + k * 3; FI.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4); } } falls.push([xf - s * 0.5, WATER, p]); });
    const mk = (v, u, i, fs, tr) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: tr, depthWrite: !tr, uniforms: { t: T, r: { value: rockTex() }, s: { value: sky } }, vertexShader: WV, fragmentShader: fs })); group.add(m); return m; };
    mk(V, U, I, `uniform sampler2D r,s; uniform float t; varying vec3 w; varying vec2 vU; vec3 sk(vec3 d){ return texture2D(s,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),2.).rgb; }
        void main(){ vec3 V=normalize(cameraPosition-w); vec2 f=vec2(vU.x,w.z); vec4 a=texture2D(r,vec2(f.x*.11-t*.22,f.y*.16)), b=texture2D(r,vec2(f.x*.29-t*.43,f.y*.31+.4)); vec2 q=((a.rg-.5)+(b.rg-.5)*.8)*.75; vec3 N=normalize(vec3(q.x,1.,q.y)), R=reflect(-V,N); R.y=abs(R.y)+.05; float k=.04+.96*pow(1.-max(dot(N,V),0.),4.); vec3 c=mix(mix(vec3(.022,.085,.085),vec3(.07,.21,.20),b.b),sk(normalize(R)),clamp(k,0.,1.)*.8);
        float e=abs(vU.y-.5)*2., fo=smoothstep(.60,.78,b.b*.55+a.b*.45+smoothstep(5.,0.,vU.x)*.35+smoothstep(.62,.85,e)*.14); c=mix(c,vec3(.86,.93,.96),fo*.85); gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        }`, false);
    mk(FV, FU, FI, `uniform sampler2D r; uniform float t; varying vec3 w; varying vec2 vU; void main(){ float a=texture2D(r,vec2(vU.x*.55+w.x*.02,vU.y*.09+t*.55)).b, b=texture2D(r,vec2(vU.x*1.3,vU.y*.21+t*.95)).b; float k=a*.55+b*.55, e=smoothstep(0.,.28,vU.x)*smoothstep(1.,.72,vU.x); float o=smoothstep(.22,.62,k+e*.35-.18); vec3 c=mix(vec3(.35,.52,.58),vec3(.93,.97,1.),smoothstep(.4,.75,k)); gl_FragColor=vec4(c,o*min(1.,e*1.6)*smoothstep(7.3,6.4,w.y));
        #include <colorspace_fragment>
        }`, true).renderOrder = 2;
    const n = COARSE ? 26 : 60, a = new Float32Array(n * PITS.length * 3), o = new Float32Array(a.length); for (let i = 0; i < n * PITS.length; i++) { a.set(falls[i % PITS.length], i * 3); o.set([R(), R(), R()], i * 3); }   // şelalenin serpintisi
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('aR', new THREE.BufferAttribute(o, 3)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: T }, vertexShader: 'attribute vec3 aR; uniform float t; varying float a; void main(){ float k=fract(t*(.35+aR.z*.3)+aR.x); vec3 p=position+vec3((aR.x-.5)*2.4,k*2.4*(1.-k*.4)+aR.y*.4,(aR.y-.5)*3.2+(aR.z-.5)*k*1.5); a=(1.-k)*smoothstep(0.,.15,k); vec4 v=viewMatrix*vec4(p,1.); gl_PointSize=min(90.,(260.+k*520.)/-v.z); gl_Position=projectionMatrix*v; }', fragmentShader: 'varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(.9,.95,1.,a*.16*smoothstep(.5,.05,d)); }' })); m.frustumCulled = false; m.renderOrder = 3; group.add(m);
}
// Alev: kameraya dönen, gürültüyle yalayan ateş
export function flames(list) {   // [x, y, z, boy]
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(list.flat()), 4)); g.instanceCount = list.length;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: T, r: { value: rockTex() } }, vertexShader: 'attribute vec4 aP; varying vec2 u; varying float h; void main(){ u=vec2(position.x+.5,position.y); h=aP.x*3.1+aP.z; vec3 r=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]); r=normalize(r); gl_Position=projectionMatrix*viewMatrix*vec4(aP.xyz+r*position.x*aP.w*.95+vec3(0.,position.y*aP.w*1.35,0.),1.); }', fragmentShader: 'uniform float t; uniform sampler2D r; varying vec2 u; varying float h; void main(){ float n=texture2D(r,vec2(u.x*.22+h,u.y*.2-t*.32)).b*.65+texture2D(r,vec2(u.x*.5-h,u.y*.42-t*.6)).b*.45; float x=abs(u.x-.5+(n-.5)*.35*u.y)*2.; float s=1.-x*(1.05+u.y*1.1)-u.y*.92+(n-.5)*.95; float a=smoothstep(.02,.42,s)*smoothstep(0.,.08,u.y+.05); vec3 c=mix(vec3(1.,.20,.02),vec3(1.,.82,.32),smoothstep(.12,.7,s)); gl_FragColor=vec4(c*a*1.25,a); }' }));
    m.frustumCulled = false; m.renderOrder = 5; return m;
}

// ------------------------------------------------------------------ KURULUM
let W0 = null;
function make(J) {
    camBoxes.length = 0; mats(); reseed(1938); const group = new THREE.Group(), S = new DM(), casters = [], smoke = [];
    const flat = (k, x0, x1, z0, z1, uw, vh, y) => S.quad(k, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0], uw, vh, '#fff', 0, -z0 / 16);
    const SEG = [[EXT + 45, -36], [-39.5, -70], [-73.5, -106], [-109.5, -142], [-145.5, SQUARE]]; SEG.forEach(([a, b]) => flat('trail', -HW, HW, a, b, 1, (a - b) / 16, 0.004)); J.forEach(j => { const a = j.s * HW, b = j.s * (HW + j.len); S.quad('trail', [Math.min(a, b), 0.026, j.z + j.hw], [Math.max(a, b), 0.026, j.z + j.hw], [Math.max(a, b), 0.026, j.z - j.hw], [Math.min(a, b), 0.026, j.z - j.hw], [0, 1, 0], j.len / 16, j.hw / 8, '#fff', 0.1, 0.3); });
    casters.push(...land(group, M9)); peaks(group, M9.peak);
    // --- köy: taş evler, elektrik direkleri, çeşme ---
    [-1, 1].forEach(s => { const gaps = J.filter(j => j.s === s).map(j => [j.z + j.hw + 0.3, j.z - j.hw - 0.3]); let z = EXT + 24; while (z > 17) { const g = gaps.find(([a, b]) => z <= a && z > b); if (g) { z = g[1]; continue; } const bl = gaps.filter(([a]) => a < z).sort((p, q) => q[0] - p[0])[0], lim = bl ? bl[0] : 16; let e = z - rr(7, 9.5); if (e < lim + 4.5) e = lim; if (z - e < 3.4) { z = e - 0.01; continue; } const a = s * (HW + rr(1.9, 2.7)), b = s * (HW + 2.5 + rr(7.5, 9)); house(S, Math.min(a, b), Math.max(a, b), e + 0.55, z - 0.55, R() < 0.3 ? 1 : R() < 0.75 ? 2 : 3, s < 0 ? 'X' : 'x', smoke); z = e; } });
    house(S, -13, -1.2, EXT + 27, EXT + 36, 2, null, smoke); house(S, 1.2, 13, EXT + 28, EXT + 37, 3, null, smoke);
    J.forEach(j => { for (const q of [1, -1]) { let x = HW + 12.5; while (x < HW + j.len + 2) { const l = rr(7, 9), a = j.s * x, b = j.s * (x + l), c = j.z + q * (j.hw + 0.5), d = j.z + q * (j.hw + 8); house(S, Math.min(a, b), Math.max(a, b), Math.min(c, d), Math.max(c, d), 2, null, smoke); x += l + 1; } } const a = j.s * (HW + j.len + 1.6), b = a + j.s * 8; for (let i = 0; i < 3; i++) house(S, Math.min(a, b), Math.max(a, b), j.z - 11 + i * 7.4, j.z - 4.4 + i * 7.4, 2, j.s > 0 ? 'x' : 'X', smoke); });
    const poles = []; for (let z = EXT + 10, i = 0; z > 6; z -= 17, i++) { const s = -1, x = s * 8.7; if (J.some(j => j.s === s && Math.abs(j.z - z) < j.hw + 0.8)) z -= 4; S.geo('trunk', CYL6, mx(x, 3.6, z, 0, 0.12, 7.2, 0.12)); S.box('beam', x - 0.9, x + 0.9, 6.5, 6.62, z - 0.06, z + 0.06, '#7a5a3c', 1); [-0.75, 0, 0.75].forEach(q => S.geo('plain', CYL6, mx(x + q, 6.72, z, 0, 0.05, 0.18, 0.05), '#d8dde0')); poles.push([x, z]); }
    poles.slice(1).forEach(([x, z], i) => { const [a, b] = poles[i]; [-0.75, 0, 0.75].forEach(q => { let p = null; for (let k = 0; k <= 7; k++) { const t = k / 7, v = new THREE.Vector3(a + q + (x - a) * t, 6.8 - Math.sin(t * 3.1416) * 0.55, b + (z - b) * t); if (p) { const d = v.clone().sub(p), l = d.length(); S.geo('iron', new THREE.CylinderGeometry(0.014, 0.014, l, 3), new THREE.Matrix4().compose(p.clone().addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1))); } p = v; } }); });
    // --- geçit: gözetleme kuleleri, mağara tahkimatı, köprü kalasları ---
    [-50, -120].forEach(z => lookout(S, -4.5, z, 2.8));
    CAVES.forEach(([s, z]) => { const x = s * (HW + 4.2); camBox(Math.min(s * 11.5, s * 16), Math.max(s * 11.5, s * 16), z - 3.9, z + 3.9, 5.2); [-1.55, 1.55].forEach(q => S.geo('trunk', CYL, mx(x, 1.6, z + q, 0, 0.2, 3.4, 0.2, 0, -s * 0.05))); S.geo('trunk', CYL, mx(x + s * 0.05, 3.25, z, 0, 0.21, 4.1, 0.21, Math.PI / 2)); for (let i = 1; i < 4; i++) { S.geo('trunk', CYL6, mx(x + s * i * 0.9, 1.6, z - 1.35, 0, 0.13, 3.2, 0.13)); S.geo('trunk', CYL6, mx(x + s * i * 0.9, 1.6, z + 1.35, 0, 0.13, 3.2, 0.13)); } S.geo('iron', CYL6, mx(x - s * 0.15, 2.72, z, 0, 0.015, 0.7, 0.015)); S.geo('warm', CYL6, mx(x - s * 0.15, 2.3, z, 0, 0.09, 0.2, 0.09)); S.geo('iron', CYL6, mx(x - s * 0.15, 2.43, z, 0, 0.12, 0.06, 0.12)); });
    { const g = new THREE.BufferGeometry(), V = [], I = []; CAVES.forEach(([s, z]) => { const x = s * (HW + 4.45), o = V.length / 3; V.push(x, 0, z - 1.6, x, 0, z + 1.6, x, 3.2, z + 1.6, x, 3.2, z - 1.6); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I); group.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#060504', side: THREE.DoubleSide }))); }
    // --- kayalar: yol kenarı taş duvarı, yamaç dibindeki iri kayalar, dere taşları, yolda küçük taşlar ---
    const G1 = [5, 11, 23].map(q => rockGeo(q, COARSE ? 2 : 4)), G2 = [rockGeo(31, COARSE ? 1 : 2), rockGeo(47, COARSE ? 1 : 2)], big = [], small = [], put = (l, x, y, z, a, b, c, t) => l.push([mx(x, y, z, R() * 6.28, a, b, c, t ? rr(-t, t) : 0, t ? rr(-t, t) : 0), z]), gapJ = (s, z) => J.some(j => j.s === s && Math.abs(j.z - z) < j.hw + 0.35), nearC = (l, s, z, r) => l.some(([q, c]) => q === s && Math.abs(c - z) < r);
    [-1, 1].forEach(s => { for (let z = EXT + 26; z > SQUARE + 0.3; z -= rr(0.5, 0.72) * (COARSE ? 1.35 : 1)) { if (gapJ(s, z) || PITS.some(p => Math.abs(z - p) < 1.75)) continue; const k = 0.8 + n2(z / 5, s * 7) * 0.5, q = COARSE ? 1.3 : 1; put(small, s * (HW + 0.34 + rr(-0.05, 0.08)), 0.17, z, rr(0.34, 0.44) * q, rr(0.26, 0.36), rr(0.32, 0.42) * q, 0.2); if (n2(z / 7, s * 3 + 9) > 0.3) put(small, s * (HW + 0.33 + rr(-0.05, 0.05)), 0.17 + 0.36 * k, z + rr(-0.2, 0.2), rr(0.26, 0.36) * q, rr(0.17, 0.25) * k, rr(0.28, 0.38) * q, 0.25); } });
    for (let z = 10; z > SQUARE + 2; z -= rr(1.4, 3.2)) [-1, 1].forEach(s => { const w = shelfW(s, z); if (campAt(s, z) > 0.3 || nearC(CAVES, s, z, 3.4) || PITS.some(p => Math.abs(z - p) < 4)) return; const x = s * (HW + w + rr(-0.9, 1.6)), k = rr(0.6, 1.7); if (Math.abs(x) - k < 9) return; put(big, x, landAt(x, z) + k * 0.15, z, k * rr(0.9, 1.4), k * rr(0.6, 1.0), k * rr(0.9, 1.4), 0.3); if (Math.abs(x) < 17) camBox(x - k * 1.05, x + k * 1.05, z - k * 1.05, z + k * 1.05, landAt(x, z) + k); for (let i = 0; i < 3; i++) { const X = s * rr(9.3, 9 + w), q = rr(0.1, 0.35), Z = z + rr(-1.5, 1.5); if (PITS.some(p => Math.abs(Z - p) < 2.6)) continue; put(small, X, landAt(X, Z) + q * 0.2, Z, q * 1.2, q * 0.8, q, 0.4); } });
    for (let i = 0; i < 70; i++) { const s = i % 2 ? 1 : -1, z = rr(-300, 5), x = s * rr(20, 48), k = rr(1, 3), y0 = landAt(x, z); if (Math.hypot(landAt(x + 1, z) - y0, landAt(x, z + 1) - y0) > 1.1) continue; put(big, x, landAt(x, z) + k * 0.1, z, k * 1.2, k * 0.9, k, 0.4); }
    CAVES.forEach(([s, z]) => { for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI, k = rr(0.75, 1.15); put(big, s * (HW + 4.9 + rr(0, 0.4)), 0.3 + Math.sin(a) * 3.7, z + Math.cos(a) * 2.7, k, k * 0.95, k, 0.5); } });
    { const y = heightAt(0, -234.3); for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI, k = rr(0.85, 1.35); put(big, Math.cos(a) * 3.5, y + 0.5 + Math.sin(a) * 4.5, -236.1, k, k, 1.3, 0.4); } }
    PITS.forEach((p, i) => { for (let k = 0; k < 46; k++) { const x = rr(-14, 14), e = k % 2 ? 1 : -1, q = rr(0.18, 0.5); put(k % 5 ? small : big, x, WATER - 0.05 + rr(-0.1, 0.1), p + e * rr(1.05, 1.7), q * 1.2, q * 0.8, q, 0.4); } [-1, 1].forEach(s => { [-1, 1].forEach(e => { put(big, s * 9.0, -0.3, p + e * 2.45, 0.75, 0.62, 0.6, 0.3); put(big, s * 10.9, -0.2, p + e * 2.5, 0.9, 0.75, 0.75, 0.3); }); }); const s = FALLS[i], xf = s * (HW + shelfW(s, p) + 1.3); [[-1.5, 6.2], [1.5, 6.0], [-1.7, 3.6], [1.7, 3.3], [-1.6, 0.8], [1.7, 0.6]].forEach(([dz, y]) => put(big, xf + s * 0.5, y, p + dz, 1.0, 1.15, 0.85, 0.4)); });
    for (let i = 0; i < (COARSE ? 130 : 300); i++) { const z = rr(SQUARE, EXT), q = rr(0.03, 0.1); if (!PITS.some(p => Math.abs(z - p) < 2.1)) put(small, rr(-HW, HW), q * 0.3, z, q * 1.3, q * 0.8, q, 0.4); }
    for (let i = 0; i < 110; i++) { const x = rr(-17.5, 17.5), z = rr(-235, SQUARE - 3), q = rr(0.06, 0.24); put(small, x, heightAt(x, z) + q * 0.2, z, q * 1.3, q * 0.8, q, 0.4); }
    [[big, G1, 70], [small, G2, 50]].forEach(([l, gs, zc]) => { const cells = new Map(); l.forEach(([m, z], i) => { const k = (i % gs.length) + ':' + Math.floor(z / zc); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(m); }); cells.forEach((a, k) => { const o = new THREE.InstancedMesh(gs[+k[0]], M9.rock, a.length); a.forEach((m, i) => o.setMatrixAt(i, m)); o.computeBoundingSphere(); o.receiveShadow = true; group.add(o); casters.push(o); }); });
    // --- ağaçlar: koyu ladinler ve sararmış melezler ---
    const sp = [], ok = (x, z) => { const y = landAt(x, z), g = Math.hypot(landAt(x + 0.8, z) - y, landAt(x, z + 0.8) - y) / 0.8; return g < 1.15 && y > -0.2 && !PITS.some(p => Math.abs(z - p) < 3 && Math.abs(x) < 24); }, far = (x, z, r) => !sp.some(q => Math.hypot(q[0] - x, q[2] - z) < r);
    for (let i = 0; i < 2600 && sp.length < (COARSE ? 170 : 330); i++) { const s = R() < 0.5 ? 1 : -1, z = rr(-268, 12), ar = z < SQUARE, a = ar ? rr(19.5, 50) : 14.8 + Math.pow(R(), 1.4) * 38, x = s * a; if (!ar && a < 21 && (campAt(s, z) > 0.2 || nearC(CAVES, s, z, 5))) continue; if (z > 6 && a < 40) continue; const y = landAt(x, z); if (y > 44 || !ok(x, z) || !far(x, z, a < 18 ? 3.8 : 2.6)) continue; sp.push([x, y, z, rr(0.55, 1.15) * (a < 16.5 ? 0.8 : 1), R() < 0.2 ? 1 : 0]); }
    for (let i = 0; i < 240; i++) { const s = R() < 0.5 ? 1 : -1, z = rr(18, 170), x = z > 128 ? rr(-60, 60) : s * rr(46, 84), y = landAt(x, z); if (z > 128 && Math.abs(x) < 20 && z < 142) continue; if (ok(x, z) && far(x, z, 3.4) && y < 48) sp.push([x, y, z, rr(0.7, 1.25), R() < 0.25 ? 1 : 0]); }
    const kinds = [spruceGeo(COARSE ? 6 : 9), spruceGeo(COARSE ? 6 : 8)], nt = needleTex(['#3d5540', '#486149', '#2f4535', '#55705a']), lt = needleTex(['#a87f36', '#bb9446', '#93692a', '#c7a55c']), lm = [foliageMat({ map: nt, alphaTest: 0.38 }, '.03'), foliageMat({ map: lt, alphaTest: 0.38 }, '.04')]; reseed(404); trees(group, casters, sp, kinds, lm);
    {   // uzak yamaçlarda orman: basit iki katlı külahlar
        const g = new Mesher(); g.geo('x', new THREE.ConeGeometry(1, 2.4, 6, 1, true), mx(0, 1.9, 0)); g.geo('x', new THREE.ConeGeometry(0.72, 2.0, 6, 1, true), mx(0, 3.3, 0)); M.x = M.x || std({ vertexColors: true }); const q = g.meshes()[0].geometry; [[1], [-1]].forEach(([s]) => { const l = []; for (let i = 0; i < 4200 && l.length < (COARSE ? 420 : 1100); i++) { const z = rr(-400, 260), a = rr(46, 190), x = s * a, y = landAt(x, z), gr = Math.hypot(landAt(x + 1.5, z) - y, landAt(x, z + 1.5) - y) / 1.5; if (y < 66 + n2(x / 20, z / 20) * 16 && gr < 1.7 && n2(x / 26 + 5, z / 26) > 0.34) l.push([x, y, z]); } const o = new THREE.InstancedMesh(q, std({ roughness: 1 }), l.length), c = new THREE.Color(); l.forEach(([x, y, z], i) => { const k = rr(1.5, 2.9); o.setMatrixAt(i, mx(x, y - 0.8, z, R() * 6, k, k * rr(1, 1.4), k)); o.setColorAt(i, c.set(R() < 0.22 ? pick(['#a87a26', '#b98a34']) : pick(['#24382a', '#2c4430', '#1f3126', '#354c34']))); }); o.computeBoundingSphere(); group.add(o); });
    }
    const skip = new Set(['trail', 'warm']); S.meshes().forEach(m => { group.add(m); if (!skip.has(m.userData.k)) casters.push(m); });
    const blocked = (x, z) => (z > SQUARE && (campAt(x < 0 ? -1 : 1, z) > 0.4 || Math.abs(x) < 8.8)) || PITS.some(p => Math.abs(z - p) < 2.8), cull = tufts(group, blocked);
    const sky = bakeSky(G.renderer, SUN, 0.12), dome = skyDome(sky), pm = new THREE.PMREMGenerator(G.renderer), env = pm.fromEquirectangular(sky).texture; pm.dispose(); streams(group, sky);
    {   // savrulan tek tük kar taneleri ve sarı iğneler (kamerayla gelir)
        const n = COARSE ? 90 : 200, a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) a[i] = R(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); const o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: T }, vertexShader: 'uniform float t; varying float a; varying vec3 c; void main(){ vec3 s=vec3(34.,12.,34.), p=position*s+vec3(t*1.6+sin(t*.8+position.x*40.)*.6,-t*(.55+position.y*.5),t*.5+cos(t*.7+position.z*40.)*.6), q=cameraPosition; p=mod(p-q+s*.5,s)+q-s*.5; float l=length(p-q); a=smoothstep(17.,8.,l)*smoothstep(.6,2.,l); c=position.x>.82?vec3(.95,.70,.22):vec3(1.); vec4 v=viewMatrix*vec4(p,1.); gl_PointSize=min(9.,(26.+position.z*22.)/-v.z); gl_Position=projectionMatrix*v; }', fragmentShader: 'varying float a; varying vec3 c; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(c,a*.85*smoothstep(.5,.2,d)); }' })); o.frustumCulled = false; group.add(o);
    }
    {   // tepede süzülen kartallar
        const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.5, 0, 0, 0.45, -1.1, 0, -0.1, -1.1, 0, -0.1, 0, 0, 0.45, -1.2, 0, 0.25, -1.1, 0, -0.1, -1.2, 0, 0.25, -2.3, 0, 0.3, 0, 0, 0.45, 0, 0, -0.5, 1.1, 0, -0.1, 0, 0, 0.45, 1.1, 0, -0.1, 1.2, 0, 0.25, 1.2, 0, 0.25, 1.1, 0, -0.1, 2.3, 0, 0.3, -0.12, 0, 0.3, 0.12, 0, 0.3, 0, 0, 1.1], 3)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array([10, 34, -60, 0, -14, 40, -130, 2, 6, 46, -230, 4, -20, 38, 40, 1]), 4)); g.instanceCount = 4;
        const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: T }, vertexShader: 'attribute vec4 aB; uniform float t; void main(){ float a=t*.22+aB.w*1.7, f=sin(t*3.+aB.w*5.)*max(0.,sin(t*.5+aB.w))*.35+.16; vec3 p=position; p.y=abs(p.x)*f; float c=cos(a),s=sin(a); p=vec3(p.x*c+p.z*s,p.y+p.x*.25,-p.x*s+p.z*c)*.8; gl_Position=projectionMatrix*viewMatrix*vec4(aB.xyz+vec3(-c*20.,sin(a*.7)*3.,s*20.)+p,1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(.10,.08,.07,1.); }' })); o.frustumCulled = false; group.add(o);
    }
    group.traverse(o => { o.updateMatrix(); if (o !== group) o.matrixAutoUpdate = false; });
    return { group, casters, dome, env, cull, smoke, boxes: camBoxes.splice(0) };
}
// Kapışma alanındaki siper kayalar: üstü düz, çarpışma kutusuyla aynı boy. list: [x, y0, z, en, boy, derinlik]
export function coverRocks(scene, list) {
    mats(); const m9 = M9.rock; list.forEach(([x, y0, z, w, h, d], i) => { const g = soft(0.36, COARSE ? 22 : 36, COARSE ? 16 : 26), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const X = p.getX(k), Y = p.getY(k), Z = p.getZ(k), n = 1 + (fbm(X * 2.6 + i * 7, Y * 2.6 + Z * 3.1, 3)) * 0.12; p.setXYZ(k, X * n * 1.05, Y > 0.4 ? Math.min(0.5, Y) : Y * n, Z * n * 1.05); } g.computeVertexNormals(); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2)); const o = new THREE.Mesh(g, m9); o.position.set(x, y0 + h / 2, z); o.scale.set(w, h, d); o.castShadow = o.receiveShadow = true; scene.add(o); });
}
export const DAG = {
    ...HQ, sunDir: SUN, mats: () => mats(),
    build(scene, Wd) {
        const w = W0 = W0 || make(Wd.plan.junctions); Wd.camBoxes = w.boxes; scene.add(w.group, w.dome); scene.environment = w.env; scene.background = null; Wd.cull.push(...w.cull.map(c => ({ ...c, far: COARSE ? 40 : 60 })));
        bakeStatic(G.renderer, w.casters, SUN, { x0: -34, x1: 34, z0: 112, z1: -262, h: 24 }, COARSE ? 1024 : 1536, 4096); LOOK.uExpo.value = 0.92;
        scene.onBeforeRender = (r, s, cam) => { lookFrame(cam); w.dome.position.setFromMatrixPosition(cam.matrixWorld); };
        const sm = makeSmoke(scene, 0), p = new THREE.Vector3(), v = new THREE.Vector3(), C = [0.62, 0.64, 0.68]; let t = 0; Wd.fires = Wd.fires || [];
        Wd.movers.push((dt, time) => { T.value = time % 1000; sm.update(dt); if ((t -= dt) > 0) return; t = 0.22; const c = G.player.pos; for (const l of [w.smoke, Wd.fires]) for (const [x, y, z] of l) if (Math.abs(z - c.z) < 62 && Math.random() < 0.55) sm.emit(p.set(x, y, z), v.set(0.35 + Math.random() * 0.3, 0.7 + Math.random() * 0.3, 0.1), 0.35, 2.6, 5, C, 0.13); });
    }
};
