// HIRHIZ 3D — 5. bölümün hareketli parçaları: ATEŞ EDEN TANKLAR, hareketli platformlar, engebeler, yaya yolundaki iki kalabalık sahnesi.
// Tank: kulesi oyuncuya döner, düşeceği yerde kırmızı halka yanar, namlu patlar (alev, duman, geri tepme), mermi kavisle gelip patlar.
// El bombası isabet eden tank yanan enkaza döner, bir daha ateş etmez.
import * as THREE from '../vendor/three.module.min.js';
import { G, diff, toast } from './state.js?v=1.45';
import { tankParts, tankMeshes } from './kopru.js?v=1.45';
import { addPerson, livePose, layBlood, halkSmoke, onHalkReset, onHalkBlast, floorAt, splash } from './halk.js?v=1.45';
import { looks, bubbleTalk, Batch } from './decor.js?v=1.45';
import { blast } from './hazards.js?v=1.45';
import { burst, addTrauma, spawnFx } from './fx.js?v=1.45';
import { playSfx, beep, shout } from './audio.js?v=1.45';
import { AABB, canvasTex, clamp, angDiff, rand } from './util.js?v=1.45';
import { HW } from './world.js?v=1.45';

// ------------------------------------------------------------------ TANKLAR
const FLAME = [3, 0.95, 0.18], CORE = [3, 2.1, 0.8], DARK = [0.055, 0.05, 0.05], GREY = [0.22, 0.21, 0.2];
const PIVOT = -0.4, MUZZLE = 4.6;
let burntM = null, ringG = null, shellG = null;
export function fireTank(parent, x, z, ry = 0) {   // kulesi dönen, namlusu geri tepen tank
    const g = new THREE.Group(), p = tankParts(), tur = new THREE.Group(), gun = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
    tankMeshes(g, p.hull); tur.position.z = PIVOT; g.add(tur); const at = new THREE.Matrix4().makeTranslation(0, 0, -PIVOT); tankMeshes(tur, p.turret, at); tur.add(gun); tankMeshes(gun, p.gun, at);
    return { g, tur, gun, yaw: 0, st: 'idle', t: rand(1.5, 4), rec: 0, dead: false, smokeT: 0, tgt: new THREE.Vector3() };
}
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), V0 = { x: 0, y: 0, z: 0 };
export function runTanks(scene, W, tanks) {
    ringG = ringG || new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2); shellG = shellG || new THREE.CapsuleGeometry(0.11, 0.42, 4, 10).rotateX(Math.PI / 2); burntM = burntM || new THREE.MeshStandardMaterial({ color: '#15130f', roughness: 1 });
    const ringM = new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, fog: false }), ring = new THREE.Mesh(ringG, ringM); ring.visible = false; ring.renderOrder = 3; scene.add(ring);
    const light = new THREE.PointLight('#ffb060', 0, 26, 1.6); scene.add(light); let lt = 0, turn = null, shells = [], gap = 2;
    const muzzle = (t, out) => { const wy = t.g.rotation.y + t.yaw; t.g.getWorldPosition(_v); const c = Math.cos(t.g.rotation.y), s = Math.sin(t.g.rotation.y); return out.set(_v.x + s * PIVOT + Math.sin(wy) * MUZZLE, 1.98 + _v.y, _v.z + c * PIVOT + Math.cos(wy) * MUZZLE); };
    const smoke = () => halkSmoke();
    const stop = t => { t.st = 'idle'; t.t = rand(2.2, 4) * diff().fire; if (turn === t) { turn = null; ring.visible = false; gap = 1.1; } };
    function fire(t) {
        const m = muzzle(t, _w).clone(), wy = t.g.rotation.y + t.yaw, dx = Math.sin(wy), dz = Math.cos(wy), sm = smoke(); t.rec = 1; light.position.copy(m); lt = 1;
        if (sm) { for (let i = 0; i < 12; i++) { const k = rand(3, 17); sm.emit(m, { x: dx * k + rand(-1.6, 1.6), y: rand(-0.6, 1.4), z: dz * k + rand(-1.6, 1.6) }, 0.5, rand(1.4, 2.6), rand(0.1, 0.26), i % 2 ? FLAME : CORE, 0.95, 0.95, 3); } for (let i = 0; i < 16; i++) { const k = rand(1, 11), s = i % 3 ? 0 : rand(-4, 4); sm.emit(m, { x: dx * k + dz * s, y: rand(0, 1.3), z: dz * k - dx * s }, 0.7, rand(2.6, 4.6), rand(1.2, 2.6), GREY, 0.55, 0, 2); }
            for (let i = 0; i < 8; i++) sm.emit(_v.set(m.x - dx * 3 + rand(-2, 2), 0.15, m.z - dz * 3 + rand(-2, 2)), { x: rand(-2, 2), y: 0.3, z: rand(-2, 2) }, 0.6, 2.6, rand(0.9, 1.6), [0.28, 0.26, 0.23], 0.4, 0, 2); }
        burst(m, { n: 8, color: ['#fde047', '#fb923c'], speed: 9, up: 2, size: 0.07, life: 0.35 });
        const pd = G.player.pos.distanceTo(m); playSfx('boom', { vol: clamp(1.15 - pd / 60, 0.3, 1), rate: 0.62 }); playSfx('boom', { vol: 0.4, rate: 1.7 }); addTrauma(clamp(0.6 - pd / 60, 0.1, 0.5));
        const o = new THREE.Mesh(shellG, new THREE.MeshBasicMaterial({ color: '#ffd9a0' })); o.position.copy(m); scene.add(o); const d = m.distanceTo(t.tgt), T = 0.55 + d / 38, g = 14;
        shells.push({ o, v: new THREE.Vector3((t.tgt.x - m.x) / T, (t.tgt.y - m.y) / T + 0.5 * g * T, (t.tgt.z - m.z) / T), g, t: 0, T, at: t.tgt.clone() });
    }
    W.movers.push((dt, time) => {
        const pl = G.player, sm = smoke(); if (!pl) return; const ok = G.state === 'play' && !(G.calm > 0) && !G.boss && !G.outro && !pl.dead; gap -= dt;
        if (lt > 0) { lt = Math.max(0, lt - dt * 7); light.intensity = 260 * lt; }
        for (const t of tanks) {
            if (t.rec > 0) { t.rec = Math.max(0, t.rec - dt * 2.2); const k = t.rec > 0.85 ? (1 - t.rec) / 0.15 : t.rec / 0.85; t.gun.position.z = -0.75 * k; t.g.rotation.x = -0.035 * k; }
            t.g.getWorldPosition(_v); const dx = pl.pos.x - _v.x, dz = pl.pos.z - _v.z, d = Math.hypot(dx, dz);
            if (t.dead) {   // yanan enkaz
                if (sm && d < 80 && (t.smokeT -= dt) <= 0) { t.smokeT = 0.07; const x = _v.x, z = _v.z; sm.emit(_v.set(x + rand(-0.6, 0.6), 2.0, z + rand(-1, 0.6)), { x: 0, y: rand(1.6, 3), z: 0 }, rand(1, 1.6), 0.4, rand(0.5, 0.8), Math.random() < 0.5 ? CORE : FLAME, 0.95, 0.95); if (Math.random() < 0.5) sm.emit(_v.set(x, 2.9, z), { x: rand(-0.4, 0.4), y: rand(2.2, 3.4), z: rand(-0.4, 0.4) }, 1.1, 4.4, rand(2.4, 4), DARK, 0.75, 0, 0.1); }
                continue;
            }
            if (t.off) continue; const rel = angDiff(t.g.rotation.y, Math.atan2(dx, dz)), sees = ok && d > 7.5 && d < 46;
            if (t.st === 'idle') {
                t.yaw += clamp(angDiff(t.yaw, sees ? rel : Math.sin(time * 0.3 + t.t) * 0.12), -dt * 0.7, dt * 0.7); t.t -= dt;
                if (sees && t.t <= 0 && !turn && gap <= 0) { turn = t; t.st = 'aim'; t.t = 1.75 * diff().fire + 0.35; t.T = t.t; ring.visible = true; playSfx('hit', { rate: 0.45, vol: 0.3 }); }
            } else {   // nişan: halka oyuncuyu izler, son 0.65 sn'de olduğu yerde kalır
                if (!sees) { stop(t); continue; } t.t -= dt; const lock = t.t < 0.65; t.yaw += clamp(angDiff(t.yaw, rel), -dt * 2.6, dt * 2.6);
                if (!lock) { const y = floorAt(pl.pos.x, pl.pos.z, pl.pos.y + 0.2); t.tgt.set(pl.pos.x + pl.vel.x * 0.35, y > -5 ? y : 0, pl.pos.z + pl.vel.z * 0.35); }
                const k = 1 - t.t / t.T; ring.position.copy(t.tgt).y += 0.09; ring.scale.setScalar(2.5 * (1.5 - 0.5 * k)); ringM.opacity = lock ? (Math.floor(t.t * 16) % 2 ? 1 : 0.35) : 0.65; if (lock && !t.bip) { t.bip = true; beep('mine'); }
                if (t.t <= 0) { t.bip = false; fire(t); stop(t); ring.visible = true; ringM.opacity = 1; ring.userData.hold = true; }
            }
            t.tur.rotation.y = t.yaw;
        }
        for (let i = shells.length - 1; i >= 0; i--) {
            const s = shells[i]; s.t += dt; s.v.y -= s.g * dt; s.o.position.addScaledVector(s.v, dt); s.o.lookAt(_v.copy(s.o.position).add(s.v));
            if (sm) sm.emit(s.o.position, V0, 0.35, 1.1, 0.7, GREY, 0.45, 0, 0);
            if (s.t < s.T) continue; scene.remove(s.o); s.o.material.dispose(); shells.splice(i, 1); if (!turn) ring.visible = false;
            blast(s.at, 2.5); if (sm && sm.boom) sm.boom(s.at.clone().setY(s.at.y + 0.6), 0.8);
            if (sm) for (let q = 0; q < 14; q++) { const a = q / 14 * 6.28, k = rand(3, 7); sm.emit(_v.copy(s.at).setY(s.at.y + 0.3), { x: Math.cos(a) * k, y: rand(0.3, 3), z: Math.sin(a) * k }, 0.8, rand(2.2, 4), rand(1, 2.2), q % 3 ? GREY : DARK, 0.6, 0, 2.4); }
        }
    });
    const wreckIt = t => { if (t.dead) return; t.dead = true; if (turn === t) stop(t); t.g.traverse(o => { if (o.isMesh) { o.userData.m0 = o.material; o.material = burntM; } }); t.tur.rotation.z = 0.16; t.tur.position.y = 0.12; t.gun.rotation.x = 0.12; t.g.getWorldPosition(_v); const c = _v.clone().setY(2); burst(c, { n: 26, color: ['#292524', '#57534e', '#f97316'], speed: 9, up: 9, size: 0.24, life: 1.3 }); spawnFx('boom', c, 3); setTimeout(() => playSfx('boom', { vol: 1, rate: 0.5 }), 160); addTrauma(0.7); toast('TANK İMHA EDİLDİ!', 1800, '#fdba74'); };
    onHalkBlast((pos, R) => tanks.forEach(t => { t.g.getWorldPosition(_v); if (Math.hypot(pos.x - _v.x, pos.z - _v.z) < 3.6 && pos.y < 4.5 && _v.y > -1) wreckIt(t); }));
    onHalkReset(() => { shells.forEach(s => scene.remove(s.o)); shells = []; turn = null; gap = 2; lt = 0; light.intensity = 0; ring.visible = false; tanks.forEach(t => { t.st = 'idle'; t.t = rand(1.5, 4); t.yaw = 0; t.rec = 0; t.gun.position.z = 0; t.g.rotation.x = 0; t.tur.rotation.set(0, 0, 0); t.tur.position.y = 0; t.gun.rotation.x = 0; if (t.dead) t.g.traverse(o => { if (o.userData.m0) { o.material = o.userData.m0; o.userData.m0 = null; } }); t.dead = false; }); });
    return tanks;
}

// ------------------------------------------------------------------ HAREKETLİ PLATFORMLAR (köprünün bakım sepetleri)
// a → b arasında gidip gelir (y üst yüzeydir); üstündeki kim varsa onunla taşınır
export function platforms(scene, W, list) {
    const stripe = canvasTex(64, 16, g => { g.fillStyle = '#15171a'; g.fillRect(0, 0, 64, 16); g.fillStyle = '#eab308'; for (let i = -1; i < 5; i++) { g.beginPath(); g.moveTo(i * 16, 16); g.lineTo(i * 16 + 8, 16); g.lineTo(i * 16 + 16, 0); g.lineTo(i * 16 + 8, 0); g.fill(); } }), sm = new THREE.MeshLambertMaterial({ map: stripe, emissive: '#3a2a00' });
    list.forEach(({ a, b, w = 3.4, d = 3, T = 7, ph = 0 }) => {
        const g = new THREE.Group(); scene.add(g); const B = new Batch(), I = new THREE.Matrix4(), DK = '#7d8791', ST = '#59636e';
        B.box(I, w, 0.12, d, DK, 0, -0.06, 0); for (let i = 0; i < 6; i++) B.box(I, w - 0.1, 0.02, 0.05, ST, 0, 0.005, -d / 2 + (i + 0.5) * d / 6);
        [-1, 1].forEach(s => { B.box(I, 0.14, 0.16, d - 0.2, ST, s * w * 0.3, -0.22, 0); [-1, 1].forEach(q => B.box(I, 0.045, 22, 0.045, ST, s * (w / 2 - 0.08), 11, q * (d / 2 - 0.08))); }); g.add(B.mesh());
        const M = (W1, H, D, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(W1, H, D), sm); o.position.set(x, y, z); g.add(o); }; [-1, 1].forEach(s => { M(w + 0.06, 0.24, 0.08, 0, -0.14, s * d / 2); M(0.08, 0.24, d, s * w / 2, -0.14, 0); });
        [-1, 1].forEach(s => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffb020' })); l.position.set(s * w / 2, 0.06, d / 2); g.add(l); });
        const A = new AABB(a[0] - w / 2, a[1] - 0.3, a[2] - d / 2, a[0] + w / 2, a[1], a[2] + d / 2, 'shelf'); A.mesh = g; A.moving = true; W.solids.push(A); let t = ph * T; const at = new THREE.Vector3(...a); g.position.copy(at);
        W.movers.push(dt => {
            t += dt; const k = 0.5 - 0.5 * Math.cos(t / T * Math.PI * 2), e = clamp(k * 1.24 - 0.12, 0, 1), x = a[0] + (b[0] - a[0]) * e, y = a[1] + (b[1] - a[1]) * e, z = a[2] + (b[2] - a[2]) * e, dx = x - at.x, dy = y - at.y, dz = z - at.z;
            const L = [G.player, G.boss && !G.boss.dead ? G.boss : null].filter(q => q && q.pos), on = q => Math.abs(q.pos.y - at.y) < 0.07 && Math.abs(q.pos.x - at.x) < w / 2 + 0.3 && Math.abs(q.pos.z - at.z) < d / 2 + 0.3;
            if (dy < 0 && L.some(q => q.pos.y < at.y - 0.3 && q.pos.y + 2.05 > y - 0.3 && Math.abs(q.pos.x - x) < w / 2 + 0.4 && Math.abs(q.pos.z - z) < d / 2 + 0.4)) { t -= dt; return; }   // altında biri var: bekler
            L.forEach(q => { if (on(q) && !(q.vel && q.vel.y > 1)) { q.pos.x += dx; q.pos.y += dy; q.pos.z += dz; } });
            at.set(x, y, z); g.position.copy(at); A.min.set(x - w / 2, y - 0.3, z - d / 2); A.max.set(x + w / 2, y, z + d / 2);
        });
    });
}
// Engebeler: beton bariyer (new jersey) ve kırık beton yığını. Kutuları level5.js solids içinde
export const BARRIERS = [[5.1, -21.5], [-5.4, -56.5], [1.4, -73], [5.4, -111], [-0.4, -147], [-5.6, -167], [-13.5, -190], [6.5, -195.5], [-7, -231], [13.5, -231.5]];
export const HEAPS = [[-5, -91], [5, -133], [-5.2, -125], [4.9, -174], [-14.5, -211], [14.5, -208]];
export const roughSolids = () => [...BARRIERS.map(([x, z]) => [x - 1.4, 0, z - 0.32, x + 1.4, 0.92, z + 0.32, 'solid']), ...HEAPS.flatMap(([x, z]) => [[x - 1.6, 0, z - 1.4, x + 1.6, 0.55, z + 1.4, 'solid'], [x - 0.9, 0.55, z - 0.8, x + 0.9, 1.15, z + 0.8, 'solid']])];
export function drawRough(scene) {
    const B = new Batch(), I = new THREE.Matrix4(), CONC = '#a7a9a8', DARK2 = '#6d6f70';   // hepsi tek ağ
    BARRIERS.forEach(([x, z]) => { [[2.8, 0.16, 0.64, 0.08], [2.8, 0.14, 0.5, 0.22], [2.78, 0.16, 0.38, 0.36], [2.76, 0.5, 0.24, 0.67]].forEach(([w, h, d, y]) => B.box(I, w, h, d, CONC, x, y, z)); [-0.95, 0, 0.95].forEach((q, k) => { if (k !== 1) B.box(I, 0.5, 0.2, 0.26, '#c2341d', x + q, 0.72, z); }); });
    HEAPS.forEach(([x, z], h) => { let s = h * 37 + 5; const r = (a, b) => { s = (s * 16807) % 2147483647; return a + (s % 1000) / 1000 * (b - a); }, add = (w, H, d, X, Y, Z, c, k = 0.12) => B.box(I, w, H, d, c, x + X, Y, z + Z, r(-k, k), r(-0.5, 0.5) * (k > 0.05 ? 1 : 0.2), r(-k, k));
        add(3.1, 0.5, 2.7, 0, 0.27, 0, CONC, 0.02); add(1.8, 0.55, 1.6, 0, 0.84, 0, DARK2, 0.03); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; add(r(0.4, 0.9), r(0.2, 0.42), r(0.4, 0.8), Math.cos(a) * 1.6, r(0.1, 0.3), Math.sin(a) * 1.4, i % 2 ? CONC : DARK2, 0.5); } for (let i = 0; i < 4; i++) B.box(I, 0.05, 1.2, 0.05, '#5b3a26', x + r(-1, 1), 0.9, z + r(-0.9, 0.9), r(-0.9, 0.9), 0, r(-0.9, 0.9)); });
    scene.add(B.mesh());
}

// ------------------------------------------------------------------ YAYA YOLUNDAKİ SAHNELER (arka plan)
// Sağda kızgın kalabalık, elleri başında diz çökmüş askeri öğrencileri sırayla omuzlayıp korkuluktan denize atar;
// solda başka bir kalabalık yere kapanmış bir askeri öğrenciyi sopalarla döver. Herkes halk.js kişisidir: bombayla ölür, yerde kalır.
const IN = HW + 2.3, OUT = HW + 7.6, YELL = ['Yuh olsun size!', 'Bu köprü bizim!', 'Defolun kışlanıza!', 'Hainler!'];
const mob = i => ({ ...(i % 5 === 4 ? looks.woman() : looks.man()), hd: true, s: 0.95 + (i * 37 % 13) / 100 });
const cadetLook = i => ({ shirt: '#56633a', pants: '#4a5631', skin: ['#e8b48f', '#d9a27c', '#c98f68'][i % 3], hair: '#2a201a', beret: '#7f1d1d', belt: '#22251a', shoe: '#0c0a09', camo: ['#3b4526', '#717a4c', '#2a301b'], hd: true });
const fist = (P, t, i) => { P.armL = [-2.5 + Math.sin(t * 7 + i) * 0.4, 0.35]; P.armR = [-2.6 + Math.sin(t * 8 + i * 2) * 0.45, -0.3]; P.elL = -0.5; P.elR = -0.7 + Math.sin(t * 8 + i * 2) * 0.4; P.hip = 0.86 + Math.max(0, Math.sin(t * 6 + i)) * 0.05; P.tilt = 0.1; };
const walkP = (P, ph, k) => { const s = Math.sin(ph) * 0.55 * k; P.thL = s; P.thR = -s; P.knL = Math.max(0, -Math.cos(ph)) * 0.8 * k; P.knR = Math.max(0, Math.cos(ph)) * 0.8 * k; P.hip = 0.86 - 0.03 * k * Math.abs(Math.sin(ph)); };
const panic = (p, t) => { const P = p.o.pose; walkP(P, t * 11 + p.ph, 0.6); P.armL = [-2.7 + Math.sin(t * 15) * 0.3, 0.4]; P.armR = [-2.7 - Math.sin(t * 15) * 0.3, -0.4]; P.elL = P.elR = -0.4; p.o.mouth = 1; };
export function bridgeScenes(scene, W) {
    {   // SAĞ: korkuluktan aşağı atanlar
        const Z = 52, X0 = IN + 1.7, X1 = OUT - 0.75, CYC = 11, N = 5; let k = 0, idx = 0, over = false, far = 0;
        const carriers = [[-0.42, -0.62], [0.42, -0.62], [-0.42, 0.62], [0.42, 0.62]].map(([a, b], i) => { const p = addPerson({ ...mob(i), x: X0 + a, z: Z + b, yaw: Math.PI / 2, pose: livePose() }, null); p.slot = [a, b]; p.i = i; return p; });
        const cadets = Array.from({ length: N }, (_, i) => { const p = addPerson({ ...cadetLook(i), x: IN + 1.1, z: Z + 4.4 + i * 1.05, yaw: Math.PI / 2, pose: livePose() }, null); p.i = i; return p; });
        const place = p => { Object.assign(p.o, { x: IN + 1.1, y: 0, z: Z + 4.4 + p.i * 1.05, yaw: Math.PI / 2, pitch: 0, roll: 0 }); p.gone = false; p.hidden = false; };
        const restart = () => { k = 0; idx = 0; over = false; }; onHalkReset(() => { restart(); cadets.forEach(p => { p.gone = false; }); });
        W.movers.push(dt => {   // zaman çizelgesi (kişiler ayrı ayrı canlanır, saat ortak)
            const pl = G.player; if (!pl || Math.abs(pl.pos.z - Z) > 75) { if ((far += dt) > 1 && over) { cadets.forEach(p => { if (!p.dead) place(p); }); restart(); } return; } far = 0;
            if (over || carriers.filter(p => !p.dead).length < 3) return; k += dt; while (idx < N && cadets[idx].dead) { idx++; k = 0; } if (idx >= N) { over = true; return; }
            if (k > CYC) { k = 0; idx++; if (idx >= N) over = true; }
        });
        const gx = () => k < 1.6 ? 0 : k < 4.6 ? (k - 1.6) / 3 : k < 8.2 ? 1 : k < 10.6 ? 1 - (k - 8.2) / 2.4 : 0, busy = () => !over && idx < N && !cadets[idx].dead && carriers.filter(p => !p.dead).length > 2;
        carriers.forEach(p => { p.brain = (q, dt, t) => {
            const P = q.o.pose; if (q.scare > 0) { q.scare -= dt; panic(q, t); return; } if (!busy()) { q.o.yaw = -Math.PI / 2 + Math.sin(t * 0.7 + q.i) * 0.5; walkP(P, 0, 0); fist(P, t, q.i); q.o.mouth = 0.5 + 0.5 * Math.sin(t * 13 + q.i); return; }
            const g = gx(), lift = k > 0.5 && k < 5.3; q.o.x = X0 + (X1 - 0.6 - X0) * g + q.slot[0]; const moving = (k > 1.6 && k < 4.6) || (k > 8.2 && k < 10.6); q.o.yaw = k > 8.2 ? -Math.PI / 2 : Math.PI / 2; walkP(P, t * 8 + q.i, moving ? 1 : 0); q.o.mouth = 0.4 + 0.6 * Math.max(0, Math.sin(t * 12 + q.i));
            if (k < 0.5) { P.tilt = 0.9 * Math.min(1, k * 4); P.armL = P.armR = [-1.2, 0]; P.elL = P.elR = 0; } else if (lift) { P.tilt = 0; const s = clamp((k - 4.6) / 0.6, 0, 1); P.armL = [-2.95 + s * 1.2, 0.1]; P.armR = [-2.95 + s * 1.2, -0.1]; P.elL = P.elR = -0.25 + s * 0.25; } else if (k < 8.2) fist(P, t, q.i); else { P.armL = [Math.sin(t * 8) * 0.5, 0.1]; P.armR = [-Math.sin(t * 8) * 0.5, -0.1]; P.elL = P.elR = -0.3; P.tilt = 0.05; }
        }; });
        cadets.forEach(p => { p.brain = (q, dt, t) => {
            const P = q.o.pose; if (q.gone) { q.hidden = true; return; }
            if (over || q.i !== idx || !busy()) { P.hip = 0.42; P.thigh = P.thL = P.thR = -0.05; P.knee = P.knL = P.knR = 1.55; P.tilt = 0.18 + Math.sin(t * 1.4 + q.i) * 0.03; P.armL = [-2.75, 0.62]; P.armR = [-2.75, -0.62]; P.elL = P.elR = -1.9; Object.assign(q.o, { y: 0, pitch: 0, x: IN + 1.1, z: Z + 4.4 + q.i * 1.05 }); return; }   // diz çökmüş, eller başta
            const g = gx(), e = clamp((k - 0.3) / 1, 0, 1), S = e * e * (3 - 2 * e); q.o.mouth = 0.8; const cx = X0 + (X1 - 0.6 - X0) * g;
            if (k < 5.1) { const c = Math.min(1, k * 3), z0 = Z + 4.4 + q.i * 1.05; q.o.pitch = Math.PI / 2 * S; q.o.yaw = Math.PI / 2 * (1 - S); q.o.x = IN + 1.1 + (cx - IN - 1.1) * S; q.o.y = 2.12 * S + clamp((k - 4.6) / 0.5, 0, 1) * 0.35; q.o.z = z0 + (Z - 0.95 - z0) * S; P.hip = 0.86 - 0.44 * (1 - c); P.thigh = 0; P.thL = Math.sin(t * 11) * 0.5; P.thR = -Math.sin(t * 11) * 0.5; P.knL = 0.5 + Math.sin(t * 13) * 0.4; P.knR = 0.5 - Math.sin(t * 13) * 0.4; P.tilt = 0.1; P.armL = [-1.2 + Math.sin(t * 12) * 0.9, 0.7]; P.armR = [-1.2 - Math.sin(t * 14) * 0.9, -0.7]; P.elL = P.elR = -0.5; }
            else { const f = k - 5.1; q.o.x = cx + 0.4 + 3.6 * f; q.o.y = 2.47 + 3.4 * f - 8.5 * f * f; q.o.pitch = Math.PI / 2 + f * 2.3; q.o.roll = f * 1.3; P.armL = [-2.6 + Math.sin(t * 16) * 0.5, 0.8]; P.armR = [-2.4 - Math.sin(t * 16) * 0.5, -0.8]; P.thL = Math.sin(t * 14) * 0.7; P.thR = -P.thL; if (q.o.y < -20) { splash(q.o.x, -20, q.o.z); q.gone = true; q.hidden = true; } }
        }; });
        for (let i = 0; i < 9; i++) { const p = addPerson({ ...mob(i + 5), x: i < 6 ? IN + 0.7 + (i % 3) * 1.3 : OUT - 0.6, z: Z + (i < 3 ? -3.2 - i * 0.5 : i < 6 ? 10.4 + (i - 3) * 0.6 : -2.4 - (i - 6) * 1.1), yaw: 0, pose: livePose() }, null); p.i = i; p.o.yaw = i >= 6 ? Math.PI / 2 : i < 3 ? 0.5 : Math.PI - 0.4; p.brain = (q, dt, t) => { if (q.scare > 0) { q.scare -= dt; panic(q, t); return; } fist(q.o.pose, t, q.i); q.o.mouth = 0.4 + 0.6 * Math.max(0, Math.sin(t * 11 + q.i * 2)); }; }
        bubbleTalk(scene, W, YELL.map((s, i) => [{ x: IN + 1.6, y: 2.9, z: Z + (i % 2 ? 1 : -2) }, s, 2.2]), { gap: 1.4, near: 34 });
    }
    {   // SOL: sopalarla dövenler
        const X = -(IN + OUT) / 2, Z = 30, STICK = (b, sh) => { b.box(sh, 0.065, 0.065, 1.15, '#7a4a22', 0, -0.62, 0.45); b.box(sh, 0.075, 0.075, 0.2, '#4a2c14', 0, -0.62, -0.02); };
        const c = addPerson({ ...cadetLook(1), x: X, z: Z, y: 0.12, yaw: 0.4, pitch: Math.PI / 2, pose: livePose() }, null); c.lie = true; c.o.x -= Math.sin(0.4) * 0.8; c.o.z -= Math.cos(0.4) * 0.8;
        c.brain = (q, dt, t) => { const P = q.o.pose, h = Math.abs(Math.sin(t * 8)); P.thigh = P.thL = P.thR = -1.1 - h * 0.12; P.knee = P.knL = P.knR = 1.7; P.tilt = 0.35; P.armL = [-2.9, 0.25]; P.armR = [-2.9, -0.25]; P.elL = P.elR = -1.7; q.o.y = 0.3 + h * 0.03; q.o.mouth = 0.6; };   // büzülmüş, başını korur
        for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.3, p = addPerson({ ...mob(i + 1), x: X + Math.cos(a) * 1.35, z: Z + Math.sin(a) * 1.75, yaw: Math.atan2(-Math.cos(a) * 1.35, -Math.sin(a) * 1.75), hold: STICK, pose: livePose() }, null); p.i = i;
            p.brain = (q, dt, t) => { if (q.scare > 0) { q.scare -= dt; panic(q, t); return; } const P = q.o.pose; if (c.dead) { fist(P, t, q.i); return; } const f = (t * 1.5 + q.i * 0.37) % 1, up = f < 0.62 ? f / 0.62 : 1 - (f - 0.62) / 0.16, u = clamp(up, 0, 1), e = u * u * (3 - 2 * u); P.armR = [-0.75 - 2.2 * e, -0.1]; P.elR = -0.15 - 1.1 * e; P.armL = [-0.8 - 1.7 * e, 0.0]; P.elL = -0.6; P.tilt = 0.55 - 0.55 * e; P.thL = -0.25; P.thR = 0.2; P.knL = 0.25; P.hip = 0.83; q.o.mouth = 0.4 + 0.6 * e; if (f > 0.76 && !q.h) { q.h = true; const d = G.player ? Math.hypot(G.player.pos.x - q.x, G.player.pos.z - q.z) : 99; if (d < 26 && q.i % 2) playSfx('hit', { rate: 0.8, vol: 0.14 * (1 - d / 26) }); } if (f < 0.5) q.h = false; }; }
        for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, p = addPerson({ ...mob(i + 11), x: clamp(X + Math.cos(a) * 2.4, -OUT + 0.5, -IN - 0.4), z: Z + Math.sin(a) * 3.4, pose: livePose() }, null); p.i = i; p.o.yaw = Math.atan2(X - p.o.x, Z - p.o.z); p.brain = (q, dt, t) => { if (q.scare > 0) { q.scare -= dt; panic(q, t); return; } fist(q.o.pose, t, q.i); q.o.mouth = 0.4 + 0.6 * Math.max(0, Math.sin(t * 10 + q.i * 2)); }; }
        bubbleTalk(scene, W, ['Al sana darbe!', 'Vatan haini!', 'Utan, utan!'].map((s, i) => [{ x: X, y: 2.9, z: Z + (i - 1) * 1.5 }, s, 2.2]), { gap: 1.6, start: 1.5, near: 34 });
    }
}
