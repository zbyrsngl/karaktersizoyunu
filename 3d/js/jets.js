// HIRHIZ 3D — 6. bölümün uçakları: kesitlerden örülen savaş jetleri (kamuflaj, altın kokpit, art yakıcı), tanker uçak
// ve yumuşak duman / alev parçacıkları. Geometri ve malzemeler bir kez kurulur, bütün jetler paylaşır.
import * as THREE from '../vendor/three.module.min.js';
import { canvasTex, rand } from './util.js?v=1.47';

// --- GEOMETRİ ARAÇLARI ---
// Kesitlerden gövde: [z, x, y, yarı en, üst yükseklik, alt yükseklik, köşelilik (2 = elips, 4 = kutuya yakın)]
function loft(secs, seg = 20) {
    const pos = [], uv = [], ix = [];
    secs.forEach(([z, x, y, w, t, b, e = 2]) => {
        for (let i = 0; i <= seg; i++) {
            const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), p = 2 / e;
            const px = x + Math.sign(c) * Math.pow(Math.abs(c), p) * w, py = y + Math.sign(s) * Math.pow(Math.abs(s), p) * (s > 0 ? t : b);
            pos.push(px, py, z); uv.push(px * 0.11 + 0.5, z * 0.11 + (s < -0.2 ? 0.37 : 0));
        }
    });
    const n = seg + 1;
    for (let j = 0; j < secs.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * n + i, b = a + n; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    if (secs[1][0] < secs[0][0]) g.index.array.reverse();
    g.computeVertexNormals();
    // dikişteki iki kolon aynı yönü paylaşsın
    const N = g.attributes.normal;
    for (let j = 0; j < secs.length; j++) { const a = j * n, b = a + seg, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
    return g;
}
// Kanat / kuyruk: kök ve uç kirişi, baklava kesit. root/tip: [x, y, ön kenar z, arka kenar z, yarı kalınlık]; up: kalınlık yönü
function panel(root, tip, up = [0, 1, 0]) {
    const ring = ([x, y, l, t, h]) => [[x, y, l, 0], [x, y, l + (t - l) * 0.35, h], [x, y, t, 0], [x, y, l + (t - l) * 0.35, -h]].map(([a, b, z, k]) => [a + up[0] * k, b + up[1] * k, z]);
    const A = ring(root), B = ring(tip), pos = [], uv = [];
    const tri = (...ps) => ps.forEach(p => { pos.push(...p); uv.push(p[0] * 0.11 + 0.5, p[2] * 0.11 + p[1] * 0.09); });
    const cx = (root[0] + tip[0]) / 2, cy = (root[1] + tip[1]) / 2;
    const face = (a, b, c, d) => {   // yüz dışarı baksın
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
        const nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], k = a === A[0] || a === A[1] ? 1 : -1;
        if ((nx * up[0] + ny * up[1]) * k < 0) { tri(a, c, b); tri(a, d, c); } else { tri(a, b, c); tri(a, c, d); }
    };
    face(A[0], B[0], B[1], A[1]); face(A[1], B[1], B[2], A[2]);        // üst
    face(A[2], B[2], B[3], A[3]); face(A[3], B[3], B[0], A[0]);        // alt
    tri(B[0], B[1], B[2]); tri(B[0], B[2], B[3]); tri(B[0], B[2], B[1]); tri(B[0], B[3], B[2]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    return g;
}
function merge(list) {
    const gs = list.map(g => g.index ? g.toNonIndexed() : g), out = new THREE.BufferGeometry();
    for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) {
        const a = new Float32Array(gs.reduce((s, g) => s + g.attributes[k].array.length, 0)); let o = 0;
        gs.forEach(g => { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; });
        out.setAttribute(k, new THREE.BufferAttribute(a, n));
    }
    return out;
}
const both = f => [f(-1), f(1)];

// --- MALZEMELER ---
// Sayısal kamuflaj: köşeli lekeler, panel çizgileri, hafif kir
function camo(cols, seed) {
    let s = seed; const r = () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; };
    return canvasTex(512, 512, (g) => {
        g.fillStyle = cols[0]; g.fillRect(0, 0, 512, 512);
        for (let k = 0; k < 90; k++) {
            let x = r() * 512, y = r() * 512; g.fillStyle = cols[1 + (k % (cols.length - 1))];
            for (let i = 0; i < 26; i++) { const w = 8 * (1 + (r() * 4 | 0)), h = 8 * (1 + (r() * 2 | 0)); g.fillRect((x | 0) & ~7, (y | 0) & ~7, w, h); x += (r() - 0.5) * 44; y += (r() - 0.5) * 26; }
        }
        g.strokeStyle = 'rgba(15,20,28,0.42)'; g.lineWidth = 1.2;
        for (let i = 0; i < 26; i++) { const x = r() * 512 | 0, y = r() * 512 | 0; g.beginPath(); if (i % 2) { g.moveTo(x, y); g.lineTo(x, y + 60 + r() * 160); } else { g.moveTo(x, y); g.lineTo(x + 40 + r() * 120, y); } g.stroke(); }
        g.fillStyle = 'rgba(10,12,16,0.30)'; for (let i = 0; i < 160; i++) g.fillRect(r() * 512, r() * 512, 1.5, 1.5);
    }, { repeat: [1, 1] });
}
let MT = null;
function mats() {
    if (MT) return MT;
    const std = o => new THREE.MeshStandardMaterial({ envMapIntensity: 0.75, ...o });
    MT = {
        mine: std({ map: camo(['#8f99a6', '#5f6974', '#a9b2bc', '#454e59'], 11), metalness: 0.45, roughness: 0.42, side: THREE.DoubleSide }),
        foe: std({ map: camo(['#4b4245', '#2b2629', '#6a3a38', '#1d1b1f'], 23), metalness: 0.4, roughness: 0.45, side: THREE.DoubleSide }),
        ally: std({ map: camo(['#9aa5b2', '#8591a0', '#a7b1bd'], 37), metalness: 0.45, roughness: 0.4, side: THREE.DoubleSide }),
        dark: std({ color: '#15181d', metalness: 0.7, roughness: 0.45, side: THREE.DoubleSide }),
        metal: std({ color: '#5b5650', metalness: 0.95, roughness: 0.32, side: THREE.DoubleSide }),
        glass: std({ color: '#6b4a14', metalness: 1, roughness: 0.08, envMapIntensity: 1.5 }),
        red: std({ color: '#d20f1c', metalness: 0.2, roughness: 0.4, side: THREE.DoubleSide }),
        tank: std({ color: '#8c97a3', metalness: 0.35, roughness: 0.42, side: THREE.DoubleSide }),
        tank2: std({ color: '#525d69', metalness: 0.4, roughness: 0.45, side: THREE.DoubleSide }),
        flag: new THREE.MeshStandardMaterial({ roughness: 0.5, side: THREE.DoubleSide, map: canvasTex(128, 128, (c) => {
            c.fillStyle = '#e30a17'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#fff'; c.beginPath(); c.arc(52, 64, 28, 0, 7); c.fill();
            c.fillStyle = '#e30a17'; c.beginPath(); c.arc(60, 64, 22, 0, 7); c.fill();
            c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = Math.PI + i * Math.PI / 5, r = i % 2 ? 5.2 : 13; c.lineTo(86 + Math.cos(a) * r, 64 + Math.sin(a) * r); } c.fill();
        }) })
    };
    MT.mine.map.wrapS = MT.mine.map.wrapT = MT.foe.map.wrapS = MT.foe.map.wrapT = MT.ally.map.wrapS = MT.ally.map.wrapT = THREE.RepeatWrapping;
    return MT;
}
// Art yakıcı: içi beyaz, dışı turuncu-mor, şok elmasları; toplamalı karışım
const FLAME_GEO = new THREE.CylinderGeometry(0.10, 0.33, 1, 16, 10, true).translate(0, 0.5, 0), FLAME_IN = new THREE.CylinderGeometry(0.03, 0.2, 0.62, 12, 6, true).translate(0, 0.31, 0);
function flameMat(core) {
    return new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: core } },
        vertexShader: 'varying float y; varying vec3 n,v; void main(){ y=uv.y; n=normalize(normalMatrix*normal); vec4 m=modelViewMatrix*vec4(position,1.); v=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
        fragmentShader: `uniform float k; varying float y; varying vec3 n,v; void main(){
            float e=pow(abs(dot(n,v)),1.4), d=.72+.28*cos(y*26.); vec3 c=mix(vec3(1.,.62,.30),vec3(.62,.32,.85),smoothstep(.15,.85,y)); c=mix(c,vec3(1.,.93,.82),k*(1.-y*.6));
            float a=pow(1.-y,1.15)*mix(.35+e*.75,1.,k*.6)*d; gl_FragColor=vec4(c*a*1.5,a); }`
    });
}
let FM = null, glowT = null;
const glowTex = () => glowT || (glowT = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,225,185,0.75)'); r.addColorStop(0.45, 'rgba(255,150,80,0.2)'); r.addColorStop(1, 'rgba(255,120,60,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }));
let glowM = null;
// Alev +Z'ye uzar; dönen grubun y ölçeği uzunluğudur
export function makeFlame(size = 1, len = 2.6) {
    FM = FM || [flameMat(0), flameMat(1)];
    glowM = glowM || new THREE.SpriteMaterial({ map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 });
    const g = new THREE.Group(), f = new THREE.Group(); g.add(f); f.rotation.x = Math.PI / 2;
    [FLAME_GEO, FLAME_IN].forEach((geo, i) => { const m = new THREE.Mesh(geo, FM[i]); m.scale.set(size, len, size); f.add(m); });
    const s = new THREE.Sprite(glowM); s.scale.setScalar(size * 1.9); s.position.z = 0.12; g.add(s);
    return { g, f };
}

// --- SAVAŞ JETİ (-Z yönüne uçar; boy ~9.3, kanat açıklığı ~8.4 m) ---
const GEO = {};
function jetGeo(single) {
    const key = single ? 'one' : 'two'; if (GEO[key]) return GEO[key];
    const W = single ? 0.62 : 1.05;
    const skin = [
        loft([[-5.3, 0, -0.06, 0.02, 0.02, 0.02], [-4.9, 0, -0.05, 0.13, 0.12, 0.11], [-4.2, 0, -0.02, 0.27, 0.25, 0.22], [-3.3, 0, 0.02, 0.39, 0.36, 0.32, 2.2], [-2.2, 0, 0.05, 0.47, 0.44, 0.38, 2.4], [-1.0, 0, 0.05, W * 0.72, 0.46, 0.38, 2.6], [0.3, 0, 0.03, W * 0.95, 0.43, 0.36, 2.8], [1.8, 0, 0.0, W, 0.36, 0.32, 3], [2.9, 0, -0.02, W * 0.9, 0.26, 0.24, 3], [3.5, 0, -0.03, W * 0.5, 0.1, 0.1, 3]], 24),
        ...both(s => panel([s * 0.42, 0.02, -2.9, 0.4, 0.07], [s * 1.0, 0.02, -1.1, 0.4, 0.05])),            // kanat kökü uzantısı
        ...both(s => panel([s * 0.85, 0.0, -1.35, 2.05, 0.11], [s * 4.15, -0.06, 1.35, 2.1, 0.025])),         // kanat
        ...both(s => panel([s * (W - 0.1), -0.04, 2.0, 3.6, 0.06], [s * (W + 1.55), -0.1, 3.35, 4.05, 0.02]))  // yatay kuyruk
    ];
    const dark = [], metal = [];
    if (single) {
        skin.push(panel([0, 0.3, 1.0, 3.3, 0.07], [0, 2.15, 2.75, 3.65, 0.025], [1, 0, 0]));
        skin.push(loft([[-1.9, 0, -0.5, 0.42, 0.24, 0.22, 3], [0, 0, -0.42, 0.45, 0.3, 0.26, 3], [2.4, 0, -0.1, 0.4, 0.3, 0.3], [3.5, 0, -0.05, 0.4, 0.38, 0.38]], 16));
        dark.push(loft([[-1.86, 0, -0.5, 0.36, 0.18, 0.17, 3], [-1.85, 0, -0.5, 0.001, 0.001, 0.001]], 16));
        metal.push(loft([[3.4, 0, -0.05, 0.41, 0.39, 0.39], [4.05, 0, -0.05, 0.32, 0.31, 0.31]], 18), loft([[4.05, 0, -0.05, 0.31, 0.3, 0.3], [3.5, 0, -0.05, 0.24, 0.24, 0.24]], 18));
    } else both(s => {
        const x = s * 0.6;
        skin.push(panel([s * 0.92, 0.2, 1.1, 3.0, 0.06], [s * 1.5, 1.85, 2.5, 3.45, 0.022], [Math.cos(0.34), s * -Math.sin(0.34), 0]));   // eğik dikey kuyruklar
        skin.push(loft([[-1.75, s * 0.82, -0.18, 0.3, 0.3, 0.34, 4], [-0.4, s * 0.78, -0.2, 0.36, 0.3, 0.36, 3.4], [1.2, s * 0.66, -0.14, 0.44, 0.38, 0.4, 2.6], [2.6, x, -0.08, 0.47, 0.44, 0.44], [3.35, x, -0.06, 0.45, 0.43, 0.43]], 20));
        dark.push(loft([[-1.71, s * 0.82, -0.18, 0.25, 0.25, 0.28, 4], [-1.7, s * 0.82, -0.18, 0.001, 0.001, 0.001]], 16));
        metal.push(loft([[3.25, x, -0.06, 0.45, 0.43, 0.43], [3.55, x, -0.06, 0.44, 0.42, 0.42], [4.05, x, -0.06, 0.34, 0.33, 0.33]], 20), loft([[4.05, x, -0.06, 0.33, 0.32, 0.32], [3.5, x, -0.06, 0.25, 0.25, 0.25]], 20));
    });
    const red = [];
    both(s => {   // kanat ucu füzeleri ve askıdakiler
        metal.push(loft([[0.7, s * 4.2, -0.06, 0.01, 0.01, 0.01], [1.0, s * 4.2, -0.06, 0.07, 0.07, 0.07], [2.7, s * 4.2, -0.06, 0.07, 0.07, 0.07]], 8));
        red.push(panel([s * 3.55, -0.03, 1.02, 2.12, 0.05], [s * 4.13, -0.05, 1.42, 2.14, 0.035]));
        [2.3].forEach(x => { skin.push(loft([[-0.5, s * x, -0.42, 0.01, 0.01, 0.01], [-0.1, s * x, -0.42, 0.1, 0.1, 0.1], [2.0, s * x, -0.42, 0.1, 0.1, 0.1]], 8)); dark.push(panel([s * x, -0.05, 0.4, 1.4, 0.04], [s * x, -0.35, 0.5, 1.3, 0.04], [1, 0, 0])); });
    });
    const glass = loft([[-3.95, 0, 0.17, 0.02, 0.02, 0.02], [-3.5, 0, 0.24, 0.2, 0.22, 0.1], [-2.9, 0, 0.32, 0.29, 0.36, 0.1], [-2.2, 0, 0.36, 0.3, 0.36, 0.1], [-1.4, 0, 0.4, 0.24, 0.2, 0.1], [-0.7, 0, 0.44, 0.06, 0.05, 0.05]], 16);
    return GEO[key] = { skin: merge(skin), dark: merge(dark), metal: merge(metal), red: merge(red), glass };
}
// HIRHIZ'ın kokpiti: kafası içine sığan saydam cam fanus, koyu iç, metal çerçeve
function bigCanopy(body) {
    const M = mats();
    if (!GEO.bub) {
        const S = [[-4.45, 0.03, 0.05], [-4.1, 0.3, 0.46], [-3.6, 0.5, 0.94], [-3.0, 0.62, 1.27], [-2.4, 0.66, 1.38], [-1.8, 0.62, 1.27], [-1.2, 0.48, 0.92], [-0.6, 0.27, 0.48], [0, 0.03, 0.05]];
        GEO.bub = loft(S.map(([z, w, t]) => [z, 0, 0.3, w, t, 0.05]), 28);
        const hoop = (z, w, t) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI; return new THREE.Vector3(Math.cos(a) * w, 0.3 + Math.sin(a) * t, z); })), 24, 0.026, 5);
        GEO.bubF = hoop(-3.6, 0.5, 0.94);                                              // ön çerçeve (yüzün önünü kapatmaz)
        GEO.bubI = loft(S.map(([z, w]) => [z, 0, 0.24, w * 1.04, 0.1, 0.3]), 24);       // çerçevenin tabanı ve kokpitin içi
        M.clear = new THREE.ShaderMaterial({   // cam: ortası saydam, kenarları göğü yansıtır, güneş parlar
            transparent: true, depthWrite: false,
            vertexShader: 'varying vec3 n,v,w; void main(){ n=normalize(normalMatrix*normal); w=normalize(mat3(modelMatrix)*normal); vec4 m=modelViewMatrix*vec4(position,1.); v=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
            fragmentShader: `varying vec3 n,v,w; void main(){ float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.2); vec3 h=normalize(vec3(.62,.6,.5)+vec3(0.,.3,1.));
                float s=pow(max(dot(normalize(w),h),0.),90.); gl_FragColor=vec4(mix(vec3(.45,.66,.92),vec3(1.),s+f*.35),clamp(.10+f*.75+s*.8,0.,.92)); }` });
    }
    body.add(new THREE.Mesh(GEO.bubI, M.dark), new THREE.Mesh(GEO.bubF, M.dark));
    const g = new THREE.Mesh(GEO.bub, M.clear); g.renderOrder = 2; body.add(g);   // cam, içindeki yüzden sonra çizilir
}
export function buildFighter(paint = 'mine', single = false) {
    const M = mats(), g = jetGeo(single), root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const add = (geo, m, sh) => { const o = new THREE.Mesh(geo, m); o.castShadow = !!sh; o.receiveShadow = !!sh; body.add(o); return o; };
    add(g.skin, M[paint], paint === 'mine'); add(g.dark, M.dark); add(g.metal, M.metal);
    if (paint === 'mine') bigCanopy(body); else add(g.glass, M.glass);
    if (paint !== 'ally') add(g.red, M.red);
    if (paint !== 'foe') (single ? [0] : [-1, 1]).forEach(s => [-1, 1].forEach(f => {   // kuyrukta ay-yıldız
        const p = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.42), M.flag); p.position.set(s * 1.27 + f * 0.05, 1.18, 2.72);
        p.rotation.order = 'ZYX'; p.rotation.set(0, f * Math.PI / 2, -s * 0.34); body.add(p);
    }));
    const flames = (single ? [0] : [-0.6, 0.6]).map(x => { const f = makeFlame(1.12, 4.6); f.g.position.set(x, -0.06, 3.95); body.add(f.g); return f.f; });
    return { root, body, flames };
}

// --- TANKER UÇAK: gövde, süpürülmüş kanatlar, dört motor (+Z yönüne bakar); yüzünü flight.js takar ---
export function buildTankerBody(body) {
    const M = mats();
    if (!GEO.tank) {
        const eng = [], pods = [];
        both(s => [[4.6, 0.6], [8.6, -1.0]].forEach(([x, z]) => {
            pods.push(loft([[z + 1.9, s * x, -1.15, 0.62, 0.62, 0.62], [z + 1.5, s * x, -1.15, 0.74, 0.74, 0.74], [z - 0.4, s * x, -1.12, 0.66, 0.66, 0.66], [z - 1.5, s * x, -1.1, 0.4, 0.4, 0.4]], 18), panel([s * x, -0.3, z + 0.6, z - 1.6, 0.1], [s * x, -0.8, z + 1.1, z - 1.0, 0.1], [1, 0, 0]));
            eng.push(loft([[z + 1.88, s * x, -1.15, 0.6, 0.6, 0.6], [z + 1.2, s * x, -1.15, 0.5, 0.5, 0.5], [z + 1.15, s * x, -1.15, 0.001, 0.001, 0.001]], 18));
        }));
        GEO.tank = merge([
            loft([[11.6, 0, -0.1, 0.05, 0.05, 0.05], [11.2, 0, -0.05, 0.75, 0.75, 0.7], [10.2, 0, 0, 1.3, 1.3, 1.2], [8.6, 0, 0.05, 1.62, 1.65, 1.55], [3, 0, 0.05, 1.7, 1.7, 1.65], [-3, 0, 0.05, 1.7, 1.7, 1.65], [-6.5, 0, 0.35, 1.2, 1.35, 1.1], [-10, 0, 0.9, 0.25, 0.35, 0.3]], 28),
            loft([[4, 0, -1.0, 0.6, 0.6, 0.5], [2, 0, -1.0, 2.0, 0.8, 0.95, 3], [-2.5, 0, -1.0, 2.0, 0.8, 0.95, 3], [-4.5, 0, -0.9, 0.6, 0.5, 0.5]], 20)]);
        GEO.tankW = merge([...both(s => panel([s * 1.3, -0.45, 2.6, -2.6, 0.32], [s * 13.6, 0.55, -4.4, -5.9, 0.07])),
            ...both(s => panel([s * 0.3, 0.75, -7.2, -9.4, 0.12], [s * 4.7, 1.0, -9.0, -10.1, 0.04])), panel([0, 1.2, -5.6, -9.2, 0.15], [0, 5.4, -9.0, -10.6, 0.05], [1, 0, 0]), ...pods]);
        GEO.tankE = merge(eng);
        GEO.tankB = loft([[-8.5, 0, -0.4, 0.13, 0.13, 0.13], [-14, 0, -2.4, 0.1, 0.1, 0.1], [-14.6, 0, -2.62, 0.16, 0.16, 0.16]], 8);
    }
    const parts = [new THREE.Mesh(GEO.tank, M.tank), new THREE.Mesh(GEO.tankW, M.tank2), new THREE.Mesh(GEO.tankE, M.dark), new THREE.Mesh(GEO.tankB, M.metal)];
    body.add(...parts); return parts;
}

// --- DUMAN VE ALEV: tek çizimde yüzlerce kameraya dönük yumuşak parçacık ---
const MAX = 420;
let puffT = null;
// wind: havanın +Z hızı (uçuşta 30: duman arkaya akar; yerde 0)
export function makeSmoke(scene, wind = 30) {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1);
    g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    const at = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), co = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), ex = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2);
    [at, co, ex].forEach(a => a.setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAt', at); g.setAttribute('aCol', co); g.setAttribute('aEx', ex); g.instanceCount = 0;
    const tex = puffT = puffT || canvasTex(128, 128, (c) => {
        for (let i = 0; i < 46; i++) { const a = rand(0, 6.28), r = Math.sqrt(Math.random()) * 34, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, s = rand(12, 27), k = c.createRadialGradient(x, y, 0, x, y, s); const l = rand(150, 255) | 0; k.addColorStop(0, `rgba(${l},${l},${l},0.32)`); k.addColorStop(1, `rgba(${l},${l},${l},0)`); c.fillStyle = k; c.fillRect(0, 0, 128, 128); }
    });
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
        uniforms: { t: { value: tex } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        vertexShader: `attribute vec4 aAt,aCol; attribute vec2 aEx; varying vec2 u; varying vec4 c; varying float ad;
            void main(){ u=uv; c=aCol; ad=aEx.y; vec4 p=viewMatrix*vec4(aAt.xyz,1.); float s=sin(aEx.x),k=cos(aEx.x); c.a*=smoothstep(${wind ? '4.,13.' : '1.,5.'},-p.z); p.xy+=mat2(k,s,-s,k)*position.xy*aAt.w; gl_Position=projectionMatrix*p; }`,
        fragmentShader: `uniform sampler2D t; varying vec2 u; varying vec4 c; varying float ad;
            void main(){ vec4 s=texture2D(t,u); float a=mix(s.a,s.a*s.a,ad)*c.a; gl_FragColor=vec4(c.rgb*mix(s.r,s.r*s.r*1.5,ad)*a,a*(1.-ad));
            ${wind ? '#include <colorspace_fragment>' : 'gl_FragColor.rgb=pow(clamp(c.rgb*mix(s.r,s.r*s.r*1.5,ad),0.,1.),vec3(.4545))*a;'}
            }`
    }));
    m.frustumCulled = false; m.renderOrder = 4; scene.add(m);
    const list = [];
    const S = {
        // p: yer, v: hız, s0→s1: boy, life: ömür (sn), c: renk (doğrusal), a: örtücülük, add: 1 ise ışıldar (alev), drag: yavaşlama
        emit(p, v, s0, s1, life, c, a = 0.6, add = 0, drag = 0) {
            if (list.length >= MAX) list.shift();
            list.push({ x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, s0, s1, t: 0, life, c, a, add, drag, r: rand(0, 6.28), w: rand(-1, 1) });
        },
        update(dt) {
            let n = 0;
            for (let i = 0; i < list.length; i++) {
                const o = list[i]; o.t += dt; if (o.t >= o.life) continue;
                const k = o.t / o.life, d = Math.exp(-o.drag * dt); o.vx *= d; o.vy *= d; o.vz = o.vz + (wind - o.vz) * (1 - d);   // hava yere göre durur: sürüklenen duman arkaya akar
                o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; list[n] = o;
                at.setXYZW(n, o.x, o.y, o.z, o.s0 + (o.s1 - o.s0) * Math.sqrt(k)); co.setXYZW(n, o.c[0], o.c[1], o.c[2], o.a * Math.min(1, k * 12) * (1 - k) * (1 - k * 0.3)); ex.setXY(n, o.r + o.w * o.t, o.add); n++;
            }
            list.length = n; g.instanceCount = n; at.needsUpdate = co.needsUpdate = ex.needsUpdate = true;
        },
        // Patlama: parlama, ateş topları, kara duman, kıvılcımlar
        boom(p, k = 1) {
            const V = { x: 0, y: 0, z: 0 }, dir = (s) => { V.x = rand(-1, 1) * s; V.y = rand(-0.7, 1) * s; V.z = rand(-1, 1) * s + 12; return V; };
            S.emit(p, { x: 0, y: 0, z: 8 }, 3 * k, 11 * k, 0.22, [3, 2.4, 1.6], 1, 1);
            for (let i = 0; i < 12; i++) S.emit(p, dir(13 * k), 1.2 * k, 5.5 * k, rand(0.7, 1.3), [0.055, 0.045, 0.042], 0.85, 0, 2.2);
            for (let i = 0; i < 15; i++) S.emit(p, dir(11 * k), 0.9 * k, 3.6 * k, rand(0.35, 0.75), i % 3 ? [2.6, 0.85, 0.16] : [3, 1.7, 0.5], 0.9, 0.9, 2.6);
            for (let i = 0; i < 16; i++) S.emit(p, dir(30 * k), 0.3 * k, 0.08, rand(0.4, 0.9), [3, 1.6, 0.5], 1, 1, 0.8);
        },
        clear() { list.length = 0; g.instanceCount = 0; }
    };
    return S;
}
