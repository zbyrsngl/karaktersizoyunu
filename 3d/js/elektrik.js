// HIRHIZ 3D: elektrik (11. bölüm): kıvılcım yayları, cereyanlı zemin, direkten kopup sarkan teller.
//   arc(a, b, o): iki nokta arasında kısa ömürlü yay; bütün yaylar tek çizimdir
//   glow(p, boy, renk): bir anlık parıltı · flash(p, renk, güç, süre): çevreyi aydınlatan ışık · hold(p, renk): her karede yenilenen sürekli ışık (canavar)
//   makeVolt(yer, {r, t, warn}): cereyanlı zemin; önce uyarır (warn sn), sonra içinde yere basanın canını alır, zıplayan kurtulur
//   hangWire(scene, W, {x, z, live}): sarkan tel; aralıklarla kıvılcım saçar, live() false dönünce (sokağın elektriği düzelince) susar
// Bölüm açılırken initElektrik(scene, W) çağrılır; başka bölümde hepsi etkisizdir.
import * as THREE from '../vendor/three.module.min.js';
import { G } from './state.js?v=1.50';
import { LOOK } from './look.js?v=1.50';
import { canvasTex, rand, clamp } from './util.js?v=1.50';
import { hurtPlayer } from './player.js?v=1.50';
import { addHazard } from './hazards.js?v=1.50';
import { burst } from './fx.js?v=1.50';
import { zap } from './audio.js?v=1.50';

const COARSE = matchMedia('(pointer: coarse)').matches;
const N = COARSE ? 26 : 40, SEG = 16, PT = SEG + 1;   // aynı anda en çok yay, yay başına parça
export const BLUE = [0.45, 0.78, 1.0], HOT = [1.0, 0.82, 0.45];
let E = null;
const on = () => E && E.scene === G.scene;
const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), ZERO = new THREE.Vector3();

export function initElektrik(scene, W) {
    const g = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(N * PT * 6), 3), col = new THREE.BufferAttribute(new Float32Array(N * PT * 6), 3), idx = [], side = new Float32Array(N * PT * 2);
    pos.setUsage(THREE.DynamicDrawUsage); col.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < side.length; i++) side[i] = i % 2 ? -1 : 1;
    for (let i = 0; i < N; i++) for (let s = 0; s < SEG; s++) { const a = (i * PT + s) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setAttribute('position', pos); g.setAttribute('aC', col); g.setAttribute('aV', new THREE.BufferAttribute(side, 1)); g.setIndex(idx); g.setDrawRange(0, 0);
    // ince beyaz çekirdek, çevresinde renkli ışıma
    const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: 'attribute vec3 aC; attribute float aV; varying vec3 c; varying float v; void main(){ c=aC; v=aV; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
        fragmentShader: 'varying vec3 c; varying float v; void main(){ float d=v*v, k=exp(-d*46.), h=exp(-d*5.)*(1.-d); gl_FragColor=vec4(c*h*.62+(c*.35+vec3(.65)*max(c.r,max(c.g,c.b)))*k,1.); }' }));
    mesh.frustumCulled = false; mesh.renderOrder = 6; scene.add(mesh);
    E = { scene, W, mesh, pos, col, arcs: [], held: null, fl: null };
    W.movers.push(update);
}
// o: life süre, w kalınlık, amp sapma, col renk [r,g,b] (1'den büyük olabilir), fork: yan dal
export function arc(a, b, { life = 0.13, w = 0.05, amp = 0.22, col = BLUE, fork = false } = {}) {
    if (!on()) return;
    if (E.arcs.length >= N) E.arcs.shift();
    E.arcs.push({ a: a.clone(), b: b.clone(), t: 0, life, w, amp, col, pts: null, next: 0 });
    if (fork) { v3.lerpVectors(a, b, rand(0.35, 0.7)); const l = a.distanceTo(b) * 0.4; E.arcs.length < N && E.arcs.push({ a: v3.clone(), b: v3.clone().add(v0.set(rand(-1, 1), rand(-1, 0.4), rand(-1, 1)).normalize().multiplyScalar(l)), t: 0, life: life * 0.8, w: w * 0.6, amp: amp * 0.7, col, pts: null, next: 0 }); }
}
function shape(q) {   // orta nokta sapması: büyük kıvrımlar, üstünde küçülen kırıklar
    const L = q.a.distanceTo(q.b), p = q.pts || (q.pts = Array.from({ length: PT }, () => new THREE.Vector3())); let A = q.amp * Math.min(1.5, 0.25 + L * 0.28) * 1.5; p[0].copy(q.a); p[SEG].copy(q.b);
    for (let st = SEG; st > 1; st >>= 1, A *= 0.55) for (let i = st >> 1; i < SEG; i += st) { const h = st >> 1; p[i].addVectors(p[i - h], p[i + h]).multiplyScalar(0.5); p[i].x += rand(-A, A); p[i].y += rand(-A, A); p[i].z += rand(-A, A); }
}
export function glow(p, size = 1.6, col = BLUE, life = 0.12, a = 0.9) { const s = on() && E.W.smoke; if (s) s.emit(p, ZERO, size, size * 0.7, life, [col[0] * 3, col[1] * 3, col[2] * 3], a, 1); }
// Işık: iki yer var. hold her karede çağrılır (canavarın parıltısı), flash kendi söner (şimşek, kısa devre)
export function flash(p, col = BLUE, power = 90, life = 0.22) { if (!on()) return; const f = E.fl; if (f && f.power * (1 - f.t / f.life) > power) return; E.fl = { p: p.clone(), col, power, life, t: 0 }; }
export function hold(p, col = BLUE, power = 20) { if (on()) E.held = { p, col, power }; }

function update(dt) {
    if (!on()) return;
    const cam = G.camera, P = E.pos.array, C = E.col.array; let n = 0;
    E.arcs = E.arcs.filter(q => (q.t += dt) < q.life);
    for (const q of E.arcs) {
        if (q.t >= q.next) { q.next = q.t + rand(0.03, 0.055); shape(q); }
        const k = 1 - q.t / q.life, br = (0.35 + 0.65 * k) * rand(0.7, 1.15);
        for (let i = 0; i < PT; i++) {
            const p = q.pts[i]; v0.subVectors(q.pts[Math.min(SEG, i + 1)], q.pts[Math.max(0, i - 1)]); v1.subVectors(cam ? cam.position : p, p); const d = v1.length(); v2.crossVectors(v0, v1).normalize();
            const w = q.w * 2.6 * (0.55 + 0.45 * k) * Math.max(1, d / 11) * (0.35 + 0.65 * Math.sin(clamp(i / SEG, 0.03, 0.97) * Math.PI)), o = n * PT * 6 + i * 6;   // uzaktaki yay da görünsün
            P[o] = p.x + v2.x * w; P[o + 1] = p.y + v2.y * w; P[o + 2] = p.z + v2.z * w; P[o + 3] = p.x - v2.x * w; P[o + 4] = p.y - v2.y * w; P[o + 5] = p.z - v2.z * w;
            for (let j = 0; j < 6; j++) C[o + j] = q.col[j % 3] * br;
        }
        n++;
    }
    E.mesh.geometry.setDrawRange(0, n * SEG * 6); if (n) E.pos.needsUpdate = E.col.needsUpdate = true;
    const LP = LOOK.uPolP.value, LC = LOOK.uPolC.value, h = E.held, f = E.fl;
    if (h) { LP[0].copy(h.p); const k = h.power * rand(0.85, 1.1); LC[0].set(h.col[0] * k, h.col[1] * k, h.col[2] * k); } else LC[0].multiplyScalar(Math.exp(-14 * dt));
    E.held = null;
    if (f) { f.t += dt; const k = f.t < f.life ? f.power * (1 - f.t / f.life) * rand(0.6, 1.1) : 0; LP[1].copy(f.p); LC[1].set(f.col[0] * k, f.col[1] * k, f.col[2] * k); if (!k) E.fl = null; } else LC[1].set(0, 0, 0);
}

// --- CEREYANLI ZEMİN ---
let voltT = null;
const voltTex = () => voltT || (voltT = canvasTex(256, 256, (g, W) => {   // merkezden kenara dallanan yıldırımlar
    const r = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); r.addColorStop(0, 'rgba(90,190,255,0.55)'); r.addColorStop(0.75, 'rgba(50,130,255,0.30)'); r.addColorStop(0.94, 'rgba(150,220,255,0.65)'); r.addColorStop(1, 'rgba(60,140,255,0)'); g.fillStyle = r; g.fillRect(0, 0, W, W);
    let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; g.lineCap = 'round';
    const bolt = (x, y, a, l, w) => { g.beginPath(); g.moveTo(x, y); for (let i = 0; i < l; i++) { a += (R() - 0.5) * 1.3; x += Math.cos(a) * 11; y += Math.sin(a) * 11; if (Math.hypot(x - W / 2, y - W / 2) > W * 0.47) break; g.lineTo(x, y); if (R() < 0.18 && w > 1.6) { g.lineWidth = w; g.strokeStyle = 'rgba(220,245,255,0.95)'; g.stroke(); bolt(x, y, a + (R() < 0.5 ? 0.9 : -0.9), l * 0.5, w * 0.6); g.beginPath(); g.moveTo(x, y); } } g.lineWidth = w; g.strokeStyle = 'rgba(220,245,255,0.95)'; g.stroke(); };
    for (let i = 0; i < 9; i++) bolt(W / 2, W / 2, i / 9 * 6.28, 13, 3.4);
}));
const DISC = new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2), RIM = new THREE.RingGeometry(0.93, 1, 40).rotateX(-Math.PI / 2);
const discMat = () => new THREE.MeshBasicMaterial({ map: voltTex(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
const rimMat = () => new THREE.MeshBasicMaterial({ color: '#ff4d3d', transparent: true, opacity: 0, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
// Tehlikeli dairenin görüntüsü ve kuralı; canavar, düşman ve sarkan tel ortak kullanır
export function voltDisc(scene, pos, r) {
    const d = new THREE.Mesh(DISC, discMat()), e = new THREE.Mesh(RIM, rimMat()); d.position.copy(pos).setY(pos.y + 0.045); e.position.copy(pos).setY(pos.y + 0.055); d.scale.setScalar(r); e.scale.setScalar(r); d.renderOrder = 2; e.renderOrder = 3; scene.add(d, e);
    let turn = 0;
    return {
        d, e,
        // k: 0 kapalı .. 1 tam; warn: uyarı halkasının parlaklığı
        set(k, warn, dt) { turn -= dt; if (turn <= 0 && k > 0) { turn = 0.07; d.rotation.y = Math.random() * 6.28; } d.visible = k > 0.01; e.visible = warn > 0.01 || k > 0.01; d.material.opacity = k * rand(0.6, 1); e.material.opacity = Math.max(warn, k * 0.5); },
        remove() { scene.remove(d, e); d.material.dispose(); e.material.dispose(); }
    };
}
export const inVolt = (p, pos, r) => !p.dead && p.pos.y < pos.y + 0.38 && Math.hypot(p.pos.x - pos.x, p.pos.z - pos.z) < r + 0.15;
export function makeVolt(pos, { r = 1.5, t = 2, warn = 0.5, quiet = false } = {}) {
    const at = pos.clone(), V = voltDisc(G.scene, at, r), h = { kind: 'volt', t: t + warn, max: t + warn, pos: at, r, spark: 0 };
    h.update = dt => {
        h.t -= dt; const el = h.max - h.t;
        if (el < warn) { V.set(0, 0.35 + 0.5 * Math.abs(Math.sin(el * 14)), dt); return; }
        if (!h.live) { h.live = true; if (!quiet) zap(near(at), 0.4); flash(v0.copy(at).setY(at.y + 0.6), BLUE, 60, 0.3); }
        V.set(clamp(Math.min(h.t / 0.3, (el - warn) / 0.06), 0, 1), 0, dt);
        if ((h.spark -= dt) <= 0) { h.spark = rand(0.05, 0.12); const a = rand(0, 6.28), b = a + rand(1.4, 4.4), q = r * rand(0.5, 1); arc(v1.set(at.x + Math.cos(a) * q, at.y + 0.08, at.z + Math.sin(a) * q), v2.set(at.x + Math.cos(b) * q, at.y + rand(0.08, 0.5), at.z + Math.sin(b) * q), { life: 0.1, w: 0.035, amp: 0.3 }); }
        if (h.t > 0.15 && inVolt(G.player, at, r)) hurtPlayer(at, { knock: 7 });
    };
    h.remove = () => V.remove();
    return addHazard(h);
}
const near = p => { const q = G.player; return q ? clamp(1.1 - Math.hypot(p.x - q.pos.x, p.z - q.pos.z) / 26, 0, 1) : 0; };
export { near as nearVol };

// --- SARKAN TEL: 1,3 sn kıvılcım, 2,2 sn ara; başlamadan 0,7 sn önce uyarır ---
const PERIOD = 3.5, LIVE = 1.15, WARN = 0.9;
const wireM = new THREE.MeshLambertMaterial({ color: '#141518' }), tipM = new THREE.MeshBasicMaterial({ color: '#9fdcff', fog: false });
export function hangWire(scene, W, { x, z, top = 6.6, r = 1.55, ph = 0, live = () => true }) {
    const g = new THREE.Group(); g.position.set(x, top, z); scene.add(g);
    const L = top - 0.85, pts = [0, 0.3, 0.62, 0.85, 1].map((k, i) => new THREE.Vector3(Math.sin(i * 1.9) * 0.16 * k, -L * k, Math.cos(i * 2.3) * 0.14 * k)), last = pts[4];
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, 0.032, 5), wireM); g.add(m);
    for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 3), tipM); s.position.copy(last).add(v0.set(rand(-0.05, 0.05), -0.08, rand(-0.05, 0.05))); s.rotation.set(rand(-0.6, 0.6), 0, rand(-0.6, 0.6)); g.add(s); }
    const at = new THREE.Vector3(x, 0, z), V = voltDisc(scene, at, r), tip = new THREE.Vector3(), w = { x, z, r, t: ph * PERIOD, active: false, spark: 0 };
    W.wires = W.wires || []; W.wires.push(w);
    W.movers.push((dt, time) => {
        const p = G.player, d = p ? Math.hypot(p.pos.x - x, p.pos.z - z) : 99, ok = live();
        g.rotation.set(Math.sin(time * 1.3 + z) * 0.05 + (w.active ? Math.sin(time * 31) * 0.02 : 0), 0, Math.cos(time * 1.1 + x) * 0.06 + (w.active ? Math.cos(time * 27) * 0.02 : 0));
        if (!ok) { w.active = false; V.set(0, 0, dt); return; }
        w.t = (w.t + dt) % PERIOD; const on1 = w.t < LIVE, warn = w.t > PERIOD - WARN;
        if (on1 && !w.active && d < 34 && G.state === 'play') zap(near(at) * 0.8, 0.5);
        w.active = on1; V.set(on1 ? clamp(Math.min(w.t / 0.08, (LIVE - w.t) / 0.2), 0, 1) : 0, warn ? 0.3 + 0.5 * Math.abs(Math.sin(w.t * 16)) : 0, dt);
        if (d > 60) return;
        if (on1 && (w.spark -= dt) <= 0) {
            w.spark = rand(0.05, 0.13); tip.copy(last).applyEuler(g.rotation).add(g.position); const a = rand(0, 6.28), q = r * Math.sqrt(Math.random());
            arc(tip, v1.set(x + Math.cos(a) * q, 0.05, z + Math.sin(a) * q), { life: 0.11, w: 0.045, amp: 0.3, fork: Math.random() < 0.3 });
            if (Math.random() < 0.5) glow(tip, rand(0.9, 1.7), BLUE, 0.1, 0.8); if (d < 30) flash(tip, BLUE, 30 * (1 - d / 40), 0.16);
            if (Math.random() < 0.3 && d < 26) burst(tip, { n: 2, color: ['#fef9c3', '#fde047'], speed: 2.2, up: 1.6, size: 0.045, life: 0.45 });
        }
        if (on1 && w.t > 0.06 && G.state === 'play' && p && inVolt(p, at, r)) hurtPlayer(at, { knock: 7 });
    });
    return w;
}
