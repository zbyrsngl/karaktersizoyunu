// HIRHIZ 3D — 6. bölüm uçuşu için gerçekçilik ve kalabalık gökyüzü:
//   - Türk F-16'ları arkadan gelip ses duvarını aşarak yanından geçer: buhar konisi, art yakıcı, çift BUM, ekran sallanır
//   - uçağın seyir ışıkları (sol kırmızı, sağ yeşil, beyaz flaş), sert dönüşte kanat ucu buhar izleri, hafif türbülans
//   - hız çizgileri, kanyonun üstünden geçen yolcu uçakları
import * as THREE from '../vendor/three.module.min.js';
import { G } from './state.js?v=1.42';
import { floatText, addTrauma } from './fx.js?v=1.42';
import { jetPass, sonicBoom } from './audio.js?v=1.42';
import { box, mat, rand } from './util.js?v=1.42';
import { buildFighter } from './jets.js?v=1.42';

const SPEED = 30;

// Türk F-16'sı (-Z yönüne uçar): tek motorlu gri jet, kuyrukta ay-yıldız; art yakıcı ve buhar konisi
function buildF16() {
    const { root, body, flames } = buildFighter('ally', true);
    // buhar konisi (ses duvarı): kanadın ortasından arkaya açılan yarı saydam beyaz koni
    const vapor = new THREE.Mesh(new THREE.ConeGeometry(2.6, 3.4, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#f8fafc', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    vapor.rotation.x = -Math.PI / 2; vapor.position.z = 0.3; body.add(vapor);
    return { root, body, flames, vapor };
}

// Uzakta yolcu uçağı: koyu gövde, yanıp sönen kırmızı tepe lambası ve beyaz flaşlar
function buildAirliner() {
    const g = new THREE.Group();
    const f = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 14, 8), mat('#e8edf3')); f.rotation.x = Math.PI / 2; g.add(f);
    g.add(box(18, 0.25, 3, '#b9c4d0', 0, -0.3, 0.5));
    g.add(box(0.25, 3, 2.4, '#b9c4d0', 0, 1.8, 6));
    const lights = ['#ef4444', '#f8fafc', '#f8fafc'].map((c, i) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 4), new THREE.MeshBasicMaterial({ color: c, fog: false })); l.position.set(i === 0 ? 0 : (i === 1 ? -9 : 9), i === 0 ? 1.3 : -0.3, i === 0 ? 0 : 1); g.add(l); return l; });
    // yolcu pencereleri (sarı nokta sırası)
    for (let k = 0; k < 10; k++) [-1, 1].forEach(s => { const w = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.4), new THREE.MeshBasicMaterial({ color: '#334155' })); w.position.set(s * 1.21, 0.3, -5 + k * 1.1); g.add(w); });
    return { g, lights };
}

let streakMat = null;
// Arkaya akan buhar (jets.js'teki duman parçacıkları)
const VAPOR = [0.85, 0.88, 0.93], pv = new THREE.Vector3();
function puff(F, pos, { size = 0.2, life = 0.6, vz = SPEED, grow = 1.5, spread = 0, a = 0.5 } = {}) {
    F.smoke.emit(pos, pv.set(rand(-spread, spread), rand(-spread, spread), vz), size * 2, size * 2 * (1 + grow), life, VAPOR, a);
}
export function initFlightLife(F, scene) {
    const L = { lastBoom: -9, f16: [], next: 7, airliners: [], streaks: [], wingT: 0, turb: 0 };
    F.life = L;
    // --- uçağın seyir ışıkları ---
    const pm = F.plane;
    const mk = (c, x, y, z, s = 0.11) => { const m = new THREE.Mesh(new THREE.SphereGeometry(s, 8, 6), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); pm.body.add(m); return m; };
    L.navL = mk('#ef4444', -4.2, 0.03, 1.5, 0.08); L.navR = mk('#22c55e', 4.2, 0.03, 1.5, 0.08);
    L.strobe = mk('#ffffff', 0, 0.3, 3.3, 0.08); L.beacon = mk('#ef4444', 0, -0.4, 0, 0.08);
    L.strobeLight = new THREE.PointLight('#ffffff', 0, 10, 2); L.strobeLight.position.set(0, 1, 3); pm.body.add(L.strobeLight);
    // --- hız çizgileri ---
    streakMat = streakMat || new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.16, depthWrite: false });
    const sg = new THREE.BoxGeometry(0.025, 0.025, 5);
    for (let i = 0; i < 30; i++) {
        const s = new THREE.Mesh(sg, streakMat); placeStreak(s, rand(-120, 20)); scene.add(s); L.streaks.push(s);
    }
    // --- uzaktaki yolcu uçakları ---
    [[-70, 120, -420, 0.3], [90, 150, -620, -0.2]].forEach(([x, y, z, yaw]) => {
        const a = buildAirliner(); a.g.position.set(x, y, z); a.g.rotation.y = yaw; scene.add(a.g); L.airliners.push({ ...a, vz: rand(8, 14) });
    });
    return L;
}
function placeStreak(s, z) { let x, y; do { x = rand(-26, 26); y = rand(-6, 26); } while (Math.abs(x) < 4 && y > 4 && y < 15); s.position.set(x, y, z); }

function spawnF16(F) {
    const L = F.life, n = Math.random() < 0.6 ? 2 : 1, side = Math.random() < 0.5 ? -1 : 1;
    const high = Math.random() < 0.35;   // bazen tepeden geçerler
    jetPass(3.4, 0.4, 0.5);
    for (let k = 0; k < n; k++) {
        const m = buildF16(); m.root.scale.setScalar(1.25); F.scene.add(m.root);
        const x = high ? F.pos.x + side * (2 + k * 5) : F.pos.x + side * (8 + k * 4.5), y = high ? F.pos.y + 6 + k * 1.5 : F.pos.y + rand(-1, 2) + k * 1.2;
        m.root.position.set(x, y, 70 + k * 14);
        L.f16.push({ m, pos: m.root.position, vz: -125 - k * 6, boomed: false, t: 0, roll: side * 0.25, climb: 0 });
    }
    floatText('F-16!', new THREE.Vector3(F.pos.x + side * 6, F.pos.y + 3, -8), '#93c5fd', 0.8, 1.2);
}

export function updateFlightLife(F, dt, camera) {
    const L = F.life; if (!L) return;
    const t = G.time;
    // seyir ışıkları: beyaz flaş çift çakar, alt lamba yavaş yanıp söner
    const st = t % 1.2, on = st < 0.06 || (st > 0.16 && st < 0.22);
    L.strobe.visible = on; L.strobeLight.intensity = on ? 6 : 0; L.beacon.visible = (t % 1) < 0.5;
    // türbülans: arada kısa sarsıntılar ve uçak hafifçe sallanır
    L.turb -= dt;
    if (L.turb <= 0) { L.turb = rand(5, 11); L.bump = 0.8; }
    if (L.bump > 0) { L.bump -= dt; F.plane.body.position.y = Math.sin(t * 30) * 0.08 * L.bump; F.plane.body.rotation.x = Math.sin(t * 23) * 0.02 * L.bump; addTrauma(dt * 0.35); }
    else { F.plane.body.position.y = Math.sin(t * 2.3) * 0.04; F.plane.body.rotation.x = 0; }
    // sert dönüş / tırmanışta kanat ucu buhar izleri
    const hard = Math.abs(F.vel.x) > 7 || Math.abs(F.vel.y) > 6;
    if (hard && !G.player.dead) {
        L.wingT -= dt;
        if (L.wingT <= 0) {
            L.wingT = 0.012;
            [-1, 1].forEach(s => {
                const v = new THREE.Vector3(s * 4.2, -0.05, 2.1); F.plane.root.localToWorld(v);
                puff(F, v, { size: 0.32, life: 0.7, grow: 1.2, a: 0.26 });
            });
        }
    }
    // hız çizgileri
    const d = SPEED * 4 * dt;
    L.streaks.forEach(s => { s.position.z += d; if (s.position.z > 22) placeStreak(s, rand(-130, -100)); });
    // yolcu uçakları ve projektörler
    L.airliners.forEach(a => {
        a.g.position.z += (SPEED * 0.15 - a.vz * 0.1) * dt; if (a.g.position.z > 60) a.g.position.z -= 420;
        a.lights[0].visible = (t % 1.4) < 0.7; a.lights[1].visible = a.lights[2].visible = (t % 1.1) < 0.08;
    });
    // F-16 geçişleri
    if (G.state === 'play') {
        L.next -= dt;
        if (L.next <= 0) { L.next = rand(11, 17); spawnF16(F); }
    }
    L.f16 = L.f16.filter(j => {
        j.t += dt;
        j.pos.z += j.vz * dt;
        const m = j.m;
        m.flames.forEach(f => f.scale.set(1, 1.2 + Math.random() * 0.35, 1));
        // uçağın yanından geçerken ses duvarı: buhar konisi, BUM, sarsıntı
        if (!j.boomed && j.pos.z < F.pos.z + 6) {
            j.boomed = true; j.vaporT = 0.7;
            if (t - L.lastBoom > 0.6) { L.lastBoom = t; sonicBoom(); addTrauma(0.8); floatText('BUUUM!', j.pos.clone().setY(j.pos.y + 2.5), '#e0f2fe', 1.1, 1); }
            for (let k = 0; k < 14; k++) puff(F, j.pos, { size: 0.6, life: 0.8, vz: SPEED * 0.6, spread: 7, grow: 3, a: 0.4 });
        }
        if (j.vaporT > 0) { j.vaporT -= dt; m.vapor.material.opacity = Math.min(0.75, j.vaporT * 1.3); m.vapor.scale.setScalar(1 + (0.7 - j.vaporT) * 1.2); }
        else m.vapor.material.opacity = 0;
        // geçtikten sonra yukarı çekip yana yatarak uzaklaşır
        if (j.boomed) { j.climb += dt; j.pos.y += j.climb * 9 * dt; m.root.rotation.x = Math.min(0.45, j.climb * 0.5); m.root.rotation.z += j.roll * dt * 2.5; }
        // art yakıcı izi
        for (let k = 0; k < 3; k++) { const tail = new THREE.Vector3(0, 0, 5.4 + k * 0.6); m.root.localToWorld(tail); puff(F, tail, { size: 0.3, life: 0.8, vz: SPEED * 0.5, grow: 2, a: 0.25 }); }
        if (j.pos.z < -420) { F.scene.remove(m.root); return false; }
        return true;
    });
    // kamera dönüşle hafif yatar (gerçek uçuş hissi)
    if (camera) camera.rotateZ(F.plane.root.rotation.z * 0.3);
}
export function clearFlightLife(F) {
    const L = F.life; if (!L) return;
    L.f16.forEach(j => F.scene.remove(j.m.root)); L.f16 = []; L.next = 7;
}
