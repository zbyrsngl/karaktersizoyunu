// HIRHIZ 3D — 2. bölümün dünyası: yağmurlu bir aralık gecesi. Dar apartman sokağı → Bozdoğan Kemeri → Vatan Caddesi → Emniyet binası.
// Ölçüler ve çarpışmalar world.js / streets.js'te; burası yalnız görünen yüz. Ortak doku ve geometri araçları taksim.js'ten.
// Islak yol: caddenin iki yanı ve Emniyet'in cephesi bir kez düz resim olarak çizilir; asfalt, bakış ışınının o cepheye değdiği yeri
// okur (yansıma ışık ve tabelalarla birebir oturur, sahne ikinci kez çizilmez).
import * as THREE from '../vendor/three.module.min.js';
import { G } from './state.js?v=1.49';
import { canvasTex, fitText } from './util.js?v=1.49';
import { tr } from './i18n.js?v=1.49';
import { bakeSky, bakeEnv, skyDome } from './canyon.js?v=1.49';
import { makeSmoke } from './jets.js?v=1.49';
import { poseCycle, looks, HOLD } from './decor.js?v=1.49';
import { LOOK, bakeStatic, patchLook, lookFrame, roundGeo } from './look.js?v=1.49';
import { slot, camBox, camBoxes, Paint, Mesher, materials, std, litGlass, GLASSW, wall, clothMesh, flagTR, treeGeo, addAll, mx, CYL, rr, pick, reseed, rnd as R, T, HQ } from './taksim.js?v=1.49';

const COARSE = matchMedia('(pointer: coarse)').matches;
const MOON = new THREE.Vector3(0.34, 0.86, 0.38).normalize();
const HW = 8, EXT = 100, ARCH = 18, SQUARE = -184, END = -236, FRONT = END - 26;   // sokak | kemer | cadde | meydan | Emniyet cephesi
const WALK = 17;                          // caddede binaların başladığı x (geniş kaldırım)
const LAMP = { p: 18, x: 7.6, y: 5.9, o: 9 };
const CYL6 = new THREE.CylinderGeometry(1, 1, 1, 7), SPH = new THREE.SphereGeometry(1, 14, 10);

// ------------------------------------------------------------------ ISLAK YOL
export const WET = { uL: { value: null }, uR: { value: null }, uF: { value: null }, uWet: { value: 0 }, uTm: T };
const ELEV = { z0: 114, z1: -262, h: 28, fx: 46, fh: 34 };
export function wetGround(o, puddle) {
    const m = std(o); m.envMapIntensity = 0.25;
    m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, WET);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D uL,uR,uF; uniform float uWet,uTm; float pud; float lkPow(float z);
float gh(vec2 p){ p=fract(p*vec2(.1031,.1130)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*97.); }
float gn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y); }
// damla halkaları (su birikintisinde)
vec2 drops(vec2 p){ vec2 r=vec2(0.); for(int k=0;k<2;k++){ vec2 q=p*(1.7+float(k)*.9)+float(k)*7.3, i=floor(q), f=fract(q)-.5; float h=gh(i), t=fract(uTm*.9+h*7.); vec2 c=f-(vec2(gh(i+3.),gh(i+9.))-.5)*.5; float d=length(c); r+=c/max(d,.02)*sin((d-t*.45)*48.)*smoothstep(.06,.0,abs(d-t*.45))*(1.-t); } return r; }
vec3 elev(vec3 W, vec3 R, float b){
    float P=W.z>18.?9.3:(W.z>-184.?16.:38.), s=R.x<0.?-1.:1., t=(s*P-W.x)/(abs(R.x)<1e-4?s*1e-4:R.x), tf=R.z<-1e-4?(${FRONT.toFixed(1)}-W.z)/R.z:1e5;
    if(tf<t){ vec3 h=W+R*tf; vec2 q=vec2(h.x/${(ELEV.fx * 2).toFixed(1)}+.5,h.y/${ELEV.fh.toFixed(1)}); if(q.y>.98||abs(h.x)>${ELEV.fx.toFixed(1)}) return vec3(.05,.045,.06); return texture2D(uF,q,b).rgb*1.7*exp(-tf*.0035)*(.06+.94*lkPow(-207.)); }
    vec3 h=W+R*t; float u=(h.z-(${ELEV.z1.toFixed(1)}))/${(ELEV.z0 - ELEV.z1).toFixed(1)}, v=h.y/${ELEV.h.toFixed(1)}; if(v>.98||u<0.||u>1.) return vec3(.05,.045,.06);
    return (s<0.?texture2D(uL,vec2(1.-u,v),b):texture2D(uR,vec2(u,v),b)).rgb*exp(-t*.006)*(.06+.94*lkPow(h.z));   // elektriği kesik sokak yansımaz
}`)
            .replace('#include <map_fragment>', `#include <map_fragment>
vec3 gW=(uCamW*vec4(-vViewPosition,1.)).xyz; float gM=gn(gW.xz*.13)*.5+gn(gW.xz*.43+7.)*.32+gn(gW.xz*1.7)*.18; diffuseColor.rgb*=mix(.7,1.2,gM);
pud=smoothstep(${(0.60 - puddle * 0.22).toFixed(3)},${(0.68 - puddle * 0.2).toFixed(3)},gn(gW.xz*vec2(.34,.16)+31.)*.62+gn(gW.xz*.9+5.)*.38); diffuseColor.rgb*=mix(.62,.34,pud);`)
            .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(max(roughnessFactor*.6,.35),.08,pud);');
        patchLook(sh);
        sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `if(uWet>.5){
    vec3 V=normalize(cameraPosition-gW), n=inverseTransformDirection(normal,viewMatrix); n=normalize(mix(vec3(n.x*.30,n.y,n.z*.30),vec3(0.,1.,0.),pud)); float dist=length(cameraPosition-gW);
    if(pud>.01&&dist<26.&&uNight<1.5){ vec2 dr=drops(gW.xz)*.05*pud*smoothstep(26.,10.,dist); n=normalize(n+vec3(dr.x,0.,dr.y)); }
    vec3 rR=reflect(-V,n); rR.y=max(rR.y,.004); float b=mix(2.6,.4,pud), sp=mix(.55,.14,pud);
    vec3 c=(elev(gW,rR,b)*1.2+elev(gW,normalize(rR*vec3(1.,1.-sp,1.)),b)+elev(gW,normalize(rR*vec3(1.,1.+sp*1.6,1.)),b))/3.2;
    for(int i=0;i<2;i++){ vec3 d=uPolP[i]-gW; float l=length(d); d=normalize(d*vec3(1.,.3,1.)); vec3 r=normalize(rR*vec3(1.,.3,1.)); c+=uPolC[i]*pow(max(dot(r,d),0.),420.)*.035/(1.+l*.05); }
    float fr=.045+.955*pow(1.-max(dot(n,V),0.),4.2); outgoingLight+=c*c*1.9*fr*mix(.75,1.5,pud)+c*fr*mix(.25,.55,pud);
}
#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'wet' + puddle;
    return m;
}
// Bölüm açılırken: gölgelendiricileri arkada derlenince çizilir (yukle.js); G.bakes yoksa hemen
// lit: kesintideki sokak yansımalar çizilirken yakılır (fener.js bakeLit)
export function queueElev(scene, owner, pts = [], lit = null) {
    if (WET.owner === owner) return;
    const hide = v => pts.forEach(p => { p.visible = v; }), run = () => { hide(false); lit && lit(true); scene.updateMatrixWorld(true); bakeElev(G.renderer, scene); hide(true); lit && lit(false); WET.owner = owner; };
    if (!G.bakes) { run(); return; }
    G.bakes.push({ run, prep() {   // çizimle aynı koşullar: dokuya çizim, sis yok
        const R = G.renderer, old = R.getRenderTarget(), fog = scene.fog, rt = ELEV.rt || (ELEV.rt = new THREE.WebGLRenderTarget(4, 4)); rt.texture.colorSpace = THREE.SRGBColorSpace;
        scene.updateMatrixWorld(true); scene.fog = null; R.setRenderTarget(rt);
        try { return R.compileAsync(scene, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 60)); } finally { R.setRenderTarget(old); scene.fog = fog; }
    } });
}
// Caddenin yan görünüşlerini ve Emniyet'in cephesini dokulara çizer
export function bakeElev(renderer, scene) {
    const max = Math.min(4096, renderer.capabilities.maxTextureSize), mk = (w, h) => { const r = new THREE.WebGLRenderTarget(w, h, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); r.texture.colorSpace = THREE.SRGBColorSpace; r.texture.anisotropy = 4; return r; };
    const old = renderer.getRenderTarget(), fog = scene.fog, len = ELEV.z0 - ELEV.z1, zc = (ELEV.z0 + ELEV.z1) / 2; scene.fog = null; WET.uWet.value = 0; renderer.setClearColor(0x0a0b10, 1);
    WET.uL.value = WET.uR.value = WET.uF.value = null;   // bölüm ikinci kez açılınca: içine çizilen doku aynı anda okunmasın (WebGL 'feedback loop' hatası)
    for (const [k, s] of [['uL', -1], ['uR', 1]]) {
        const c = new THREE.OrthographicCamera(-len / 2, len / 2, ELEV.h, 0, 0, 60); c.position.set(s * 6.9, 0, zc); c.lookAt(s * 20, 0, zc); c.updateMatrixWorld(true);
        const r = WET[k].rt || (WET[k].rt = mk(COARSE ? max / 2 : max, 256)); renderer.setRenderTarget(r); renderer.clear(); renderer.render(scene, c); WET[k].value = r.texture;
    }
    const c = new THREE.OrthographicCamera(-ELEV.fx, ELEV.fx, ELEV.fh, 0, 0, 60); c.position.set(0, 0, FRONT + 24); c.lookAt(0, 0, FRONT); c.updateMatrixWorld(true);
    const r = WET.uF.rt || (WET.uF.rt = mk(1024, 384)); renderer.setRenderTarget(r); renderer.clear(); renderer.render(scene, c); WET.uF.value = r.texture;
    renderer.setRenderTarget(old); scene.fog = fog; WET.uWet.value = 1; renderer.setClearColor(0x000000, 1);
}

// ------------------------------------------------------------------ MALZEMELER
let M = null;
// tabandan vuran projektör ışığı (kemer, Emniyet, cami)
export function flood(m, col, base, fall, key) {
    m.onBeforeCompile = sh => {
        if (m.metalnessMap && m.vertexColors && key.startsWith('emn')) sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(uNight>.5){ float gm=smoothstep(.4,.6,texture2D(metalnessMap,vMetalnessMapUv).b); vec2 cl=floor(vMapUv*vec2(2.,1.)); float hh=fract(sin(dot(cl,vec2(12.9898,78.233)))*43758.5453); totalEmissiveRadiance+=gm*step(.42,hh)*mix(vec3(1.,.72,.42),vec3(.80,.90,1.),step(.6,fract(hh*7.)))*(.35+fract(hh*13.1)*.8); }');
        patchLook(sh);
        sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 fw=(uCamW*vec4(-vViewPosition,1.)).xyz, fn=inverseTransformDirection(normal,viewMatrix); outgoingLight+=diffuseColor.rgb*vec3(${col})*exp(-max(fw.y-${base.toFixed(1)},0.)*${fall.toFixed(3)})*(.45+.55*max(-fn.y+.35,0.)+.4*abs(fn.z)); }\n#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'flood' + key; return m;
}
export function mats() {
    if (M) return M;
    M = materials(); const S = COARSE ? 512 : 1024;
    {   // asfalt: ince çakıl, yamalar, çatlaklar
        const p = new Paint(S, S, '#4a4b4e', 120, 0.8);
        for (let i = 0; i < 9; i++) { p.C.globalAlpha = 0.5; p.rect(R() * S, R() * S, 60 + R() * 220, 40 + R() * 160, pick(['#3c3d40', '#55565a']), 118 + R() * 14, 0.8); p.C.globalAlpha = 1; }
        for (let i = 0; i < 9000; i++) { const k = 60 + R() * 90 | 0; p.rect(R() * S, R() * S, 2, 2, `rgb(${k},${k},${k + 3})`, 90 + R() * 130, null); }
        [p.C, p.H].forEach((g, q) => { reseed(9); g.strokeStyle = q ? 'rgb(40,40,40)' : '#232426'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { let x = R() * S, y = R() * S; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 14; j++) { x += (R() - 0.5) * 60; y += (R() - 0.3) * 40; g.lineTo(x, y); } g.stroke(); } });
        M.asphalt = wetGround(p.noise(0.12, 0.14, S / 8, 26).mats(1.5), 0.75);
    }
    {   // kaldırım: beton karo
        const p = new Paint(S, S, '#4b4945', 60, 0.95), n = 10, c = S / n;
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = 118 + R() * 34 | 0; p.rect(x * c + 2, y * c + 2, c - 4, c - 4, `rgb(${k},${k - 3},${k - 10})`, 150 + R() * 26, 0.7); for (let q = 1; q < 4; q++) p.rect(x * c + 4, y * c + q * c / 4, c - 8, 2, null, 120, null); }
        M.walk = wetGround(p.noise(0.12, 0.14, S / 16, 14).mats(1.8), 0.45);
    }
    M.line = wetGround({ color: '#c9c6ba', roughness: 0.6 }, 0.2);
    M.line2 = wetGround({ color: '#c9971f', roughness: 0.6 }, 0.2);
    M.apts = APTS.map((f, i) => litGlass(std(f().mats(2.4, { vertexColors: true })), 0.5 + i * 0.05));
    M.flood = flood(std({ map: M.ashlar.map, normalMap: M.ashlar.normalMap, normalScale: M.ashlar.normalScale, roughnessMap: M.ashlar.roughnessMap, metalnessMap: M.ashlar.metalnessMap, roughness: 1, metalness: 1, vertexColors: true }), '1.5,.86,.40', 0, 0.09, 'arch');
    M.emn = flood(std(emnTile().mats(2.2, { vertexColors: true })), '.62,.68,.85', 0, 0.055, 'emn');
    M.white = new THREE.MeshBasicMaterial({ color: '#fff1d2' }); M.head = new THREE.MeshBasicMaterial({ color: '#fff7e6' }); M.tail = new THREE.MeshBasicMaterial({ color: '#c3121a' });
    M.signs = signAtlas(); M.green = new THREE.MeshBasicMaterial({ color: '#2dff7a' });
    M.amber = new THREE.MeshBasicMaterial({ color: '#ffb347' });
    M.blinkR = new THREE.MeshBasicMaterial({ color: '#ff1a1a' }); M.blinkB = new THREE.MeshBasicMaterial({ color: '#2a5cff' });
    M.cab = std({ color: '#26323b', roughness: 0.08, metalness: 0.45, envMapIntensity: 2.2 });
    M.trim = std({ vertexColors: true, roughness: 0.45, metalness: 0.25 });
    M.car = std({ vertexColors: true, roughness: 0.22, metalness: 0.35, envMapIntensity: 1.1, side: THREE.DoubleSide });
    M.fence = std({ color: '#aeb6bd', roughness: 0.35, metalness: 0.75, side: THREE.DoubleSide, alphaTest: 0.45, map: canvasTex(256, 128, g => { g.strokeStyle = '#fff'; g.lineWidth = 9; g.strokeRect(8, 10, 240, 96); g.lineWidth = 5; for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo(8 + i * 20, 10); g.lineTo(8 + i * 20, 106); g.stroke(); } g.lineWidth = 9; g.beginPath(); g.moveTo(40, 106); g.lineTo(24, 128); g.moveTo(216, 106); g.lineTo(232, 128); g.stroke(); }, { repeat: [1, 1] }) });
    M.stripe = std({ roughness: 0.4, metalness: 0.1, map: canvasTex(256, 64, g => { g.fillStyle = '#eceae4'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#c4161c'; for (let i = -1; i < 5; i++) { g.beginPath(); g.moveTo(i * 64, 64); g.lineTo(i * 64 + 32, 64); g.lineTo(i * 64 + 64, 0); g.lineTo(i * 64 + 32, 0); g.fill(); } }, { repeat: [1, 1] }) });
    M.foliage2 = M.foliage;
    return M;
}
// Apartman cepheleri (bir bölme 3.4 m × kat 3.1 m)
const AW = 384, AH = 352;
const AC = (p, x, y) => { p.rect(x, y, 62, 40, '#dcdcd6', 215, 0.5, 0.1); p.path(g => g.arc(x + 22, y + 20, 15, 0, 7), '#4b4e50', 130, 0.5); for (let i = 0; i < 5; i++) p.rect(x + 42, y + 6 + i * 6, 15, 2, '#8e918f', 170, null); };
const APTS = [
    () => {   // boyalı sıva, geniş pencere, klima
        const p = new Paint(AW, AH, '#e4dccb', 130, 0.92);
        p.rect(66, 74, 236, 176, '#f2ede2', 170, 0.7); GLASSW(p, 78, 84, 212, 156, 3, 1); p.rect(58, 250, 252, 12, '#cfc6b4', 215, 0.85);
        AC(p, 312, 210); p.rect(0, AH - 26, AW, 26, '#cdc4b2', 190, 0.88); p.rect(0, AH - 30, AW, 4, '#8f8676', 70, null);
        for (let i = 0; i < 12; i++) { p.C.globalAlpha = 0.09; p.rect(R() * AW, 262 + R() * 20, 4 + R() * 12, 80, '#3a332a', null, null); p.C.globalAlpha = 1; }
        return p.noise(0.06, 0.16, 64, 12);
    },
    () => {   // BTB mozaik kaplama, iki dar pencere
        const p = new Paint(AW, AH, '#a9a294', 90, 0.6);
        for (let y = 0; y < 44; y++) for (let x = 0; x < 48; x++) { const k = 0.82 + R() * 0.3; p.rect(x * 8 + 1, y * 8 + 1, 6, 6, `rgb(${208 * k | 0},${200 * k | 0},${184 * k | 0})`, 150, 0.35); }
        for (const x of [46, 218]) { p.rect(x - 9, 66, 138, 194, '#efeadf', 185, 0.7); GLASSW(p, x, 75, 120, 176, 2, 1); p.rect(x - 14, 258, 148, 11, '#ddd6c7', 220, 0.8); if (R() < 0.7) for (let i = 0; i < 7; i++) p.rect(x, 75 + i * 10, 120, 8, '#cbc4b4', 90 + (i % 2) * 20, 0.6); }
        p.rect(0, AH - 20, AW, 20, '#7d7568', 200, 0.8);
        return p.noise(0.05, 0.12, 64, 5);
    },
    () => {   // çıkmalı daire: boydan pencere bandı, renkli panel
        const p = new Paint(AW, AH, '#d2c3ad', 130, 0.9);
        p.rect(0, 58, AW, 206, '#e9e3d6', 165, 0.7); for (let i = 0; i < 3; i++) GLASSW(p, 10 + i * 126, 68, 112, 186, 2, 1);
        p.rect(0, 266, AW, 60, '#a8654a', 175, 0.8); for (let i = 0; i < 12; i++) p.rect(i * 32, 266, 3, 60, '#7f4a36', 120, null); p.rect(0, AH - 22, AW, 22, '#cfc6b6', 200, 0.85);
        AC(p, 300, 274);
        return p.noise(0.05, 0.14, 64, 9);
    }
];
function emnTile() {   // Emniyet: beton çerçeve, dikey kanatlar, ikişer pencere (4 m × 3.6 m)
    const p = new Paint(384, 352, '#c3c1ba', 130, 0.85);
    p.rect(26, 70, 332, 200, '#20272e', 45, 0.1, 0.7); const g = p.C.createLinearGradient(0, 70, 384, 270); g.addColorStop(0, 'rgba(150,170,190,.3)'); g.addColorStop(1, 'rgba(60,70,80,.1)'); p.C.fillStyle = g; p.C.fillRect(26, 70, 332, 200);
    [26, 107, 188, 269, 350].forEach((x, i) => p.rect(x - 5, 70, i === 2 ? 14 : 9, 200, i === 2 ? '#d4d2cb' : '#8d9296', i === 2 ? 220 : 130, 0.5, 0.2)); p.rect(0, 0, 22, 352, '#d6d4cd', 225, 0.85); p.rect(362, 0, 22, 352, '#d6d4cd', 225, 0.85); p.rect(0, 278, 384, 26, '#d9d7d0', 200, 0.85); p.rect(0, 304, 384, 4, '#77756f', 70, null);
    return p.noise(0.05, 0.09, 64, 8);
}

// ------------------------------------------------------------------ BİNALAR
const TINT = ['#efe2c8', '#dcd5c6', '#e6c9a8', '#d3dad6', '#e0b9a2', '#f0eadb', '#cfd3da', '#e9d9a9'];
const SHOP = ['BAKKAL', 'BERBER', 'ÇAY OCAĞI', 'LOKANTA', 'ECZANE', 'KIRTASİYE', 'FIRIN', 'KUAFÖR', 'DÖNERCİ', 'TERZİ', 'KASAP', 'MANAV'];
const NEON = [['#0f2f6b', '#dff0ff'], ['#8f1015', '#ffe9c9'], ['#0c4a2c', '#e6ffe9'], ['#1a1a1a', '#ffd34d'], ['#5b1660', '#ffe1fb'], ['#a3480b', '#fff3d6']];
let shopN = 0;
const SIGN = i => { const n = SHOP[(i * 5 + 2) % 12]; return [n, ...(n === 'ECZANE' ? ['#e9fff0', '#0b8f3c'] : NEON[i % 6])]; };
function signAtlas() {   // 12 tabela tek dokuda: bütün cadde tek çizim
    return new THREE.MeshBasicMaterial({ map: canvasTex(512, 1056, (g, W) => { for (let i = 0; i < 12; i++) { const [n, bg, fg] = SIGN(i), H = 88; g.save(); g.translate(0, i * H); g.beginPath(); g.rect(0, 0, W, H); g.clip(); const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, bg); q.addColorStop(0.5, bg); q.addColorStop(1, '#000'); g.fillStyle = bg; g.fillRect(0, 0, W, H); g.globalAlpha = 0.35; g.fillStyle = q; g.fillRect(0, 0, W, H); g.globalAlpha = 1; g.shadowColor = fg; g.shadowBlur = 14; g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, n, W / 2, H / 2 + 4, W - 50, 58, 'Arial Black, Arial'); g.restore(); } }) });
}
export function shopSign(S, s, x, z, w) {   // s: yolun yönü (tabela oraya bakar: -s)
    const i = shopN++ % 12, X = x - s * 0.2, a = z - w / 2, b = z + w / 2, l = s > 0 ? a : b, r = s > 0 ? b : a;
    S.quad('signs', [X, 3.02, l], [X, 3.02, r], [X, 3.88, r], [X, 3.88, l], [-s, 0, 0], 1, 1 / 12, '#fff', 0, 1 - (i + 1) / 12);
    if (SIGN(i)[0] === 'ECZANE') for (const [p, q] of [[0.45, 0.15], [0.15, 0.45]]) S.box('green', x - s * 0.95 - p, x - s * 0.95 + p, 4.6 - q, 4.6 + q, a + 0.33, a + 0.47, '#fff', 1);
}
export function apartment(S, grp, x0, x1, z0, z1, fl, front) {   // front: yola bakan yüz ('x' | 'X' | null)
    const f = Math.floor(R() * 3), col = pick(TINT), k = 'apts:' + f, trim = '#' + new THREE.Color(col).lerp(new THREE.Color('#fff8ea'), 0.4).getHexString(), G0 = 3.9, FH = 3.1, h = (front ? G0 : 0) + fl * FH;
    const out = front === 'X' ? 1 : front === 'x' ? -1 : 0, jut = out ? rr(0.6, 1.0) : 0, a0 = out < 0 ? x0 - jut : x0, a1 = out > 0 ? x1 + jut : x1, y0 = front ? G0 : 0;
    const F = [['Z', a0, z1, a1, z1, [0, 0, 1]], ['z', a1, z0, a0, z0, [0, 0, -1]], ['X', a1, z1, a1, z0, [1, 0, 0]], ['x', a0, z0, a0, z1, [-1, 0, 0]]];
    F.forEach(([, ax, az, bx, bz, n]) => wall(S, k, ax, az, bx, bz, y0, h, n, col, 3.4, FH)); camBox(x0, x1, z0, z1, h); if (jut) camBox(out < 0 ? a0 - 1.05 : a0, out > 0 ? a1 + 1.05 : a1, z0, z1, h, G0 - 0.4);   // çıkma ve balkonlar
    if (front) {
        const fx = out > 0 ? x1 : x0, L = z1 - z0; S.box('plain', a0, a1, G0 - 0.12, G0, z0, z1, trim, 2, 'xXyzZ');
        wall(S, 'shop', out > 0 ? fx : fx, out > 0 ? z1 : z0, fx, out > 0 ? z0 : z1, 0, G0 - 0.1, [out, 0, 0], pick(['#6d7f8a', '#8c5a4a', '#54607a', '#a98b62', '#5b5b5b', '#c9c4b8']), 4.2, G0);
        // zemin katın yan ve arka duvarları: pencereli, altında taş süpürgelik (bina içi hiçbir yönden görünmez)
        F.forEach(([c, , , , , n]) => { if (c === front) return; const A = c === 'Z' ? [x0, z1, x1, z1] : c === 'z' ? [x1, z0, x0, z0] : c === 'X' ? [x1, z1, x1, z0] : [x0, z0, x0, z1]; wall(S, k, ...A, 0.7, G0, n, col, 3.4, FH); wall(S, 'ashlar', ...A, 0, 0.7, n, trim, 2, 2); });
        const n = Math.max(1, Math.round(L / 5.5)); for (let i = 0; i < n; i++) shopSign(S, -out, fx + out * 0.05, z0 + (i + 0.5) * L / n, Math.min(4.6, L / n - 0.6));
        // balkonlar: dolu parapet ya da demir korkuluk, saksı, çamaşır
        const X = out > 0 ? a1 : a0, bays = Math.max(1, Math.round(L / 3.4)), bw = L / bays, col2 = Math.floor(R() * bays), solid = R() < 0.55;
        for (let q = 0; q < bays; q++) { if (q !== col2 && R() < 0.4) { for (let r = 0; r < fl; r++) slot(X, G0 + r * FH, z0 + (q + 0.5) * bw, out, 0.6, 0.4, true); continue; } for (let r = 0; r < fl; r++) {
            const z = z0 + (q + 0.5) * bw, w = Math.min(1.5, bw / 2 - 0.08), y = G0 + r * FH + 0.05, o = X + out * 1.0, lo = Math.min(X, o), hi = Math.max(X, o); S.box('plain', lo, hi, y - 0.14, y, z - w, z + w, trim, 1.5); slot(X, y, z, out, w, 1.0);
            if (solid) { S.box('plain', Math.min(o, o - out * 0.08), Math.max(o, o - out * 0.08), y, y + 0.85, z - w, z + w, r % 2 ? col : trim, 1.5); [z - w, z + w - 0.08].forEach(q2 => S.box('plain', lo, hi, y, y + 0.85, q2, q2 + 0.08, trim, 1.5)); }
            else { S.quad('railing', [o, y, z - w], [o, y, z + w], [o, y + 0.95, z + w], [o, y + 0.95, z - w], [out, 0, 0], w * 2, 1); [z - w, z + w].forEach(q2 => S.quad('railing', [X, y, q2], [o, y, q2], [o, y + 0.95, q2], [X, y + 0.95, q2], [0, 0, 1], 1, 1)); }
            if (R() < 0.22) for (let i = 0; i < 5; i++) S.box('cloth', o - out * 0.2 - 0.01, o - out * 0.2 + 0.01, y + 0.75, y + 1.35, z - w + 0.2 + i * 0.5, z - w + 0.55 + i * 0.5, pick(['#e8e4da', '#7a93b5', '#b0574c', '#d8c48a', '#4d5d52']), 1);
        } }
        for (let i = 0; i < 2; i++) S.geo('iron', CYL6, mx(X + out * 0.06, G0 + (h - G0) / 2, z0 + 0.3 + i * (L - 0.6), 0, 0.05, h - G0, 0.05));   // yağmur borusu
    }
    // çatı: korkuluk, su deposu, çanak antenler, bacalar
    S.box('plain', a0 - 0.15, a1 + 0.15, h, h + 0.5, z0 - 0.1, z1 + 0.1, trim, 2);
    const cx = (a0 + a1) / 2, cz = (z0 + z1) / 2; if (R() < 0.7) S.box('plain', cx - 1.8, cx + 1.8, h, h + 2.8, cz - 1.6, cz + 1.6, '#b9b2a4', 2); if (R() < 0.5) S.geo('steel', CYL, mx(cx + 3, h + 1.4, cz - 2, 0, 0.7, 1.5, 0.7));
    for (let i = 0; i < 3; i++) { const x = rr(a0 + 1, a1 - 1), z = rr(z0 + 1, z1 - 1); S.geo('iron', CYL6, mx(x, h + 1, z, 0, 0.03, 1.6, 0.03)); S.geo('plain', new THREE.SphereGeometry(0.5, 14, 5, 0, 6.29, 0, 0.9), mx(x, h + 1.7, z, 0.5, 1, 1, 1, 1.9), '#d8d8d4'); }
}
function district(S, grp, J) {
    const side = (s, from, to, gaps, X, lens, fls) => {
        let z = from; while (z > to) {
            const g = gaps.find(([a, b]) => z <= a && z > b); if (g) { z = g[1]; continue; }
            const below = gaps.filter(([a]) => a < z).sort((p, q) => q[0] - p[0])[0], lim = below ? below[0] : to; let e = z - rr(...lens); if (e < lim + lens[0] * 0.5) e = lim;
            if (z - e < 2) { z = e - 0.01; continue; } const a = s * X, b = s * (X + rr(11, 13)); apartment(S, grp, Math.min(a, b), Math.max(a, b), e + 0.02, z, fls[Math.floor(R() * fls.length)], s < 0 ? 'X' : 'x'); z = e;
        }
    };
    [-1, 1].forEach(s => {
        side(s, EXT + 26, 24, J.filter(j => j.s === s).map(j => [j.z + j.hw + 0.2, j.z - j.hw - 0.2]), HW + 1.3, [9, 13], [4, 5, 5, 6]);
        side(s, 11, SQUARE - 2, [], WALK, [13, 19], [5, 6, 6, 7, 8]);
        for (let i = 0; i < 3; i++) { const z = SQUARE - 10 - i * 19, a = s * 34, b = s * 47; apartment(S, grp, Math.min(a, b), Math.max(a, b), z - 17, z, 6 + i % 2, s < 0 ? 'X' : 'x'); }
    });
    apartment(S, grp, -22, 22, EXT + 30, EXT + 40, 7, null);
    J.forEach(j => {
        const s = j.s; for (const q of [1, -1]) { let x = HW + 14.5; while (x < HW + j.len + 2) { const l = rr(7, 10), a = s * x, b = s * (x + l), c = j.z + q * (j.hw + 0.3), d = j.z + q * (j.hw + 9.3); apartment(S, grp, Math.min(a, b), Math.max(a, b), Math.min(c, d), Math.max(c, d), 4 + Math.floor(R() * 2), null); x += l + 0.05; } }
        const a = s * (HW + j.len + 1.2), b = a + s * 9; apartment(S, grp, Math.min(a, b), Math.max(a, b), j.z - j.hw - 9.5, j.z + j.hw + 9.5, 4, s > 0 ? 'x' : 'X');
    });
}
function aqueduct(S) {   // Bozdoğan Kemeri: iki katlı taş kemer, yolun üstünden geçer
    const sh = new THREE.Shape(); sh.moveTo(-70, 0); sh.lineTo(70, 0); sh.lineTo(70, 25); sh.lineTo(-70, 25); sh.closePath();
    const hole = (x, w, y0, ys) => { const h = new THREE.Path(); h.moveTo(x - w, y0); h.lineTo(x - w, ys); h.absarc(x, ys, w, Math.PI, 0, true); h.lineTo(x + w, y0); h.closePath(); sh.holes.push(h); };
    hole(0, 8.7, 0.001, 5.6); for (let i = 0; i < 5; i++) [-1, 1].forEach(s => hole(s * (15.6 + i * 10.6), 3.3, 0.001, 7.4)); for (let i = -7; i <= 7; i++) hole(i * 8.7, 2.7, 16, 19.6);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 4.2, bevelEnabled: false, curveSegments: 14 }); g.translate(0, 0, ARCH - 4.2); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 0.42, u.getY(i) * 0.42); S.geo('flood', g, mx(0, 0, 0), '#d9c7a4');
    [-1, 1].forEach(s => { camBox(s < 0 ? -12.3 : 8.7, s < 0 ? -8.7 : 12.3, ARCH - 4.2, ARCH, 11); camBox(s < 0 ? -23 : 18.9, s < 0 ? -18.9 : 23, ARCH - 4.2, ARCH, 11); }); camBox(-12, 12, ARCH - 4.2, ARCH, 25, 14.5);
    S.box('flood', -70, 70, 15.1, 15.5, ARCH - 4.5, ARCH + 0.3, '#e6d6b4', 2); S.box('flood', -70, 70, 25, 25.5, ARCH - 4.5, ARCH + 0.3, '#e6d6b4', 2);
}
export function streetLamp(S, x, z, s, glow) {   // iki kollu olmayan yüksek cadde lambası; başı yola uzanır
    S.geo('steel', CYL, mx(x + s * 0.55, 0.3, z, 0, 0.14, 0.6, 0.14)); S.geo('steel', CYL, mx(x + s * 0.55, 3.2, z, 0, 0.065, 6, 0.065)); S.geo('steel', CYL6, mx(x + s * 0.18, 6.15, z, 0, 0.045, 0.85, 0.045, 0, s * 1.35));
    S.geo('iron', roundGeo(0.75, 0.12, 0.3, 0.05), mx(x - s * 0.1, 6.18, z)); S.geo('white', roundGeo(0.55, 0.05, 0.2, 0.02), mx(x - s * 0.1, 6.11, z)); glow.push([x - s * 0.1, 6.05, z, 2.6, 1, 0.68, 0.34]);
}
function emniyet(S, grp) {
    const z = FRONT, w = 42, h = 27; S.quad('emn', [-w, 5.2, z], [w, 5.2, z], [w, h, z], [-w, h, z], [0, 0, 1], 21, 6, '#d8dade'); [-1, 1].forEach(s => S.quad('emn', [s * w, 0, z - 9 - 9 * s], [s * w, 0, z - 9 + 9 * s], [s * w, h, z - 9 + 9 * s], [s * w, h, z - 9 - 9 * s], [s, 0, 0], 4, 7, '#d8dade'));
    S.box('emn', -w - 0.6, w + 0.6, h, h + 1.6, z - 18, z + 0.7, '#e6e6e2', 90); S.box('plain', -14, 14, h + 1.6, h + 5.4, z - 14, z - 5, '#9a9c9e', 2.5);
    S.box('modern', -w, w, 0, 5.2, z - 1.6, z - 1.5, '#aeb6bc', 5.2, 'Z'); for (let i = 0; i <= 14; i++) S.box('flood', -w + i * 6 - 0.35, -w + i * 6 + 0.35, 0, 5.2, z - 0.7, z, '#d7d4cc', 1.6);
    S.box('plain', -9, 9, 4.7, 5.3, z - 0.5, z + 5.5, '#dcdad3', 2); [-8, -3, 3, 8].forEach(x => S.geo('plain', CYL, mx(x, 2.4, z + 4.9, 0, 0.28, 4.7, 0.28), '#d7d4cc')); for (let i = 0; i < 4; i++) S.box('ashlar', -9.5 - i * 0.4, 9.5 + i * 0.4, 0, 0.6 - i * 0.15, z, z + 6 + i * 0.4, '#c9c5ba', 1.8);
    for (let i = 0; i < 5; i++) S.box('white', -7 + i * 3.4, -5.9 + i * 3.4, 4.64, 4.69, z + 1.5, z + 3.5, '#fff', 1);
    const t = canvasTex(1536, 128, (g, W, H) => { g.fillStyle = '#0b1f4d'; g.fillRect(0, 0, W, H); g.shadowColor = '#bcd6ff'; g.shadowBlur = 16; g.fillStyle = '#f2f7ff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, 'İSTANBUL EMNİYET MÜDÜRLÜĞÜ', W / 2, H / 2 + 5, W - 70, 90, 'Arial Black, Arial'); });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(36, 3), new THREE.MeshBasicMaterial({ map: t })); o.position.set(0, 24.9, z + 0.8); grp.add(o); S.box('iron', -18.3, 18.3, 23.2, 26.6, z + 0.1, z + 0.72, '#fff', 2);
}
export function mosque(S, x, z) {   // uzakta ışıklandırılmış cami: ana kubbe, yarım kubbeler, iki minare
    const c = '#e2d4b8', D = (r, y, a, b) => S.geo('flood2', new THREE.SphereGeometry(r, 28, 12, 0, 6.29, 0, 1.571), mx(x + a, y, z + b), '#8d9a9b');
    S.box('flood2', x - 20, x + 20, 0, 34, z - 18, z + 18, c, 3); S.geo('flood2', new THREE.CylinderGeometry(12.5, 13, 7, 30), mx(x, 37, z), c); D(12.6, 40, 0, 0); [[-13, 6], [13, 6], [0, 13]].forEach(([a, b]) => D(8, 34, a, b)); S.geo('steel', CYL6, mx(x, 55, z, 0, 0.18, 5, 0.18));
    [-25, 25].forEach(a => { S.geo('flood2', new THREE.CylinderGeometry(1.7, 2, 62, 16), mx(x + a, 31, z + 14), c); [40, 51].forEach(y => S.geo('flood2', new THREE.CylinderGeometry(2.8, 2, 2, 16), mx(x + a, y, z + 14), c)); S.geo('flood2', new THREE.ConeGeometry(1.9, 11, 16), mx(x + a, 67.5, z + 14), '#6d7a7c'); });
}

// ------------------------------------------------------------------ ARAÇLAR
const CARS = {};
const polNew = [];
export function ex(pts, w, bev) { const sh = new THREE.Shape(); pts.forEach(([a, b], i) => i ? sh.lineTo(a, b) : sh.moveTo(a, b)); const e = new THREE.ExtrudeGeometry(sh, { depth: w - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.7, bevelSegments: 4 }); e.translate(0, 0, -(w - bev * 2) / 2); return e; }
const archPts = x => { const o = []; for (let i = 0; i <= 9; i++) { const a = Math.PI - i / 9 * Math.PI; o.push([x + Math.cos(a) * 0.41, 0.34 + Math.sin(a) * 0.41]); } return o; };
function carParts(col, police) {   // önü +Z'ye bakan sedan
    const k = col + !!police; if (CARS[k]) return CARS[k];
    const S = new Mesher(), geo = S.geo.bind(S), box = S.box.bind(S), TR = { rubber: '#17181a', iron: '#1c1e20', steel: '#a9aeb3', plain: '#e6e4dc' };
    S.geo = (k, g, m, c) => TR[k] ? geo('trim', g, m, TR[k]) : geo(k, g, m, c); S.box = (k, ...a) => { if (TR[k]) { a[6] = TR[k]; k = 'trim'; } box(k, ...a); };   // küçük parçalar tek malzemede: az çizim
    const RY = mx(0, 0, 0, -Math.PI / 2), low = police ? '#1c3f9e' : col;
    S.geo('car', ex([[-2.02, 0.36], ...archPts(-1.28), ...archPts(1.3), [2.0, 0.34], [2.1, 0.5], [2.08, 0.66], [1.86, 0.8], [0.98, 0.93], [-1.5, 0.98], [-2.02, 0.92], [-2.1, 0.62]], 1.8, 0.1), RY, col);
    S.geo('cab', ex([[0.92, 0.9], [0.22, 1.36], [-0.72, 1.39], [-1.52, 0.95]], 1.48, 0.12), RY); S.geo('car', ex([[0.2, 1.36], [0.0, 1.43], [-0.62, 1.44], [-0.8, 1.37]], 1.32, 0.05), RY, col);
    [[0.98, 0.9, 0.2, 1.39], [-0.3, 0.94, -0.3, 1.4], [-1.56, 0.94, -0.76, 1.39]].forEach(([a, b, c, d]) => [-1, 1].forEach(s => { const A = new THREE.Vector3(s * 0.79, b, a), B = new THREE.Vector3(s * 0.66, d, c), D = B.clone().sub(A); S.geo('car', CYL6, new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.clone().normalize()), new THREE.Vector3(0.04, D.length(), 0.04)), col); }));
    if (police) [-1, 1].forEach(s => { S.box('car', s * 0.905 - 0.008, s * 0.905 + 0.008, 0.56, 0.76, -0.86, 0.88, low, 1); });
    [-1.29, 1.29].forEach(z => [-1, 1].forEach(s => { S.geo('rubber', new THREE.TorusGeometry(0.245, 0.1, 10, 24), mx(s * 0.8, 0.345, z, Math.PI / 2)); S.geo('steel', new THREE.CylinderGeometry(0.2, 0.2, 0.17, 20), mx(s * 0.8, 0.345, z, 0, 1, 1, 1, 0, Math.PI / 2)); for (let i = 0; i < 5; i++) S.geo('iron', roundGeo(0.03, 0.17, 0.05, 0.01), mx(s * 0.89, 0.345, z, 0, 1, 1, 1, i * 1.257).multiply(mx(0, 0.1, 0))); }));
    [-0.62, 0.62].forEach(x => { S.geo('head', roundGeo(0.4, 0.13, 0.08, 0.03), mx(x, 0.66, 2.06)); S.geo('tail', roundGeo(0.42, 0.14, 0.06, 0.02), mx(x, 0.76, -2.11)); }); S.geo('iron', roundGeo(0.72, 0.16, 0.05, 0.02), mx(0, 0.5, 2.14)); S.geo('plain', roundGeo(0.5, 0.11, 0.02, 0.005), mx(0, 0.36, 2.17)); S.geo('plain', roundGeo(0.5, 0.11, 0.02, 0.005), mx(0, 0.52, -2.17));
    [-1, 1].forEach(s => { S.geo('car', roundGeo(0.18, 0.12, 0.1, 0.04), mx(s * 0.98, 0.98, 0.72), col); S.box('iron', s * 0.91 - 0.006, s * 0.91 + 0.006, 0.86, 0.88, -1.4, 0.9, '#fff', 1); });
    if (police) { S.geo('iron', roundGeo(1.14, 0.05, 0.3, 0.02), mx(0, 1.47, -0.3)); S.geo('blinkR', roundGeo(0.5, 0.13, 0.24, 0.05), mx(-0.3, 1.55, -0.3)); S.geo('blinkB', roundGeo(0.5, 0.13, 0.24, 0.05), mx(0.3, 1.55, -0.3)); }
    return CARS[k] = S.meshes();
}
let polTex = null;
function putCar(g, col, police) {
    mats(); carParts(col, police).forEach(m => { const o = new THREE.Mesh(m.geometry, m.material); o.castShadow = m.userData.k === 'car'; o.receiveShadow = true; g.add(o); });
    if (police) {
        polTex = polTex || new THREE.MeshLambertMaterial({ map: canvasTex(256, 48, (c, W, H) => { c.fillStyle = '#1c3f9e'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = '900 40px Arial Black, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(tr('POLİS'), W / 2, H / 2 + 3); }) });
        [-1, 1].forEach(s => { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.2), polTex); p.position.set(s * 0.916, 0.66, 0); p.rotation.y = s * Math.PI / 2; g.add(p); }); polNew.push(g);
    }
}
export function van(S, x, z, ry, col, dish) { camBox(x - 1.8, x + 1.8, z - 3.2, z + 3.2, 2.9);   // canlı yayın aracı / çevik kuvvet otobüsü
    const P = (k, a, b, c, d, e, f, cl) => S.geo(k, roundGeo(b, c, d, 0.09), mx(x, 0, z, ry).multiply(mx(a, e, f)), cl);
    P('car', 0, 2.1, 2.0, 4.4, 1.45, -0.6, col); P('car', 0, 2.05, 1.0, 1.5, 0.95, 2.2, col); P('cab', 0, 1.95, 0.8, 1.0, 1.75, 1.9); P('cab', 0, 2.12, 0.62, 2.6, 1.85, -0.4); [-1.7, 1.9].forEach(q => [-1, 1].forEach(s => S.geo('rubber', new THREE.TorusGeometry(0.27, 0.12, 9, 20), mx(x, 0, z, ry).multiply(mx(s * 0.95, 0.38, q, Math.PI / 2))))); [-0.7, 0.7].forEach(a => { P('head', a, 0.34, 0.16, 0.06, 0.85, 2.95); P('tail', a, 0.2, 0.4, 0.05, 1.1, -2.81); });
    if (dish) { S.geo('steel', CYL6, mx(x, 0, z, ry).multiply(mx(0, 2.8, -1.4, 0, 0.05, 0.9, 0.05))); S.geo('plain', new THREE.SphereGeometry(1.15, 20, 7, 0, 6.29, 0, 0.8), mx(x, 0, z, ry).multiply(mx(0, 2.7, -1.0, 0, 1, 1, 1, 2.3)), '#e9e9e6'); }
}

// Lamba haleleri: tek çizim. glow: [x, y, z, boy, r, g, b]
export function makeHalo(glow) {
    const pg = new THREE.BufferGeometry(), gp = [], gc = [], gs = []; glow.forEach(([x, y, z, s, r, g, b]) => { gp.push(x, y, z); gc.push(r, g, b); gs.push(s); });
    pg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); pg.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3)); pg.setAttribute('aS', new THREE.Float32BufferAttribute(gs, 1));
    const halo = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { h: { value: 700 } }, vertexShader: 'attribute float aS; attribute vec3 color; varying vec3 c; uniform float h; void main(){ c=color; vec4 p=modelViewMatrix*vec4(position,1.); gl_PointSize=min(aS*h/-p.z,420.); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec3 c; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=exp(-d*d*5.)*.55+exp(-d*d*60.)*.9; a*=smoothstep(1.,.8,d); gl_FragColor=vec4(c*a,a); }' }));
    halo.renderOrder = 3; return halo;
}
export const haloFrame = (halo, r, cam) => { if (cam.isPerspectiveCamera) halo.material.uniforms.h.value = r.domElement.height * 0.5 * cam.projectionMatrix.elements[5]; };
// ------------------------------------------------------------------ KURULUM
let W0 = null;
function make(J, scene) {
    camBoxes.length = 0;
    mats(); M.flood2 = M.flood2 || flood(std({ vertexColors: true, roughness: 0.9 }), '1.05,.62,.30', 20, 0.016, 'far');
    const group = new THREE.Group(), grp = new THREE.Group(), S = new Mesher(), glow = [], casters = []; reseed(2013); shopN = 0;
    const flat = (k, x0, x1, z0, z1, t, y = 0) => S.quad(k, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0], (x1 - x0) / t, (z0 - z1) / t, '#fff', x0 / t, -z0 / t);
    const segs = [[EXT, -34], [-37.5, -66], [-69.5, -104], [-107.5, -140], [-143.5, -184]];
    segs.forEach(([a, b]) => {
        flat('asphalt', -5, 5, a, b, 5, 0.004); [-1, 1].forEach(s => { flat('walk', Math.min(s * 5, s * HW), Math.max(s * 5, s * HW), a, b, 4, 0.004); S.box('plain', s * 5 - 0.09, s * 5 + 0.09, 0, 0.035, b, a, '#b8b3a6', 1.5); flat('line', Math.min(s * 4.55, s * 4.67), Math.max(s * 4.55, s * 4.67), a, b, 1, 0.008); });
        for (let z = Math.floor(a / 5) * 5; z - 2.6 > b; z -= 5) flat('line2', -0.075, 0.075, z, z - 2.4, 1, 0.008);
    });
    [83, 51, 24, -2, -176].forEach(z => { for (let i = 0; i < 9; i++) flat('line', -4.3 + i * 1.0, -3.75 + i * 1.0, z, z - 3, 1, 0.009); });   // yaya geçitleri
    flat('walk', -18, 18, SQUARE, END, 4, 0.004); flat('walk', -34, 34, END, FRONT - 1, 4, 0); flat('asphalt', -HW, HW, EXT + 45, EXT, 5, 0);
    [-1, 1].forEach(s => { const q = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)]; flat('walk', ...q(HW, 60), EXT + 45, 22, 4, -0.02); flat('walk', ...q(HW, WALK + 1), 22, SQUARE, 4, 0); flat('walk', ...q(18, 60), SQUARE, FRONT - 1, 4, 0); flat('walk', ...q(WALK, 60), 22, SQUARE, 4, -0.02); });
    J.forEach(j => { const a = j.s * HW, b = j.s * (HW + j.len); flat('asphalt', Math.min(a, b), Math.max(a, b), j.z + j.hw, j.z - j.hw, 5, 0.026); });
    // --- binalar, kemer, Emniyet, cami ---
    district(S, grp, J); aqueduct(S); emniyet(S, grp); mosque(S, -34, -345);
    for (let i = 0; i < 26; i++) { const a = -2.8 + i / 25 * 2.46, r = rr(130, 180), x = Math.cos(a) * r, z = -190 + Math.sin(a) * r; if (Math.abs(x + 34) < 48 && z < -300) continue; const w = rr(16, 26), h = 3.4 * Math.floor(rr(5, 12)); [[x - w / 2, z + 8, x + w / 2, z + 8, [0, 0, 1]], [x + w / 2, z + 8, x + w / 2, z - 8, [1, 0, 0]], [x - w / 2, z - 8, x - w / 2, z + 8, [-1, 0, 0]]].forEach(([a, b, c, d, n]) => wall(S, 'modern', a, b, c, d, 0, h, n, pick(['#8f959b', '#a59c8e', '#7f8790']), 3.4, 3.4)); }
    // --- lambalar ---
    for (let k = -14; k < 6; k++) { const z = k * LAMP.p + LAMP.o; if (z < -240) continue; const sq = z < SQUARE, x = sq ? 22.5 : LAMP.x; [-1, 1].forEach(s => streetLamp(S, s * x, z, s, glow)); }
    // --- caddenin kaldırımı: polis bariyerleri, çıplak çınarlar ---
    segs.forEach(([a, b]) => { const top = Math.min(a, 12); for (let z = top; z - 2.3 > b + 0.4; z -= 2.36) [-1, 1].forEach(s => S.quad('fence', [s * 8.42, 0, z], [s * 8.42, 0, z - 2.26], [s * 8.42, 1.12, z - 2.26], [s * 8.42, 1.12, z], [-s, 0, 0], 1, 1)); });
    for (let z = SQUARE - 3; z > END; z -= 2.4) [-1, 1].forEach(s => S.quad('fence', [s * 18.9, 0, z], [s * 18.9, 0, z - 2.3], [s * 18.9, 1.12, z - 2.3], [s * 18.9, 1.12, z], [-s, 0, 0], 1, 1));
    [-1, 1].forEach(s => S.box('ashlar', s * 18.4 - 0.4, s * 18.4 + 0.4, 0, 0.5, END, SQUARE, '#b9b4a6', 1.6)); S.box('ashlar', -18.8, 18.8, 0, 0.5, END - 0.8, END, '#b9b4a6', 1.6);
    const tg = [treeGeo(4, 5), treeGeo(4, 91)], spots = []; for (let z = 2; z > SQUARE; z -= 12.5) [-1, 1].forEach(s => spots.push([s * 15.6, z + rr(-1.5, 1.5)])); [[-26, -192], [26, -192], [-27, -212], [27, -212]].forEach(p => spots.push(p));
    tg.forEach((t, k) => { const l = spots.filter((_, i) => i % 2 === k), m = new THREE.InstancedMesh(t.wood, M.bark, l.length); l.forEach(([x, z], i) => { const s = rr(0.9, 1.2); m.setMatrixAt(i, mx(x, 0, z, R() * 6, s, s * 1.1, s)); }); m.computeBoundingSphere(); m.receiveShadow = true; group.add(m); casters.push(m); });
    spots.forEach(([x, z]) => { S.geo('iron', new THREE.TorusGeometry(0.75, 0.05, 5, 20), mx(x, 0.04, z, 0, 1, 1, 1, Math.PI / 2)); if (Math.abs(x) < 20) for (let i = 0; i < 26; i++) { const a = i * 0.9, y = 0.7 + i * 0.12, r = 0.36 - i * 0.004; S.geo('amber', SPH, mx(x + Math.cos(a) * r, y, z + Math.sin(a) * r, 0, 0.022)); } });   // gövdeye dolanmış ampuller
    // --- meydan: yayın araçları, çevik kuvvet otobüsleri, bayrak direkleri ---
    van(S, -22, -196, 0.5, '#e8e8e6', true); van(S, 22.5, -228, Math.PI - 0.4, '#dfe4ea', true); van(S, 24, -203, 0.1, '#1f3a86'); van(S, -24, -226, 3.0, '#1f3a86'); van(S, 12.5, 7, 0, '#1f3a86'); van(S, -13, -57, Math.PI, '#e8e8e6', true);
    const flags = new THREE.Group(); [-26, -21, 21, 26].forEach(x => { S.geo('steel', CYL, mx(x, 7, END - 9, 0, 0.09, 14, 0.09)); const f = clothMesh(4.4, 2.9, flagTR, 14, 0.3); f.position.set(x + 2.25, 12.2, END - 9); f.material.emissive.set('#ffffff'); f.material.emissiveMap = f.material.map; f.material.emissiveIntensity = 0.38; flags.add(f); });
    const skip = new Set(['asphalt', 'walk', 'line', 'line2', 'white', 'railing', 'fence', 'amber', 'head', 'tail', 'signs', 'green']);
    S.meshes().forEach(m => { group.add(m); if (!skip.has(m.userData.k)) casters.push(m); }); group.add(grp, flags);
    const halo = makeHalo(glow); group.add(halo);
    const sky = bakeSky(G.renderer, MOON, 0, 1), dome = skyDome(sky), env = bakeEnv(G.renderer, sky);
    group.traverse(o => { o.updateMatrix(); if (o !== group) o.matrixAutoUpdate = false; });
    return { group, casters, dome, env, halo, elev: false };
}
// Yağmur: kameranın çevresinde sarılan ince damlalar (tek çizim, konumlar gölgelendiricide)
let rainG = null;
function rain(scene) {
    const n = COARSE ? 700 : 1500;
    if (!rainG) { rainG = new THREE.InstancedBufferGeometry(); const q = new THREE.PlaneGeometry(1, 1); rainG.index = q.index; rainG.setAttribute('position', q.attributes.position); const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); rainG.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); rainG.instanceCount = n; }
    const m = new THREE.Mesh(rainG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: T }, vertexShader: `attribute vec4 aR; uniform float t; varying float a; void main(){
        vec3 b=vec3(26.,15.,26.), p=aR.xyz*b; p.y-=t*(13.+aR.w*5.); p.x+=t*1.2; vec3 c=cameraPosition-b*.5; p=mod(p-c,b)+c; vec4 v=viewMatrix*vec4(p,1.); vec4 w=viewMatrix*vec4(p+vec3(-.04,.62,0.),1.);
        vec2 d=normalize((w.xy/w.z-v.xy/v.z)+1e-5); d=v.z<0.?-d:d; vec3 q=mix(v.xyz,w.xyz,position.y+.5); q.xy+=vec2(-d.y,d.x)*position.x*.012; a=smoothstep(.8,3.,-v.z)*smoothstep(15.,8.,-v.z)*step(0.,p.y); gl_Position=projectionMatrix*vec4(q,1.); }`,
        fragmentShader: 'varying float a; void main(){ gl_FragColor=vec4(.72,.78,.88,a*.26); }' }));
    m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
}
// Polis çakarları: en yakın ikisi çevreyi aydınlatır (look.js uPol), hepsinin tepesinde ışık parlar. Her karede çağrılacak işlevi verir
export function policeLights(scene, sm, power) {
    const cars = polNew.splice(0).filter(g => { let r = g; while (r.parent) r = r.parent; return r === scene; }), PC = LOOK.uPolC.value, PP = LOOK.uPolP.value, p = new THREE.Vector3(), v = new THREE.Vector3(), RED = [3, 0.12, 0.1], BLU = [0.15, 0.35, 3]; let t = 0;
    return (dt, time) => {
        const c = G.player.pos, ph = (time * 1.7) % 1, on = Math.floor(ph * 8) % 2 === 0, red = ph < 0.5;
        M.blinkR.color.set(red && on ? '#ff3b30' : '#4a0808'); M.blinkB.color.set(!red && on ? '#4d7dff' : '#0a1540');
        const near = cars.map(g => [Math.hypot(g.position.x - c.x, g.position.z - c.z), g]).sort((a, b) => a[0] - b[0]);
        for (let i = 0; i < 2; i++) { const g = near[i]; if (g && g[0] < 60) { PP[i].set(g[1].position.x, 1.9, g[1].position.z); const k = on ? power : 3; if (red) PC[i].set(k, k * 0.04, k * 0.03); else PC[i].set(k * 0.06, k * 0.16, k * 1.15); } else PC[i].set(0, 0, 0); }
        t -= dt; if (t > 0) return; t = 0.06;
        if (on) near.slice(0, 5).forEach(([d, g]) => { if (d < 60) sm.emit(p.set(g.position.x, g.position.y + 1.62, g.position.z), v.set(0, 0, 0), 2.4, 1.6, 0.11, red ? RED : BLU, 0.8, 1); });
    };
}
export const VATAN = {
    ...HQ, sunDir: MOON, elev: ELEV,
    mats: () => mats(),
    build(scene, W) {
        const w = W0 = W0 || make(W.plan.junctions, scene); w.boxes = w.boxes || camBoxes.splice(0); W.camBoxes = w.boxes; scene.add(w.group, w.dome); scene.environment = w.env; scene.background = null;
        bakeStatic(G.renderer, w.casters, MOON, { x0: -34, x1: 34, z0: 112, z1: -262, h: 24 }, COARSE ? 1024 : 1536, 4096);
        LOOK.uNight.value = 1; LOOK.uExpo.value = 1.25;
        scene.onBeforeRender = (r, s, cam) => { lookFrame(cam); w.dome.position.setFromMatrixPosition(cam.matrixWorld); if (cam.isPerspectiveCamera) w.halo.material.uniforms.h.value = r.domElement.height * 0.5 * cam.projectionMatrix.elements[5]; };
        queueElev(scene, 'vatan');   // 10. bölüm de aynı dokuları kullanır
        rain(scene);
        // kaldırımda ve meydanda gazeteciler, meraklılar: flaşlar patlar
        const F = (a, b) => a + Math.random() * (b - a), folk = (n, f) => Array.from({ length: COARSE ? Math.ceil(n * 0.6) : n }, (_, i) => ({ ...looks.press(), jacket: ['#1f2937', '#3b2f2a', '#22324a', '#2f3b33', '#4a3a2a', '#3a3a3c'][Math.random() * 6 | 0], hair: Math.random() < 0.5 ? '#292524' : '#6b4a2c', s: 0.94 + Math.random() * 0.14, hold: [HOLD.camera, HOLD.phone, HOLD.mic, null][i % 4], ...f() }));
        const pose = o => o.hold === HOLD.camera ? 'camera' : o.hold === HOLD.phone ? 'phone' : o.hold === HOLD.mic ? 'mic' : 'stand', flashAt = [];
        [[-1, -205, 10], [1, -215, 10], [-1, -218, 8], [1, -194, 8]].forEach(([s, z, n], i) => { const l = folk(n, () => ({ x: s * F(19.8, 21.4), z: z + F(-7, 7), yaw: -s * Math.PI / 2 + F(-0.5, 0.5) })); poseCycle(scene, W, l, [pose, o => o.hold ? pose(o) : 'point'], [2, 1.4], { offset: i }); l.forEach(o => o.hold === HOLD.camera && flashAt.push([o.x - s * 0.5, 1.5, o.z])); });
        { const l = folk(16, () => ({ x: F(-13, 13), z: END - F(2, 6), yaw: F(-0.5, 0.5) })); poseCycle(scene, W, l, [pose, o => o.hold ? pose(o) : 'point'], [2.2, 1.2], {}); l.forEach(o => o.hold === HOLD.camera && flashAt.push([o.x, 1.5, o.z + 0.5])); }
        [[-12, -6], [12, -86], [-12, -112], [12, -150]].forEach(([x, z]) => { const s = Math.sign(x), l = folk(6, () => ({ x: x + F(-1.4, 1.4), z: z + F(-2, 2), yaw: -s * Math.PI / 2 + F(-0.5, 0.5) })); poseCycle(scene, W, l, [pose], [9]); l.forEach(o => o.hold === HOLD.camera && flashAt.push([o.x - s * 0.5, 1.5, o.z])); });
        const sm = makeSmoke(scene, 0), p = new THREE.Vector3(), v = new THREE.Vector3(), police = policeLights(scene, sm, 40); let t = 0; W.smoke = sm;
        const WHT = [2.6, 2.6, 3], STEAM = [0.10, 0.10, 0.115];
        W.movers.push((dt, time) => {
            T.value = time % 1000; sm.update(dt); police(dt, time); const c = G.player.pos;
            t -= dt; if (t > 0) return; t = 0.06;
            const f = flashAt[Math.random() * flashAt.length | 0]; if (Math.random() < 0.5 && f && Math.abs(f[2] - c.z) < 60) sm.emit(p.set(...f), v.set(0, 0, 0), 2.4, 0.6, 0.13, WHT, 1, 1);
            if (Math.random() < 0.35) { const z = Math.round((c.z - 12) / 21) * 21 + 6; sm.emit(p.set((Math.round(z / 21) % 2 ? 1 : -1) * 3.4, 0.1, z), v.set(0.2, 0.9, 0), 0.6, 3.4, 3.2, STEAM, 0.22); }   // mazgaldan çıkan buhar
        });
    },
    props: {
        car: { build: (g, r) => putCar(g, ['#7d1418', '#1f3e78', '#d9dbdd', '#1f4a35', '#c98a17', '#33383e'][Math.floor(r() * 6)]) },
        policecar: { build: (g) => putCar(g, '#e9ecef', true) },
        barrier: { build: (g) => { mats(); const S = new Mesher(), sh = new THREE.Shape(); [[-0.34, 0], [-0.34, 0.12], [-0.17, 0.36], [-0.1, 0.92], [0.1, 0.92], [0.17, 0.36], [0.34, 0.12], [0.34, 0]].forEach(([a, b], i) => i ? sh.lineTo(a, b) : sh.moveTo(a, b)); const e = new THREE.ExtrudeGeometry(sh, { depth: 2.96, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }); e.translate(0, 0, -1.48); S.geo('plain', e, mx(0, 0, 0, Math.PI / 2), '#b9b6ae'); [-1, 1].forEach(s => S.quad('stripe', s > 0 ? [-1.4, 0.55, 0.165] : [1.4, 0.55, -0.165], s > 0 ? [1.4, 0.55, 0.165] : [-1.4, 0.55, -0.165], s > 0 ? [1.4, 0.82, 0.135] : [-1.4, 0.82, -0.135], s > 0 ? [-1.4, 0.82, 0.135] : [1.4, 0.82, -0.135], [0, 0.1, s], 2, 1)); [-1.2, 0, 1.2].forEach(x => S.geo('amber', SPH, mx(x, 1.0, 0, 0, 0.07))); addAll(g, S); } },
        dumpster: { build: (g) => { mats(); const S = new Mesher(), c = '#2c5a43'; S.geo('car', roundGeo(1.85, 0.92, 1.1, 0.08), mx(0, 0.72, 0), c); for (let i = 0; i < 6; i++) S.geo('car', roundGeo(0.07, 0.8, 1.16, 0.025), mx(-0.8 + i * 0.32, 0.7, 0), c); S.geo('car', roundGeo(1.95, 0.12, 0.66, 0.05), mx(0, 1.24, -0.27, 0, 1, 1, 1, 0.1), '#234936'); S.geo('car', roundGeo(1.95, 0.12, 0.62, 0.05), mx(0, 1.24, 0.3, 0, 1, 1, 1, -0.16), '#234936'); [-0.7, 0.7].forEach(x => [-0.4, 0.4].forEach(z => S.geo('rubber', CYL, mx(x, 0.13, z, 0, 0.13, 0.08, 0.13, 0, Math.PI / 2)))); [[-0.4, 1.36], [0.3, 1.38]].forEach(([x, y]) => S.geo('iron', SPH, mx(x, y, 0.1, 0, 0.3, 0.2, 0.26))); addAll(g, S); } }
    },
    policeCar(scene, x, z, rot) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g); putCar(g, '#e9ecef', true); return g; }
};
// Meydanın kapısı: iki sıra kırmızı-beyaz polis bariyeri, arkasında tel örgü ve uyarı lambaları
export function policeGate(g) {
    mats(); const S = new Mesher();
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) {
        const x = -HW + 1.4 + i * 2.65 + r * 0.3, y = 0.62 + r * 1.2; S.box('stripe', x - 1.25, x + 1.25, y - 0.4, y + 0.4, -0.16 + r * 0.1, 0.16 + r * 0.1, '#fff', 1.6);
        [-1, 1].forEach(s => { S.geo('steel', CYL6, mx(x + s * 1.05, (y + 0.5) / 2, 0, 0, 0.05, y + 0.5, 0.05)); if (!r) S.geo('steel', CYL6, mx(x + s * 1.05, 0.06, 0, 0, 0.04, 1.1, 0.04, Math.PI / 2)); }); if (r) S.geo('amber', SPH, mx(x, y + 0.5, 0.1, 0, 0.1));
    }
    const pts = []; for (let i = 0; i <= 220; i++) { const a = i * 0.62; pts.push(new THREE.Vector3(-7.9 + i / 220 * 15.8, 2.62 + Math.cos(a) * 0.3, Math.sin(a) * 0.3)); } S.geo('steel', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 900, 0.012, 3), mx(0, 0, 0));   // jiletli tel
    addAll(g, S);
}
// Yaya üst geçidi: çelik kafes; tabliye saydamlaşabilir (level2.js)
export function footbridge(scene, z, lo, hi) {
    mats(); const S = new Mesher(), H = 1.15, X = HW + 1.4;
    [-1, 1].forEach(s => { S.geo('plain', CYL, mx(s * (HW + 0.9), 1.15, z, 0, 0.34, 2.3, 0.34), '#a9a59b'); S.box('plain', Math.min(s * (HW + 0.2), s * (HW + 1.9)), Math.max(s * (HW + 0.2), s * (HW + 1.9)), 2.05, 2.3, z - 1.2, z + 1.2, '#a9a59b', 1.5);
        for (let i = 0; i < 9; i++) S.box('plain', Math.min(s * (HW + 1.6 + i * 0.36), s * (HW + 2.0 + i * 0.36)), Math.max(s * (HW + 1.6 + i * 0.36), s * (HW + 2.0 + i * 0.36)), hi - 0.32 - i * 0.29, hi - 0.24 - i * 0.29, z - 1.2, z + 1.2, '#8f8b82', 1.5); });
    [-1.46, 1.46].forEach(d => { [0.08, H].forEach(y => S.geo('paint', CYL6, mx(0, hi + y, z + d, 0, 0.045, X * 2, 0.045, 0, Math.PI / 2), '#2f6f8f')); for (let i = 0; i <= 14; i++) { const x = -X + i * X / 7; S.geo('paint', CYL6, mx(x, hi + H / 2, z + d, 0, 0.03, H, 0.03), '#2f6f8f'); if (i < 14) S.geo('paint', CYL6, mx(x + X / 14, hi + H / 2, z + d, 0, 0.02, 1.72, 0.02, 0, i % 2 ? 0.86 : -0.86), '#2f6f8f'); } S.box('paint', -X, X, lo - 0.1, hi + 0.04, z + d - 0.05, z + d + 0.05, '#28607c', 2); });
    const g = new THREE.Group(); S.meshes().forEach(o => { o.castShadow = true; g.add(o); }); scene.add(g);
    return { g, deck: M.ashlar.clone() };
}
