// HIRHIZ 3D: HALK — pencere ve balkonlardaki insanlar, öldürülebilen çevre insanları, kan, yumurta/domates izi, yıkılan binalar.
//   Balkondakiler (az kişi, ayrıntılı model: citizen): çoğu seyreder, çay içer; biri ara sıra tencere çalar, birkaçı yumurta ya da domates atar.
//   Bağırma seyrektir. Söylenmelerin bir kısmı yoldaki kalabalığın üstünde sessiz balon olarak çıkar (streetTalk).
//   El bombası: yakınındaki herkes ölür (balkondakiler, yol kenarındaki kalabalıklar); binaya çarparsa bina çöker.
//   Ölen kimse kaybolmaz: yüzüstü yere uzanır, altında kan büyür (düşmanlar da: enemies.js updateDead → layBlood).
// Çizim: bütün insanlar üç InstancedMesh'tir (yuvarlak kutu, küre, silindir); hareketlinin matrisleri yeniden hesaplanır, durağanınki saklanır.
// Kalabalıklar (decor.js crowd/poseCycle) tek ağ olarak kalır; ölen kişinin köşeleri ağda büzülür, yerine buradan bir ceset konur.
import * as THREE from '../vendor/three.module.min.js';
import { G, toast } from './state.js?v=1.50';
import { person, looks, CROWDS, SKINS, TALK, pick } from './decor.js?v=1.50';
import { roundVerts, rebakeStatic } from './look.js?v=1.50';
import { makeSmoke } from './jets.js?v=1.50';
import { burst, floatText, addTrauma } from './fx.js?v=1.50';
import { playSfx, clang, splatSound, hiss, shout } from './audio.js?v=1.50';
import { canvasTex, textSprite, disposeSprite, clamp } from './util.js?v=1.50';
import { groundAt } from './physics.js?v=1.50';
import { shieldBlocks, blockFx } from './player.js?v=1.50';

const COARSE = matchMedia('(pointer: coarse)').matches;
const MAX_BOX = COARSE ? 2600 : 5200, DRAW = COARSE ? 44 : 64, MAX_BLOOD = 260, MAX_SPLAT = 90;
const MAX_BALL = COARSE ? 700 : 1100, MAX_CYL = 160, RESIDENTS = COARSE ? 8 : 13;
const rnd = (a, b) => a + Math.random() * (b - a);
let S = null;   // bu sahnenin halkı

// ------------------------------------------------------------------ KİŞİLER
let unitG = null;
function unitGeo() {
    if (unitG) return unitG;
    const v = roundVerts(1, 1, 1, 0.3); unitG = new THREE.BufferGeometry();
    unitG.setAttribute('position', new THREE.Float32BufferAttribute(v.pos, 3)); unitG.setAttribute('normal', new THREE.Float32BufferAttribute(v.nor, 3)); unitG.setIndex(v.idx);
    return unitG;
}
// person() bir Batch yerine buna yazar: kutu başına bir matris ve renk
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color(), cols = new Map();
const rgb = c => { let v = cols.get(c); if (!v) { _c.set(c); cols.set(c, v = [_c.r, _c.g, _c.b]); } return v; };
class Rec {
    constructor() { this.k = [0, 1, 2].map(() => ({ m: [], c: [] })); }
    clear() { this.k.forEach(q => { q.m.length = q.c.length = 0; }); return this; }
    done() { return this.k.map(q => ({ m: Float32Array.from(q.m), c: Float32Array.from(q.c), n: q.c.length / 3 })); }
    box(...a) { return this.put(0, ...a); }
    ball(...a) { return this.put(1, ...a); }
    cyl(...a) { return this.put(2, ...a); }
    put(kind, M, w, h, d, color, ox = 0, oy = 0, oz = 0, rx = 0, ry = 0, rz = 0) {
        _m.compose(_p.set(ox, oy, oz), rx || ry || rz ? _q.setFromEuler(_e.set(rx, ry, rz)) : _q.identity(), _s.set(w, h, d)).premultiply(M);
        const e = _m.elements, K = this.k[kind], o = K.m.length; for (let i = 0; i < 16; i++) K.m[o + i] = e[i];
        const c = rgb(color); K.c.push(c[0], c[1], c[2]); return this;
    }
}
const rec = new Rec();
function bake(p) { rec.clear(); if (p.o.lux) citizen(rec, p.o); else person(rec, p.o); p.k = rec.done(); }

// o: decor.js person() seçenekleri; brain(p, dt, t): her adımda pozu değiştirir (yoksa durağan)
export function addPerson(o, brain = null, extra = {}) {
    if (!S) return null;
    o.skin = o.skin || pick(SKINS); o.shirt = o.shirt || '#475569'; o.pants = o.pants || '#1f2937';
    const p = { o, brain, x: o.x, y: o.y || 0, z: o.z, home: { ...o }, dead: false, t: 0, ph: Math.random() * 9, ...extra };
    bake(p); S.people.push(p); return p;
}
export const livePose = () => ({ hip: 0.86, tilt: 0, thigh: 0, knee: 0, armL: [0, 0.08], armR: [0, -0.08], elL: 0, elR: 0, thL: 0, thR: 0, knL: 0, knR: 0, roll: 0, turn: 0 });

const BALL = new THREE.SphereGeometry(0.5, COARSE ? 12 : 16, COARSE ? 8 : 11), CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, COARSE ? 12 : 18);
function makePeopleMesh(geo, max) {
    const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial(), max);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false; m.castShadow = !COARSE; m.count = 0; m.userData = { halk: true, max }; return m;
}
const _f = new THREE.Vector3();
function drawPeople() {
    const c = G.camera.position, n = [0, 0, 0];
    G.camera.getWorldDirection(_f);
    for (const p of S.people) {
        if (p.hidden) continue;
        const dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z, d = Math.hypot(dx, dy, dz); p.far = d;
        if (d > DRAW || (d > 7 && dx * _f.x + dy * _f.y + dz * _f.z < d * 0.25)) continue;   // uzakta ya da arkada
        p.k.forEach((q, i) => { const M = S.mesh[i]; if (!q.n || n[i] + q.n > M.userData.max) return; M.instanceMatrix.array.set(q.m, n[i] * 16); M.instanceColor.array.set(q.c, n[i] * 3); n[i] += q.n; });
    }
    S.mesh.forEach((M, i) => { M.count = n[i]; M.instanceMatrix.needsUpdate = M.instanceColor.needsUpdate = true; });
}

// ------------------------------------------------------------------ KAN VE YUMURTA / DOMATES İZLERİ
let bloodT = null, eggT = null, tomT = null;
function blob(g, cx, cy, r, n, col, jag = 0.18) {
    g.fillStyle = col; g.beginPath(); const R0 = []; for (let i = 0; i < n; i++) R0.push(r * (1 + rnd(-jag, jag)));
    for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, b = (i + 0.5) / n * 6.2832, q = R0[i % n], w = (q + R0[(i + 1) % n]) / 2; if (!i) g.moveTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); else { const pa = a - 3.1416 / n; g.quadraticCurveTo(cx + Math.cos(pa) * q * 1.08, cy + Math.sin(pa) * q * 1.08, cx + Math.cos(a) * w, cy + Math.sin(a) * w); } } g.fill();
}
const texBlood = () => bloodT || (bloodT = canvasTex(160, 160, g => {
    g.clearRect(0, 0, 160, 160); blob(g, 80, 80, 56, 15, 'rgba(88,6,8,0.96)', 0.2); blob(g, 76, 82, 42, 12, 'rgba(120,10,12,0.95)', 0.16); for (let i = 0; i < 13; i++) { const a = i * 0.49 + rnd(0, 0.3), q = rnd(62, 76); blob(g, 80 + Math.cos(a) * q, 80 + Math.sin(a) * q, rnd(1.5, 4.5), 7, 'rgba(96,6,8,0.95)'); }
    g.fillStyle = 'rgba(255,190,190,0.20)'; g.beginPath(); g.ellipse(62, 60, 14, 5, -0.6, 0, 7); g.fill();
}));
const texEgg = () => eggT || (eggT = canvasTex(128, 128, g => {
    g.clearRect(0, 0, 128, 128); blob(g, 64, 64, 42, 11, 'rgba(250,250,244,0.92)', 0.26); for (let i = 0; i < 9; i++) { const a = i * 0.7, q = rnd(48, 60); blob(g, 64 + Math.cos(a) * q, 64 + Math.sin(a) * q, rnd(1.5, 4), 7, 'rgba(250,250,244,0.9)'); }
    blob(g, 60, 66, 18, 9, '#f5a80f', 0.12); blob(g, 57, 63, 10, 8, '#ffc93a', 0.1); g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.ellipse(53, 58, 4, 2, -0.6, 0, 7); g.fill();
    for (let i = 0; i < 7; i++) { g.fillStyle = '#e9d3b4'; g.beginPath(); const x = rnd(28, 100), y = rnd(28, 100); g.moveTo(x, y); g.lineTo(x + rnd(5, 11), y + rnd(-4, 4)); g.lineTo(x + rnd(0, 6), y + rnd(5, 10)); g.fill(); }
}));
const texTom = () => tomT || (tomT = canvasTex(128, 128, g => {
    g.clearRect(0, 0, 128, 128); blob(g, 64, 64, 40, 12, 'rgba(196,30,14,0.94)', 0.28); for (let i = 0; i < 12; i++) { const a = i * 0.53, q = rnd(44, 60); blob(g, 64 + Math.cos(a) * q, 64 + Math.sin(a) * q, rnd(1.5, 5), 7, 'rgba(200,34,16,0.92)'); }
    blob(g, 66, 62, 24, 9, '#e2492c', 0.2); for (let i = 0; i < 16; i++) { const a = rnd(0, 6.28), q = rnd(6, 30); g.fillStyle = '#f7dd8a'; g.beginPath(); g.ellipse(64 + Math.cos(a) * q, 64 + Math.sin(a) * q, 2.6, 1.6, a, 0, 7); g.fill(); }
    g.fillStyle = '#3f7a2c'; g.beginPath(); g.ellipse(84, 48, 7, 2.5, 0.7, 0, 7); g.fill();
}));
function decals(tex, max, order) {
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), max);
    m.count = 0; m.frustumCulled = false; m.renderOrder = order; m.receiveShadow = true; m.userData = { halk: true, next: 0, max }; return m;
}
const _up = new THREE.Vector3(0, 1, 0), _n = new THREE.Vector3(), _q2 = new THREE.Quaternion();
function putDecal(m, x, y, z, r, i = null, rot = 0) {
    if (i === null) { i = m.userData.next++ % m.userData.max; m.count = Math.min(m.userData.max, m.userData.next); }
    const T = G.world && G.world.terrain; _n.set(0, 1, 0); if (T && Math.abs(T(x, z) - y) < 0.4) _n.set(T(x - 0.4, z) - T(x + 0.4, z), 0.8, T(x, z - 0.4) - T(x, z + 0.4)).normalize();
    _q.setFromUnitVectors(_up, _n).multiply(_q2.setFromAxisAngle(_up, rot));
    m.setMatrixAt(i, _m.compose(_p.set(x, y + 0.012 + (i % 9) * 0.0012, z), _q, _s.set(r, 1, r))); m.instanceMatrix.needsUpdate = true; return i;
}
// Altta büyüyen kan gölü (0.3 sn sonra başlar, 3 sn'de yayılır)
export function layBlood(x, y, z, r = 0.95) {
    if (!S) return; const rot = Math.random() * 6.28;
    S.pools.push({ x, y, z, r: r * rnd(0.85, 1.15), rot, t: 0, i: putDecal(S.blood, x, y, z, 0.01, null, rot) });
}
function updatePools(dt) {
    for (let i = S.pools.length - 1; i >= 0; i--) {
        const b = S.pools[i]; b.t += dt; const k = clamp((b.t - 0.25) / 3, 0, 1);
        putDecal(S.blood, b.x, b.y, b.z, Math.max(0.01, b.r * (1 - Math.pow(1 - k, 2.4))), b.i, b.rot);
        if (k >= 1) S.pools.splice(i, 1);
    }
}
// Ayağın altındaki yüzey: yol, raf, arazi; yolun dışı 0 (köprüde yaya yolu 0, arası boşluk)
export function floorAt(x, z, y) {
    const W = G.world || S.W; let g = Math.max(groundAt(W.solids, x, z, y + 0.3), W.L.noOuter ? -Infinity : -3.2); const a = Math.abs(x);
    if (W.terrain) g = Math.max(g, W.terrain(x, z));
    if (W.L.noOuter) { if ((a > 10.2 && a < 15.8 && z > -184) || (z <= -184 && a < 24)) g = Math.max(g, 0); } else if (a > 8) g = Math.max(g, 0);
    return g;
}

// ------------------------------------------------------------------ ÖLÜM: savrulur, yere düşer, yüzüstü uzanır
const LIE = { hip: 0.86, tilt: 0, thigh: 0, knee: 0, armL: [-2.5, 0.55], armR: [-2.2, -0.7], elL: -0.7, elR: -0.5, thL: 0.05, thR: -0.12, knL: 0.1, knR: 0.35, roll: 0, turn: 0 };
export function killPerson(p, from = null, power = 5) {
    if (p.dead || p.gone) return; p.dead = true; p.t = 0; p.brain = null; p.b = null;
    if (p.bub) { S.scene.remove(p.bub); disposeSprite(p.bub); p.bub = null; }
    const o = p.o = { ...p.o, pose: { ...LIE, armL: [rnd(-2.9, -1.9), rnd(0.3, 0.8)], armR: [rnd(-2.9, -1.2), rnd(-0.9, -0.3)] }, half: false, hold: null, holdL: null, mouth: 0 };
    let dx = 0, dz = 0; if (from) { dx = p.x - from.x; dz = p.z - from.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; }
    if (p.out) { dx = p.out * rnd(0.5, 0.8); dz *= 0.4; }   // balkondan yola doğru düşer
    p.v = { x: dx * power * rnd(0.6, 1), y: rnd(2.5, 5), z: dz * power * rnd(0.6, 1) }; o.yaw = Math.atan2(p.v.x || rnd(-1, 1), p.v.z || rnd(-1, 1)) + rnd(-0.4, 0.4); p.tilt = 0; p.fall = true;
    if (p.lie) { p.v = { x: 0, y: 0, z: 0 }; }
}
function updateFall(p, dt) {
    p.v.y -= 20 * dt; p.x += p.v.x * dt; p.y += p.v.y * dt; p.z += p.v.z * dt; p.tilt = Math.min(Math.PI / 2, p.tilt + dt * 5.5);
    const g = floorAt(p.x, p.z, p.y + 0.4);
    if (p.y <= g && p.v.y < 0) {
        if (p.v.y < -9) { burst(new THREE.Vector3(p.x, g + 0.1, p.z), { n: 5, color: '#a8a29e', speed: 2, up: 1.5, size: 0.12, life: 0.5 }); playSfx('hit', { rate: 0.5, vol: 0.25 }); }
        p.y = g; p.v.y = 0; p.v.x *= 0.2; p.v.z *= 0.2;
        if (p.tilt >= Math.PI / 2) { p.fall = false; const f = p.o.yaw, k = p.o.s || 1; layBlood(p.x + Math.sin(f) * 1.15 * k, g, p.z + Math.cos(f) * 1.15 * k, 1.05 * k); }
    }
    if (p.y < -34) { p.fall = false; p.hidden = true; }   // köprüden denize düştü
    Object.assign(p.o, { x: p.x, y: p.y + 0.15 * Math.sin(p.tilt), z: p.z, pitch: p.tilt }); bake(p);
}

// ------------------------------------------------------------------ KALABALIK AĞLARINDAKİ KİŞİLER (decor.js CROWDS)
const _v = new THREE.Vector3();
function blastCrowds(pos, R) {
    let n = 0;
    for (const g of S.crowds) {
        const mesh = g.meshes.find(m => m.visible) || g.meshes[0]; if (!mesh.parent) continue;
        for (const q of g.people) {
            if (q.dead || (q.o.s || 1) < 0.75) continue;   // çocuk figürlere dokunulmaz
            _v.set(q.x, q.y, q.z).applyMatrix4(mesh.matrixWorld); if (Math.hypot(_v.x - pos.x, _v.y + 0.9 - pos.y, _v.z - pos.z) > R) continue;
            q.dead = true; n++;
            q.save = g.meshes.map((m, i) => { const [a, b] = q.r[i], P = m.geometry.attributes.position, s = P.array.slice(a * 3, b * 3); P.array.fill(0, a * 3, b * 3); for (let k = a; k < b; k++) P.array[k * 3 + 1] = -60; P.needsUpdate = true; return s; });
            const o = { ...q.o, x: _v.x, y: _v.y, z: _v.z }; delete o.pose; const c = addPerson(o, null, { corpse: true }); killPerson(c, pos);
        }
    }
    // Saraçhane mitingi: binlerce kişi tek gölgelendiricide (sarachane.js)
    for (const m of S.rally) {
        if (m.isPoints) { const P = m.geometry.attributes.position; let hit = false; for (let i = 0; i < P.count; i++) if (Math.hypot(P.getX(i) - pos.x, P.getZ(i) - pos.z) < R) { m.userData.save = m.userData.save || P.array.slice(); P.setY(i, -90); hit = true; } if (hit) P.needsUpdate = true; continue; }
        let hit = false;
        for (let i = 0; i < m.count; i++) {
            m.getMatrixAt(i, _m); _v.setFromMatrixPosition(_m); if (_m.elements[5] < 0.1 || Math.hypot(_v.x - pos.x, _v.y + 0.9 - pos.y, _v.z - pos.z) > R) continue;
            m.userData.save = m.userData.save || m.instanceMatrix.array.slice(); hit = true; n++;
            const c = addPerson({ ...(Math.random() < 0.4 ? looks.woman() : looks.man()), x: _v.x, y: _v.y, z: _v.z }, null, { corpse: true }); m.setMatrixAt(i, _m.makeScale(0, 0, 0)); killPerson(c, pos);
        }
        if (hit) m.instanceMatrix.needsUpdate = true;
    }
    return n;
}

// ------------------------------------------------------------------ BİNALAR
// Kutulardan (taksim.js camBox) binaları çıkar: ana gövde + aynı yerdeki çıkmalar tek bina sayılır
function findBuildings(W) {
    const L = [], boxes = W.camBoxes || [];
    for (const b of boxes) {
        const w = b.x1 - b.x0, d = b.z1 - b.z0; if (b.y !== 0 || b.h < 4.4 || w < 4 || d < 3.5 || b.x0 * b.x1 <= 0 || Math.max(w, d) > 24) continue;
        const s = b.x0 > 0 ? 1 : -1; L.push({ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, h: b.h, s, front: s > 0 ? b.x0 : b.x1, boxes: [b], slots: [], down: false });
    }
    for (const b of boxes) for (const q of L) { const cz = (b.z0 + b.z1) / 2; if (b !== q.boxes[0] && cz > q.z0 && cz < q.z1 && b.x1 > q.x0 - 1.8 && b.x0 < q.x1 + 1.8 && b.z1 - b.z0 < q.z1 - q.z0 + 2) { q.boxes.push(b); break; } }
    for (const q of L) { q.boxes.forEach(b => b.slots && q.slots.push(...b.slots)); q.edge = q.boxes.reduce((m, b) => Math.min(m, Math.abs(q.s > 0 ? b.x0 : b.x1)), Math.abs(q.front)); }
    return L;
}
// Çöküş: binanın üçgenleri bulunur, köşeler aşağı yığılır (alttan başlayarak); toz bulutu, moloz, sarsıntı
const DUR = 2.7;
function collapse(b, pos) {
    if (b.down) return; b.down = true; b.boxes.forEach(q => { q.down = true; });
    const s = b.s, X0 = s > 0 ? b.edge - 1.75 : b.x0 - 0.3, X1 = s > 0 ? b.x1 + 0.3 : -b.edge + 1.75, H = b.h + 3.5, parts = [], inst = [];
    const fx = b.front, inside = (x, y, z, dy) => {
        if (x < X0 || x > X1 || y < 0.05 || y > H + 3) return false;
        if (s > 0 ? x < fx - 0.4 : x > fx + 0.4) if (y < 2.3) return false;   // öndeki kaldırım eşyası (lamba direği, ağaç) kalır
        if (z >= b.z0 - 0.008 && z <= b.z1 + 0.008) return true;
        return y > b.h - 0.6 && dy < 1.6 && z > b.z0 - 0.85 && z < b.z1 + 0.85;   // saçak ve silmelerin taşan uçları
    };
    const box = new THREE.Box3(new THREE.Vector3(X0, 0, b.z0 - 1), new THREE.Vector3(X1, H + 3, b.z1 + 1)), bb = new THREE.Box3(), done = new Set();
    for (const root of S.roots) root.traverse(m => {
        if (!m.geometry || !m.geometry.attributes.position || m.userData.halk) return; m.updateWorldMatrix(true, false);
        if (m.matrixWorld.elements[5] < 0) return;   // sudaki yansıma kopyaları aynı geometriyi kullanır
        if (m.isInstancedMesh) {
            const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere.radius > 1e4) return;
            for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, _m); _v.setFromMatrixPosition(_m).applyMatrix4(m.matrixWorld); if (inside(_v.x, _v.y, _v.z, 0) && (s > 0 ? _v.x > fx - 0.2 : _v.x < fx + 0.2)) inst.push({ m, i, a: _m.clone() }); }
            return;
        }
        const P = m.geometry.attributes.position, ix = m.geometry.index; if (!m.isMesh || !P.array || done.has(P)) return;
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); bb.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld); if (!bb.intersectsBox(box)) return; done.add(P);
        const e = m.matrixWorld.elements, id = Math.abs(e[0] - 1) + Math.abs(e[5] - 1) + Math.abs(e[10] - 1) + Math.abs(e[12]) + Math.abs(e[13]) + Math.abs(e[14]) < 1e-5; if (!id) return;
        const A = P.array, set = new Set(), n = ix ? ix.count : P.count, I = ix && ix.array;
        for (let i = 0; i < n; i += 3) {
            const a = I ? I[i] : i, c = I ? I[i + 1] : i + 1, d = I ? I[i + 2] : i + 2, x = (A[a * 3] + A[c * 3] + A[d * 3]) / 3; if (x < X0 || x > X1) continue;
            const z = (A[a * 3 + 2] + A[c * 3 + 2] + A[d * 3 + 2]) / 3; if (z < b.z0 - 0.9 || z > b.z1 + 0.9) continue;
            const y0 = A[a * 3 + 1], y1 = A[c * 3 + 1], y2 = A[d * 3 + 1]; if (inside(x, (y0 + y1 + y2) / 3, z, Math.max(y0, y1, y2) - Math.min(y0, y1, y2))) { set.add(a); set.add(c); set.add(d); }
        }
        if (!set.size) return;
        const ids = Int32Array.from(set).sort(), from = new Float32Array(ids.length * 3); ids.forEach((v, k) => { from[k * 3] = A[v * 3]; from[k * 3 + 1] = A[v * 3 + 1]; from[k * 3 + 2] = A[v * 3 + 2]; });
        parts.push({ P, ids, from, lo: ids[0], hi: ids[ids.length - 1] });
    });
    b.parts = parts; b.inst = inst; b.t = 0; S.falling.push(b); if (b.frames) b.frames.hidden = true;
    S.people.forEach(p => { if (p.b === b && !p.dead) killPerson(p, pos, 3); });
    playSfx('boom', { vol: 1, rate: 0.45 }); setTimeout(() => playSfx('boom', { vol: 0.8, rate: 0.35 }), 500); setTimeout(() => playSfx('boom', { vol: 0.6, rate: 0.55 }), 1200); hiss(3.4, 260, 0.4); addTrauma(0.9);
    toast('BİNA ÇÖKÜYOR!', 2200, '#fca5a5'); b.lean = rnd(-1, 1);
}
const hash = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
function stepCollapse(b, dt) {
    b.t += dt; const k = clamp(b.t / DUR, 0, 1), drop = (b.h + 3) * (k * k * (1.6 - 0.6 * k)), sh = k < 1 ? Math.sin(b.t * 47) * 0.09 : 0, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
    for (const p of b.parts) {
        const A = p.P.array;
        for (let i = 0; i < p.ids.length; i++) {
            const v = p.ids[i] * 3, x = p.from[i * 3], y = p.from[i * 3 + 1], z = p.from[i * 3 + 2], q = Math.round(x * 3) * 7 + Math.round(z * 3) * 13 + Math.round(y * 2) * 3, h = hash(q), cx2 = (x - cx) / (b.x1 - b.x0), cz2 = (z - cz) / (b.z1 - b.z0), heap = 0.25 + (1 - Math.min(1, 1.7 * Math.max(Math.abs(cx2), Math.abs(cz2)))) * 1.9 + h * 0.85;
            const fall = y - drop * (0.9 + h * 0.2), f = fall < heap ? clamp((heap - fall) / 2.5, 0, 1) : 0;   // yere varan parça yığına karışır, dışa savrulur
            A[v] = x + sh + (hash(q + 5) - 0.5) * 1.6 * f; A[v + 1] = Math.max(Math.min(y, heap), fall); A[v + 2] = z + sh * 0.7 + (b.lean * 0.05 * (y / b.h)) * k * 6 * (1 - f) + (hash(q + 9) - 0.5) * 0.7 * f;
        }
        const U = p.P; if (U.addUpdateRange) { U.clearUpdateRanges(); U.addUpdateRange(p.lo * 3, (p.hi - p.lo + 1) * 3); } U.needsUpdate = true;
    }
    for (const o of b.inst) { _m.copy(o.a); _m.elements[13] = Math.max(0.1, _m.elements[13] - drop); o.m.setMatrixAt(o.i, _m); o.m.instanceMatrix.needsUpdate = true; }
    // toz: ön yüz boyunca kabarır, sonra yola yayılır
    const sm = S.smoke, n = COARSE ? 2 : 4;
    if (b.t < DUR + 0.8) for (let i = 0; i < n; i++) {
        const z = rnd(b.z0, b.z1), top = Math.max(0.4, b.h - drop), front = b.s * (b.edge - rnd(0, 0.6));
        sm.emit(_v.set(Math.random() < 0.65 ? front : rnd(b.x0, b.x1), rnd(0.2, i % 2 ? top : 1.4), z), { x: -b.s * rnd(0.5, 5), y: rnd(0.4, 2.4), z: rnd(-1.6, 1.6) }, rnd(1.6, 2.6), rnd(5, 8.5), rnd(2, 3.8), i % 3 ? [0.30, 0.27, 0.23] : [0.20, 0.18, 0.16], 0.62, 0, 1.1);
    }
    if (Math.random() < dt * 20 && k < 1) burst(_v.set(b.s * b.edge, Math.max(0.5, b.h - drop), rnd(b.z0, b.z1)).clone(), { n: 5, color: ['#a8a29e', '#78716c', '#b45309'], speed: 5, up: 3, size: 0.28, life: 1.3, gravity: 18 });
    if (k < 1) addTrauma(dt * 0.8);
    if (b.t >= DUR + 0.8) { b.rubble = rubble(b); rebakeStatic(); return true; }
    return false;
}
// Moloz: beton parçaları, tuğlalar, bükülmüş demirler
function rubble(b) {
    const n = COARSE ? 46 : 90, m = new THREE.InstancedMesh(unitGeo(), new THREE.MeshLambertMaterial(), n), C = ['#a8a29e', '#8f8a84', '#c9bfae', '#9a5b3c', '#7c4a32', '#6b655e'];
    for (let i = 0; i < n; i++) {
        const u = rnd(-0.5, 0.5), v = rnd(-0.5, 0.5), r = Math.max(Math.abs(u), Math.abs(v)) * 2, bar = i % 11 === 0, big = i % 5 === 0;
        _p.set((b.x0 + b.x1) / 2 + u * (b.x1 - b.x0 + 1.4), (1 - r) * 2.1 + rnd(0, 0.35), (b.z0 + b.z1) / 2 + v * (b.z1 - b.z0)); if (b.s * _p.x < b.edge - 0.9) _p.x = b.s * (b.edge - 0.9);
        _q.setFromEuler(_e.set(rnd(-0.7, 0.7), rnd(0, 6), rnd(-0.7, 0.7))); bar ? _s.set(0.05, rnd(1.2, 2.6), 0.05) : big ? _s.set(rnd(1, 2.4), rnd(0.18, 0.4), rnd(0.8, 1.8)) : _s.set(rnd(0.2, 0.7), rnd(0.15, 0.45), rnd(0.2, 0.6));
        m.setMatrixAt(i, _m.compose(_p, _q, _s)); m.setColorAt(i, _c.set(bar ? '#4a3a32' : pick(C)));
    }
    m.castShadow = m.receiveShadow = true; m.userData.halk = true; S.scene.add(m); return m;
}
function restoreBuilding(b) {
    if (!b.down) return; b.down = false; b.boxes.forEach(q => { q.down = false; });
    (b.parts || []).forEach(p => { const A = p.P.array; p.ids.forEach((v, k) => { A[v * 3] = p.from[k * 3]; A[v * 3 + 1] = p.from[k * 3 + 1]; A[v * 3 + 2] = p.from[k * 3 + 2]; }); if (p.P.clearUpdateRanges) p.P.clearUpdateRanges(); p.P.needsUpdate = true; });
    (b.inst || []).forEach(o => { o.m.setMatrixAt(o.i, o.a); o.m.instanceMatrix.needsUpdate = true; });
    if (b.rubble) { S.scene.remove(b.rubble); b.rubble.dispose(); b.rubble = null; } if (b.frames) b.frames.hidden = false; b.parts = b.inst = null; S.dirty = true;
}

// ------------------------------------------------------------------ BALKON SAKİNİNİN MODELİ
// Yuvarlak hatlı insan: küre ve silindirlerden (kind 1, 2). Eklemler decor.js figure() ile aynıdır: aynı pozlar, aynı ölüm.
const JJ = (p, x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(1, 1, 1)).premultiply(p);
const _re = new THREE.Euler(0, 0, 0, 'YXZ');
function citizen(b, o) {
    const P = o.pose, k = o.s || 1, { skin, shirt, pants, lux: L } = o, mo = o.mouth || 0, B = (M, ...a) => b.ball(M, ...a);
    const root = new THREE.Matrix4().compose(_p.set(o.x, o.y || 0, o.z), _q.setFromEuler(_re.set(o.pitch || 0, o.yaw || 0, 0)), _s.set(k, k, k));
    const pel = JJ(root, 0, P.hip, 0), hip = JJ(pel, 0, 0, 0, P.tilt);
    if (!o.half) {
        [-1, 1].forEach(s => { const th = JJ(pel, s * 0.095, 0, 0, (s < 0 ? P.thL : P.thR) ?? P.thigh), kn = JJ(th, 0, -0.42, 0, (s < 0 ? P.knL : P.knR) ?? P.knee); B(th, 0.19, 0.56, 0.21, pants, 0, -0.18, 0); B(kn, 0.145, 0.52, 0.16, o.skirt ? '#3b332f' : pants, 0, -0.17, 0); B(kn, 0.125, 0.1, 0.27, '#2a211d', 0, -0.41, 0.05); });
        if (o.skirt && !P.thL && !P.thR) { b.cyl(pel, 0.4, 0.62, 0.32, o.skirt, 0, -0.33, 0); B(pel, 0.42, 0.3, 0.33, o.skirt, 0, -0.02, 0); }
    }
    // gövde: bel, göğüs, omuzlar, boyun
    b.cyl(hip, 0.32, 0.3, 0.2, L.top || shirt, 0, 0.14, 0); B(hip, 0.36, 0.2, 0.235, L.top || shirt, 0, 0.0, 0); B(hip, 0.41, 0.52, 0.25, L.top || shirt, 0, 0.36, 0); B(hip, 0.47, 0.17, 0.2, L.top || shirt, 0, 0.52, -0.005); b.cyl(hip, 0.1, 0.16, 0.1, skin, 0, 0.65, 0);
    if (L.top) { B(hip, 0.15, 0.62, 0.05, shirt, 0, 0.3, 0.12); [0.16, 0.28, 0.4].forEach(y => B(hip, 0.022, 0.022, 0.014, L.trim, 0.095, y, 0.135)); }   // önü açık hırka / yelek, düğmeler
    if (L.apron) { B(hip, 0.31, 0.44, 0.06, L.apron, 0, 0.17, 0.115); B(hip, 0.2, 0.2, 0.05, L.apron, 0, 0.42, 0.12); [-0.06, 0.07].forEach((x, i) => B(hip, 0.045, 0.045, 0.015, L.trim, x, 0.14 + i * 0.12, 0.146)); }
    if (!o.scarf) [-1, 1].forEach(s => B(hip, 0.12, 0.045, 0.06, shirt === L.top ? '#f1ece2' : shirt, s * 0.05, 0.6, 0.075, 0.5, 0, s * 0.5));   // yaka
    // kollar
    [[-1, P.armL, P.elL, o.holdL], [1, P.armR, P.elR, o.hold]].forEach(([s, [ax, az], e, hold]) => {
        const sh = JJ(hip, s * 0.245, 0.53, 0, ax, 0, az), el = JJ(sh, 0, -0.27, 0, e || 0), c = L.vest ? shirt : L.top || shirt;
        B(sh, 0.135, 0.38, 0.14, c, 0, -0.13, 0); B(el, 0.1, 0.32, 0.105, L.bare ? skin : c, 0, -0.12, 0); if (L.bare) b.cyl(sh, 0.118, 0.07, 0.122, c, 0, -0.2, 0);
        B(el, 0.08, 0.12, 0.055, skin, 0, -0.29, 0.005); B(el, 0.07, 0.085, 0.05, skin, 0, -0.345, 0.025); B(el, 0.03, 0.075, 0.032, skin, -s * 0.045, -0.3, 0.03);
        if (hold) hold(b, JJ(el, 0, 0.27, 0));
    });
    // kafa: yüz ovali, çene, kulak, burun, gözler (kapaklı), kaş, dudak, yanak
    const h = JJ(hip, 0, 0.67, 0, P.nod || 0, 0, P.roll || 0), br = o.hair || '#2b211c', fem = L.fem, by = 0.262 + mo * 0.008;
    B(h, 0.255, 0.31, 0.27, skin, 0, 0.215, 0); B(h, 0.185, 0.2, 0.2, skin, 0, 0.115 - mo * 0.02, 0.028); B(h, 0.036, 0.075, 0.04, skin, 0, 0.192, 0.133); B(h, 0.05, 0.034, 0.045, skin, 0, 0.163, 0.138);
    [-1, 1].forEach(s => {
        B(h, 0.05, 0.032, 0.026, '#fbfaf6', s * 0.055, 0.219, 0.119); B(h, 0.025, 0.027, 0.014, L.eye, s * 0.054, 0.218, 0.13); B(h, 0.011, 0.012, 0.008, '#0c0a09', s * 0.054, 0.218, 0.1365);
        B(h, 0.056, 0.014, 0.028, fem ? '#2a1a18' : skin, s * 0.055, 0.236, 0.119); B(h, 0.066, 0.013 + (fem ? 0 : 0.005), 0.02, br, s * 0.057, by, 0.118, 0, 0, s * (mo * 0.3 - 0.08));
        B(h, 0.05, 0.036, 0.014, L.blush, s * 0.07, 0.165, 0.1055); if (!o.scarf && !L.long) B(h, 0.03, 0.068, 0.045, skin, s * 0.128, 0.2, 0);
    });
    if (mo > 0.12) { B(h, 0.07, 0.03 + mo * 0.055, 0.03, '#4a1613', 0, 0.112 - mo * 0.012, 0.118); B(h, 0.05, 0.012, 0.03, '#fbfaf6', 0, 0.126, 0.121); } else { B(h, 0.07, 0.014, 0.022, L.lip, 0, 0.118, 0.124); B(h, 0.055, 0.014, 0.022, L.lip, 0, 0.109, 0.123); }
    if (o.scarf) {   // başörtüsü: yüzü çevreler, omza dökülür, önde düğüm
        B(h, 0.315, 0.37, 0.31, o.scarf, 0, 0.225, -0.045); B(hip, 0.43, 0.22, 0.32, o.scarf, 0, 0.6, -0.01); B(h, 0.2, 0.13, 0.17, o.scarf, 0, 0.0, 0.05); B(hip, 0.09, 0.17, 0.05, o.scarf, 0.03, 0.5, 0.14, 0, 0, 0.25);
    } else if (L.long) {   // uzun saç / topuz
        B(h, 0.29, 0.24, 0.29, br, 0, 0.292, -0.028); B(h, 0.28, 0.4, 0.16, br, 0, 0.17, -0.09); [-1, 1].forEach(s => B(h, 0.07, 0.3, 0.15, br, s * 0.122, 0.17, -0.02)); B(h, 0.22, 0.06, 0.09, br, -0.03, 0.335, 0.09, 0.5, 0, 0.2); if (L.bun) B(h, 0.14, 0.13, 0.14, br, 0, 0.42, -0.1);
    } else if (L.bald) { [-1, 1].forEach(s => B(h, 0.05, 0.13, 0.16, br, s * 0.112, 0.225, -0.03)); B(h, 0.24, 0.14, 0.1, br, 0, 0.21, -0.1); }
    else { B(h, 0.272, 0.19, 0.285, br, 0, 0.312, -0.018); B(h, 0.255, 0.25, 0.14, br, 0, 0.235, -0.085); B(h, 0.2, 0.06, 0.09, br, 0.03, 0.345, 0.085, 0.4, 0, -0.15); [-1, 1].forEach(s => B(h, 0.03, 0.1, 0.08, br, s * 0.122, 0.245, 0.005)); }
    if (L.kasket) { B(h, 0.31, 0.12, 0.33, L.kasket, 0, 0.35, -0.01); B(h, 0.21, 0.026, 0.15, L.kasket, 0, 0.325, 0.145, 0.22); }
    if (o.mustache) { [-1, 1].forEach(s => B(h, 0.065, 0.028, 0.032, o.mustache, s * 0.026, 0.139, 0.13, 0, 0, -s * 0.22)); }
    if (o.beard) { B(h, 0.17, 0.11, 0.13, o.beard, 0, 0.068 - mo * 0.02, 0.055); [-1, 1].forEach(s => B(h, 0.05, 0.14, 0.09, o.beard, s * 0.1, 0.125, 0.03)); }
    if (L.glasses) { [-1, 1].forEach(s => { b.cyl(h, 0.068, 0.006, 0.06, '#1f2937', s * 0.055, 0.217, 0.139, Math.PI / 2); b.cyl(h, 0.055, 0.008, 0.048, '#dbe7ee', s * 0.055, 0.217, 0.139, Math.PI / 2); B(h, 0.022, 0.024, 0.006, L.eye, s * 0.054, 0.217, 0.145); }); B(h, 0.05, 0.008, 0.008, '#1f2937', 0, 0.222, 0.143); }
}
// Mahalleli: teyze, genç kadın, amca, genç adam (R: bölüme bağlı rastgele; her açılışta aynı insanlar)
function resLook(R) {
    const p = a => a[Math.floor(R() * a.length)], fem = R() < 0.5, old = R() < 0.5, skin = p(['#f0c8a0', '#e6b98f', '#d9a57c', '#c98f66']);
    const L = { fem, eye: p(['#4a2f1d', '#5b3a1e', '#3f5a3a', '#46627a']), blush: { '#f0c8a0': '#efb898', '#e6b98f': '#e4a988', '#d9a57c': '#d59775' }[skin] || '#c4845f', lip: fem ? p(['#b8434a', '#c25a5a']) : '#a8644f', trim: p(['#f3e3c3', '#d9b25f', '#e9e4da']), bare: !old && R() < 0.6, glasses: old && R() < 0.5 };
    const o = { lux: L, skin, shirt: p(['#5b7f95', '#b5534a', '#6f8f5e', '#e4dccb', '#c98d3f', '#7d6796', '#3f7f7a', '#c77f86']), pants: p(['#2f3a4a', '#4a4038', '#3b4a3f', '#57504a']) };
    if (fem) { o.skirt = p(['#3c4658', '#6a4a4a', '#4f5a45', '#5a4c66']); if (old) { o.scarf = p(['#a85d6d', '#5f7fa0', '#7b8f5c', '#d8c9a8', '#8a6a9a']); if (R() < 0.6) L.apron = p(['#efe6d6', '#d9c7a0', '#c9d6d8']); else L.top = p(['#6b5a72', '#7a4f45', '#4f6472']); } else { L.long = true; L.bun = R() < 0.4; o.hair = p(['#3a261b', '#5a3a22', '#1f1a18', '#7a4a28']); if (R() < 0.4) { L.top = p(['#d8c3a0', '#7f9aa6', '#a86f6f']); L.bare = false; } } }
    else { o.hair = old ? p(['#8d8a86', '#b9b5ae', '#5d5751']) : p(['#2b211c', '#3a2a1e', '#1a1614']); o.mustache = old || R() < 0.3 ? o.hair : null; o.beard = !old && R() < 0.4 ? o.hair : null; if (old) { if (R() < 0.5) L.kasket = p(['#5a5148', '#46505a']); else L.bald = R() < 0.6; L.top = p(['#5a4a3c', '#46536a', '#5f6b52']); L.vest = true; } }
    return o;
}

// ------------------------------------------------------------------ BALKON SAKİNLERİ
// Yeni söz eklenirse tools/halk_sesleri.py ile seslendirilir (yoksa yalnız balonu çıkar)
const LINES = ['Senin doğduğun güne lanet olsun!', 'Yuh sana, yuh!', 'Hırsız var!', 'Defol git mahallemizden!', 'Allah seni bildiği gibi yapsın!', 'Utan, utan!'];
const STREET = ['Geçinemiyoruz be!', 'Bu faturayı sen öde!', 'Yeter artık, yeter!', 'Hakkımızı helal etmiyoruz!', 'Hırsız var!'], STREET_LEVELS = [1, 2, 3, 4, 5, 10, 11];
// 11. bölüm (elektrik kesintisi): balkondan bağırılanlar (hazır kayıt) ve yoldaki kuyruğun balonları
const LINES11 = ['Trafoya kedi girmiş!', 'Mumları yakın, sayım sürüyor!'], STREET11 = ['Yine mi kesildi?', 'Buzluktaki köfteler eriyecek!', 'Şarjım yüzde bir!', 'Komşu, mumun var mı?', 'Bu faturayı sen öde!'];   // yoldaki kalabalığın sessiz balonları
const POT = (b, sh) => { b.cyl(sh, 0.27, 0.17, 0.27, '#b4bec8', 0, -0.72, 0.04); b.cyl(sh, 0.29, 0.02, 0.29, '#dfe5ea', 0, -0.64, 0.04); b.cyl(sh, 0.235, 0.012, 0.235, '#8b949d', 0, -0.808, 0.04); [-1, 1].forEach(s => b.ball(sh, 0.07, 0.035, 0.09, '#2a2f35', s * 0.155, -0.69, 0.04)); };
const SPOON = (b, sh) => { b.cyl(sh, 0.022, 0.34, 0.022, '#a9743f', 0, -0.66, 0.1, 1.35); b.ball(sh, 0.075, 0.035, 0.1, '#b9834b', 0, -0.62, 0.29, 0.1); };
const TEA = (b, sh) => { b.cyl(sh, 0.05, 0.085, 0.05, '#b5401c', 0, -0.63, 0.075, 1.2); b.cyl(sh, 0.11, 0.012, 0.11, '#f5f1e8', 0, -0.645, 0.03, 1.2); };
const EGG = (b, sh) => b.ball(sh, 0.085, 0.115, 0.085, '#fbf3e4', 0, -0.65, 0.05), TOM = (b, sh) => { b.ball(sh, 0.13, 0.115, 0.13, '#d3281a', 0, -0.65, 0.05); b.ball(sh, 0.05, 0.02, 0.05, '#3f7a2c', 0, -0.705, 0.05); };
const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// pencere / balkon parçaları da aynı ağda: hareketsiz bir "kişi" gibi saklanır
function addFrames(b, draw) { const r = new Rec(); draw(r); const p = { x: b.front, y: b.h / 2, z: (b.z0 + b.z1) / 2, dead: true, prop: true, k: r.done() }; if (p.k[0].n) { S.people.push(p); b.frames = p; } }
const _I = new THREE.Matrix4();
function windowFrame(r, w, y) {   // açık pencere: koyu iç, beyaz pervaz, iki yana açık kanat, çiçekli denizlik
    const o = w.out, x = w.x, z = w.z, B = (dx, yy, dz, a, h, c, col) => r.box(_I, a, h, c, col, x + o * dx, yy, z + dz), lit = Math.random() < 0.6;
    B(0.03, y + 1.5, 0, 0.05, 1.34, 1.16, S.night ? (lit ? '#ffcf7a' : '#3a2f28') : '#20262c'); B(0.07, y + 2.2, 0, 0.1, 0.09, 1.36, '#f3efe6'); [-0.63, 0.63].forEach(d => { B(0.07, y + 1.5, d, 0.1, 1.42, 0.09, '#f3efe6'); B(0.32, y + 1.5, d * 1.06, 0.5, 1.3, 0.05, '#e8e2d4'); B(0.32, y + 1.5, d * 1.06, 0.34, 1.0, 0.06, '#8fb3c4'); });
    B(0.2, y + 0.8, 0, 0.42, 0.09, 1.42, '#ded6c6'); B(0.34, y + 0.93, 0, 0.2, 0.2, 1.1, '#a5532f'); for (let i = 0; i < 6; i++) B(0.34, y + 1.08, -0.45 + i * 0.18, 0.17, 0.16, 0.17, i % 2 ? '#4f7a34' : pick(['#d8364f', '#f0a53a', '#e06aa0']));
}
function balcony(r, w) {   // döşeme, demir korkuluk, ahşap küpeşte, arkada balkon kapısı
    const o = w.out, W2 = w.w, D = w.d, B = (dx, yy, dz, a, h, c, col) => r.box(_I, a, h, c, col, w.x + o * dx, w.y + yy, w.z + dz);
    B(D / 2, -0.08, 0, D, 0.16, W2 * 2, '#d9d1c2'); B(D - 0.04, 0.97, 0, 0.09, 0.07, W2 * 2, '#7b5535'); [-1, 1].forEach(s => B(D / 2, 0.97, s * (W2 - 0.04), D, 0.07, 0.07, '#7b5535'));
    const n = Math.round(W2 * 2 / 0.22); for (let i = 0; i <= n; i++) B(D - 0.04, 0.47, -W2 + 0.03 + i * (W2 * 2 - 0.06) / n, 0.035, 0.94, 0.035, '#2b3035'); [-1, 1].forEach(s => [0.3, 0.65].forEach(k => B(D * k, 0.47, s * (W2 - 0.04), 0.035, 0.94, 0.035, '#2b3035')));
    B(0.03, 1.12, 0, 0.05, 2.2, 1.2, S.night ? '#ffc56a' : '#2a323a'); [-0.62, 0, 0.62].forEach(d => B(0.07, 1.12, d, 0.08, 2.24, 0.07, '#f3efe6')); B(0.07, 2.26, 0, 0.09, 0.09, 1.34, '#f3efe6');
}
function populate(W) {
    const R = rng(1453 + W.L.id * 77), P = [];
    for (const b of S.buildings) {
        if (Math.abs(b.front) > 21 || b.z0 > 128) continue;
        const L = b.z1 - b.z0, X = b.s * b.edge, out = -b.s, slots = b.slots.filter(q => Math.abs(q.z - b.z0) > 0.5 && Math.abs(b.z1 - q.z) > 0.5);
        if (!slots.length) {   // bina kendi pencere yerini bildirmediyse: en üst iki kata balkon ve pencere ekle
            const n = Math.max(1, Math.floor(L / 3.4)); for (const y of [b.h - 3.35, b.h - 6.6]) { if (y < 2.6) continue; for (let i = 0; i < n; i++) slots.push({ x: b.front, y, z: b.z0 + (i + 0.5) * L / n, out, w: 1.2, d: 1.15, add: (i + Math.round(y)) % 2 === 0, win: (i + Math.round(y)) % 2 !== 0 }); }
        }
        slots.forEach(q => P.push([b, q, R()]));
    }
    // yolun başından sonuna eşit dağıt; aynı binada en çok 2 kişi, 16 m'de bir kişi, 5 m'den alçak katlar önce
    P.sort((p, q) => p[2] + (p[1].y > 9 ? 0.5 : 0) + (p[1].y > 14 ? 2 : 0) + (p[1].win ? 0.12 : 0) - (q[2] + (q[1].y > 9 ? 0.5 : 0) + (q[1].y > 14 ? 2 : 0) + (q[1].win ? 0.12 : 0)));
    const per = new Map(), chosen = [], zone = new Map();
    for (const e of P) { const c = per.get(e[0]) || 0, k = Math.floor(e[1].z / 16) + ':' + e[0].s, z = zone.get(k) || 0; if (c >= 2 || z >= 1 || chosen.length >= RESIDENTS) continue; per.set(e[0], c + 1); zone.set(k, z + 1); chosen.push(e); }
    const roles = ['tomato', 'watch', 'shout', 'egg', 'watch', 'pot', 'watch', 'tomato', 'watch', 'shout', 'egg', 'watch', 'watch'], byB = new Map();
    chosen.forEach(([b, q], i) => {
        const role = roles[i % roles.length], o = { ...resLook(R), x: q.x + q.out * (q.win ? 0.2 : (q.d || 0.8) * 0.55), y: q.y + (q.win ? 0.02 : 0), z: q.z + (q.win ? 0 : (R() - 0.5) * Math.max(0, (q.w || 0.8) - 0.6)), yaw: q.out * Math.PI / 2, half: !!q.win, pose: livePose(), s: 0.95 + R() * 0.12 };
        if (role === 'pot') { o.hold = SPOON; o.holdL = POT; } else if (role === 'watch') o.hold = i % 2 ? TEA : null; else if (role !== 'shout') o.hold = role === 'egg' ? EGG : TOM;
        addPerson(o, resident, { role, b, out: q.out, cd: rnd(1, 5), st: 0 });
        if (q.win || q.add) { if (!byB.has(b)) byB.set(b, []); byB.get(b).push(q); }
    });
    byB.forEach((l, b) => addFrames(b, r => l.forEach(q => q.win ? windowFrame(r, q, q.y) : balcony(r, q))));
}
function say(p, text, sec = 2.6) {
    if (p.bub) { S.scene.remove(p.bub); disposeSprite(p.bub); }
    p.bub = textSprite(text, { size: 42, height: 0.42, color: '#111827', bg: 'rgba(255,251,235,0.97)' }); p.bub.position.set(p.x + (p.out || 0) * 0.5, p.y + 2.45, p.z); p.bubT = sec; S.scene.add(p.bub);
}
function resident(p, dt, t) {
    const pl = G.player, o = p.o, P = o.pose, dx = pl.pos.x - p.x, dz = pl.pos.z - p.z, d = Math.hypot(dx, dz), near = d < 34 && G.state === 'play', q = t * 1 + p.ph;
    const want = near ? clamp(Math.atan2(dx, dz) - p.out * Math.PI / 2 > Math.PI ? 0 : wrap(Math.atan2(dx, dz) - p.out * Math.PI / 2), -1.1, 1.1) : Math.sin(q * 0.4) * 0.3; p.look = (p.look || 0) + (want - (p.look || 0)) * Math.min(1, dt * 5); o.yaw = p.out * Math.PI / 2 + p.look;
    P.tilt = 0.1 + Math.sin(q * 1.3) * 0.04; o.mouth = p.bub ? 0.5 + 0.5 * Math.sin(t * 17) : 0;
    p.cd -= dt;
    if (p.scare > 0) { p.scare -= dt; P.armL = [-2.7 + Math.sin(t * 15) * 0.3, 0.4]; P.armR = [-2.7 - Math.sin(t * 15) * 0.3, -0.4]; P.elL = P.elR = -0.4; o.mouth = 1; return; }
    if (p.role === 'pot') {   // sol elinde tencere, sağ elinde kaşık: iki saniye vurur, sonra uzun süre durur
        if (near && t - S.potT > 26) { S.potT = t; p.bang = 2; }
        const on = p.bang > 0, k = on ? Math.abs(Math.sin(q * 9)) : 0.55 + Math.sin(q) * 0.1, hit = Math.floor(q * 9 / Math.PI); if (on) p.bang -= dt;
        P.armL = [-0.75, 0.42]; P.elL = -0.95; P.armR = [-0.8 - k * 0.35, -0.38]; P.elR = -0.75 - k * 0.45;
        if (on && hit !== p.hit) { p.hit = hit; if (d < 22) clang(0.14 * (1 - d / 24), p.ph); }
    } else if (p.role === 'watch') {   // korkuluğa dayanır, seyreder; çayından yudumlar ya da başını sallar
        P.tilt = 0.16 + Math.sin(q * 0.8) * 0.03; P.armL = [-0.85, 0.12]; P.elL = -0.55; const sip = o.hold ? clamp(Math.sin(q * 0.55) * 4 - 2.6, 0, 1) : 0; P.armR = [-0.8 - sip * 0.35, -0.1 - sip * 0.12]; P.elR = -0.6 - sip * 1.35; P.nod = sip * -0.12 + Math.sin(q * 0.7) * 0.05; P.roll = o.hold ? 0 : Math.sin(q * 1.6) * 0.09;
    } else if (p.role === 'shout' || !near) { const w = Math.sin(q * 6) * 0.35; P.armR = [-2.5 + w, -0.15]; P.elR = -0.5 + w * 0.6; P.armL = [-0.9, 0.05]; P.elL = -0.5; }
    else {   // yumurta / domates: gerilir, fırlatır
        P.armL = [-0.95, 0.1]; P.elL = -0.4;
        if (p.st > 0) { p.st -= dt; const k = 1 - p.st / 0.42; P.armR = [k < 0.75 ? -1.0 - k * 2.6 : -2.9 + (k - 0.75) * 8, -0.2]; P.elR = k < 0.75 ? -1.1 : -0.2; P.tilt = k < 0.75 ? -0.12 : 0.3; if (k > 0.8 && !p.shot) { p.shot = true; lob(p); o.hold = null; } }
        else { P.armR = [-0.9 + Math.sin(q * 2) * 0.1, -0.1]; P.elR = -1.1; if (p.cd < 1.2 && !o.hold) o.hold = p.role === 'egg' ? EGG : TOM; if (p.cd <= 0 && d < 27 && d > 3 && t - S.lobT > 0.45 && !(G.calm > 0)) { S.lobT = t; p.st = 0.42; p.shot = false; p.cd = rnd(3, 6.5); } }
    }
}
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const EG = new THREE.SphereGeometry(0.075, 10, 8), TG = new THREE.SphereGeometry(0.095, 10, 8);
function lob(p) {
    const pl = G.player, egg = p.role === 'egg', m = new THREE.Mesh(egg ? EG : TG, egg ? S.eggM : S.tomM); if (egg) m.scale.y = 1.3; m.castShadow = true;
    const f = p.o.yaw, x = p.x + Math.sin(f) * 0.45, y = p.y + 1.85, z = p.z + Math.cos(f) * 0.45, tx = pl.pos.x + pl.vel.x * 0.55 + rnd(-1.3, 1.3), tz = pl.pos.z + pl.vel.z * 0.55 + rnd(-1.3, 1.3), ty = pl.pos.y + 0.9, d = Math.hypot(tx - x, tz - z), T = 0.55 + d / 17, g = 15;
    m.position.set(x, y, z); S.scene.add(m); S.shots.push({ m, egg, v: new THREE.Vector3((tx - x) / T, (ty - y) / T + 0.5 * g * T, (tz - z) / T), g, t: 0 });
}
function updateShots(dt) {
    for (let i = S.shots.length - 1; i >= 0; i--) {
        const s = S.shots[i], p = s.m.position, pl = G.player; s.t += dt; s.v.y -= s.g * dt; p.addScaledVector(s.v, dt); s.m.rotation.x += dt * 11; s.m.rotation.z += dt * 7;
        let end = s.t > 5 || p.y < -8, at = null;
        if (!end && !pl.dead && Math.abs(p.x - pl.pos.x) < 0.5 && Math.abs(p.z - pl.pos.z) < 0.5 && p.y > pl.pos.y && p.y < pl.pos.y + 1.95) {   // isabet: can götürmez, biraz yavaşlatır, ayağının dibine akar
            end = true; if (shieldBlocks(p, s.v)) blockFx(p.clone()); else { pl.slow = Math.max(pl.slow, 0.7); floatText(s.egg ? 'YUMURTA!' : 'DOMATES!', pl.pos.clone().setY(pl.pos.y + 2.4), s.egg ? '#fde68a' : '#f87171', 0.42, 0.9); }
            at = floorAt(p.x, p.z, pl.pos.y + 0.3);
        }
        if (!end) { const g = floorAt(p.x, p.z, p.y + 0.25); if (p.y <= g + 0.04) { end = true; at = g; } }
        if (!end) continue;
        S.scene.remove(s.m); S.shots.splice(i, 1);
        if (at !== null && at > -3) { putDecal(s.egg ? S.eggs : S.toms, p.x, at, p.z, rnd(0.34, 0.5), null, rnd(0, 6)); burst(new THREE.Vector3(p.x, Math.max(at + 0.1, Math.min(p.y, at + 1.6)), p.z), { n: 7, color: s.egg ? ['#fefce8', '#fbbf24', '#f5e6c8'] : ['#dc2626', '#ef4444', '#fca5a5'], speed: 2, up: 2.2, size: 0.08, life: 0.5 }); splatSound(clamp(1 - s.m.position.distanceTo(pl.pos) / 24, 0.1, 1)); }
    }
}

// ------------------------------------------------------------------ DIŞARIYA
export function initHalk(scene, W) {   // buildWorld başında
    CROWDS.length = 0;
    S = { scene, W, people: [], buildings: [], roots: [], crowds: [], rally: [], falling: [], pools: [], shots: [], lobT: 0, potT: -18, streetT: 5, sayT: 9, tick: 0, night: false };
    TALK.n = 0; S.mesh = [[unitGeo(), MAX_BOX], [BALL, MAX_BALL], [CYL, MAX_CYL]].map(([g, n]) => makePeopleMesh(g, n)); S.blood = decals(texBlood(), MAX_BLOOD, 1); S.eggs = decals(texEgg(), MAX_SPLAT, 2); S.toms = decals(texTom(), MAX_SPLAT, 2); scene.add(...S.mesh, S.blood, S.eggs, S.toms);
    S.eggM = new THREE.MeshLambertMaterial({ color: '#fdf6e8' }); S.tomM = new THREE.MeshLambertMaterial({ color: '#d3281a' });
    S.smoke = makeSmoke(scene, 0);
}
export function finishHalk(scene, W, hqRoots) {   // buildWorld sonunda: binalar, sakinler
    const c = new THREE.Color(W.L.sky[0]); S.night = c.r + c.g + c.b < 0.6; S.roots = hqRoots;
    S.buildings = findBuildings(W); S.crowds = CROWDS.splice(0); hqRoots.forEach(r => r.traverse(o => { if (o.userData.miting) S.rally.push(o); }));
    S.buildings.forEach(b => { b.down = false; b.boxes.forEach(q => { q.down = false; }); }); populate(W); S.base = S.people.map(p => ({ p, o: { ...p.o }, brain: p.brain, b: p.b }));
}
export function clearHalk() { if (!S) return; S.buildings.forEach(restoreBuilding); restoreCrowds(); S = null; }   // sahne değişmeden önce (dünya geometrisi önbellekte kalır)
function restoreCrowds() {
    for (const g of S.crowds) for (const q of g.people) if (q.dead) { q.dead = false; g.meshes.forEach((m, i) => { const P = m.geometry.attributes.position; P.array.set(q.save[i], q.r[i][0] * 3); P.needsUpdate = true; }); q.save = null; }
    for (const m of S.rally) if (m.userData.save) { const A = m.isPoints ? m.geometry.attributes.position : m.instanceMatrix; A.array.set(m.userData.save); A.needsUpdate = true; m.userData.save = null; }
}
export function resetHalk() {   // bölüm baştan: herkes yerinde, yollar temiz, binalar ayakta
    if (!S || !S.base) return; S.potT = -18; S.people.forEach(p => { if (p.bub) { S.scene.remove(p.bub); disposeSprite(p.bub); p.bub = null; } }); S.shots.forEach(s => S.scene.remove(s.m)); S.shots.length = 0;
    S.falling.length = 0; S.dirty = false; S.buildings.forEach(restoreBuilding); restoreCrowds(); if (S.dirty) rebakeStatic(); S.pools.length = 0; [S.blood, S.eggs, S.toms].forEach(m => { m.count = 0; m.userData.next = 0; });
    S.people = S.base.map(({ p, o, brain, b }) => { if (!p.prop) { p.o = { ...o, pose: o.pose && typeof o.pose === 'object' ? { ...livePose(), ...o.pose } : o.pose }; Object.assign(p, { x: o.x, y: o.y || 0, z: o.z, dead: false, fall: false, brain, b, t: 0, st: 0, cd: rnd(1, 5), scare: 0, hidden: false, bang: 0 }); bake(p); } else p.hidden = false; return p; });
    S.onReset && S.onReset.forEach(f => f());
}
export function onHalkReset(f) { if (S) (S.onReset = S.onReset || []).push(f); }
export function onHalkBlast(f) { if (S) (S.onBlast = S.onBlast || []).push(f); }
export const halkSmoke = () => S && S.smoke;
export function splash(x, y, z) { if (!S) return; for (let i = 0; i < 22; i++) { const a = i / 22 * 6.28, k = rnd(1, 4); S.smoke.emit(_v.set(x + Math.cos(a) * 0.4, y + 0.3, z + Math.sin(a) * 0.4), { x: Math.cos(a) * k, y: rnd(4, 13), z: Math.sin(a) * k }, 0.9, rnd(1.8, 3.4), rnd(0.9, 1.7), [0.55, 0.62, 0.7], 0.7, 0, 1.6); } hiss(0.9, 700, 0.12); }   // denize düşen

// Yoldaki kalabalıktan biri söylenir: yalnız balon, ses yok; aynı anda en çok TALK.max arka plan balonu
function streetTalk(dt) {
    const B = S.street; if (B && (B.t -= dt) <= 0) { S.scene.remove(B.s); disposeSprite(B.s); S.street = null; TALK.n--; }
    if (G.state !== 'play' || S.street || !STREET_LEVELS.includes(S.W.L.id) || (S.streetT -= dt) > 0) return;
    S.streetT = 2; if (TALK.n >= TALK.max) return;
    const c = G.player.pos, near = [];
    for (const g of S.crowds) { const m = g.meshes[0]; if (!m.parent) continue; for (const q of g.people) { if (q.dead || (q.o.s || 1) < 0.75) continue; const v = new THREE.Vector3(q.x, q.y, q.z).applyMatrix4(m.matrixWorld), d = Math.hypot(v.x - c.x, v.z - c.z); if (d > 4 && d < 20) near.push(v); } }
    if (!near.length) return;
    const v = pick(near), s = textSprite(pick(S.W.L.id === 11 ? STREET11 : STREET), { size: 38, height: 0.38, color: '#111827', bg: 'rgba(248,250,252,0.96)' }); s.position.set(v.x, v.y + 2.35, v.z); S.scene.add(s); S.street = { s, t: 2.6 }; TALK.n++; S.streetT = rnd(9, 15);
}
export function updateHalk(dt, time) {
    if (!S || !S.base) return; S.tick++;
    for (const p of S.people) {
        if (p.prop) continue; if (p.fall) { updateFall(p, dt); continue; }
        if (p.bub && (p.bubT -= dt) <= 0) { S.scene.remove(p.bub); disposeSprite(p.bub); p.bub = null; }
        if (!p.brain) continue; p.acc = (p.acc || 0) + dt;
        const f = p.far > DRAW ? 12 : p.far > 34 ? 5 : p.far > 18 || COARSE ? 2 : 1; if ((S.tick + (p.ph * 10 | 0)) % f) continue;
        p.brain(p, p.acc, time); p.acc = 0; if (p.dead) continue; p.x = p.o.x; p.y = p.o.y || 0; p.z = p.o.z; if (!(p.far > DRAW)) bake(p);
    }
    streetTalk(dt);
    if (S.want && (S.want.t -= dt) > 0) {   // istenen söz (halkCall): konuşan varsa susmasını bekler
        const w = S.want, len = shout(w.line, { woman: !!w.p.o.skirt, seed: w.p.ph });
        if (w.p.dead) S.want = null; else if (len >= 0) { say(w.p, w.line, Math.max(2.4, len + 0.8)); S.sayT = Math.max(S.sayT, 9); S.want = null; }
    } else S.want = null;
    // ara sıra balkondan biri bağırır: balon + ses
    if (G.state === 'play' && (S.sayT -= dt) <= 0) {
        S.sayT = 1.5; const c = G.player.pos, L = S.people.filter(p => p.role && p.role !== 'watch' && !p.dead && !p.bub && !(p.scare > 0) && Math.hypot(p.x - c.x, p.z - c.z) < 25);
        if (L.length) { const p = L.sort((a, b) => a.far - b.far)[Math.floor(Math.random() * Math.min(5, L.length))], line = p.role === 'egg' && Math.random() < 0.4 ? 'Al sana yumurta!' : p.role === 'tomato' && Math.random() < 0.4 ? 'Al sana domates!' : S.W.L.id === 11 && Math.random() < 0.6 ? pick(LINES11) : S.first ? pick(LINES) : LINES[0];
            const len = shout(line, { woman: !!p.o.skirt, seed: p.ph });
            if (len >= 0) { S.first = true; say(p, line, Math.max(2.6, len + 0.8)); S.sayT = rnd(24, 38); }   // -1: bir karakter konuşuyor, susunca bağırır
        }
    }
    updateShots(dt); updatePools(dt); for (let i = S.falling.length - 1; i >= 0; i--) if (stepCollapse(S.falling[i], dt)) S.falling.splice(i, 1);
    S.smoke.update(dt); drawPeople();
}
// Oyuncuya en yakın balkondaki bu sözü bağırsın (11. bölüm: elektrik gelince)
export function halkCall(line) {
    if (!S || !S.base) return; const c = G.player.pos, L = S.people.filter(p => p.role && !p.dead && !p.bub && Math.hypot(p.x - c.x, p.z - c.z) < 26).sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z));
    if (L.length) S.want = { p: L[Math.floor(Math.random() * Math.min(3, L.length))], line, t: 4 };
}
// Patlama: yakındaki herkes ölür; build: en yakın bina (1.6 m) çöker
export function halkBlast(pos, R, build = true) {
    if (!S || !S.base) return 0; let n = blastCrowds(pos, R); S.onBlast && S.onBlast.forEach(f => f(pos, R));
    for (const p of S.people) { if (p.dead || p.safe) continue; const d = Math.hypot(p.x - pos.x, p.y + 0.9 - pos.y, p.z - pos.z); if (d < R) { killPerson(p, pos); n++; } else if (d < R * 3.2 && p.brain) p.scare = rnd(2, 4); }
    if (build) { let best = null, bd = 1.7; for (const b of S.buildings) { if (b.down) continue; const dx = Math.max(b.x0 - pos.x, 0, pos.x - b.x1), dx2 = Math.max(0, b.edge - 0.1 - Math.abs(pos.x)), dz = Math.max(b.z0 - pos.z, 0, pos.z - b.z1), dy = Math.max(0, pos.y - b.h - 1), d = Math.hypot(Math.min(dx, b.s * pos.x > 0 ? dx2 : dx), dz, dy); if (d < bd) { bd = d; best = b; } } if (best) collapse(best, pos); }
    return n;
}
// Uçan bomba bir binaya ya da insana değdi mi
export function halkHit(p) {
    if (!S || !S.base) return false;
    for (const b of S.buildings) if (!b.down && p.z > b.z0 && p.z < b.z1 && p.y < b.h && p.y > 0 && (b.s > 0 ? p.x > b.edge - 0.1 && p.x < b.x1 : p.x < -b.edge + 0.1 && p.x > b.x0) && (p.y > 2.6 || (b.s > 0 ? p.x > b.front : p.x < b.front))) return true;
    for (const q of S.people) if (!q.dead && !q.prop && Math.hypot(q.x - p.x, q.z - p.z) < 0.5 && p.y > q.y && p.y < q.y + 1.9) return true;
    return false;
}
// Bomba nişanı: hedef olabilecek yaşayan insanlar ve bina kutuları (main.js aimTarget)
export function halkTargets(fn) {
    if (!S || !S.base) return; for (const p of S.people) if (!p.dead && !p.prop) fn(_v.set(p.x, p.y + 1, p.z).clone());
    for (const g of S.crowds) { const m = g.meshes[0]; for (const q of g.people) if (!q.dead && (q.o.s || 1) >= 0.75) fn(new THREE.Vector3(q.x, q.y + 1, q.z).applyMatrix4(m.matrixWorld)); }
}
export function halkBoxes(fn) { if (S) for (const b of S.buildings) if (!b.down) fn(b.s > 0 ? b.edge : b.x0, b.s > 0 ? b.x1 : -b.edge, b.h, b.z0, b.z1); }
export const halkDebug = () => S;
