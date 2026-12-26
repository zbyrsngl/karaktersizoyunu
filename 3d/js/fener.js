// HIRHIZ 3D: 11. bölümün ışığı: elektriği kesik sokaklar, sigortalar ve el feneri.
//   • Her sigorta kendi sokağının lambalarını yakar (SECT). Lambaların hâli look.js'e uLampT dokusuyla gider; pencere, tabela, hale oradan okur.
//     Yanan sokak alınan sigortalardan hesaplanır: ölünce, DEVAM ET'te ve iki kişilik oyunda kendiliğinden doğru kalır.
//   • El feneri kameranın baktığı yere döner; arkadaşınki onun yüzünün döndüğü yere. Işığı look.js uTor* hesaplar, burada hüzmesi ve toz taneleri çizilir.
//   • Karanlıkta düşmanın yalnız gözleri parlar; adı ve hedef çerçevesi ışık değince ya da çok yaklaşınca görünür (e.lit, 0..1).
// Kullananlar: karanlik.js kurar (initFener), kacak.js ve boss_kedi.js litAt / beamAt / torchList ile sorar.
import * as THREE from '../vendor/three.module.min.js';
import { G } from './state.js?v=1.50';
import { LOOK } from './look.js?v=1.50';
import { clamp, damp, rand, angDiff } from './util.js?v=1.50';
import { relay, playSfx } from './audio.js?v=1.50';
import { levelCats } from './kediler.js?v=1.50';
import { arc, glow, nearVol, HOT } from './elektrik.js?v=1.50';

const COARSE = matchMedia('(pointer: coarse)').matches;
export const LAMPS = 20, lampZ = i => (i - 14) * 18 + 9;   // lamba sırası i → z (sarachane/vatan ile aynı aralık)
// Sigorta sırası (L.items'taki sıra) → yaktığı lamba sıraları. 3..0: trafo merkezi (canavar yenilince yanar)
export const SECT = [[19, 18], [17, 16], [15, 14], [13, 12], [11, 10], [9, 8], [7], [6], [5], [4]], YARD = [3, 2, 1, 0];
const sectOf = i => SECT.findIndex(s => s.includes(i));
export const lampAt = z => clamp(Math.round((z - 9) / 18) + 14, 0, LAMPS - 1);
export const sectAt = z => sectOf(lampAt(z));   // -1: meydan

let F = null;
const on = () => F && F.scene === G.scene;
export const litAt = z => on() ? F.v[lampAt(z)] : 1;                    // o sokakta elektrik var mı (0..1)
export const sectLive = s => !on() || !!(F.fuses[s] && F.fuses[s].taken);
export const setYard = v => { if (on()) F.yard = v; };                   // meydanın acil ışığı (0..1); canavar yönetir
export const setAll = v => { if (on()) F.all = v; };                     // bölüm sonu: bütün şehir yanar
export const setTorch = v => { if (on()) F.power = v; };                 // fenerin gücü (0..1): kısa devrede titrer

const _d = new THREE.Vector3(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), FWD = new THREE.Vector3(0, 0, 1), LIGHT = [2050, 2150, 2260];
// p noktası bir fenerin hüzmesinde mi: 0..1 (kendi fenerin ve arkadaşınki)
export function beamAt(p, y = 1.2) {
    if (!on()) return 0; let k = 0;
    for (const t of F.tor) {
        if (!t.on) continue; _v.set(p.x - t.p.x, p.y + y - t.p.y, p.z - t.p.z); const d = _v.length(); if (d < 0.6) { k = 1; continue; } if (d > 27) continue;
        k = Math.max(k, clamp((_v.dot(t.d) / d - 0.9) / 0.06, 0, 1) * clamp((27 - d) / 9, 0, 1));
    }
    return k;
}

export function initFener(scene, W) {
    const data = new Uint8Array(32 * 4), tex = new THREE.DataTexture(data, 32, 1); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
    LOOK.uLampT.value = tex; LOOK.uDim.value = 0.45;
    F = {
        scene, W, data, tex, v: new Float32Array(LAMPS), st: Array.from({ length: LAMPS }, () => ({ on: false, t: 0, seen: false })), yard: 0, all: 0, power: 1, was: [], blink: 0, inst: 0,
        fuses: W.items.filter(it => it.kind === 'sigorta'), tor: [0, 1].map(() => ({ on: false, p: new THREE.Vector3(), d: new THREE.Vector3(0, 0, -1), yaw: Math.PI, pit: -0.12, cone: null })), eyes: null, dust: null, eyeT: 0
    };
    F.tor.forEach(t => { t.cone = beamMesh(); scene.add(t.cone); });
    F.eyes = eyeMesh(); F.dust = dustMesh(); scene.add(F.eyes, F.dust);
    W.movers.push(update);
    F.bake = v => { for (let i = 0; i < LAMPS; i++) put(i, v ? 1 : F.v[i]); F.tex.needsUpdate = true; };   // ıslak yoldaki yansıma bütün sokak ışıklıyken çizilir (vatan.js queueElev)
    return F;
}
export const bakeLit = v => F && F.bake(v);
function put(i, v) { const k = Math.round(clamp(v, 0, 1) * 255); F.data[i * 4] = F.data[i * 4 + 1] = F.data[i * 4 + 2] = k; F.data[i * 4 + 3] = 255; }

// Eski lamba gibi: çıt çıt yanıp söner, sonra yerleşir
const flick = t => t < 0 ? 0 : t < 0.05 ? 0.8 : t < 0.16 ? 0.05 : t < 0.21 ? 0.7 : t < 0.42 ? 0.04 : t < 0.5 ? 0.9 : t < 0.56 ? 0.25 : 1 - 0.3 * Math.exp(-(t - 0.56) * 3.5);

function update(dt, time) {
    if (!on()) return;
    // --- sigortalar → lambalar ---
    const now = F.fuses.map(f => f.taken), fresh = now.filter((v, i) => v && !F.was[i]).length, anim = fresh === 1 && G.state === 'play';
    if (fresh || F.was.some((v, i) => v && !now[i])) now.forEach((v, i) => {
        if (v === !!F.was[i]) return;
        SECT[i].forEach((k, j) => { const s = F.st[k]; s.on = v; s.t = v ? (anim ? -0.25 - j * 0.45 : 9) : 0; s.seen = !anim; });
        if (v && anim) ignite(i);
    });
    F.was = now; let dirty = false;
    for (let i = 0; i < LAMPS; i++) {
        const s = F.st[i], yard = YARD.includes(i); let v;
        if (F.all) { s.t += dt; v = flick(s.t); }
        else if (yard) v = F.yard * (0.8 + 0.2 * Math.sin(time * 9 + i * 2) * Math.sin(time * 5.3 + i));
        else { if (s.on) { s.t += dt; if (!s.seen && s.t >= 0) { s.seen = true; const p = _v.set(0, 5, lampZ(i)); relay(0.5 + 0.7 * nearVol(p)); [-1, 1].forEach(q => glow(new THREE.Vector3(q * 7.5, 6.1, lampZ(i)), 4, HOT, 0.3, 0.8)); } } v = s.on ? flick(s.t) : 0; }
        if (Math.abs(v - F.v[i]) > 0.002) { F.v[i] = v; put(i, v); dirty = true; }
    }
    if (dirty) F.tex.needsUpdate = true;
    torches(dt, time); eyes(dt, time);
}
export function cityOn() {   // bölüm sonu: ışıklar uzaktan yakına sırayla yanar
    if (!on()) return; F.all = 1; const z = G.player.pos.z; F.st.forEach((s, i) => { s.t = s.on ? 9 : -0.2 - Math.abs(lampZ(i) - z) / 75; });
}
export function cityOff() { if (on() && F.all) { F.all = 0; F.was = []; F.st.forEach(s => { s.on = false; s.t = 0; }); } }
function ignite(i) {   // alınan sigortadan en yakın iki direğe yay sıçrar
    const at = F.fuses[i].pos, from = _d.set(at.x, 1.2, at.z).clone(), k = SECT[i][0];
    [-1, 1].forEach(s => { for (let q = 0; q < 3; q++) arc(from, new THREE.Vector3(s * 7.6, 6.1, lampZ(k)), { life: 0.2 + q * 0.12, w: 0.07, amp: 0.5, fork: true }); }); glow(from, 3.4, HOT, 0.25);
    playSfx('coin', { rate: 0.7, vol: 0.5 }); G.onPower && G.onPower(i, lampZ(SECT[i][0]) + 9, lampZ(SECT[i][SECT[i].length - 1]) - 9);
}

// --- EL FENERİ ---
function torches(dt, time) {
    const cam = G.camera, me = G.player, P = LOOK.uTorP.value, D = LOOK.uTorD.value, C = LOOK.uTorC.value;
    const mate = G.players && G.players.find(q => q.remote), list = [G.players ? G.players.find(q => !q.remote) || me : me, mate];
    list.forEach((p, i) => {
        const t = F.tor[i], live = !!p && !p.dead && p.m.root.parent && p.m.root.visible !== false; t.on = live && F.power > 0.05; t.cone.visible = t.on;
        if (!t.on) { C[i].set(0, 0, 0); return; }
        let yaw, pit;
        if (i === 0 && cam) { cam.getWorldDirection(_d); yaw = Math.atan2(_d.x, _d.z); const a = -Math.asin(clamp(_d.y, -1, 1)); pit = a > 0.1 ? 0.075 + (a - 0.1) * 0.42 : a > 0 ? a * 0.75 : a; }
        else { yaw = p.facing; pit = 0.12; }
        t.yaw += angDiff(t.yaw, yaw) * (1 - Math.exp(-(i ? 9 : 22) * dt)); t.pit = damp(t.pit, pit, 18, dt);
        const v = Math.hypot(p.vel.x, p.vel.z), sway = Math.min(1, v / 6), y = t.yaw + Math.sin(time * 7.4) * 0.012 * sway, a = t.pit + Math.sin(time * 14.8) * 0.009 * sway, c = Math.cos(a);
        t.d.set(Math.sin(y) * c, -Math.sin(a), Math.cos(y) * c);
        t.p.set(p.pos.x - Math.cos(y) * 0.32 + t.d.x * 0.35, p.pos.y + 1.36, p.pos.z + Math.sin(y) * 0.32 + t.d.z * 0.35);   // omuz hizası
        const k = F.power * (F.power < 0.95 ? rand(0.5, 1) : 1), kl = k * (1 - 0.62 * F.v[lampAt(p.pos.z)]);   // aydınlık sokakta fener sönük kalır
        P[i].copy(t.p); D[i].copy(t.d); C[i].set(LIGHT[0] * kl, LIGHT[1] * kl, LIGHT[2] * kl);
        t.cone.position.copy(t.p); t.cone.quaternion.copy(_q.setFromUnitVectors(FWD, t.d)); t.cone.material.uniforms.k.value = k * (1 - 0.6 * F.v[lampAt(p.pos.z)]);
    });
    if (F.dust) { const u = F.dust.material.uniforms; u.t.value = time % 600; u.c.value.copy(me.pos); u.P.value.copy(P[0]); u.D.value.copy(D[0]); u.k.value = F.tor[0].on ? F.power : 0; }
}
// Hüzme: ucu fenerde, +Z'ye açılan koni; kenara ve uca doğru söner (bekçinin feneri de bunu kullanır)
export function beamMesh({ L = 13, open = 0.27, col = '.80,.90,1.', a = 0.085 } = {}) {
    const g = new THREE.ConeGeometry(L * open, L, 28, 6, true).rotateX(-Math.PI / 2).translate(0, 0, L / 2);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 } },
        vertexShader: `varying float z; varying vec3 n,v; void main(){ z=position.z; vec4 p=modelViewMatrix*vec4(position,1.); n=normalMatrix*vec3(position.xy/max(length(position.xy),.001),-${open.toFixed(2)}); v=-p.xyz; gl_Position=projectionMatrix*p; }`,
        fragmentShader: `uniform float k; varying float z; varying vec3 n,v; void main(){ float f=abs(dot(normalize(n),normalize(v))); float a=smoothstep(.0,.42,f)*pow(max(1.-z/${L.toFixed(1)},0.),1.7)*smoothstep(.1,1.2,z)*${a.toFixed(3)}*k; gl_FragColor=vec4(vec3(${col})*a,a); }`
    }));
    m.frustumCulled = false; m.renderOrder = 5; return m;
}
function dustMesh() {   // hüzmenin içinde görünen toz: oyuncunun çevresinde sarılan noktalar
    const n = COARSE ? 90 : 170, a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) a[i] = Math.random();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 1 }, h: { value: 700 }, c: { value: new THREE.Vector3() }, P: { value: new THREE.Vector3() }, D: { value: new THREE.Vector3(0, 0, -1) } },
        vertexShader: `uniform float t,k,h; uniform vec3 c,P,D; varying float a; void main(){
            vec3 s=vec3(20.,4.2,20.), o=position*s+vec3(sin(t*.31+position.y*9.)*.5+t*.12,sin(t*.4+position.x*20.)*.3,cos(t*.27+position.z*9.)*.5);
            vec3 b=vec3(c.x-10.,c.y,c.z-10.); vec3 w=b+mod(o-b,s); vec3 d=w-P; float l=length(d), q=dot(d/max(l,.01),D);
            a=k*smoothstep(.93,.985,q)*smoothstep(12.,3.,l)*smoothstep(.5,1.6,l)*(.55+.45*sin(t*2.+position.x*40.)); vec4 p=viewMatrix*vec4(w,1.); gl_PointSize=a>.01?clamp(.035*h/-p.z,1.,7.):0.; gl_Position=projectionMatrix*p; }`,
        fragmentShader: 'varying float a; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(.85,.93,1.)*a*smoothstep(1.,.2,d),1.); }'
    }));
    m.frustumCulled = false; m.renderOrder = 5; return m;
}

// --- KARANLIKTAKİ GÖZLER ---
const EYES = 48;
function eyeMesh() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(EYES * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(EYES * 2), 1).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(EYES * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setDrawRange(0, 0);
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { h: { value: 700 } }, vertexShader: 'attribute float aS; attribute vec3 aC; varying vec3 c; uniform float h; void main(){ c=aC; vec4 p=modelViewMatrix*vec4(position,1.); gl_PointSize=clamp(aS*h/-p.z,0.,60.); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec3 c; void main(){ float d=length((gl_PointCoord-.5)*vec2(1.,1.25))*2.; float a=smoothstep(.62,.38,d)+exp(-d*d*4.)*.45; gl_FragColor=vec4(c*a*smoothstep(1.,.8,d),1.); }' }));
    m.frustumCulled = false; m.renderOrder = 5; return m;
}
// Ek gözler (duvar üstündeki kediler): [x, y, z, yön, tohum]
export const extraEyes = [];
function eyes(dt, time) {
    const g = F.eyes.geometry, P = g.attributes.position.array, S = g.attributes.aS.array, C = g.attributes.aC.array, cam = G.camera, p = G.player; let n = 0;
    const pair = (x, y, z, yaw, sp, size, k, col, seed) => {
        if (n >= EYES || k < 0.02 || !cam) return;
        const f = Math.cos(Math.atan2(cam.position.x - x, cam.position.z - z) - yaw); if (f < 0.12) return;   // arkası dönük
        const b = (time * 0.31 + seed) % 1 < 0.035 ? 0 : 1, a = k * b * clamp((f - 0.12) * 3, 0, 1);
        for (const s of [-1, 1]) { const i = n * 6 + (s < 0 ? 0 : 3); P[i] = x + Math.cos(yaw) * s * sp + Math.sin(yaw) * 0.19; P[i + 1] = y; P[i + 2] = z - Math.sin(yaw) * s * sp + Math.cos(yaw) * 0.19; C[i] = col[0] * a; C[i + 1] = col[1] * a; C[i + 2] = col[2] * a; S[n * 2 + (s < 0 ? 0 : 1)] = size; }
        n++;
    };
    for (const e of G.enemies) {
        if (e.kind === 'duran') continue;
        const d = Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z), want = e.dead ? 1 : Math.max(litAt(e.pos.z), beamAt(e.pos), clamp((4.2 - d) / 1.4, 0, 1)); e.lit = e.lit === undefined ? want : damp(e.lit, want, 9, dt);
        if (e.label && !e.dead) { e.label.visible = e.lit > 0.3; e.label.material.opacity = clamp((e.lit - 0.3) * 2.5, 0, 1); }
        if (e.dead || !e.m.root.visible || d > 46) continue;
        pair(e.pos.x, e.pos.y + (e.T.eyeY || 1.6), e.pos.z, e.facing, 0.075, 0.13, (1 - e.lit) * 0.95, e.angry > 0 || e.st !== 'idle' ? [1.0, 0.25, 0.12] : [1.0, 0.86, 0.42], e.idx * 0.137 + 0.2);
    }
    for (const [x, y, z, yaw, seed] of extraEyes) { const k = 1 - Math.max(litAt(z), beamAt(_v.set(x, y - 1.2, z))); if (Math.abs(z - p.pos.z) < 55) pair(x, y, z, yaw, 0.05, 0.085, k * 0.8, [0.55, 1.0, 0.35], seed); }
    for (const c of levelCats()) if (!(c.run > 0) && Math.hypot(c.pos.x - p.pos.x, c.pos.z - p.pos.z) < 40) {
        const by = c.m.rotation.y, hy = by + c.m.userData.head.rotation.y;   // kafa gövdeden ayrı döner (kediler.js model ölçüleri)
        pair(c.pos.x + Math.sin(by) * 0.112 - Math.sin(hy) * 0.07, c.pos.y + 0.588, c.pos.z + Math.cos(by) * 0.112 - Math.cos(hy) * 0.07, hy, 0.054, 0.08, (1 - Math.max(litAt(c.pos.z), beamAt(c.pos, 0.5))) * 0.9, [0.55, 1.0, 0.35], 0.4);
    }
    g.setDrawRange(0, n * 2); if (n) for (const k of ['position', 'aS', 'aC']) g.attributes[k].needsUpdate = true;
}
export const fenerPts = () => F ? [F.eyes, F.dust] : [];   // ekran boyuna göre nokta boyu (haloFrame)
export const fenerDebug = () => F;
export const torchList = () => on() ? F.tor.filter(t => t.on) : [];   // yanan fenerler: { p: yeri, d: yönü } (boss_kedi.js ışığı takip eder)
