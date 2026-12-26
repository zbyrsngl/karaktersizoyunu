// HIRHIZ 3D — 1. bölümün dünyası: İstiklal Caddesi (tarihî cepheler, nostaljik tramvay) → Gezi Parkı (çınarlar, çimen, çadırlar)
// → Taksim Meydanı (Cumhuriyet Anıtı, pankartlı AKM, otel kulesi, kilise). Oyunun ölçüleri ve çarpışmaları world.js / streets.js'te
// kalır; burası yalnızca görünen yüzü kurar. Dokular kodla çizilir (renk + yükseklikten kabartma + pürüz); her şey malzemeye göre
// birleştirilir (az çizim). Bir kez kurulur, bölüm yeniden açılınca aynısı kullanılır.
import * as THREE from '../vendor/three.module.min.js';
import { G } from './state.js?v=1.50';
import { canvasTex, fitText } from './util.js?v=1.50';
import { tr } from './i18n.js?v=1.50';
import { bakeSky, bakeEnv, skyDome } from './canyon.js?v=1.50';
import { makeSmoke } from './jets.js?v=1.50';
import { crowd, poseCycle, looks, HOLD } from './decor.js?v=1.50';
import { buildSides, inSide } from './gezi_sahne.js?v=1.50';
import { bakeStatic, patchLook, lookFrame, roundGeo } from './look.js?v=1.50';

const COARSE = matchMedia('(pointer: coarse)').matches;
export const SUN = new THREE.Vector3(0.40, 0.66, 0.62).normalize();
const PARK = 22, SQUARE = -184, END = -236;      // cadde | park | meydan sınırları (z)
export const T = { value: 0 };                           // rüzgâr saati

export const reseed = v => { seed = v; };
export { R as rnd };
let seed = 77; const R = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const rr = (a, b) => a + R() * (b - a), pick = a => a[Math.floor(R() * a.length)];

// ------------------------------------------------------------------ DOKU ATÖLYESİ
// Aynı anda üç tuvale çizer: renk, yükseklik (kabartma) ve pürüz/metal
export class Paint {
    constructor(w, h, c = '#888', ht = 128, rough = 0.8) {
        this.w = w; this.h = h;
        [this.C, this.H, this.O] = [0, 1, 2].map(() => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k.getContext('2d', { willReadFrequently: true }); });
        this.rect(0, 0, w, h, c, ht, rough);
    }
    set(c, h, r, m = 0) { if (c) this.C.fillStyle = c; if (h !== null && h !== undefined) this.H.fillStyle = `rgb(${h | 0},${h | 0},${h | 0})`; if (r !== null && r !== undefined) this.O.fillStyle = `rgb(0,${r * 255 | 0},${m * 255 | 0})`; this.f = [c, h, r]; }
    rect(x, y, w, h, c, ht, r, m) { this.set(c, ht, r, m); [this.C, this.H, this.O].forEach((g, i) => { if (this.f[i] !== null && this.f[i] !== undefined) g.fillRect(x, y, w, h); }); }
    path(fn, c, ht, r, m) { this.set(c, ht, r, m); [this.C, this.H, this.O].forEach((g, i) => { if (this.f[i] !== null && this.f[i] !== undefined) { g.beginPath(); fn(g); g.fill(); } }); }
    // piksel gürültüsü: ince kum + iri lekeler (sarar)
    noise(fine, big, cell = 32, hAmp = 0) {
        const { w, h } = this, gx = Math.max(1, Math.round(w / cell)), gy = Math.max(1, Math.round(h / cell)), L = Array.from({ length: gx * gy }, () => R() * 2 - 1), L2 = Array.from({ length: gx * gy * 16 }, () => R() * 2 - 1);
        const val = (A, nx, ny, x, y) => { const X = x / w * nx, Y = y / h * ny, i = X | 0, j = Y | 0, f = X - i, g = Y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = (p, q) => A[(q % ny) * nx + (p % nx)]; return (a(i, j) * (1 - u) + a(i + 1, j) * u) * (1 - v) + (a(i, j + 1) * (1 - u) + a(i + 1, j + 1) * u) * v; };
        const I = this.C.getImageData(0, 0, w, h), d = I.data, K = this.H.getImageData(0, 0, w, h), e = K.data;
        for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) {
            const n = val(L, gx, gy, x, y) * 0.6 + val(L2, gx * 4, gy * 4, x, y) * 0.4, k = 1 + (Math.random() * 2 - 1) * fine + n * big;
            d[o] *= k; d[o + 1] *= k; d[o + 2] *= k; if (hAmp) { const q = e[o] + ((Math.random() * 2 - 1) * 0.5 + n) * hAmp; e[o] = e[o + 1] = e[o + 2] = q; }
        }
        this.C.putImageData(I, 0, 0); if (hAmp) this.H.putImageData(K, 0, 0);
        return this;
    }
    mats(strength = 2, opt = {}) {
        const { w, h } = this, S = this.H.getImageData(0, 0, w, h).data, out = new Uint8Array(w * h * 4), at = (x, y) => S[(((y + h) % h) * w + (x + w) % w) * 4];
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const nx = (at(x - 1, y) - at(x + 1, y)) / 255 * strength, ny = (at(x, y + 1) - at(x, y - 1)) / 255 * strength, l = Math.hypot(nx, ny, 1), o = ((h - 1 - y) * w + x) * 4;
            out[o] = 127.5 + nx / l * 127; out[o + 1] = 127.5 - ny / l * -127 * -1; out[o + 2] = 127.5 + 127 / l; out[o + 3] = 255;
            out[o + 1] = 127.5 + ny / l * 127;
        }
        const wrap = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
        const map = wrap(new THREE.CanvasTexture(this.C.canvas)); map.colorSpace = THREE.SRGBColorSpace;
        const nm = wrap(new THREE.DataTexture(out, w, h)); nm.magFilter = THREE.LinearFilter; nm.minFilter = THREE.LinearMipmapLinearFilter; nm.generateMipmaps = true; nm.needsUpdate = true;
        const orm = wrap(new THREE.CanvasTexture(this.O.canvas));
        return { map, normalMap: nm, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, ...opt };
    }
}
export const std = o => new THREE.MeshStandardMaterial({ envMapIntensity: 0.5, ...o });
// iri lekeli zemin: döşemenin tekrarı göze batmasın
export function ground(o, wet = 0) {
    const m = std(o);
    m.onBeforeCompile = sh => {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGW=(modelMatrix*vec4(position,1.)).xz;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vGW; float gh(vec2 p){ p=fract(p*vec2(.1031,.1130)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*97.); }
float gn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y); }`)
            .replace('#include <map_fragment>', `#include <map_fragment>
float gM=gn(vGW*.13)*.5+gn(vGW*.43+7.)*.32+gn(vGW*1.7)*.18; diffuseColor.rgb*=mix(.66,1.22,gM);`)
            .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor=mix(roughnessFactor,.16,${wet.toFixed(2)}*smoothstep(.56,.68,gn(vGW*.22+31.)*.7+gn(vGW*.9)*.3));`);
        patchLook(sh);
    };
    m.envMapIntensity = 0.32; m.customProgramCacheKey = () => 'ground' + wet;
    return m;
}

// Gece pencereler yanar: camın yeri metal kanalından bulunur, her pencere kendi rengini ve parlaklığını alır (off: yanmama oranı; 'map': vitrin)
export function litGlass(m, off = 0.55) {
    m.onBeforeCompile = sh => {
        sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if(uNight>.5){ float gm=smoothstep(.4,.6,texture2D(metalnessMap,vMetalnessMapUv).b), po=lkPow((uCamW*vec4(-vViewPosition,1.)).z);   // po: elektrik var mı (kesintide pencereler lambalarıyla birlikte yanar, karanlıkta tek tük mum ışığı)
${off === 'map' ? 'totalEmissiveRadiance+=po*gm*diffuseColor.rgb*(diffuseColor.rgb*2.6+.35);' : `vec2 cl=floor(vMapUv*${m.userData.sub || '1.'}); vec3 vq=floor(vColor.rgb*32.+.5); vec3 h3=fract(vec3(cl.x+vq.r*7.,cl.y+vq.g*5.,cl.x+vq.b*3.)*.1031); h3+=dot(h3,h3.yzx+33.33); float hh=fract((h3.x+h3.y)*h3.z);   // renk yuvarlanır: yoksa camlarda çizgi çizgi gürültü olur

vec3 wc=mix(vec3(1.,.55,.22),mix(vec3(1.,.80,.52),vec3(.62,.78,1.),step(.93,fract(hh*17.3))),fract(hh*7.7));
totalEmissiveRadiance+=gm*(po*step(${typeof off === 'number' ? off.toFixed(2) : '.5'},hh)*wc*(.35+fract(hh*13.1)*.95)*(.35+diffuseColor.rgb*1.1)+(1.-po)*step(${off === 0.6 ? '.985' : '.94'},fract(hh*5.71))*vec3(.26,.10,.02)*(.25+fract(hh*31.7)*.75));`}
}`);
        patchLook(sh);
    };
    m.customProgramCacheKey = () => 'glass' + off + (m.userData.sub || '');
    return m;
}
// ------------------------------------------------------------------ MALZEMELER
let M = null;
export function materials() {
    if (M) return M;
    M = {};
    const S = COARSE ? 512 : 1024;
    {   // cadde ve meydan: gri granit plakalar (4 m)
        const p = new Paint(S, S, '#5e5b57', 60, 0.95), n = 8, m = 5, cw = S / m, ch = S / n;
        for (let y = 0; y < n; y++) for (let x = -1; x < m; x++) { const k = 128 + R() * 46 | 0, w = R() < 0.3 ? 6 : 0, X = x * cw + (y % 2) * cw / 2; p.rect(X + 2, y * ch + 2, cw - 4, ch - 4, `rgb(${k + w},${k + w * 0.4 | 0},${k - 7})`, 150 + R() * 30, 0.62 + R() * 0.2); }
        for (let i = 0; i < 70; i++) { p.C.globalAlpha = 0.16; p.path(g => g.arc(R() * S, R() * S, 2 + R() * 7, 0, 7), pick(['#2a2825', '#3b3732']), null, null); p.C.globalAlpha = 1; }
        M.granite = ground(p.noise(0.13, 0.12, S / 16, 14).mats(2.2), 0.8);
    }
    {   // park yolu: iç içe geçen kiremit rengi / gri parke
        const p = new Paint(S, S, '#4a443d', 50, 0.95), n = 16, b = S / n;
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x += 2) { const o = y % 2 ? b : 0, k = R(), c = (Math.floor(y / 4) % 2 ? [150, 112, 92] : [146, 138, 124]).map(v => v * (0.82 + k * 0.32) | 0); [0, -S].forEach(q => p.rect(x * b + o + 2 + q, y * b + 2, b * 2 - 4, b - 4, `rgb(${c})`, 150 + k * 40, 0.8)); }
        for (let i = 0; i < 90; i++) { p.C.save(); p.C.translate(R() * S, R() * S); p.C.rotate(R() * 6); p.C.fillStyle = pick(['#8a6a2f', '#6f7a34', '#a5803a', '#5c4a26']); p.C.beginPath(); p.C.ellipse(0, 0, S * 0.009, S * 0.005, 0, 0, 7); p.C.fill(); p.C.restore(); }
        M.path = ground(p.noise(0.14, 0.16, S / 16, 16).mats(2.4), 0.35);
    }
    {   // çimen
        const p = new Paint(512, 512, '#4a5a26', 110, 0.95);
        for (let i = 0; i < 9000; i++) { const x = R() * 512, y = R() * 512, l = 5 + R() * 9, a = R() * 6.28; p.C.strokeStyle = pick(['#3b4c1d', '#55682a', '#647a33', '#748238', '#33431a', '#7d7a3f']); p.C.lineWidth = 1 + R(); p.C.beginPath(); p.C.moveTo(x, y); p.C.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); p.C.stroke(); }
        M.lawn = ground(p.noise(0.12, 0.25, 64, 30).mats(1.6));
    }
    {   // toprak (çukurların yanı, inşaat)
        const p = new Paint(512, 512, '#5b4029', 120, 1);
        for (let i = 0; i < 260; i++) { const k = R(); p.path(g => g.ellipse(R() * 512, R() * 512, 3 + k * 11, 2 + k * 8, R() * 3, 0, 7), pick(['#7a6146', '#4a3320', '#8c775c', '#66492f']), 150 + k * 80, 0.95); }
        M.dirt = ground(p.noise(0.2, 0.3, 64, 40).mats(3));
    }
    {   // yontma taş (pahlı bloklar): kaide, sütun, duvar
        const p = new Paint(512, 512, '#6b6458', 60, 0.95);
        for (let y = 0; y < 4; y++) for (let x = -1; x < 2; x++) { const k = 0.88 + R() * 0.2, X = x * 256 + (y % 2) * 128; p.rect(X + 4, y * 128 + 4, 248, 120, `rgb(${198 * k | 0},${188 * k | 0},${168 * k | 0})`, 165 + R() * 20, 0.85); }
        M.ashlar = std(p.noise(0.09, 0.14, 64, 16).mats(2.4, { vertexColors: true }));
    }
    {   // düz sıva / taş: silmeler, balkonlar (köşe renkli)
        const p = new Paint(256, 256, '#e6e2da', 128, 0.85); M.plain = std(p.noise(0.05, 0.1, 64, 12).mats(1, { vertexColors: true }));
    }
    {   // tuğla (raflar, kırılabilir tuğlalar)
        const p = new Paint(512, 512, '#8f8578', 60, 0.95);
        for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { const k = 0.75 + R() * 0.45; p.rect(x * 128 + (y % 2) * 64 + 5, y * 64 + 5, 118, 54, `rgb(${158 * k | 0},${78 * k | 0},${52 * k | 0})`, 170 + R() * 35, 0.85); }
        M.brick = std(p.noise(0.14, 0.16, 32, 26).mats(2.6));
    }
    {   // ahşap
        const p = new Paint(512, 512, '#7a5836', 130, 0.8);
        for (let i = 0; i < 4; i++) { const k = 0.8 + R() * 0.4; p.rect(0, i * 128 + 3, 512, 122, `rgb(${140 * k | 0},${101 * k | 0},${62 * k | 0})`, 160, 0.78); for (let j = 0; j < 26; j++) { p.C.strokeStyle = `rgba(50,30,14,${0.1 + R() * 0.25})`; p.H.strokeStyle = 'rgba(70,70,70,0.5)'; const y = i * 128 + 8 + R() * 112; [p.C, p.H].forEach(g => { g.lineWidth = 1 + R() * 1.5; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + 6, 340, y - 6, 512, y); g.stroke(); }); } }
        M.wood = std(p.noise(0.08, 0.12, 64, 10).mats(1.6, { vertexColors: true }));
    }
    {   // çınar kabuğu: soyulan yeşil-gri-krem yamalar
        const p = new Paint(256, 512, '#9a9478', 128, 0.9);
        for (let i = 0; i < 150; i++) { const x = R() * 256, y = R() * 512, w = 10 + R() * 26, h = 16 + R() * 40, c = pick(['#b9b49a', '#7e7a5f', '#6d6a55', '#a59f84', '#c9c4ad', '#878b69']), H = 100 + R() * 90; for (const ox of [0, -256, 256]) p.path(g => { for (let a = 0; a < 7; a++) { const t = a / 7 * 6.28, q = 0.65 + ((a * 37 + i * 13) % 10) / 22; g.lineTo(x + ox + Math.cos(t) * w * q, y + Math.sin(t) * h * q); } }, c, H, 0.9); }
        M.bark = std(p.noise(0.1, 0.12, 64, 14).mats(2.2));
    }
    M.iron = std({ color: '#1b1d1e', roughness: 0.5, metalness: 0.7 });
    M.bronze = std({ color: '#5d4a2e', roughness: 0.42, metalness: 0.85 });
    M.steel = std({ color: '#b9bec4', roughness: 0.35, metalness: 0.9 });
    M.rubber = std({ color: '#17181a', roughness: 0.85, metalness: 0 });
    M.paint = std({ vertexColors: true, roughness: 0.38, metalness: 0.15 });      // boyalı metal
    M.cloth = std({ vertexColors: true, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
    M.glass = std({ color: '#26323b', roughness: 0.07, metalness: 0.85, envMapIntensity: 1.2 });
    M.warm = new THREE.MeshBasicMaterial({ color: '#ffd9a0' });
    M.railing = std({ color: '#1c1e20', roughness: 0.55, metalness: 0.6, side: THREE.DoubleSide, alphaTest: 0.4, transparent: false, map: canvasTex(128, 128, g => {   // ferforje korkuluk
        g.strokeStyle = '#fff'; g.lineWidth = 7; g.strokeRect(-4, 6, 136, 116); g.lineWidth = 6; for (let i = 0; i < 4; i++) { const x = 16 + i * 32; g.beginPath(); g.moveTo(x, 6); g.lineTo(x, 122); g.stroke(); g.lineWidth = 4; g.beginPath(); g.arc(x + 16, 44, 10, 0, 7); g.moveTo(x + 6, 84); g.quadraticCurveTo(x + 16, 60, x + 26, 84); g.quadraticCurveTo(x + 16, 108, x + 6, 84); g.stroke(); g.lineWidth = 6; }
    }, { repeat: [1, 1] }) });
    M.facades = FACADES.map(f => litGlass(std(f().mats(2.6, { vertexColors: true }))));
    M.shop = litGlass(std(shopfront().mats(1.8, { vertexColors: true })), 'map');
    M.modern = std(modern().mats(1.6, { vertexColors: true })); M.modern.userData.sub = 'vec2(4.,1.)'; litGlass(M.modern, 0.6);
    M.akm = std(akmTile().mats(2.6));
    M.tile = (() => { const p = new Paint(256, 256, '#6d3a26', 80, 0.9); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const k = 0.8 + R() * 0.4; p.rect(x * 32 + 2, y * 32, 28, 29, `rgb(${168 * k | 0},${88 * k | 0},${60 * k | 0})`, 180, 0.85); p.rect(x * 32 + 8, y * 32, 16, 29, null, 225, null); } return std(p.noise(0.08, 0.15, 32).mats(2.5)); })();
    return M;
}
// Bir bölme (yaklaşık 3 m) × bir kat (3.5 m) cephe: pencere, silme, panjur… Renk açık çizilir, bina rengi köşe renginden gelir
export const GLASSW = (p, x, y, w, h, bars = 2, rows = 3) => {
    p.rect(x, y, w, h, '#1d2831', 40, 0.07, 0.75);
    const g = p.C.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, 'rgba(150,180,205,.45)'); g.addColorStop(0.45, 'rgba(40,55,70,.1)'); g.addColorStop(1, 'rgba(120,110,90,.25)'); p.C.fillStyle = g; p.C.fillRect(x, y, w, h);
    if (R() < 0.7) { p.C.fillStyle = 'rgba(232,224,205,.55)'; p.C.fillRect(x + 4, y, w * 0.26, h); p.C.fillRect(x + w * 0.74 - 4, y, w * 0.26, h); }   // tül perde
    for (let i = 1; i < bars; i++) p.rect(x + w * i / bars - 5, y, 10, h, '#f4f0e6', 120, 0.6);
    for (let i = 1; i < rows; i++) p.rect(x, y + h * i / rows - 3, w, 6, '#f4f0e6', 115, 0.6);
};
const W0 = 384, H0 = 448;
const FACADES = [
    () => {   // 1: neoklasik — üçgen alınlıklı pencere, yivli gömme sütun
        const p = new Paint(W0, H0, '#e9e4d9', 120, 0.88);
        for (let y = 0; y < H0; y += 56) p.rect(0, y, W0, 3, '#cfc8b9', 92, null);
        p.rect(0, 0, 40, H0, '#f3efe5', 175, 0.85); for (let i = 0; i < 3; i++) p.rect(7 + i * 11, 40, 5, H0 - 90, '#c9c1b1', 130, null); p.rect(-4, 8, 50, 28, '#f7f3ea', 205, 0.85); p.rect(-4, H0 - 42, 50, 24, '#f7f3ea', 205, 0.85);
        p.rect(112, 92, 200, 296, '#f6f2e8', 185, 0.8); GLASSW(p, 134, 116, 156, 258);
        p.path(g => { g.moveTo(96, 92); g.lineTo(212, 40); g.lineTo(328, 92); }, '#f8f4ea', 220, 0.8); p.path(g => { g.moveTo(130, 84); g.lineTo(212, 52); g.lineTo(294, 84); }, '#d9d1c0', 150, 0.85);
        p.rect(96, 384, 232, 18, '#faf6ec', 230, 0.8); p.rect(0, H0 - 14, W0, 14, '#f7f3ea', 225, 0.85); p.rect(0, H0 - 18, W0, 4, '#a89f8e', 70, null);
        return p.noise(0.05, 0.1, 64, 9);
    },
    () => {   // 2: kemerli pencere, kesme taş duvar, balkon kapısı
        const p = new Paint(W0, H0, '#d9cfba', 110, 0.9);
        for (let y = 0; y < 8; y++) for (let x = -1; x < 3; x++) { const k = 0.93 + R() * 0.12; p.rect(x * 128 + (y % 2) * 64 + 2, y * 56 + 2, 124, 52, `rgb(${228 * k | 0},${219 * k | 0},${199 * k | 0})`, 145, 0.88); }
        const arch = (x, y, w, h) => g => { g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); };
        p.path(arch(92, 40, 200, 392), '#efe8d8', 200, 0.8); p.path(arch(116, 64, 152, 368), '#1d2831', 40, 0.08, 0.7);
        p.C.save(); p.C.beginPath(); arch(116, 64, 152, 368)(p.C); p.C.clip(); const g = p.C.createLinearGradient(116, 64, 268, 430); g.addColorStop(0, 'rgba(160,190,215,.5)'); g.addColorStop(0.5, 'rgba(30,45,60,.1)'); g.addColorStop(1, 'rgba(160,140,110,.3)'); p.C.fillStyle = g; p.C.fillRect(116, 64, 152, 368); p.C.restore();
        p.rect(187, 64, 10, 368, '#5b3f28', 110, 0.6); p.rect(116, 150, 152, 9, '#5b3f28', 110, 0.6); p.rect(116, 290, 152, 7, '#5b3f28', 110, 0.6);
        p.path(g => { g.moveTo(178, 36); g.lineTo(206, 36); g.lineTo(200, 78); g.lineTo(184, 78); }, '#fbf6ea', 235, 0.8);
        p.rect(0, H0 - 16, W0, 16, '#ece4d3', 220, 0.85); p.rect(0, H0 - 20, W0, 4, '#94897a', 70, null);
        return p.noise(0.05, 0.1, 64, 9);
    },
    () => {   // 3: panjurlu, sıvalı, çifte pencere
        const p = new Paint(W0, H0, '#ece6da', 120, 0.92);
        for (const x of [50, 218]) {
            p.rect(x - 8, 84, 132, 292, '#faf6ed', 180, 0.8); GLASSW(p, x + 6, 98, 104, 264, 2, 2);
            for (const q of [x - 40, x + 116]) if (q > 0 && q < W0 - 30) { p.rect(q, 92, 34, 276, '#54685c', 175, 0.7); for (let i = 0; i < 24; i++) p.rect(q + 4, 98 + i * 11, 26, 4, '#33443a', 130, null); }
            p.rect(x - 14, 374, 144, 13, '#fffaf0', 225, 0.8); p.rect(x - 12, 66, 140, 16, '#fffaf0', 215, 0.8);
        }
        p.rect(0, H0 - 12, W0, 12, '#f8f3e8', 210, 0.85); p.rect(0, H0 - 15, W0, 3, '#a39a89', 70, null);
        for (let i = 0; i < 9; i++) { p.C.globalAlpha = 0.1; p.rect(R() * W0, 380 + R() * 20, 6 + R() * 12, 60, '#4a4034', null, null); p.C.globalAlpha = 1; }
        return p.noise(0.05, 0.14, 64, 10);
    },
    () => {   // 4: Art Nouveau — geniş kemer, çiçekli kabartma, tuğla dolgu
        const p = new Paint(W0, H0, '#c98f72', 110, 0.9);
        for (let y = 0; y < 28; y++) for (let x = -1; x < 8; x++) { const k = 0.85 + R() * 0.25; p.rect(x * 48 + (y % 2) * 24 + 1, y * 16 + 1, 46, 14, `rgb(${214 * k | 0},${156 * k | 0},${126 * k | 0})`, 135, 0.9); }
        p.path(g => { g.moveTo(70, 400); g.lineTo(70, 150); g.quadraticCurveTo(192, 20, 314, 150); g.lineTo(314, 400); }, '#f3ecdc', 195, 0.8);
        p.path(g => { g.moveTo(94, 392); g.lineTo(94, 164); g.quadraticCurveTo(192, 62, 290, 164); g.lineTo(290, 392); }, '#1c2730', 40, 0.08, 0.7);
        const g = p.C.createLinearGradient(94, 90, 290, 390); g.addColorStop(0, 'rgba(165,195,215,.45)'); g.addColorStop(0.6, 'rgba(40,50,60,.05)'); p.C.fillStyle = g; p.C.beginPath(); p.C.moveTo(94, 392); p.C.lineTo(94, 164); p.C.quadraticCurveTo(192, 62, 290, 164); p.C.lineTo(290, 392); p.C.fill();
        [155, 219].forEach(x => p.rect(x, 96, 9, 296, '#f3ecdc', 120, 0.6)); p.rect(94, 176, 196, 9, '#f3ecdc', 120, 0.6);
        for (let i = 0; i < 9; i++) { const a = Math.PI * (0.15 + i * 0.0875), x = 192 - Math.cos(a) * 118, y = 158 - Math.sin(a) * 84; p.path(q => q.arc(x, y, 10, 0, 7), '#fff8e8', 235, 0.8); p.path(q => q.arc(x, y, 4, 0, 7), '#cbbf9f', 150, 0.8); }
        p.rect(56, 398, 272, 14, '#fff8e8', 230, 0.8); p.rect(0, H0 - 14, W0, 14, '#f3ecdc', 220, 0.85); p.rect(0, H0 - 18, W0, 4, '#7d6654', 70, null);
        return p.noise(0.05, 0.1, 64, 8);
    }
];
function shopfront() {   // zemin kat vitrini: ahşap/metal kasa, cam, içeride sıcak ışık ve raflar
    const p = new Paint(512, 512, '#c9c4b8', 170, 0.6);
    p.rect(24, 96, 464, 330, '#1a1512', 40, 0.08, 0.6);
    const g = p.C.createLinearGradient(0, 96, 0, 426); g.addColorStop(0, '#f6c77a'); g.addColorStop(0.35, '#8a5a2c'); g.addColorStop(1, '#241811'); p.C.fillStyle = g; p.C.fillRect(24, 96, 464, 330);
    for (let r = 0; r < 3; r++) { p.C.fillStyle = '#3a2616'; p.C.fillRect(24, 200 + r * 76, 464, 6); for (let i = 0; i < 26; i++) { p.C.fillStyle = pick(['#b8442f', '#d8a13a', '#e9ddc2', '#3f6d8a', '#56803f', '#7d3b63', '#c46a2e']); const h = 18 + R() * 34; p.C.fillRect(30 + i * 17.6, 200 + r * 76 - h, 13, h); } }
    p.C.fillStyle = 'rgba(190,215,235,.16)'; p.C.beginPath(); p.C.moveTo(60, 96); p.C.lineTo(190, 96); p.C.lineTo(60, 426); p.C.lineTo(24, 426); p.C.lineTo(24, 180); p.C.fill();
    [24, 168, 322, 478].forEach(x => p.rect(x - 7, 90, 14, 340, '#dcd7cb', 210, 0.45, 0.2)); p.rect(20, 88, 472, 12, '#dcd7cb', 210, 0.45, 0.2);
    p.rect(0, 428, 512, 84, '#a39e93', 190, 0.7); p.rect(20, 446, 472, 50, '#8a857b', 150, 0.7); p.rect(0, 0, 512, 84, '#d5d0c4', 200, 0.6);
    return p.noise(0.05, 0.06, 64, 5);
}
function modern() {   // modern otel / iş hanı cephesi
    const p = new Paint(256, 256, '#cfccc4', 150, 0.8);
    p.rect(0, 70, 256, 130, '#27333d', 60, 0.1, 0.7); for (let i = 0; i < 4; i++) { const k = R(); p.C.fillStyle = `rgba(${150 + k * 60},${175 + k * 40},${200},${0.12 + k * 0.3})`; p.C.fillRect(i * 64, 70, 64, 130); p.rect(i * 64 - 3, 70, 7, 130, '#aeb0ae', 150, 0.5, 0.4); }
    p.rect(0, 200, 256, 10, '#e4e1d9', 215, 0.8);
    return p.noise(0.05, 0.08, 64, 6);
}
function akmTile() {   // AKM: alüminyum ızgara arkasında koyu cam (bir tekrar 3 m × 3 m)
    const p = new Paint(384, 384, '#20272c', 30, 0.16, 0.6);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) { p.C.fillStyle = `rgba(150,175,190,${R() * 0.25})`; p.C.fillRect(x * 96, y * 192, 96, 192); }
    for (let i = 0; i < 8; i++) p.rect(i * 48, 0, i % 2 ? 7 : 13, 384, i % 2 ? '#a9a79d' : '#c6c3b8', i % 2 ? 175 : 230, 0.5, 0.35);
    for (let i = 0; i < 4; i++) p.rect(0, i * 96, 384, i % 2 ? 7 : 16, '#b9b6ab', 200, 0.5, 0.35);
    return p.noise(0.06, 0.1, 64, 4);
}

// ------------------------------------------------------------------ GEOMETRİ BİRİKTİRİCİ (malzeme başına tek ağ)
const cc = new THREE.Color();
export class Mesher {
    constructor() { this.b = new Map(); }
    get(k) { if (!this.b.has(k)) this.b.set(k, { p: [], n: [], u: [], c: [], i: [] }); return this.b.get(k); }
    quad(k, a, b, c, d, n, uw, uh, col = '#fff', u0 = 0, v0 = 0) {
        const B = this.get(k), i = B.p.length / 3; cc.set(col);
        for (const q of [a, b, c, d]) { B.p.push(...q); B.n.push(...n); B.c.push(cc.r, cc.g, cc.b); }
        B.u.push(u0, v0, u0 + uw, v0, u0 + uw, v0 + uh, u0, v0 + uh); B.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
    // eksene dik kutu; uv metre / t. faces: çizilecek yüzler
    box(k, x0, x1, y0, y1, z0, z1, col, t = 2, faces = 'xXyYzZ') {
        const W = (x1 - x0) / t, H = (y1 - y0) / t, D = (z1 - z0) / t;
        if (faces.includes('Z')) this.quad(k, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], W, H, col);
        if (faces.includes('z')) this.quad(k, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], W, H, col);
        if (faces.includes('X')) this.quad(k, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], D, H, col);
        if (faces.includes('x')) this.quad(k, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], D, H, col);
        if (faces.includes('Y')) this.quad(k, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], W, D, col);
        if (faces.includes('y')) this.quad(k, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], W, D, col);
    }
    // hazır geometri (dönüştürerek)
    geo(k, g, m4, col = '#fff') {
        const B = this.get(k), o = B.p.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m4); cc.set(col);
        for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m4); B.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); B.n.push(v.x, v.y, v.z); B.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); B.c.push(cc.r, cc.g, cc.b); }
        if (g.index) for (const i of g.index.array) B.i.push(o + i); else for (let i = 0; i < P.count; i++) B.i.push(o + i);
    }
    meshes(only) {
        const out = [];
        this.b.forEach((B, k) => {
            const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); g.setIndex(B.i); g.computeBoundingSphere();
            const [name, idx] = k.split(':'), m = new THREE.Mesh(g, idx !== undefined ? M[name][+idx] : M[name]); m.receiveShadow = true; m.userData.k = k; out.push(m);
        });
        return out;
    }
}
const E = new THREE.Euler(), Q = new THREE.Quaternion();
export const mx = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
export const CYL = new THREE.CylinderGeometry(1, 1, 1, 14), CYL6 = new THREE.CylinderGeometry(1, 1, 1, 7), SPH = new THREE.SphereGeometry(1, 16, 12), CONE = new THREE.ConeGeometry(1, 1, 16);

// ------------------------------------------------------------------ BİNALAR
const TINTS = ['#efe2c6', '#e8cfa9', '#dcdad2', '#f1e6d6', '#d9b9a0', '#cdd3cf', '#eed9b4', '#e2c3b4'];
// yüz: a→b tabanda soldan sağa (dışarıdan bakınca)
export function wall(S, k, ax, az, bx, bz, y0, y1, n, col, bay, fl) { const L = Math.hypot(bx - ax, bz - az); S.quad(k, [ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], n, Math.max(1, Math.round(L / bay)), Math.max(1, Math.round((y1 - y0) / fl)), col); }
// Kameranın içine giremeyeceği binalar; her bölümün make()'i kendi listesini alır (main.js updateCamera)
export const camBoxes = [];
let lastBox = null;
export const camBox = (x0, x1, z0, z1, h, y = 0) => { lastBox = null; if (Math.min(Math.abs(x0), Math.abs(x1)) < 48) camBoxes.push(lastBox = { x0, x1, z0, z1, h, y }); };
// İnsan durabilecek balkon ya da pencere (halk.js): x cephe düzlemi, y kat döşemesi, out cephenin yönü, w yarı en, d derinlik; win: pencere
export const slot = (x, y, z, out, w, d, win = false) => { if (lastBox) (lastBox.slots = lastBox.slots || []).push({ x, y, z, out, w, d, win }); };
export function building(S, x0, x1, z0, z1, h, front) {
    camBox(x0, x1, z0, z1, h);   // front: caddeye bakan yüz ('x' | 'X' | 'Z' | null)
    const f = Math.floor(R() * 4), col = f === 3 ? pick(['#ffffff', '#f3ded0', '#e6cfc2']) : pick(TINTS), trim = '#' + cc.set(col).lerp(new THREE.Color('#fffaf0'), 0.55).getHexString(), G0 = 4.1, k = 'facades:' + f;
    const y0 = front ? G0 : 0, F = [['Z', x0, z1, x1, z1, [0, 0, 1]], ['z', x1, z0, x0, z0, [0, 0, -1]], ['X', x1, z1, x1, z0, [1, 0, 0]], ['x', x0, z0, x0, z1, [-1, 0, 0]]];
    for (const [c, ax, az, bx, bz, n] of F) {
        wall(S, k, ax, az, bx, bz, y0, h, n, col, 3.1, 3.5);
        if (front) { if (c === front) wall(S, 'shop', ax, az, bx, bz, 0, G0, n, pick(['#5d7f74', '#8c4a3a', '#54607a', '#a98b52', '#6b4b3a', '#e0d9c8']), 4.2, G0); else wall(S, 'ashlar', ax, az, bx, bz, 0, G0, n, trim, 2, 2); }
    }
    // silmeler ve saçak
    const ring = (y, t, o, c = trim) => S.box('plain', x0 - o, x1 + o, y, y + t, z0 - o, z1 + o, c, 1.5);
    if (front) { ring(G0 - 0.08, 0.3, 0.22); }
    ring(h - 0.05, 0.28, 0.2); ring(h + 0.23, 0.26, 0.42); ring(h + 0.49, 0.16, 0.6);
    const D = z1 - z0, out = front === 'X' ? 1 : front === 'x' ? -1 : 0, fx = front === 'X' ? x1 : x0;
    if (out) {
        for (let z = z0 + 0.35; z < z1 - 0.2; z += 0.62) S.box('plain', Math.min(fx, fx + out * 0.36), Math.max(fx, fx + out * 0.36), h - 0.12, h + 0.23, z, z + 0.24, trim, 1);   // saçak altı dişler
        const fl = Math.round((h - G0) / 3.5), fh = (h - G0) / fl, bays = Math.max(1, Math.round(D / 3.1)), bw = D / bays;
        const cumba = D > 7 && R() < 0.42, cb = Math.floor(bays / 2);
        if (cumba) {   // cumba: cepheden taşan kapalı çıkma
            const a = z0 + cb * bw - bw * 0.5, b = a + bw * 2 > z1 - 0.3 ? z1 - 0.3 : a + bw * 2, X = fx + out * 0.95, top = h - fh * (fl > 3 ? 1 : 0);
            const n = [out, 0, 0]; if (out > 0) wall(S, k, X, b, X, a, G0 + 0.5, top, n, col, 3.1, 3.5); else wall(S, k, X, a, X, b, G0 + 0.5, top, n, col, 3.1, 3.5);
            const lo = Math.min(fx, X), hi = Math.max(fx, X);
            S.box('plain', lo, hi, G0 + 0.5, top, a, b, col, 2, 'zZ'); S.box('plain', lo - 0.12, hi + 0.12, G0 + 0.25, G0 + 0.5, a - 0.12, b + 0.12, trim, 1.5); S.box('plain', lo - 0.18, hi + 0.18, top, top + 0.28, a - 0.18, b + 0.18, trim, 1.5);
            [a + 0.3, b - 0.3].forEach(z => S.box('plain', Math.min(fx, fx + out * 0.7), Math.max(fx, fx + out * 0.7), G0 - 0.35, G0 + 0.25, z - 0.14, z + 0.14, trim, 1));
        }
        for (let r = 0; r < fl; r++) for (let q = 0; q < bays; q++) {   // balkonlar
            if (cumba && q >= cb - 1 && q <= cb + 1) continue;
            if (R() > (r === 0 ? 0.75 : 0.5)) { slot(fx, G0 + r * fh, z0 + (q + 0.5) * bw, out, 0.6, 0.4, true); continue; }
            const z = z0 + (q + 0.5) * bw, w = Math.min(1.25, bw / 2 - 0.1), y = G0 + r * fh + 0.12, X = fx + out * 0.75;
            S.box('plain', Math.min(fx, X), Math.max(fx, X), y - 0.16, y, z - w, z + w, trim, 1.5);
            slot(fx, y, z, out, w, 0.75); const n = [out, 0, 0], H = 0.95; S.quad('railing', [X, y, z - w], [X, y, z + w], [X, y + H, z + w], [X, y + H, z - w], n, w * 2, 1); [z - w, z + w].forEach(zz => S.quad('railing', [fx, y, zz], [X, y, zz], [X, y + H, zz], [fx, y + H, zz], [0, 0, 1], 0.75, 1));
            if (R() < 0.35) for (let i = 0; i < 4; i++) S.geo('foliage', SPH, mx(X - out * 0.12, y + 0.95 + R() * 0.1, z - w + 0.3 + i * (w * 2 - 0.6) / 3, 0, 0.2 + R() * 0.12), pick(['#46602a', '#587334', '#3c5426', '#b8433c']));
        }
        [z0 + 0.25, z1 - 0.25].forEach(z => S.box('ashlar', Math.min(fx, fx + out * 0.2), Math.max(fx, fx + out * 0.2), 0, h - 0.05, z - 0.28, z + 0.28, trim, 1.6, 'xXzZ'));   // köşe taşları
    }
    // çatı: kiremit kırma çatı ya da teras
    if (R() < 0.55) { const y = h + 0.65, t = y + 1.9, i = Math.min(x1 - x0, D) * 0.32; const c = [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], u = [[x0 + i, t, z1 - i], [x1 - i, t, z1 - i], [x1 - i, t, z0 + i], [x0 + i, t, z0 + i]];
        const nn = [[0, 0.8, 0.6], [0.6, 0.8, 0], [0, 0.8, -0.6], [-0.6, 0.8, 0]]; for (let q = 0; q < 4; q++) S.quad('tile', c[q], c[(q + 1) % 4], u[(q + 1) % 4], u[q], nn[q], 5, 2); S.quad('tile', u[0], u[1], u[2], u[3], [0, 1, 0], 3, 3); }
    else { S.box('plain', x0 + 0.3, x1 - 0.3, h + 0.6, h + 1.1, z0 + 0.3, z1 - 0.3, trim, 2); if (R() < 0.6) S.box('plain', x0 + 2, x0 + 4.5, h + 1, h + 3, z0 + 1.5, z0 + 4, '#c9c1b2', 2); for (let i = 0; i < 2; i++) S.box('brick', x1 - 2 - i * 2, x1 - 1.3 - i * 2, h + 1, h + 2.4, z0 + 2, z0 + 2.7, '#fff', 1); }
}

// Cadde: streets.js'teki eski mahallenin yerine (aynı kavşaklar)
const HW = 8, EXT = 100;
function istiklal(S, J) {
    const signs = [];
    [-1, 1].forEach(s => {
        const gaps = J.filter(j => j.s === s).map(j => [j.z + j.hw + 0.2, j.z - j.hw - 0.2]);
        let z = EXT + 26;
        while (z > PARK) {
            const g = gaps.find(([a, b]) => z <= a && z > b); if (g) { z = g[1]; continue; }
            const below = gaps.filter(([a]) => a < z).sort((p, q) => q[0] - p[0])[0];
            let e = z - rr(8, 12.5); const lim = below ? below[0] : PARK; if (e < lim + 5) e = lim;
            if (z - e < 2) { z = e - 0.01; continue; }
            const xa = s * (HW + 1.3), xb = s * (HW + 1.3 + rr(10, 13)), h = 4.1 + 3.5 * (3 + Math.floor(R() * 3));
            building(S, Math.min(xa, xb), Math.max(xa, xb), e, z, h, s < 0 ? 'X' : 'x');
            signs.push([s, xa, (z + e) / 2, Math.min(z - e - 1, 5.5)]); z = e - 0.02;
        }
    });
    building(S, -22, 22, EXT + 30, EXT + 40, 21.6, null);
    J.forEach(j => {
        const s = j.s;
        for (const q of [1, -1]) { let x = HW + 14.5; while (x < HW + j.len + 2) { const l = rr(7, 10), a = s * x, b = s * (x + l), c = j.z + q * (j.hw + 0.3), d = j.z + q * (j.hw + 9.3); building(S, Math.min(a, b), Math.max(a, b), Math.min(c, d), Math.max(c, d), 3.5 * (3 + Math.floor(R() * 2)), null); x += l + 0.05; } }
        const a = s * (HW + j.len + 1.2), b = a + s * 9; building(S, Math.min(a, b), Math.max(a, b), j.z - j.hw - 9.5, j.z + j.hw + 9.5, 17.5, s > 0 ? 'x' : 'X');
    });
    // arka sıra çatılar (ufukta boşluk kalmasın)
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, z = 128 - i * 4.4, x = s * rr(44, 60), w = rr(12, 16); building(S, x - w / 2, x + w / 2, z - 5, z + 5, 3.5 * (4 + Math.floor(R() * 4)), null); }
    return signs;
}
function lamppost(S, x, z, arm) {   // İstiklal'in dökme demir feneri
    const c = '#1d2321'; S.geo('iron', CYL, mx(x, 0.35, z, 0, 0.17, 0.7, 0.17), c); S.geo('iron', CYL, mx(x, 2.6, z, 0, 0.06, 4.6, 0.06), c); S.geo('iron', SPH, mx(x, 0.75, z, 0, 0.13), c); S.geo('iron', SPH, mx(x, 4.9, z, 0, 0.1), c);
    for (const s of arm) { const T0 = new THREE.TorusGeometry(0.42, 0.028, 5, 10, Math.PI); S.geo('iron', T0, mx(x + s * 0.42, 4.75, z), c); S.geo('iron', CONE, mx(x + s * 0.84, 4.72, z, 0, 0.2, 0.16, 0.2), c); S.geo('lamp', SPH, mx(x + s * 0.84, 4.5, z, 0, 0.17), '#fff'); }
}
// Nostaljik tramvay (kırmızı-krem); doğuş yerinin arkasında durur
export function tram(S, x, z) {
    const r = '#a3141b', c = '#efe3c4', b = (k, a, d, y0, y1, e, f, col, t) => S.box(k, x + a, x + d, y0, y1, z + e, z + f, col, t || 1);
    b('paint', -1.15, 1.15, 0.55, 1.55, -4.2, 4.2, r); b('paint', -1.17, 1.17, 1.5, 1.6, -4.22, 4.22, '#d8b45a'); b('paint', -1.17, 1.17, 0.85, 0.9, -4.22, 4.22, '#d8b45a');
    b('glass', -1.05, 1.05, 1.6, 2.6, -4.1, 4.1, '#fff'); for (let i = 0; i <= 7; i++) [-1, 1].forEach(s => b('paint', s * 1.1 - 0.05, s * 1.1 + 0.05, 1.6, 2.6, -4.18 + i * 1.18, -4.05 + i * 1.18, c)); [-4.14, 4.06].forEach(q => [-1.1, -0.4, 0.34, 1.02].forEach(a => b('paint', a, a + 0.08, 1.6, 2.6, q, q + 0.08, c)));
    b('paint', -1.18, 1.18, 2.6, 2.86, -4.25, 4.25, c); b('paint', -0.95, 0.95, 2.86, 3.02, -4.0, 4.0, '#cfc6ae'); b('paint', -0.55, 0.55, 3.02, 3.2, -2.6, 2.6, '#b9b09a');
    b('iron', -0.9, 0.9, 0.2, 0.55, -2.8, 2.8, '#fff'); [-1.9, 1.9].forEach(q => [-0.75, 0.75].forEach(a => S.geo('steel', CYL, mx(x + a, 0.36, z + q, 0, 0.36, 0.12, 0.36, 0, Math.PI / 2))));
    S.geo('lamp', SPH, mx(x, 1.2, z - 4.24, 0, 0.17, 0.17, 0.06), '#fff'); S.geo('iron', CYL6, mx(x, 3.9, z + 0.8, 0, 0.025, 1.7, 0.025, 0.6));
}

// ------------------------------------------------------------------ AĞAÇLAR (çınar)
let leafT = null;
export function leafTex() {
    return leafT || (leafT = canvasTex(512, 512, g => {
        const leaf = (x, y, s, a, c) => {
            g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.fillStyle = c; g.beginPath();
            const pts = [[0, 26], [6, 14], [22, 20], [18, 8], [34, -2], [18, -8], [20, -24], [8, -16], [0, -36], [-8, -16], [-20, -24], [-18, -8], [-34, -2], [-18, 8], [-22, 20], [-6, 14]]; pts.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.fill();
            g.strokeStyle = 'rgba(210,220,140,.35)'; g.lineWidth = 1.6; [[0, -32], [28, -2], [-28, -2], [17, -20], [-17, -20]].forEach(([a, b]) => { g.beginPath(); g.moveTo(0, 14); g.lineTo(a, b); g.stroke(); }); g.restore();
        };
        g.strokeStyle = '#5a5238'; g.lineWidth = 5; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; g.beginPath(); g.moveTo(256, 256); g.quadraticCurveTo(256 + Math.cos(a) * 90, 256 + Math.sin(a) * 90 - 20, 256 + Math.cos(a) * 190, 256 + Math.sin(a) * 190); g.stroke(); }
        const cols = ['#5f7c2c', '#729536', '#86a83f', '#4c6724', '#9ab64c', '#6a8a34', '#a8b454'];
        for (let i = 0; i < 92; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 212; leaf(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 0.72 + R() * 0.55, R() * 6.28, cols[Math.floor(R() * cols.length)]); }
    }));
}
// yaprak ve çimen: rüzgârda sallanır, güneş arkadan vurunca parlar, iki yüzü de aynı ışığı alır
export function foliageMat(o, sway) {
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, ...o });
    m.onBeforeCompile = sh => {
        sh.uniforms.uT = T; sh.uniforms.uSunV = { value: SUN };
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; varying float vTr; uniform vec3 uSunV;').replace('#include <begin_vertex>', `#include <begin_vertex>
vec3 ip=vec3(0.);
#ifdef USE_INSTANCING
ip=instanceMatrix[3].xyz;
#endif
float w=sin(uT*1.3+ip.x*.35+ip.z*.27)*.6+sin(uT*2.9+position.x*2.+ip.z)*.25+sin(uT*5.1+position.y*3.+position.z*2.)*.15;
transformed.xz+=w*${sway};
vTr=pow(max(dot(normalize((modelMatrix*vec4(position+ip,1.)).xyz-cameraPosition),uSunV),0.),3.);`);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTr;').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;');
        patchLook(sh);
        sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse += diffuseColor.rgb*vec3(1.1,1.05,.5)*(.10+vTr*.9)*lkS;');
    };
    m.customProgramCacheKey = () => 'fol' + sway;
    return m;
}
export function treeGeo(cards, seedN) {
    seed = seedN; const wood = new Mesher(), up = new THREE.Vector3(0, 1, 0), tips = [];
    const seg = (a, b, r0, r1, n) => { const d = b.clone().sub(a), l = d.length(), g = new THREE.CylinderGeometry(r1, r0, l, n, 1, true); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * Math.max(1, Math.round(r0 * 5)), u.getY(i) * l * 0.4); wood.geo('bark', g, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(up, d.normalize()), new THREE.Vector3(1, 1, 1))); };
    const base = new THREE.Vector3(0, -0.2, 0), k1 = new THREE.Vector3(rr(-0.1, 0.1), 1.8, rr(-0.1, 0.1)), top = new THREE.Vector3(rr(-0.25, 0.25), 3.7, rr(-0.25, 0.25));
    seg(base, new THREE.Vector3(0, 0.35, 0), 0.46, 0.33, 10); seg(new THREE.Vector3(0, 0.35, 0), k1, 0.33, 0.28, 10); seg(k1, top, 0.28, 0.23, 10);
    const n = 5; for (let i = 0; i < n; i++) {
        const a = i / n * 6.28 + rr(-0.3, 0.3), e = rr(0.6, 1.05), l = rr(1.7, 2.4), p = top.clone().add(new THREE.Vector3(Math.cos(a) * Math.cos(e) * l, Math.sin(e) * l, Math.sin(a) * Math.cos(e) * l)); seg(top, p, 0.16, 0.1, 6); tips.push(p);
        for (let j = 0; j < 3; j++) { const a2 = a + rr(-0.9, 0.9), e2 = rr(0.1, 1.1), l2 = rr(1.2, 2), q = p.clone().add(new THREE.Vector3(Math.cos(a2) * Math.cos(e2) * l2, Math.sin(e2) * l2, Math.sin(a2) * Math.cos(e2) * l2)); seg(p, q, 0.08, 0.035, 4); tips.push(q); }
    }
    const P = [], N = [], U = [], I = [], C = new THREE.Vector3(0, 6.6, 0), v = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Zv = new THREE.Vector3();
    for (let i = 0; i < cards; i++) {
        const t = tips[i % tips.length], c = t.clone().add(new THREE.Vector3(rr(-1, 1), rr(-0.6, 0.95), rr(-1, 1)).multiplyScalar(1.15)); if (c.y < 4.7) c.y = 4.7 + R() * 0.7;
        const s = rr(0.75, 1.15) * (cards < 150 ? 1.45 : 1); Zv.set(rr(-1, 1), rr(-0.3, 1), rr(-1, 1)).normalize(); X.set(rr(-1, 1), rr(-0.4, 0.4), rr(-1, 1)).cross(Zv).normalize(); Y.crossVectors(Zv, X);
        const o = P.length / 3, nn = c.clone().sub(C); nn.y = nn.y * 1.3 + 0.8; nn.normalize();
        for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.copy(c).addScaledVector(X, a * s).addScaledVector(Y, b * s); P.push(v.x, v.y, v.z); N.push(nn.x, nn.y, nn.z); U.push(a / 2 + 0.5, b / 2 + 0.5); } I.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
    return { wood: wood.meshes()[0].geometry, leaves: g };
}
function trees(group, casters, spots) {
    const near = COARSE ? 130 : 230, kinds = [treeGeo(near, 5), treeGeo(near, 91), treeGeo(70, 40)], lm = foliageMat({ map: leafTex(), alphaTest: 0.42 }, '.10');
    // bölgelere ayır: görünmeyenler çizilmesin
    const cells = new Map();
    spots.forEach(([x, z, s, far], i) => { const k = (far ? 2 : i % 2) + ':' + Math.floor(z / 48); if (!cells.has(k)) cells.set(k, []); cells.get(k).push([x, z, s]); });
    cells.forEach((list, k) => {
        const K = kinds[+k[0]], w = new THREE.InstancedMesh(K.wood, M.bark, list.length), l = new THREE.InstancedMesh(K.leaves, lm, list.length), col = new THREE.Color();
        list.forEach(([x, z, s], i) => { const m = mx(x, 0, z, R() * 6.28, s, s * rr(0.92, 1.12), s); w.setMatrixAt(i, m); l.setMatrixAt(i, m); col.setHSL(0.17 + R() * 0.08, 0.35, 0.80 + R() * 0.2); l.setColorAt(i, col); });
        [w, l].forEach(o => { o.computeBoundingSphere(); o.receiveShadow = true; group.add(o); casters.push(o); });
    });
}
function grass(group, blocked) {
    const P = [], N = [], C = [], I = []; for (let i = 0; i < 7; i++) { const a = R() * 6.28, x = rr(-0.16, 0.16), z = rr(-0.16, 0.16), h = rr(0.16, 0.36), w = 0.018, lx = rr(-0.1, 0.1), lz = rr(-0.1, 0.1), o = P.length / 3; P.push(x - Math.cos(a) * w, 0, z - Math.sin(a) * w, x + Math.cos(a) * w, 0, z + Math.sin(a) * w, x + lx, h, z + lz); N.push(0, 1, 0, 0, 1, 0, 0, 1, 0); C.push(0.30, 0.34, 0.16, 0.30, 0.34, 0.16, 1, 1, 0.75); I.push(o, o + 1, o + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const m = foliageMat({ vertexColors: true, color: '#7d9440' }, '.05*position.y*3.'), out = [], per = COARSE ? 420 : 1100;
    for (let z = PARK - 4; z > SQUARE + 6; z -= 16) [-1, 1].forEach(s => {
        const im = new THREE.InstancedMesh(g, m, per); let n = 0;
        for (let i = 0; i < per; i++) { const u = R(), x = s * (9.4 + u * u * 15), zz = z - R() * 16; if (blocked(x, zz)) continue; im.setMatrixAt(n, mx(x, 0, zz, R() * 6.28, rr(0.8, 1.5))); n++; }
        im.count = n; im.computeBoundingSphere(); im.receiveShadow = true; group.add(im); out.push({ o: im, x: s * 14, z: z - 8 });
    });
    return out;
}

// ------------------------------------------------------------------ PARK EŞYASI
function tent(S, x, z, ry, col, s) {   // kubbe çadır: iki kavisli direk, gergin kumaş, açık kapı
    const n = 12, m = 7, W = 1.5 * s, H = 1.35 * s, P = (i, j) => { const a = i / n * 6.28, t = j / m, sq = 1 + 0.17 * Math.pow(Math.abs(Math.sin(a * 2)), 1.4), r = Math.cos(t * Math.PI / 2) ** 0.72 * W * sq * (1 - 0.06 * Math.abs(Math.cos(a * 2)) * Math.sin(t * 3.14)); return [Math.cos(a) * r, Math.sin(t * Math.PI / 2) * H, Math.sin(a) * r]; };
    const p = [], ix = [], uv = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { p.push(...P(i, j)); uv.push(i / n, j / m); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { if (j < 4 && i >= 2 && i <= 3) continue; const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    S.geo('cloth', g, mx(x, 0, z, ry), col); S.geo('cloth', new THREE.CircleGeometry(W * 1.02, 12), mx(x, 0.03, z, ry, 1, 1, 1, -Math.PI / 2), '#2a2a2c');
    for (const q of [0, 1]) { const T0 = new THREE.TorusGeometry(1, 0.012, 4, 20, Math.PI); S.geo('iron', T0, mx(x, 0, z, ry + Math.PI / 4 + q * Math.PI / 2, W * 1.17, H * 1.01, 1)); }
}
export function bench(S, x, z, ry) { const b = (a, c, y, w, h, d) => S.geo('wood', new THREE.BoxGeometry(w, h, d), mx(x, 0, z, ry).multiply(mx(a, y, c))); for (let i = 0; i < 3; i++) { b(0, -0.12 + i * 0.16, 0.46, 1.9, 0.05, 0.13); b(0, -0.3, 0.66 + i * 0.16, 1.9, 0.12, 0.04); } [-0.75, 0.75].forEach(a => S.geo('iron', new THREE.BoxGeometry(0.07, 0.9, 0.45), mx(x, 0, z, ry).multiply(mx(a, 0.42, -0.1)))); }
function hedge(S, x, z0, z1) {   // yol kenarı şimşir çit: alçak taş bordür + yapraklı küme
    S.box('ashlar', x - 0.42, x + 0.42, 0, 0.34, z1, z0, '#d8d2c4', 1.5);
    const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.86 + ((Math.sin(p.getX(i) * 9) + Math.sin(p.getY(i) * 11 + p.getZ(i) * 7)) * 0.08); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
    for (let z = z0 - 0.35; z > z1 + 0.2; z -= 0.62) S.geo('foliage', g, mx(x + rr(-0.05, 0.05), 0.58, z, R() * 6, rr(0.42, 0.5), rr(0.34, 0.44), rr(0.42, 0.5)), pick(['#3f5722', '#4a6428', '#567030', '#394f1f']));
}
// Dalgalanan pankart / bayrak
export function clothMesh(w, h, draw, seg = 14, amp = 0.09, hang = false) {
    const t = canvasTex(768, Math.max(64, Math.round(768 * h / w)), draw), g = new THREE.PlaneGeometry(w, h, seg, Math.max(3, Math.round(seg * h / w)));
    const m = new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide });
    m.onBeforeCompile = sh => { sh.uniforms.uT = T; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>\nfloat k=${hang ? '(0.5-uv.y)*2.*.5+.5' : 'sin(uv.x*3.1416)'}; transformed.z+=(sin(uT*2.+position.x*1.6+position.y*.8+modelMatrix[3].z)*.7+sin(uT*3.7+position.x*3.1)*.3)*${amp.toFixed(3)}*k;`); patchLook(sh); };
    m.customProgramCacheKey = () => 'cloth' + amp + hang;
    const o = new THREE.Mesh(g, m); o.receiveShadow = true; return o;
}
export const slogan = (txt, col, bg = '#ece7db') => (g, W, H) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(90,75,55,${R() * 0.05})`; g.fillRect(R() * W, 0, 1 + R() * 9, H); }
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, txt, W / 2, H / 2 + H * 0.04, W * 0.9, H * 0.72, 'Impact, Arial Narrow, Arial');
};
export const flagTR = (g, W, H) => { g.fillStyle = '#d4121c'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.beginPath(); g.arc(W * 0.33, H / 2, H * 0.25, 0, 7); g.fill(); g.fillStyle = '#d4121c'; g.beginPath(); g.arc(W * 0.375, H / 2, H * 0.2, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = Math.PI + i * Math.PI / 5, r = i % 2 ? H * 0.048 : H * 0.125; g.lineTo(W * 0.53 + Math.cos(a) * r, H / 2 + Math.sin(a) * r); } g.fill(); };

// ------------------------------------------------------------------ MEYDAN
function monument(S, x, z) {   // Cumhuriyet Anıtı: yuvarlak havuzlu kaide, dört cepheli kemerli taş gövde, tunç figürler
    const st = '#e2c9b4', gr = '#b9c2ac', C = (k, r, y0, y1, c, n = 40) => S.geo(k, new THREE.CylinderGeometry(r, r, y1 - y0, n), mx(x, (y0 + y1) / 2, z), c);
    C('ashlar', 5.6, 0, 0.35, '#d9d3c5'); C('ashlar', 4.9, 0.35, 0.7, '#e2dccf'); C('ashlar', 4.2, 0.7, 1.0, '#d9d3c5');
    S.box('ashlar', x - 2.4, x + 2.4, 1, 2.3, z - 1.7, z + 1.7, gr, 1.6); S.box('ashlar', x - 2.6, x + 2.6, 2.3, 2.55, z - 1.9, z + 1.9, st, 1.6);
    [-1, 1].forEach(a => { S.box('ashlar', x + a * 1.9 - 0.45, x + a * 1.9 + 0.45, 2.55, 7.2, z - 1.4, z + 1.4, st, 1.6); S.box('ashlar', x + a * 1.9 - 0.55, x + a * 1.9 + 0.55, 6.1, 6.35, z - 1.5, z + 1.5, gr, 1.6); });
    { const sh = new THREE.Shape(); sh.moveTo(-1.5, 6.2); sh.lineTo(-1.5, 8.4); sh.lineTo(1.5, 8.4); sh.lineTo(1.5, 6.2); sh.absarc(0, 6.2, 1.45, 0, Math.PI, false); const g = new THREE.ExtrudeGeometry(sh, { depth: 2.6, bevelEnabled: false }); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 0.6, u.getY(i) * 0.6); S.geo('ashlar', g, mx(x, 0, z - 1.3), st); }
    S.box('ashlar', x - 2.45, x + 2.45, 7.2, 8.4, z - 1.38, z + 1.38, st, 1.6); S.box('ashlar', x - 2.75, x + 2.75, 8.4, 8.75, z - 1.7, z + 1.7, gr, 1.6); S.box('ashlar', x - 2.2, x + 2.2, 8.75, 9.4, z - 1.2, z + 1.2, st, 1.6);
    const fig = (a, y, b, s, ry) => { const m = mx(x + a, y, z + b, ry, s), o = (g, q) => S.geo('bronze', g, m.clone().multiply(q)); [-0.13, 0.13].forEach(e => o(roundGeo(0.2, 0.95, 0.24, 0.08), mx(e, 0.48, 0))); o(roundGeo(0.62, 0.95, 0.4, 0.16), mx(0, 1.32, 0)); o(roundGeo(0.7, 0.6, 0.5, 0.2), mx(0, 0.8, -0.04)); o(SPH, mx(0, 2.02, 0, 0, 0.17, 0.21, 0.19)); [-1, 1].forEach(e => o(roundGeo(0.17, 0.8, 0.18, 0.07), mx(e * 0.4, 1.3, 0.08, 0, 1, 1, 1, -0.35, e * 0.16))); };
    fig(0, 2.55, 1.45, 1.25, 0); fig(-0.9, 2.55, 1.35, 1.05, -0.2); fig(0.9, 2.55, 1.35, 1.05, 0.2); fig(-1.7, 2.3, 1.95, 0.95, -0.4); fig(1.7, 2.3, 1.95, 0.95, 0.4); fig(-0.5, 2.55, 0.8, 1, 0); fig(0.5, 2.55, 0.8, 1, 0);
}
function akm(S, group, cloths) {
    const z = END - 32, w = 46, h = 25;
    S.quad('akm', [-w, 4.5, z], [w, 4.5, z], [w, h, z], [-w, h, z], [0, 0, 1], w * 2 / 3, (h - 4.5) / 3); S.box('ashlar', -w - 1.2, -w, 0, h + 1, z - 22, z + 1.4, '#cfcabd', 2.2); S.box('ashlar', w, w + 1.2, 0, h + 1, z - 22, z + 1.4, '#cfcabd', 2.2); S.box('ashlar', -w - 1.2, w + 1.2, h, h + 1.6, z - 22, z + 1.4, '#cfcabd', 2.2);
    S.box('modern', -w, w, 0, 4.5, z - 5, z - 4.8, '#8f9aa0', 4.5, 'Z'); for (let i = 0; i <= 14; i++) S.box('ashlar', -w + i * w / 7 - 0.4, -w + i * w / 7 + 0.4, 0, 4.5, z - 0.9, z - 0.1, '#d2cdc0', 1.6); S.box('plain', -w, w, 4.2, 4.6, z - 5, z + 1.6, '#d2cdc0', 2);
    S.box('ashlar', -24, 24, h + 1.6, h + 9, z - 20, z - 8, '#b9b4a8', 2.2);
    [['ÇAPULCU', '#c01f1f', '#ece7db'], ['DİREN GEZİ', '#fff', '#1d6b34'], null, ['HER YER TAKSİM', '#161616', '#ece7db'], ['ÇAPULCUYUZ', '#fff', '#9d1420'], ['DİRENİŞ!', '#1f2f6b', '#efe3b0']].forEach((b, i) => {
        const x = -36 + i * 14.4;
        if (!b) { const f = clothMesh(12, 8, flagTR, 14, 0.25); f.position.set(x, 17.5, z + 0.6); cloths.add(f); return; }
        const o = clothMesh(12.5, 4.4, slogan(...b), 14, 0.22); o.rotation.z = Math.PI / 2; o.position.set(x, 13.6, z + 0.6); cloths.add(o);
    });
    [['HÜKÜMET İSTİFA!', -30, 21.5], ['HER YER TAKSİM!', 30, 5.6]].forEach(([t, x, y]) => { const o = clothMesh(17, 2.2, slogan(t, '#b01818'), 18, 0.2); o.position.set(x, y + 1, z + 1.1); cloths.add(o); });
}
function skyline(S) {
    // meydanın ve parkın çevresindeki oteller, iş hanları; sağda ince uzun otel kulesi
    const blk = (x, z, w, d, h, c, k = 'modern', b = 3.4) => { const F = [[x - w / 2, z + d / 2, x + w / 2, z + d / 2, [0, 0, 1]], [x + w / 2, z - d / 2, x - w / 2, z - d / 2, [0, 0, -1]], [x + w / 2, z + d / 2, x + w / 2, z - d / 2, [1, 0, 0]], [x - w / 2, z - d / 2, x - w / 2, z + d / 2, [-1, 0, 0]]]; F.forEach(([a, e, f, g, n]) => wall(S, k, a, e, f, g, 0, h, n, c, b, b)); S.box('plain', x - w / 2 - 0.4, x + w / 2 + 0.4, h, h + 1, z - d / 2 - 0.4, z + d / 2 + 0.4, '#cbc6ba', 3); S.box('plain', x - 3, x + 3, h + 1, h + 4, z - 3, z + 3, '#b7b2a7', 3); };
    const cs = ['#ece6d8', '#d6d8d6', '#e4d3bd', '#c9ced2', '#dccbb5', '#f0ece2'];
    blk(72, -238, 26, 20, 74, '#efe9dc', 'modern', 3.3); blk(72, -226, 40, 30, 12, '#d8d2c4');
    for (let i = 0; i < 15; i++) { const z = 18 - i * 15; blk(rr(56, 62), z, 16, 14.6, 3.4 * Math.floor(rr(6, 11)), pick(cs)); if (i < 14) blk(-rr(58, 66), z, 16, 14.6, 3.4 * Math.floor(rr(5, 9)), pick(cs), R() < 0.5 ? 'facades:' + Math.floor(R() * 3) : 'modern', 3.4); }
    for (let i = 0; i < 30; i++) { const a = -2.75 + i / 29 * 2.36, r = rr(120, 190); blk(Math.cos(a) * r, -170 + Math.sin(a) * r, rr(16, 30), 18, 3.4 * Math.floor(rr(4, 10)), pick(cs)); }
    // Aya Triada: kubbe ve iki çan kulesi (meydanın solunda arkada)
    const x = -62, z = -232, c = '#d9cdb6'; S.box('ashlar', x - 11, x + 11, 0, 15, z - 14, z + 10, c, 2.2); S.geo('ashlar', new THREE.CylinderGeometry(6, 6, 6, 24), mx(x, 18, z - 3), c); S.geo('lead', new THREE.SphereGeometry(6.3, 28, 14, 0, 6.29, 0, 1.571), mx(x, 21, z - 3), '#7d8a86'); S.geo('steel', CYL6, mx(x, 28.6, z - 3, 0, 0.09, 2.6, 0.09));
    [-9, 9].forEach(a => { S.box('ashlar', x + a - 2.3, x + a + 2.3, 0, 23, z + 7, z + 11.6, c, 2.2); S.box('glass', x + a - 0.8, x + a + 0.8, 17, 21, z + 11.5, z + 11.7, '#fff'); S.box('plain', x + a - 2.6, x + a + 2.6, 23, 23.5, z + 6.7, z + 11.9, '#efe6d2', 2); S.geo('lead', CONE, mx(x + a, 26.5, z + 9.3, Math.PI / 4, 3.1, 6, 3.1), '#7d8a86'); });
}

// ------------------------------------------------------------------ KURULUM
let W0rld = null;
function make(J) {
    camBoxes.length = 0;
    materials();
    M.foliage = foliageMat({ vertexColors: true, color: '#b4c48c' }, '.012'); M.foliage.side = THREE.FrontSide;
    M.lamp = new THREE.MeshBasicMaterial({ color: '#fff3d6' }); M.lead = std({ vertexColors: true, roughness: 0.5, metalness: 0.4 });
    const group = new THREE.Group(), casters = [], S = new Mesher(), cloths = new THREE.Group(), signGroup = new THREE.Group();
    // --- zemin ---
    const flat = (k, x0, x1, z0, z1, t, y = 0) => S.quad(k, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0], (x1 - x0) / t, (z0 - z1) / t, '#fff', x0 / t, -z0 / t);
    const segs = [[EXT, -36], [-39.5, -70], [-73.5, -126], [-129.5, -158], [-161.5, -184]];
    flat('granite', -HW, HW, EXT, PARK, 4, 0.004); segs.forEach(([a, b]) => flat('path', -HW, HW, Math.min(a, PARK), b, 3.2, 0.004));
    flat('granite', -18, 18, SQUARE, END, 4, 0.004);
    [-1, 1].forEach(s => { const q = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)]; flat('granite', ...q(HW, 80), EXT + 45, PARK, 4, -0.02); flat('lawn', ...q(HW, 46), PARK, SQUARE + 4, 3, 0); flat('granite', ...q(46, 170), PARK, -330, 4, -0.02); flat('granite', ...q(HW, 46), SQUARE + 4, SQUARE, 4, 0); flat('granite', ...q(18, 46), SQUARE, -330, 4, 0); });
    flat('granite', -18, 18, END, -330, 4, 0); flat('granite', -HW, HW, EXT + 45, EXT, 4, 0); flat('granite', -300, 300, -330, -480, 4, -0.03);
    J.forEach(j => { const a = j.s * HW, b = j.s * (HW + j.len); flat('granite', Math.min(a, b), Math.max(a, b), j.z + j.hw, j.z - j.hw, 4, 0.026); });
    // tramvay rayları ve ortadaki koyu şerit
    [-0.55, 0.55].forEach(x => S.box('steel', x - 0.035, x + 0.035, 0.004, 0.014, PARK, EXT + 28, '#fff', 1, 'Y'));
    [-0.63, 0.63].forEach(x => S.box('iron', x - 0.03, x + 0.03, 0.004, 0.010, PARK, EXT + 28, '#fff', 1, 'Y'));
    [-6.2, 6.2].forEach(x => S.box('iron', x - 0.05, x + 0.05, 0.004, 0.012, PARK, EXT + 28, '#fff', 1, 'Y'));
    // --- cadde ---
    seed = 4242; const signs = istiklal(S, J);
    const SHOP = ['BAKKAL', 'BERBER', 'ÇAY OCAĞI', 'LOKANTA', 'ECZANE', 'KIRTASİYE', 'FIRIN', 'KUAFÖR', 'DÖNERCİ', 'TERZİ', 'KASAP', 'MANAV'], SC = ['#7d1f22', '#1f3b5c', '#1f4d37', '#6b4a17', '#43285a', '#1c1c1c'];
    signs.forEach(([s, x, z, w], i) => {
        if (z > EXT + 4) return;
        const bg = SC[i % SC.length], t = canvasTex(512, 72, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(232,205,140,.8)'; g.lineWidth = 3; g.strokeRect(6, 6, W - 12, H - 12); g.fillStyle = '#f0dba6'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, SHOP[(i * 5 + 1) % SHOP.length], W / 2, H / 2 + 3, W - 60, 46, 'Georgia, serif'); });
        const o = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(2.6, w), 0.62), new THREE.MeshLambertMaterial({ map: t })); o.position.set(x - s * 0.13, 3.62, z); o.rotation.y = -s * Math.PI / 2; signGroup.add(o); S.box('plain', Math.min(x, x - s * 0.12), Math.max(x, x - s * 0.12), 3.26, 3.98, z - Math.max(2.6, w) / 2 - 0.08, z + Math.max(2.6, w) / 2 + 0.08, bg, 1);
        if (i % 3 !== 1) {   // tente: çizgili kumaş
            const L = Math.max(2.6, w), n = Math.round(L / 0.4); for (let k = 0; k < n; k++) { const a = z - L / 2 + k * L / n, b = a + L / n, c = k % 2 ? '#e9e2d0' : ['#a32b26', '#2b5a45', '#2c4a72', '#b07a2a'][i % 4], X = x - s * 0.12, Y = x - s * 1.15; S.quad('cloth', [X, 3.2, a], [X, 3.2, b], [Y, 2.72, b], [Y, 2.72, a], [-s * 0.4, 0.9, 0], 1, 1, c); S.quad('cloth', [Y, 2.72, a], [Y, 2.72, b], [Y, 2.52, b], [Y, 2.52, a], [-s, 0, 0], 1, 1, c); }
        }
    });
    for (let z = EXT + 8; z > PARK + 2; z -= 13) lamppost(S, (Math.round(z / 13) % 2 ? 1 : -1) * 7.55, z, [-1, 1]);
    tram(S, 0, EXT + 9);
    // caddenin üstünden geçen askı telleri, ampuller ve pankartlar
    for (let z = EXT + 2, i = 0; z > PARK + 6; z -= 9.5, i++) for (let k = 0; k < 16; k++) { const a = -9.3 + k * 1.1625, b = a + 1.1625, y = q => 8.2 + Math.pow(q / 9.3, 2) * 1.4; S.quad('iron', [a, y(a), z], [b, y(b), z], [b, y(b) + 0.03, z], [a, y(a) + 0.03, z], [0, 0, 1], 1, 1); if (k % 2) S.geo('lamp', CYL6, mx(a, y(a) - 0.09, z, 0, 0.05, 0.13, 0.05)); }
    [['HER YER TAKSİM', '#9d1420', 80], ['DİREN GEZİ', '#1d6b34', 52], ['ÇAPULCUYUZ', '#161616', 30]].forEach(([t, c, z]) => { const o = clothMesh(9.5, 1.5, slogan(t, c), 20, 0.14); o.position.set(0, 7.3, z); cloths.add(o); });
    [68, 38, 92].forEach((z, i) => { const s = i % 2 ? 1 : -1, o = clothMesh(2.4, 1.6, flagTR, 10, 0.16, false); o.rotation.y = s * -Math.PI / 2; o.position.set(s * 8.75, 7.2, z + 6); cloths.add(o); });
    // --- parkın girişi: iki taş ayak, ferforje kemer, tabela ---
    [-1, 1].forEach(s => { S.box('ashlar', s * 8.75 - 0.65, s * 8.75 + 0.65, 0, 4.4, 19.4, 20.7, '#d8d0be', 1.8); S.box('ashlar', s * 8.75 - 0.85, s * 8.75 + 0.85, 4.4, 4.75, 19.2, 20.9, '#e8e1d1', 1.8); S.geo('lamp', SPH, mx(s * 8.75, 5.15, 20.05, 0, 0.32)); S.box('ashlar', Math.min(s * 9.4, s * 46), Math.max(s * 9.4, s * 46), 0, 1.15, 19.7, 20.4, '#cfc7b5', 1.8); S.box('plain', Math.min(s * 9.4, s * 46), Math.max(s * 9.4, s * 46), 1.15, 1.3, 19.55, 20.55, '#e8e1d1', 1.8); });
    { const T0 = new THREE.TorusGeometry(8.15, 0.09, 6, 40, Math.PI); S.geo('iron', T0, mx(0, 4.5, 20.05, 0, 1, 0.28, 1)); S.geo('iron', T0, mx(0, 4.05, 20.05, 0, 1, 0.26, 1));
      [0, Math.PI].forEach(r => { const o = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 0.95), new THREE.MeshLambertMaterial({ map: canvasTex(768, 136, (g, W, H) => { g.fillStyle = '#17402a'; g.fillRect(0, 0, W, H); g.strokeStyle = '#d9bd74'; g.lineWidth = 6; g.strokeRect(10, 10, W - 20, H - 20); g.fillStyle = '#f0dca4'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, 'GEZİ PARKI', W / 2, H / 2 + 5, W - 80, 92, 'Georgia, serif'); }) })); o.position.set(0, 6.35, 20.05 + (r ? -0.03 : 0.03)); o.rotation.y = r; signGroup.add(o); }); }
    // --- park ---
    const keep = [[-14, -20], [15, -62], [-14, -112], [12, -30], [-12, -86], [12, -140], [-12, -4]], busy = (x, z, r) => keep.some(([a, b]) => Math.hypot(x - a, (z - b) * 0.8) < r);
    const pits = [-37.75, -71.75, -127.75, -159.75];
    seed = 99; const spots = [];
    for (let z = 14; z > SQUARE + 2; z -= 7.6) [-1, 1].forEach(s => { let x = s * rr(10.9, 12.2), zz = z + rr(-1.2, 1.2); if (busy(x, zz, 2.4)) x = s * 20; spots.push([x, zz, rr(0.95, 1.18)]); if (R() < 0.85) spots.push([s * rr(19, 27), z + rr(-3, 3), rr(1, 1.35), 1]); if (R() < 0.8) spots.push([s * rr(31, 43), z + rr(-3, 3), rr(1.05, 1.5), 1]); });
    [[24, -196], [-24, -196], [25, -212], [-25, -212], [25, -228], [-25, -228], [38, -204], [-38, -204]].forEach(([x, z]) => spots.push([x, z, 1.05, 1]));
    for (let i = spots.length - 1; i >= 0; i--) if (inSide(spots[i][0], spots[i][1], 1.2)) spots.splice(i, 1);   // yan hikâyelerin yeri (gezi_sahne.js)
    const tc = ['#d8672a', '#2d5fa8', '#3c7d3f', '#b5302b', '#d8a82e', '#5d6b77', '#1f7f86', '#8b4a86'], tentAt = [];
    for (let i = 0; i < 44; i++) { const s = i % 2 ? 1 : -1, z = 12 - i * 4.35, x = s * (i % 4 < 2 ? rr(14.4, 17) : rr(20, 27)); if (z < SQUARE + 6) break; if (inSide(x, z, 1.8) || busy(x, z, 3.8) || spots.some(([a, b]) => Math.hypot(a - x, b - z) < 2.1)) continue; tent(S, x, z, rr(0, 6.28), tc[i % tc.length], rr(0.9, 1.25)); tentAt.push([x, z]); }
    for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, z = 6 - i * 20.5; if (!busy(s * 9.9, z, 2.6)) bench(S, s * 9.9, z, -s * Math.PI / 2); lamppost(S, -s * 9.35, i === 6 ? -131 : z - 5, [-1, 1]); }
    [-1, 1].forEach(s => { let top = 18.5; [...pits, -999].forEach(p => { const b = Math.max(p + 1.9, SQUARE + 1); hedge(S, s * 8.45, top, b); top = p - 1.9; }); });
    grassBlocks = [...tentAt.map(([x, z]) => [x, z, 1.5]), ...keep.map(([x, z]) => [x, z, 2.2])];
    trees(group, casters, spots);
    // pankartlar (yola dönük, direkli)
    const BN = [['ÇAPULCU', '#b01818'], ['HER YER TAKSİM', '#161616'], ['DİREN GEZİ', '#1d6b34'], ['ÇAPULCUYUZ', '#5b2a86']];
    for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, x = s * 9.75, z = i === 4 ? -88 : 11 - i * 21, o = clothMesh(4.4, 1.15, slogan(...BN[i % 4]), 12, 0.1), ry = -s * Math.PI / 2 * 0.72; o.position.set(x, 2.55, z); o.rotation.y = ry; cloths.add(o); [-2.2, 2.2].forEach(q => S.geo('wood', CYL6, mx(x + Math.cos(ry) * q, 1.6, z - Math.sin(ry) * q, 0, 0.04, 3.3, 0.04))); }
    // --- meydan ---
    monument(S, 0, END - 9); akm(S, group, cloths); skyline(S);
    [-1, 1].forEach(s => { S.box('ashlar', s * 18.4 - 0.4, s * 18.4 + 0.4, 0, 0.62, END, SQUARE, '#d8d0be', 1.6); S.box('plain', s * 18.4 - 0.5, s * 18.4 + 0.5, 0.62, 0.74, END - 0.5, SQUARE, '#ece5d6', 1.6); });
    S.box('ashlar', -18.8, 18.8, 0, 0.62, END - 0.8, END, '#d8d0be', 1.6); S.box('plain', -18.9, 18.9, 0.62, 0.74, END - 0.9, END + 0.1, '#ece5d6', 1.6);
    [-16, 16].forEach(x => [SQUARE - 8, END + 10].forEach(z => { lamppost(S, x * 1.24, z, [-1, 1]); }));
    [-1, 1].forEach(s => { S.geo('steel', CYL, mx(s * 17, 6.5, END - 4, 0, 0.09, 13, 0.09)); const o = clothMesh(4.6, 3, flagTR, 16, 0.32); o.position.set(s * 17 + 2.35, 11.2, END - 4); cloths.add(o); });
    // polis bariyerleri, sökülmüş kaldırım taşları, lastikler (yolun dışında)
    seed = 1234; const tire = new THREE.TorusGeometry(0.3, 0.13, 9, 18);
    const fence = (x, z, ry) => { const b = (a, y, w, h) => S.geo('steel', new THREE.BoxGeometry(w, h, 0.035), mx(x, 0, z, ry).multiply(mx(a, y, 0))); b(0, 1.05, 2.1, 0.045); b(0, 0.2, 2.1, 0.045); b(-1.03, 0.62, 0.045, 0.9); b(1.03, 0.62, 0.045, 0.9); for (let i = 0; i < 11; i++) b(-0.9 + i * 0.18, 0.62, 0.018, 0.85); };
    for (let i = 0; i < 9; i++) [-1, 1].forEach(s => fence(s * (21 + (i % 2) * 0.3), SQUARE - 6 - i * 2.3 - (i > 4 ? 12 : 0), Math.PI / 2 + rr(-0.2, 0.2)));
    for (let i = 0; i < 26; i++) { const s = R() < 0.5 ? 1 : -1, x = s * rr(19.6, 23), z = rr(END, SQUARE - 3); for (let k = 0; k < 7; k++) S.geo('plain', roundGeo(0.26, 0.15, 0.2, 0.03), mx(x + rr(-0.6, 0.6), 0.09 + (k > 4 ? 0.14 : 0), z + rr(-0.6, 0.6), R() * 6, 1, 1, 1, rr(-0.3, 0.3)), pick(['#a9a396', '#8f897d', '#bdb7aa'])); if (i % 3 === 0) S.geo('rubber', tire, mx(x + 0.9, 0.14, z, 0, 1, 1, 1, Math.PI / 2)); }
    buildSides(S, M);   // Kabataş ve Dolmabahçe Camii
    const shades = new Set(['deniz', 'granite', 'path', 'lawn', 'lamp', 'railing']);
    S.meshes().forEach(m => { group.add(m); if (!shades.has(m.userData.k)) casters.push(m); });
    group.add(cloths, signGroup);
    const sky = bakeSky(G.renderer, SUN, 0.55), dome = skyDome(sky), env = bakeEnv(G.renderer, sky);
    const cull = grass(group, (x, z) => inSide(x, z) || grassBlocks.some(([a, b, r]) => Math.hypot(a - x, b - z) < r));
    group.traverse(o => { o.updateMatrix(); if (o !== group) o.matrixAutoUpdate = false; });
    return { group, casters, dome, env, cull };
}
let grassBlocks = [];
export const addAll = (g, S) => S.meshes().forEach(o => { o.castShadow = true; g.add(o); });
let WR = null;
// Yanmış araba: yandan kesiti çıkarılmış gövde, çökük tavan, boş camlar, patlak lastikler, pas
export function wreck(g) {
    materials();
    if (!WR) {
        const S = new Mesher();
        M.rust = M.rust || std((() => { const p = new Paint(512, 512, '#3a332e', 120, 0.85); for (let i = 0; i < 1500; i++) { p.C.globalAlpha = 0.16; p.path(q => q.ellipse(R() * 512, R() * 512, 2 + R() * 16, 2 + R() * 12, R() * 3, 0, 7), pick(['#7a4a28', '#1d1a18', '#8a5630', '#2a2623', '#8b8378', '#151312']), null, null); p.C.globalAlpha = 1; } return p.noise(0.22, 0.4, 64, 30).mats(1.6, { metalness: 0.4 }); })());
        const ex = (pts, w, bev, x = 0) => { const sh = new THREE.Shape(); pts.forEach(([a, b], i) => i ? sh.lineTo(a, b) : sh.moveTo(a, b)); const e = new THREE.ExtrudeGeometry(sh, { depth: w - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 8 }); e.translate(0, 0, -(w - bev * 2) / 2 + x); const u = e.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 0.5, u.getY(i) * 0.5); return e; };
        const arch = (x) => { const o = []; for (let i = 0; i <= 8; i++) { const a = Math.PI - i / 8 * Math.PI; o.push([x + Math.cos(a) * 0.4, 0.34 + Math.sin(a) * 0.4]); } return o; };
        const RY = mx(0, 0, 0, Math.PI / 2);
        S.geo('rust', ex([[-2.02, 0.32], ...arch(-1.3), ...arch(1.3), [2.0, 0.32], [2.05, 0.62], [1.9, 0.82], [1.0, 0.92], [-1.4, 0.94], [-2.0, 0.86]], 1.78, 0.06), RY);
        S.geo('rust', ex([[-1.05, 1.38], [0.35, 1.4], [0.42, 1.34], [-1.12, 1.32]], 1.46, 0.04), RY);   // tavan
        [[0.95, 0.9, 0.38, 1.36], [-0.25, 0.92, -0.25, 1.36], [-1.55, 0.92, -1.08, 1.34]].forEach(([a, b, c, d]) => [-1, 1].forEach(s => { const A = new THREE.Vector3(s * 0.8, b, -a), B = new THREE.Vector3(s * 0.7, d, -c), D = B.clone().sub(A); S.geo('rust', CYL6, new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.clone().normalize()), new THREE.Vector3(0.045, D.length(), 0.045))); }));
        S.box('iron', -0.72, 0.72, 0.5, 0.95, -0.8, 1.4, '#fff', 1); [-0.38, 0.38].forEach(x => { S.geo('rust', roundGeo(0.5, 0.6, 0.12, 0.05), mx(x, 1.0, 0.35, 0, 1, 1, 1, 0.2)); }); S.geo('iron', new THREE.TorusGeometry(0.17, 0.018, 5, 16), mx(-0.38, 1.02, -0.5, 0, 1, 1, 1, -0.5));
        [-1.3, 1.3].forEach(z => [-1, 1].forEach(s => { S.geo('rubber', new THREE.TorusGeometry(0.25, 0.1, 9, 20), mx(s * 0.8, 0.32, z, Math.PI / 2, 1, 0.92, 1)); S.geo('rust', CYL, mx(s * 0.8, 0.32, z, 0, 0.19, 0.12, 0.19, 0, Math.PI / 2)); }));
        S.geo('rust', roundGeo(1.75, 0.16, 0.14, 0.05), mx(0, 0.46, -2.06)); S.geo('rust', roundGeo(1.75, 0.16, 0.14, 0.05), mx(0, 0.46, 2.04, 0.04));
        for (let i = 0; i < 26; i++) S.geo('rubber', roundGeo(0.12, 0.05, 0.1, 0.015), mx(rr(-1.2, 1.2), 0.02, rr(-2.2, 2.2), R() * 6));
        WR = S.meshes();
    }
    WR.forEach(m => { const o = new THREE.Mesh(m.geometry, m.material); o.castShadow = o.receiveShadow = true; g.add(o); });
}
// Barikat: sökülmüş kaldırım taşları, kalaslar, lastik, devrik bariyer
export function rubble(g) {
    materials(); const S = new Mesher(), t = new THREE.TorusGeometry(0.31, 0.13, 9, 18);
    for (let i = 0; i < 46; i++) { const l = i / 46, x = rr(-1.5, 1.5), h = (1 - Math.abs(x) / 2.4) * 0.85; S.geo('plain', roundGeo(0.34, 0.2, 0.26, 0.035), mx(x, 0.1 + l * h, rr(-0.42, 0.42) * (1.1 - l * 0.5), R() * 6, rr(0.8, 1.25), rr(0.8, 1.2), rr(0.8, 1.25), rr(-0.4, 0.4), rr(-0.4, 0.4)), pick(['#a9a396', '#8f897d', '#bdb7aa', '#9c8f7d', '#c9c2b2'])); }
    [[-0.7, 0.62, 0.18, 0.5], [0.75, 0.5, -0.1, -0.35]].forEach(([x, y, z, r]) => S.geo('wood', new THREE.BoxGeometry(2.0, 0.05, 0.2), mx(x, y, z, r, 1, 1, 1, 0, r * 0.9)));
    S.geo('rubber', t, mx(0.45, 0.82, 0.12, 0.4, 1, 1, 1, 1.2)); S.geo('rubber', t, mx(-1.05, 0.32, 0.46, 0.2, 1, 1, 1, 0.25)); S.geo('rubber', t, mx(1.25, 0.15, 0.35, 0, 1, 1, 1, 1.571));
    S.geo('paint', new THREE.CylinderGeometry(0.045, 0.045, 2.4, 8), mx(-0.1, 0.9, -0.15, 0.3, 1, 1, 1, 0, 1.35), '#b32a22');
    addAll(g, S);
}
// Meydanın kapısı: taş, kasa, lastik, devrik bariyerlerden yüksek barikat
export function bigBarricade(g) {
    materials(); const S = new Mesher(), t = new THREE.TorusGeometry(0.36, 0.15, 9, 18); seed = 555;
    for (let i = 0; i < 210; i++) { const l = Math.pow(i / 210, 0.8); S.geo('plain', roundGeo(0.5, 0.32, 0.4, 0.05), mx(rr(-7.7, 7.7), 0.14 + l * 1.75, rr(-0.55, 0.55) * (1.15 - l * 0.6), R() * 6, rr(0.75, 1.3), rr(0.8, 1.2), rr(0.8, 1.2), rr(-0.35, 0.35), rr(-0.35, 0.35)), pick(['#a9a396', '#8f897d', '#bdb7aa', '#9c8f7d', '#c9c2b2', '#857a6a'])); }
    for (let i = 0; i < 12; i++) S.geo('rubber', t, mx(-7.2 + i * 1.3, rr(0.3, 2.0), rr(0.2, 0.62), rr(-0.6, 0.6), 1, 1, 1, rr(-0.4, 0.5)));
    for (let i = 0; i < 11; i++) S.geo('wood', new THREE.BoxGeometry(rr(1.8, 3.2), 0.06, 0.24), mx(-6.8 + i * 1.36, rr(0.9, 2.2), rr(-0.3, 0.5), rr(-0.5, 0.5), 1, 1, 1, 0, rr(-0.7, 0.7)));
    for (let i = 0; i < 5; i++) { const m0 = mx(-6 + i * 3, 1.5, 0.45, rr(-0.3, 0.3), 1, 1, 1, rr(-0.25, 0.1), rr(-0.3, 0.3)), b = (a, y, w, h) => S.geo('steel', new THREE.BoxGeometry(w, h, 0.035), m0.clone().multiply(mx(a, y, 0))); b(0, 0.55, 2.1, 0.045); b(0, -0.4, 2.1, 0.045); b(-1.03, 0.07, 0.045, 1); b(1.03, 0.07, 0.045, 1); for (let k = 0; k < 11; k++) b(-0.9 + k * 0.18, 0.07, 0.018, 0.95); }
    addAll(g, S);
}

const SMOKE_G = [0.40, 0.42, 0.41], DARK = [0.05, 0.045, 0.042], FIRE = [2.4, 0.85, 0.2];
export const HQ = {
    sunDir: SUN,
    // world.js zemini ve kenarları kurmaz, streets.js mahalleyi kurmaz; görünen yüz burada
    build(scene, W) {
        const w = W0rld = W0rld || make(W.plan.junctions); w.boxes = w.boxes || camBoxes.splice(0); W.camBoxes = w.boxes;
        scene.add(w.group, w.dome); scene.environment = w.env; scene.background = null;
        W.cull.push(...w.cull.map(c => ({ ...c, far: COARSE ? 42 : 62 })));
        const cast = [...w.casters]; bakeStatic(G.renderer, cast, SUN, { x0: -34, x1: 34, z0: 112, z1: -262, h: 24 }, COARSE ? 1024 : 1536, 4096);
        scene.onBeforeRender = (r, s, cam) => { lookFrame(cam); w.dome.position.setFromMatrixPosition(cam.matrixWorld); };
        // meydandaki ve parktaki kalabalık: bayrak sallayan, alkışlayan, seyreden insanlar
        const folk = (n, f) => Array.from({ length: COARSE ? Math.ceil(n * 0.6) : n }, () => ({ ...(Math.random() < 0.5 ? looks.press() : looks.man()), hair: Math.random() < 0.5 ? '#292524' : '#6b4a2c', s: 0.94 + Math.random() * 0.14, ...f(Math.random, Math.random) }));
        const F = (a, b) => a + Math.random() * (b - a), flagged = o => { if (Math.random() < 0.3) { o.hold = HOLD.flag; } return o; };
        [[-1, -199], [1, -199], [-1, -220], [1, -220]].forEach(([s, z], i) => poseCycle(scene, W, folk(13, () => ({ x: s * F(20.2, 25), z: z + F(-9, 9), yaw: -s * Math.PI / 2 + F(-0.5, 0.5) })).map(flagged), [o => o.hold ? 'point' : 'cheer', o => o.hold ? 'cheer' : 'clap'], [1.1, 0.9], { offset: i * 0.5 }));
        poseCycle(scene, W, folk(22, () => { const x = F(-15, 15); return { x: Math.abs(x) < 6 ? x + Math.sign(x) * 6 : x, z: END - F(2, 14), yaw: F(-0.4, 0.4) }; }).map(flagged), [o => o.hold ? 'cheer' : 'clap', o => o.hold ? 'point' : 'cheer'], [1, 1.2]);
        [[-13, -48], [13, -96], [-12.5, -140], [12.6, -14], [-13, -160]].forEach(([x, z]) => crowd(scene, folk(7, () => ({ x: x + F(-1.2, 1.2), z: z + F(-3, 3), yaw: -Math.sign(x) * Math.PI / 2 + F(-0.6, 0.6), pose: ['stand', 'clap', 'phone', 'cheer', 'sit'][Math.random() * 5 | 0] })), { shadow: true }));
        // duman: meydanda ve kavşaklarda gaz bulutu, yanan barikat, sokakta ince pus
        const sm = makeSmoke(scene, 0), p = new THREE.Vector3(), v = new THREE.Vector3(); let t = 0;
        const gas = [[-21, 0.4, -200], [22, 0.4, -226], [-24, 0.4, -94], [12.5, 0.4, -100], [17, 0.3, 40], [-18, 0.3, 72]], fires = [[-13.6, 0.5, -181.5], [13.6, 0.5, -181.5], [-24, 0.4, 41], [24, 0.4, 73]];
        W.smoke = sm;
        W.movers.push((dt, time) => {
            T.value = time % 1000; sm.update(dt); t -= dt; if (t > 0) return; t = 0.09;
            const c = G.player.pos;
            for (const [x, y, z] of gas) if (Math.abs(z - c.z) < 70 && Math.random() < 0.3) sm.emit(p.set(x + (Math.random() - 0.5) * 5, y + 0.6, z + (Math.random() - 0.5) * 6), v.set(-0.5 + Math.random() * 0.5, 0.35 + Math.random() * 0.4, Math.random() * 0.6), 3, 9, 6, SMOKE_G, 0.11);
            for (const [x, y, z] of fires) if (Math.abs(z - c.z) < 70) { sm.emit(p.set(x + (Math.random() - 0.5) * 1.1, y, z + (Math.random() - 0.5) * 0.7), v.set((Math.random() - 0.5) * 0.4, 1.7, 0), 0.75, 0.25, 0.65, FIRE, 0.85, 0.95); if (Math.random() < 0.4) sm.emit(p.set(x, y + 1, z), v.set(0.35, 1.9, 0.2), 0.7, 4.4, 4.5, DARK, 0.42); }
        });
    },
    brick() { materials(); return M.brick; },
    // raf: tahta iskele (kalaslar, çelik boru ayaklar)
    shelf(m, w, d) {
        materials(); const u = m.geometry.attributes.uv, P = m.geometry.attributes.position;
        for (let i = 0; i < u.count; i++) { const f = Math.floor(i / 4); u.setXY(i, (f < 2 ? P.getZ(i) : P.getX(i)) * 0.45, (f === 2 || f === 3 ? P.getZ(i) : P.getY(i)) * 0.8); }
        m.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(P.count * 3).fill(1), 3)); m.material = M.wood; m.receiveShadow = true;
        const top = m.position.y, S = new Mesher();
        for (const a of [-1, 1]) for (const b of [-1, 1]) { S.geo('steel', CYL6, mx(a * (w / 2 - 0.12), -top / 2, b * (d / 2 - 0.12), 0, 0.045, top + 0.3, 0.045)); S.geo('steel', CYL6, mx(a * (w / 2 - 0.12), -top + 0.03, b * (d / 2 - 0.12), 0, 0.11, 0.05, 0.11)); }
        const L = Math.hypot(d - 0.24, top - 0.4), an = Math.atan2(d - 0.24, top - 0.4); [-1, 1].forEach(a => S.geo('steel', CYL6, mx(a * (w / 2 - 0.12), -top / 2, 0, 0, 0.028, L, 0.028, an)));
        S.meshes().forEach(o => { o.castShadow = true; m.add(o); });
    },
    props: {
        burnt: { build: (g, r) => wreck(g, r) },
        barricade: { build: (g, r) => rubble(g, r) },
        crates: { build: (g) => {
            const S = new Mesher(); for (const [x, y] of [[-0.5, 0], [0.5, 0], [-0.5, 1]]) { S.box('wood', x - 0.46, x + 0.46, y + 0.04, y + 0.96, -0.46, 0.46, '#fff', 1.4);
                for (const a of [-1, 1]) for (const b of [-1, 1]) { S.box('wood', x + a * 0.44 - 0.055, x + a * 0.44 + 0.055, y, y + 1, b * 0.45 - 0.06, b * 0.45 + 0.06, '#8f7f6c', 3); S.box('wood', x - 0.5, x + 0.5, y + (a > 0 ? 0.88 : 0), y + (a > 0 ? 1 : 0.12), b * 0.455 - 0.055, b * 0.455 + 0.055, '#a08d77', 3); S.box('wood', x + b * 0.455 - 0.055, x + b * 0.455 + 0.055, y + (a > 0 ? 0.88 : 0), y + (a > 0 ? 1 : 0.12), -0.5, 0.5, '#a08d77', 3); } }
            addAll(g, S);
        } },
        bins: { build: (g) => { const S = new Mesher(); [-0.4, 0.4].forEach((x, i) => { const c = i ? '#5d666b' : '#2f5a3c'; S.geo('paint', new THREE.CylinderGeometry(0.36, 0.31, 0.92, 20), mx(x, 0.47, 0), c); for (let k = 0; k < 3; k++) S.geo('paint', new THREE.TorusGeometry(0.345 + k * 0.008, 0.018, 5, 22), mx(x, 0.25 + k * 0.28, 0, 0, 1, 1, 1, Math.PI / 2), c); S.geo('paint', new THREE.SphereGeometry(0.38, 20, 6, 0, 6.29, 0, 1.2), mx(x, 0.88, 0, 0, 1, 0.5, 1), c); S.geo('iron', new THREE.TorusGeometry(0.08, 0.015, 5, 10), mx(x, 1.08, 0)); }); addAll(g, S); } }
    },
    mats: () => materials()
};
