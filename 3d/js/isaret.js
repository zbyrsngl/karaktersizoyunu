// HIRHIZ 3D: oyuncuya yardım eden işaretler (yürünen bölümlerde; uçuşta ve bulmacada yoktur)
//  • oyuncunun ve arkadaşının tam altında gölge lekesi, havadayken konacağı yeri gösteren halka. Grafik DÜŞÜK iken gerçek gölge olmadığından
//    düşmanların ve canavarın altında da leke olur
//  • atışın kilitleneceği hedefte köşeli çerçeve: sarı vurulur, gri (kalkan işaretli) önü kapalı: kalkan, siper ya da arada duvar var
//  • hasar gelince ekranın ortasında saldırının geldiği yönü gösteren kırmızı yay ve kenarlarda kısa kızarma
//  • ekranın dışından saldıran düşmana ve canavara ok
//  • vurulup ayakta kalan düşmanın başının üstünde birkaç saniye can çubuğu
// main.js updateCamera her karede updateMarks çağırır. Çerçeve, yay, oklar ve can çubuğu ayarlardan kapanır (settings.js 'marks').
import * as THREE from '../vendor/three.module.min.js';
import { G } from './state.js?v=1.47';
import { SET } from './settings.js?v=1.47';
import { canvasTex, angDiff } from './util.js?v=1.47';
import { groundAt, segHitsBox } from './physics.js?v=1.47';

const $ = id => document.getElementById(id);
const MAX = 40, GAP = 0.035;   // en çok düşman lekesi; zeminden yükseklik (titreşmesin)
const BARS = 8, BAR_W = 0.9, BAR_H = 0.11, BAR_T = 4;   // can çubuğu: aynı anda en çok, eni, boyu (m), kaç saniye görünür

// --- Dokular (bir kez çizilir) ---
const T = {};
const tex = (k, w, draw) => T[k] || (T[k] = canvasTex(w, w, draw));
const blobTex = () => tex('blob', 64, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 2, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(0.55, 'rgba(0,0,0,0.75)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
function corners(g, w, col) {
    for (const [lw, c] of [[15, 'rgba(15,23,42,0.75)'], [8, col]]) {
        g.lineWidth = lw; g.strokeStyle = c; g.lineCap = g.lineJoin = 'round';
        for (const [x, y, sx, sy] of [[12, 12, 1, 1], [w - 12, 12, -1, 1], [12, w - 12, 1, -1], [w - 12, w - 12, -1, -1]]) { g.beginPath(); g.moveTo(x, y + sy * 27); g.lineTo(x, y); g.lineTo(x + sx * 27, y); g.stroke(); }
    }
}
const lockTex = () => tex('lock', 128, (g, w) => corners(g, w, '#fde047'));
const shutTex = () => tex('shut', 128, (g, w) => {
    corners(g, w, '#cbd5e1');
    g.beginPath(); g.moveTo(64, 36); g.lineTo(86, 44); g.quadraticCurveTo(88, 76, 64, 94); g.quadraticCurveTo(40, 76, 42, 44); g.closePath();   // kalkan
    g.lineWidth = 7; g.strokeStyle = 'rgba(15,23,42,0.8)'; g.stroke(); g.fillStyle = '#cbd5e1'; g.fill();
});

// --- Sahne parçaları: loadLevel her yeni sahnede kurar (gölgelendiricileri yükleme sırasında derlensin) ---
let M = null;
export function initMarks(scene) {
    M = null; hideHud();
    if (G.level.mode) return;
    const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const bm = () => new THREE.MeshBasicMaterial({ map: blobTex(), color: '#000', transparent: true, depthWrite: false, opacity: 0.4, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false });
    const spot = () => {
        const g = new THREE.Group(), blob = new THREE.Mesh(flat, bm());
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.47, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fef9c3', transparent: true, opacity: 0.8, depthWrite: false, fog: false }));
        blob.renderOrder = 1; ring.renderOrder = 2; ring.position.y = 0.01; ring.visible = false; g.add(blob, ring); g.visible = false; scene.add(g);
        return { g, blob, ring };
    };
    const many = new THREE.InstancedMesh(flat, bm(), MAX); many.frustumCulled = false; many.count = 0; many.renderOrder = 1; scene.add(many);
    // can çubuğu: çubuk başına iki parça (koyu zemin, renkli dolgu), hepsi tek çizim
    const bars = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false }), BARS * 2);
    bars.setColorAt(0, col.set('#0f172a')); bars.frustumCulled = false; bars.count = 0; bars.renderOrder = 8; scene.add(bars);
    const sprite = map => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, fog: false })); s.renderOrder = 9; s.visible = false; scene.add(s); return s; };
    M = { me: spot(), mate: spot(), many, bars, lock: sprite(lockTex()), shut: sprite(shutTex()), last: null, pop: 0, bossR: null, boss: null };
}

const col = new THREE.Color(), side = new THREE.Vector3(), front = new THREE.Vector3();
const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), nrm = new THREE.Vector3(), mx = new THREE.Matrix4(), pos = new THREE.Vector3(), scl = new THREE.Vector3();
// Eğimli zeminde (9. bölümün dağı) leke yüzeye yatar
function tilt(x, z) { const f = G.world.terrain; if (!f) return q.identity(); const e = 0.35; nrm.set(f(x - e, z) - f(x + e, z), 2 * e, f(x, z - e) - f(x, z + e)).normalize(); return q.setFromUnitVectors(up, nrm); }
function place(s, p, real) {
    const gy = groundAt(G.world.solids, p.pos.x, p.pos.z, p.pos.y + 0.3, 0.28), h = p.pos.y - gy;
    s.g.visible = gy > -4 && !p.dead;   // altı boşluk: leke yok
    if (!s.g.visible) return;
    const air = Math.min(1, Math.max(0, (h - 0.25) / 1.2));
    s.g.position.set(p.pos.x, gy + GAP, p.pos.z); s.g.quaternion.copy(tilt(p.pos.x, p.pos.z));
    s.blob.scale.setScalar(1.15 - 0.3 * air); s.blob.material.opacity = (real ? 0.34 : 0.68) + (real ? 0.32 : 0.06) * air;   // gerçek gölge varken yerde hafif, havada koyu
    s.ring.visible = air > 0.3; s.ring.scale.setScalar(0.85 + 0.25 * air); s.ring.material.opacity = 0.8 * air;
}

// Düşmanın önü kapalı mı: kalkan bize dönük, siperde ya da arada katı bir şey var
const eye = new THREE.Vector3();
export function blockedShot(e, pt) {
    const p = G.player;
    if (e.T) {
        if (e.covered) return true;
        if (e.T.shieldFront && e.st !== 'stun' && e.st !== 'rest' && Math.abs(angDiff(e.facing, Math.atan2(p.pos.x - e.pos.x, p.pos.z - e.pos.z))) < 1.2) return true;
    }
    eye.copy(p.pos).setY(p.pos.y + 1.5);
    for (const a of G.world.solids) if (a.active && !a.heightAt && a !== e.aabb && a.type !== 'ground' && a.type !== 'wall' && segHitsBox(eye, pt, a, 0.02) && !inside(pt, a)) return true;
    return false;
}
const inside = (v, a) => v.x > a.min.x - 0.6 && v.x < a.max.x + 0.6 && v.y > a.min.y - 0.3 && v.y < a.max.y + 0.3 && v.z > a.min.z - 0.6 && v.z < a.max.z + 0.6;   // hedefin kendi gövdesi (tank)

const QUIET = new Set(['idle', 'stun', 'rest', 'duck', 'rise']);
const v = new THREE.Vector3();
export function updateMarks(camera, dt, shadowOn) {
    if (!M) { hideHud(); return; }
    const play = G.state === 'play', p = G.player, on = play && SET.marks && !p.dead && !G.outro;
    camera.updateMatrixWorld();
    place(M.me, p, shadowOn);
    const mate = G.players && G.players.find(o => o !== p && o.remote);
    if (mate && mate.m.root.parent) place(M.mate, mate, shadowOn); else M.mate.g.visible = false;
    // düşman lekeleri (yalnız gölgesiz grafikte)
    let n = 0;
    if (!shadowOn) {
        for (const e of G.enemies) {
            if (n >= MAX || !e.m.root.visible || !e.m.root.parent || (e.dead && e.settled)) continue;
            const w = e.T.alwaysLeave ? 3.4 : 1.05;   // tank
            mx.compose(pos.set(e.pos.x, e.pos.y + GAP, e.pos.z), tilt(e.pos.x, e.pos.z), scl.set(w, 1, w)); M.many.setMatrixAt(n++, mx);
        }
        const B = G.boss;
        if (B && !B.dead && n < MAX) {
            if (M.boss !== B) { M.boss = B; M.bossR = bossSize(B.root); }
            const gy = groundAt(G.world.solids, B.pos.x, B.pos.z, B.pos.y + 0.4, 0.3);
            if (gy > -4) { mx.compose(pos.set(B.pos.x, gy + GAP, B.pos.z), q.identity(), scl.set(M.bossR, 1, M.bossR)); M.many.setMatrixAt(n++, mx); }
        }
        M.many.instanceMatrix.needsUpdate = true;
    }
    M.many.count = n; M.many.visible = n > 0; M.many.material.opacity = 0.62;
    hpBars(camera, on);
    // kilit çerçevesi
    const A = on && G.aimAssist ? G.aimAssist() : null, s = A && A.pt ? (blockedShot(A.e, A.pt) ? M.shut : M.lock) : null;
    for (const o of [M.lock, M.shut]) o.visible = o === s;
    if (s) {
        if (M.last !== A.e) { M.last = A.e; M.pop = 1; }
        M.pop = Math.max(0, M.pop - dt * 5);
        const d = A.pt.distanceTo(camera.position), k = Math.max(A.e.T ? 1.35 : 2.2, d * 0.062) * (1 + 0.45 * M.pop);
        s.position.copy(A.pt); s.scale.set(k, k, 1); s.material.opacity = 0.95 - 0.5 * M.pop;
    } else M.last = null;
    hud(camera, on, p, dt);
}
// Başının üstünde, adının hemen altında; hep kameraya dönük. Yeşil → sarı → kırmızı
function hpBars(camera, on) {
    const B = M.bars; let k = 0;
    if (on) for (const e of G.enemies) {
        if (k >= BARS) break;
        if (e.dead || !(e.hp < e.maxHp) || G.time - e.hitAt > BAR_T || !e.m.root.visible) continue;
        const f = Math.max(0.04, e.hp / e.maxHp), u = Math.min(2.2, Math.max(1, camera.position.distanceTo(e.pos) / 11)), w = BAR_W * u, h = BAR_H * u;   // uzaktaki de okunsun
        side.setFromMatrixColumn(camera.matrixWorld, 0); front.setFromMatrixColumn(camera.matrixWorld, 2);
        pos.copy(e.pos).setY(e.pos.y + (e.T.labelY || 2.45) - 0.21);
        B.setMatrixAt(k * 2, mx.compose(pos, camera.quaternion, scl.set(w + 0.06 * u, h + 0.06 * u, 1))); B.setColorAt(k * 2, col.set('#0f172a'));
        pos.addScaledVector(side, -(1 - f) * w / 2).addScaledVector(front, 0.02);
        B.setMatrixAt(k * 2 + 1, mx.compose(pos, camera.quaternion, scl.set(w * f, h, 1))); B.setColorAt(k * 2 + 1, col.set(f > 0.6 ? '#4ade80' : f > 0.3 ? '#facc15' : '#ef4444'));
        k++;
    }
    B.count = k * 2; B.visible = k > 0;
    if (k) { B.instanceMatrix.needsUpdate = true; B.instanceColor.needsUpdate = true; }
}
function bossSize(root) {
    const b = new THREE.Box3(), t = new THREE.Box3(); root.updateWorldMatrix(true, true);
    root.traverse(o => { if (o.isMesh && o.visible && o.geometry) { o.geometry.computeBoundingBox(); b.union(t.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); } });
    return b.isEmpty() ? 2 : Math.min(5.5, Math.max(1.3, Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * 0.95));
}

// --- Ekrandaki yay ve oklar ---
// Dünya noktasının kameraya göre yönü: 0 = ileri (ekranın üstü), saat yönünde
function screenAngle(camera, x, y, z) { v.set(x, y, z).applyMatrix4(camera.matrixWorldInverse); return Math.atan2(v.x, -v.z); }
let hurt = null;
G.onHurt = from => {
    if (!SET.marks) return;
    const vg = $('vig'); vg.classList.remove('on'); void vg.offsetWidth; vg.classList.add('on');
    if (from && !G.level.mode) hurt = { x: from.x, y: from.y || 0, z: from.z, t: 1 };
};
const EDGE = [0, 1, 2, 3].map(i => { const d = document.createElement('div'); d.className = 'edge'; d.innerHTML = '<i></i><b></b>'; $('edges').appendChild(d); return { d, i: d.firstChild, b: d.lastChild, on: false, kind: '' }; });
function hideHud() { hurt = null; $('hurt-dir').style.opacity = 0; for (const E of EDGE) if (E.on) { E.on = false; E.d.style.display = 'none'; } }
function onScreen(camera, x, y, z) { v.set(x, y, z).applyMatrix4(camera.matrixWorldInverse); if (v.z > -0.5) return false; v.applyMatrix4(camera.projectionMatrix); return Math.abs(v.x) < 0.97 && Math.abs(v.y) < 1.1; }
function hud(camera, on, p, dt) {
    const el = $('hurt-dir');
    if (hurt && on) {
        hurt.t -= dt / 0.9;
        if (hurt.t <= 0) { hurt = null; el.style.opacity = 0; }
        else { el.style.opacity = Math.min(1, hurt.t * 2); el.style.transform = `rotate(${dirFrom(camera, p, hurt).toFixed(3)}rad)`; }
    } else if (hurt || el.style.opacity !== '0') { hurt = on ? hurt : null; el.style.opacity = 0; }
    let n = 0;
    const arrow = (o, boss) => {
        if (n >= EDGE.length || onScreen(camera, o.pos.x, o.pos.y + 1, o.pos.z)) return;
        const E = EDGE[n++], a = screenAngle(camera, o.pos.x, o.pos.y + 1, o.pos.z), kind = boss ? 'boss' : 'foe';
        if (!E.on) { E.on = true; E.d.style.display = 'block'; }
        if (E.kind !== kind) { E.kind = kind; E.d.className = 'edge ' + kind; E.b.textContent = boss ? '👹' : '!'; }
        E.d.style.transform = `translate(${(Math.sin(a) * innerWidth * 0.36).toFixed(1)}px, ${(-Math.cos(a) * innerHeight * 0.36).toFixed(1)}px)`;
        E.i.style.transform = `rotate(${a.toFixed(3)}rad)`;
    };
    if (on) {
        if (G.boss && !G.boss.dead && !G.outro) arrow(G.boss, true);
        for (const e of G.enemies) if (!e.dead && !QUIET.has(e.st) && e.kind !== 'duran' && Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < 26) arrow(e, false);
    }
    for (let i = n; i < EDGE.length; i++) if (EDGE[i].on) { EDGE[i].on = false; EDGE[i].d.style.display = 'none'; }
}
// Hasarın yönü kameraya değil oyuncuya göre: kamera oyuncunun arkasında durduğundan yakındaki düşman şaşırtmasın
function dirFrom(camera, p, h) {
    const e = camera.matrixWorld.elements, fx = -e[8], fz = -e[10], dx = h.x - p.pos.x, dz = h.z - p.pos.z;
    return Math.atan2(dx * -fz + dz * fx, dx * fx + dz * fz);
}
