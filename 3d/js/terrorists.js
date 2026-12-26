// HIRHIZ 3D — 9. bölüm düşmanları: DAĞDAKİ TERÖRİSTLER (kamuflaj, yüzü sarılı). Saldırmadan önce başında kırmızı !
//   KELEŞLİ: kum torbası barikatın arkasında çömelir (siperdeyken mermi işlemez), arada ayağa kalkıp seri ateş eder, sonra yine saklanır
//   BOMBACI: çukurda (siper) saklanır; başını çıkarıp el bombası atar, bomba yerde fitili yanıp patlar
//   CANLI BOMBA: seni görünce bağırarak koşar; yanına kadar gelirse kendini patlatır. Önce durdur! (vurulunca yeleği patlar: yakın durma)
// Yakalanan terörist kelepçeyle götürülür ("YAKALANDI!"). Mayınlar (makeMines): yaklaşınca bip bip öter, 1.4 sn sonra patlar.
import * as THREE from '../vendor/three.module.min.js';
import { walkPose } from './models.js?v=1.47';
import { G, diff } from './state.js?v=1.47';
import { hurtPlayer } from './player.js?v=1.47';
import { burst, floatText, addTrauma, spawnFx } from './fx.js?v=1.47';
import { playSfx, beep } from './audio.js?v=1.47';
import { makeBomb, blast } from './hazards.js?v=1.47';
import { box, mat, dampAngle, rand, AABB } from './util.js?v=1.47';
import { kitMesh } from './sculpt.js?v=1.47';
import { keslCover, pitCover } from './barricades.js?v=1.47';
import { buildTerror, bendKnees, aimPose, relax } from './rebels.js?v=1.47';
import { TYPES, patrol, stepToward, go, finish, handPos, shootStraight, throwLob, damageEnemy, setBubble } from './enemies.js?v=1.47';

// --- SİPERLER (düşmanla birlikte kurulur/kaldırılır; modeller barricades.js) ---
function coverSpawn(e) {   // keleşli: önünde (oyuncu tarafında, +Z) telli kum torbası mevzisi; katı
    const z = e.pos.z + 1.0;
    e.cover = kitMesh(keslCover(e.idx + 1)); e.cover.position.set(e.pos.x, e.pos.y, z); G.scene.add(e.cover);   // kaya çıkıntısının üstünde de olur
    e.coverBox = new AABB(e.pos.x - 1.3, e.pos.y, z - 0.25, e.pos.x + 1.3, e.pos.y + 1.2, z + 0.25, 'solid');
    G.world.solids.push(e.coverBox);
}
function holeSpawn(e) {   // bombacı: toprak ve torba halkalı çukur
    e.cover = kitMesh(pitCover(e.idx + 1)); e.cover.position.set(e.pos.x, 0, e.pos.z); G.scene.add(e.cover);
}
function coverRemove(e) {
    if (e.cover) { G.scene.remove(e.cover); e.cover.geometry.dispose(); e.cover = null; }
    if (e.coverBox && G.world) { G.world.solids = G.world.solids.filter(a => a !== e.coverBox); e.coverBox = null; }
}

// --- KELEŞLİ ---
const BULLET_GEO = new THREE.SphereGeometry(0.07, 6, 4), BULLET_MAT = new THREE.MeshBasicMaterial({ color: '#fde047' });
function crouch(e, k) {   // k: 0 ayakta, 1 tam çömelmiş
    e.m.body.position.y = -0.72 * k;
    e.m.legL.rotation.x = -1.75 * k; e.m.legR.rotation.x = -1.35 * k; e.m.kneeL.rotation.x = 0.08 + 2.2 * k; e.m.kneeR.rotation.x = 0.08 + 2.2 * k;
    e.m.torso.rotation.x = 0.25 * k;
}
function keles(e, dt, c) {
    const S = diff();
    e.facing = dampAngle(e.facing, c.toP, 5, dt);
    if (e.st === 'idle') {   // siperde
        e.cr = Math.min(1, (e.cr ?? 1) + dt * 5); crouch(e, e.cr); e.covered = e.cr > 0.6;
        e.aim = Math.max(0, (e.aim || 0) - dt * 4); aimPose(e.m, e.aim);
        if (c.alert && c.canStart && c.d < 24) go(e, 'rise', 0.5, '!');
    } else if (e.st === 'rise') {   // ayağa kalkar, nişan alır
        e.t -= dt; e.cr = Math.max(0, e.cr - dt * 4); crouch(e, e.cr); e.covered = e.cr > 0.6;
        e.aim = Math.min(1, (e.aim || 0) + dt * 3.2); aimPose(e.m, e.aim);
        if (e.t <= 0) { go(e, 'fire', 0.9, null); e.shots = 0; e.shotT = 0; }
    } else if (e.st === 'fire') {   // seri ateş
        e.t -= dt; e.shotT -= dt; e.covered = false;
        if (e.shotT <= 0 && e.shots < 5) {
            e.shotT = 0.15; e.shots++;
            const from = handPos(e, 1.45), m = new THREE.Mesh(BULLET_GEO, BULLET_MAT);
            shootStraight(m, from, 17 * (0.9 + 0.1 * S.speed), { spread: rand(-0.06, 0.06), type: 'bullet', life: 2 });
            burst(from.clone().add(new THREE.Vector3(Math.sin(e.facing) * 0.5, 0, Math.cos(e.facing) * 0.5)), { n: 2, color: ['#fde047', '#f97316'], speed: 1.5, up: 0.5, size: 0.08, life: 0.12 });
            playSfx('hit', { rate: 2.6, vol: 0.22 });
            e.kick = 1;
        }
        e.kick = Math.max(0, (e.kick || 0) - dt * 9); aimPose(e.m, 1, e.kick);
        if (e.t <= 0) go(e, 'duck', 0.35, null);
    } else if (e.st === 'duck') {
        e.t -= dt; e.cr = Math.min(1, e.cr + dt * 4); crouch(e, e.cr); e.aim = Math.max(0, e.aim - dt * 3); aimPose(e.m, e.aim);
        if (e.t <= 0) finish(e, rand(1.6, 2.6));
    }
}
// --- BOMBACI ---
function bombaci(e, dt, c) {
    e.facing = dampAngle(e.facing, c.toP, 5, dt);
    if (e.st === 'idle') {   // çukurda: yalnızca başı görünür
        e.m.body.position.y += (-1.2 - e.m.body.position.y) * Math.min(1, dt * 8); e.covered = true;
        if (c.alert && c.canStart && c.d < 22) go(e, 'rise', 0.6, '!');
    } else if (e.st === 'rise') {
        e.t -= dt; e.m.body.position.y += (-0.45 - e.m.body.position.y) * Math.min(1, dt * 10); e.covered = false;
        e.m.armR.rotation.x = 1.4 * (1 - e.t / 0.6) - 0.5;
        if (e.t <= 0) {
            throwLob(handPos(e, 1.6), grenade(), { type: 'gren', hurtsOnHit: true, lead: 0.4, trail: ['#57534e', '#a8a29e'], onLand: at => makeBomb(at, grenade(), { fuse: 0.9 }) });
            playSfx('hit', { rate: 1.6, vol: 0.3 }); e.m.armR.rotation.x = -2.2;
            go(e, 'duck', 0.5, null);
        }
    } else if (e.st === 'duck') { e.t -= dt; if (e.t <= 0) { e.m.armR.rotation.x = 0; finish(e, rand(2.4, 3.4)); } }
}
function grenade() {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mat('#3f6212')); b.scale.y = 1.25; g.add(b);
    g.add(box(0.06, 0.06, 0.06, '#a8a29e', 0, 0.15, 0, false));
    return g;
}
// --- CANLI BOMBA ---
function canli(e, dt, c) {
    const S = diff();
    // yelekteki lambalar yanıp söner (koşarken hızlanır)
    const rate = e.st === 'run' || e.st === 'arm' ? 14 : 3;
    e.m.lights.forEach((l, i) => l.visible = Math.sin(G.time * rate + i * 3) > 0);
    if (e.st === 'idle') {
        if (!c.alert) { patrol(e, dt, 1.1 * S.speed); return; }
        if (c.d < 24 && Math.abs(c.dy) < 3) { go(e, 'run', 12, '!!'); setBubble(e, 'AAAAAAAAA!', 9); }
        else patrol(e, dt, 1.1 * S.speed);
    } else if (e.st === 'run') {   // bağırarak koşar
        e.t -= dt; e.facing = dampAngle(e.facing, c.toP, 10, dt);
        if (stepToward(e, c.toP, 5.8 * S.speed, dt)) { e.phase += dt * 14; walkPose(e.m, e.phase, 1); e.stuckT = 0; } else e.stuckT = (e.stuckT || 0) + dt;
        e.m.armL.rotation.x = -2.6 + Math.sin(G.time * 18) * 0.3; e.m.armR.rotation.x = -2.6 - Math.sin(G.time * 18) * 0.3;
        if ((e.beepT = (e.beepT || 0) - dt) <= 0) { e.beepT = 0.25; beep('mine'); }
        // yakına gelince (ya da önü kapanıp takılınca) hemen kurar; beklemez
        if (c.d < 4.2 && Math.abs(c.dy) < 2.2) { go(e, 'arm', 0.3, null); setBubble(e, null); }
        else if (e.stuckT > 0.8 && c.d < 14) { go(e, 'arm', 0.3, null); setBubble(e, null); }   // çukur ya da siper önünde takıldıysa beklemez
        if (e.t <= 0) { setBubble(e, null); finish(e, 2); }
    } else if (e.st === 'arm') {   // patlamadan hemen önce parlar
        e.t -= dt; e.m.body.scale.setScalar(1 + (0.3 - e.t) * 0.7);
        e.facing = dampAngle(e.facing, c.toP, 10, dt); stepToward(e, c.toP, 5.8 * S.speed, dt);   // kurarken de üstüne koşmaya devam eder
        if ((e.beepT -= dt) <= 0) { e.beepT = 0.06; beep('mine'); }
        if (e.t <= 0) { e.selfDet = true; blast(e.pos.clone(), 3.6); addTrauma(0.6); damageEnemy(e, 99, 'blast'); }
    }
}

const terror = (kind, name, update, extra = {}) => ({ kind: 'terror', name, hp: 4, score: 3500, arrest: true, deathText: 'YAKALANDI!', build: () => buildTerror(kind), update, ...extra });
Object.assign(TYPES, {
    keles: terror('keles', 'KELEŞLİ', keles, { still: true, score: 4000, onSpawn: coverSpawn, onRemove: coverRemove, onDeath: e => { e.covered = false; crouch(e, 0); relax(e.m); } }),
    bombaci: terror('bombaci', 'BOMBACI', bombaci, { still: true, score: 4000, tick: e => { bendKnees(e.m); e.m.elbR.rotation.x = -0.5 * Math.max(0, e.m.armR.rotation.x); e.m.elbL.rotation.x = -0.6; }, onSpawn: holeSpawn, onRemove: coverRemove, onDeath: e => { e.covered = false; e.m.body.position.y = 0; } }),
    canli: terror('canli', 'CANLI BOMBA', canli, { hp: 1, score: 5000, tick: e => { bendKnees(e.m); e.m.elbL.rotation.x = e.m.elbR.rotation.x = e.st === 'idle' ? -0.45 : -0.3; }, deathText: 'ETKİSİZ!', arrest: false,
        onDeath: e => { setBubble(e, null); if (!e.selfDet) { blast(e.pos.clone(), 2.2); } } })
});

// --- MAYINLAR ---
// list: [[x, z], ...]. Yaklaşınca (2.6 m) kurulur: bip bip hızlanır, kırmızı halka büyür; 1.4 sn sonra patlar. 18 sn sonra yerine yenisi gömülür.
export function makeMines(scene, W, list) {
    const plate = new THREE.CylinderGeometry(0.32, 0.36, 0.12, 12), pm = mat('#57534e'), knob = mat('#292524');
    const mines = list.map(([x, z]) => {
        const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
        const p = new THREE.Mesh(plate, pm); p.position.y = 0.04; g.add(p);
        const k = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 8), knob); k.position.y = 0.13; g.add(k);
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: '#ef4444' })); led.position.set(0.18, 0.12, 0); g.add(led);
        const dirt = new THREE.Mesh(new THREE.CircleGeometry(0.6, 12), new THREE.MeshLambertMaterial({ color: '#57442f', transparent: true, opacity: 0.8 })); dirt.rotation.x = -Math.PI / 2; dirt.position.y = 0.015; g.add(dirt);
        const ring = new THREE.Mesh(new THREE.RingGeometry(2.0, 2.15, 32), new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring);
        return { g, led, ring, x, z, st: 'armed', t: 0, beep: 0 };
    });
    W.mines = mines;
    W.movers.push((dt, t) => {
        if (G.state !== 'play') return;
        const p = G.player;
        mines.forEach(m => {
            if (m.st === 'armed') {
                m.led.visible = (t % 2) < 0.12;   // arada bir göz kırpar
                // her iki oyuncu da kurar (iki telefonda da aynı mayın patlar; hasar yalnızca o cihazın oyuncusuna)
                if ((G.players || [p]).some(q => q && !q.dead && Math.hypot(q.pos.x - m.x, q.pos.z - m.z) < 2.6 && q.pos.y < 1.5)) {
                    m.st = 'live'; m.t = 1.4; m.beep = 0;
                    floatText('MAYIN!', new THREE.Vector3(m.x, 1.4, m.z), '#ef4444', 0.55, 1);
                }
            } else if (m.st === 'live') {
                m.t -= dt; m.beep -= dt;
                if (m.beep <= 0) { m.beep = 0.06 + m.t * 0.16; beep('mine'); m.led.visible = !m.led.visible; }
                m.ring.material.opacity = 0.35 + Math.sin(t * 30) * 0.25; m.ring.scale.setScalar(1 + (1.4 - m.t) * 0.08);
                m.g.children[0].position.y = 0.04 + (1.4 - m.t) * 0.06;   // toprak kabarır
                if (m.t <= 0) {
                    blast(new THREE.Vector3(m.x, 0, m.z), 2.2);
                    burst(new THREE.Vector3(m.x, 0.3, m.z), { n: 14, color: ['#57442f', '#78716c', '#a8a29e'], speed: 5, up: 9, size: 0.18, life: 1 });
                    spawnFx('boom', new THREE.Vector3(m.x, 0, m.z), 2);
                    m.st = 'gone'; m.t = 18; m.g.visible = false;
                }
            } else if (m.st === 'gone') {
                m.t -= dt;
                if (m.t <= 0 && Math.hypot(p.pos.x - m.x, p.pos.z - m.z) > 8) { m.st = 'armed'; m.g.visible = true; m.ring.material.opacity = 0; m.ring.scale.setScalar(1); m.g.children[0].position.y = 0.04; }
            }
        });
    });
    return mines;
}
export { buildTerror };
