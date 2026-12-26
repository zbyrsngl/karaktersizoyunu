// HIRHIZ 3D — 5. bölüm canavarı HOCA: beyaz takkeli, uzun cübbeli, ak sakallı, bastonlu; yaşına göre çok çevik.
// Kovalar, yana kaçar, raflara ve hareketli platformlara zıplar. Yürürken bastonuyla mermileri çeler: asıl hasarı saldırıya hazırlanırken ve
// saldırıdan sonra soluklanırken alır (★ ★). Saldırılar: 1 DOLAR yaylımı · baston darbesi (dalga) · bastonla hücum · havadan çakılma ·
// son evrede yukarıdan yağan dev tesbih taneleri. Üç evre: her evrede hızlanır.
import * as THREE from '../vendor/three.module.min.js';
import { G, diff, toast, addScore } from './state.js?v=1.47';
import { playSfx, playVoice, talking, beep } from './audio.js?v=1.47';
import { burst, floatText, spawnFx, addTrauma, bossHit } from './fx.js?v=1.47';
import { hurtPlayer, bumpPlayer, blockFx, flingPlayer } from './player.js?v=1.47';
import { makeRing, blast } from './hazards.js?v=1.47';
import { walkPose } from './models.js?v=1.47';
import { groundAt, moveBody } from './physics.js?v=1.47';
import { mat, textSprite, disposeSprite, dampAngle, clamp, rand } from './util.js?v=1.47';
import { ARENA } from './world.js?v=1.47';
import { showBossBar, setBossBar } from './boss_core.js?v=1.47';
import { buildFeto, volley, sayBismillah, TILT } from './boss_feto.js?v=1.47';
import { layBlood, halkSmoke } from './halk.js?v=1.47';

const TOP = 1.95, GR = 30, BODY = { r: 0.4, h: 1.9 };
function build() {
    const m = buildFeto(), CUB = '#26312b', TRIM = '#b9964a', cub = mat(CUB), h = m.head, t = m.torso;
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.5, 0.68, 28, 1), cub); skirt.position.y = 0.44; skirt.castShadow = true; m.body.add(skirt);
    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.022, 6, 32), mat(TRIM)); hem.rotation.x = Math.PI / 2; hem.position.y = 0.11; m.body.add(hem);
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.315, 0.345, 0.66, 28), cub); robe.position.y = 0.28; robe.castShadow = true; t.add(robe);
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.62, 0.05), mat('#f1ede2')); sash.position.set(0, 0.27, 0.325); t.add(sash); [-0.09, 0.09].forEach(x => { const s = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.64, 0.06), mat(TRIM)); s.position.set(x, 0.27, 0.33); t.add(s); });
    [m.armL, m.armR].forEach(a => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 0.44, 16), cub); c.position.y = -0.2; c.castShadow = true; a.add(c); const k = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.016, 5, 18), mat(TRIM)); k.rotation.x = Math.PI / 2; k.position.y = -0.41; a.add(k); });
    // takke: örgülü beyaz kubbe ve bant; ak sakal ve bıyık
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.222, 24, 12, 0, 6.2832, 0, 1.45), mat('#f7f5ee')); cap.scale.set(1, 0.95, 1.03); cap.position.set(0, 0.36, -0.005); cap.castShadow = true; h.add(cap);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.224, 0.222, 0.085, 28, 1, true), mat('#ece7d8')); band.position.set(0, 0.39, -0.005); h.add(band); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, d = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 5), mat(TRIM)); d.position.set(Math.cos(a) * 0.226, 0.39, Math.sin(a) * 0.226 - 0.005); h.add(d); }
    const bm = mat('#f0eee8'); for (let r = 0; r < 4; r++) for (let i = 0; i < 7 - r; i++) { const a = (i - (6 - r) / 2) * 0.36, s = new THREE.Mesh(new THREE.SphereGeometry(0.066 - r * 0.005, 8, 6), bm); s.scale.set(1, 1.35, 0.8); s.position.set(Math.sin(a) * (0.17 - r * 0.028), 0.125 - r * 0.068, Math.cos(a) * 0.165 + 0.015 - r * 0.006); h.add(s); }
    [-1, 1].forEach(s => { const q = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), bm); q.scale.set(1.5, 0.55, 0.7); q.position.set(s * 0.05, 0.193, 0.195); q.rotation.z = -s * 0.3; h.add(q); });
    m.brows.forEach(b => b.scale.set(1.15, 1.2, 1)); m.root.scale.setScalar(1.12); return m;
}
const phaseOf = b => b.hp > b.maxHp * 0.66 ? 1 : b.hp > b.maxHp * 0.33 ? 2 : 3;

export function spawnHoca(scene, pos) {
    const m = build(); m.root.position.copy(pos); scene.add(m.root); const hp = Math.max(28, Math.round(44 * diff().boss));
    const b = {
        m, root: m.root, pos: m.root.position, name: 'HOCA', hp, maxHp: hp, dead: false, deadT: 0, home: pos.clone(), vel: new THREE.Vector3(), grounded: true, facing: 0, st: 'talk', t: 0, cd: 1.2, phase: 0, hurtT: 0, ph: 1, dodgeCd: 0, hopCd: 1, side: 1, sideT: 0, n: 0, rain: [], bubble: null, stars: null, land: null,
        update: dt => update(b, dt),
        hitTest: p => Math.abs(p.x - b.pos.x) < 0.6 && Math.abs(p.z - b.pos.z) < 0.6 && p.y > b.pos.y && p.y < b.pos.y + TOP + 0.25,
        onHammer: p => damage(b, 2, p, 'hammer'), onAmmo: p => damage(b, 1, p.pos, 'ammo'), onBlast: p => damage(b, 5, p, 'blast'),
        onRemove: () => clean(b),
        reset: () => { clean(b); b.hp = b.maxHp; b.ph = 1; b.pos.copy(b.home); b.vel.set(0, 0, 0); b.cd = 1.5; rest(b); setBossBar(b); }
    };
    const dur = playVoice('hasret') || 2.5; b.t = Math.min(4, dur + 0.3);   // HIRHIZ konuşur, HOCA bekler
    b.bubble = textSprite('Hocam gel, bu hasret bitsin!', { size: 40, height: 0.42, color: '#111827', bg: 'rgba(248,250,252,0.96)' }); b.bubble.position.set(0, 2.6, 0); G.player.m.root.add(b.bubble);
    toast('BÖLÜM SONU CANAVARI: HOCA!', 2600, '#fca5a5'); G.boss = b; b.forceDefeat = () => { if (!b.dead) defeat(b); }; showBossBar(b); return b;
}
function drop(s) { if (s) { s.parent && s.parent.remove(s); disposeSprite(s); } return null; }
function clean(b) { b.bubble = drop(b.bubble); b.stars = drop(b.stars); b.rain.forEach(r => { G.scene.remove(r.ring); r.ball && G.scene.remove(r.ball); }); b.rain = []; if (b.land) { G.scene.remove(b.land); b.land = null; } }
function rest(b) { const m = b.m; m.armL.rotation.set(0, 0, 0); m.armR.rotation.set(-0.45, 0, 0); m.body.rotation.set(0, 0, 0); m.body.position.y = 0; m.cash.visible = false; b.st = 'move'; b.stars = drop(b.stars); }
const say = (b, s, c = '#fde047') => floatText(s, b.pos.clone().setY(b.pos.y + TOP + 0.6), c, 0.55, 0.9);
const RING = new THREE.RingGeometry(0.84, 1, 36).rotateX(-Math.PI / 2), ringOf = (at, r, col = '#ef4444') => { const o = new THREE.Mesh(RING, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false })); o.position.copy(at); o.position.y += 0.08; o.scale.setScalar(r); G.scene.add(o); return o; };
const inside = v => { v.x = clamp(v.x, -ARENA.hw + 1, ARENA.hw - 1); v.z = clamp(v.z, ARENA.z1 + 1, ARENA.z0 - 1.5); return v; };
// Hedef noktaya kavisli sıçrayış (h: tepe payı)
function hop(b, at, h = 1.2) {
    const dy = at.y - b.pos.y, up = Math.max(dy, 0) + h, vy = Math.sqrt(2 * GR * up), T = (vy + Math.sqrt(Math.max(0, vy * vy - 2 * GR * dy))) / GR; b.vel.set((at.x - b.pos.x) / T, vy, (at.z - b.pos.z) / T); b.grounded = false; b.air = true; return T;
}
// Çıkılacak raf: b'nin zıplayabileceği yükseklikte, hedefe en yakın olan
function pickShelf(b, to, minUp = 0.9) {
    let best = null, bs = 1e9; for (const a of G.world.solids) {
        if (!a.active || (a.type !== 'shelf' && a.type !== 'solid') || a.max.z > ARENA.z0 || a.max.y < 0.4) continue; const up = a.max.y - b.pos.y; if (up < minUp || up > 3.9) continue;
        const x = clamp(to.x, a.min.x + 0.5, a.max.x - 0.5), z = clamp(to.z, a.min.z + 0.5, a.max.z - 0.5), own = Math.hypot(x - b.pos.x, z - b.pos.z); if (own > 13) continue; const s = Math.hypot(x - to.x, z - to.z) + Math.abs(a.max.y - to.y) * 2.2 + own * 0.15; if (s < bs) { bs = s; best = new THREE.Vector3(x, a.max.y, z); }
    } return best;
}
function start(b, st, t, txt) { b.st = st; b.t = b.T = t; if (txt) say(b, txt, '#ef4444'); }
function tired(b, t) { start(b, 'tired', t); b.m.armL.rotation.set(0.3, 0, 0.2); b.stars = drop(b.stars); b.stars = textSprite('★ ★', { size: 60, height: 0.5, color: '#fde047', bg: null, stroke: '#111827' }); b.stars.position.y = TOP + 0.45; b.m.root.add(b.stars); }

function update(b, dt) {
    const p = G.player, m = b.m, S = diff(), sp = (1 + (b.ph - 1) * 0.17) * S.speed; if (b.hurtT > 0) b.hurtT -= dt; m.root.visible = !(b.hurtT > 0 && Math.floor(b.hurtT * 14) % 2 === 0);
    if (b.dead) {   // yüzüstü kapaklanır, altında kan
        b.deadT += dt; const f = Math.min(1, b.deadT * 2.2); m.body.rotation.x = f * f * Math.PI / 2; m.body.position.y = 0.2 * f; m.armL.rotation.x = -2.2 * f; m.armR.rotation.x = -1.6 * f; b.vel.set(0, b.vel.y - GR * dt, 0); moveBody({ pos: b.pos, vel: b.vel, ...BODY }, dt, G.world.solids); if (b.pos.y < -6) b.pos.copy(b.home);
        if (f >= 1 && !b.bled) { b.bled = true; layBlood(b.pos.x + Math.sin(b.facing) * 1.1, b.pos.y, b.pos.z + Math.cos(b.facing) * 1.1, 1.3); }
        if (b.deadT > 3 && !b.reported) { b.reported = true; G.onBossDefeated && G.onBossDefeated(); } return;
    }
    const dx = p.pos.x - b.pos.x, dz = p.pos.z - b.pos.z, d = Math.hypot(dx, dz), toP = Math.atan2(dx, dz), dy = p.pos.y - b.pos.y; if (b.reply && !talking()) { b.reply = false; sayBismillah(b, TOP, 0); }   // HIRHIZ'ın sözü (12 sn) bitince karşılık verir
    b.t -= dt; b.dodgeCd -= dt; b.hopCd -= dt; b.sideT -= dt; let vx = 0, vz = 0, want = toP;
    switch (b.st) {
        case 'talk': m.armL.rotation.x = -0.5 + Math.sin(G.time * 3) * 0.2; if (b.t <= 0) { b.bubble = drop(b.bubble); rest(b); b.reply = true; } break;
        case 'move': {
            b.cd -= dt; if (b.air) break;
            // kaçış: oyuncu balyozu kaldırınca ya da bomba yaklaşınca geri/yana sıçrar
            if (b.dodgeCd <= 0 && b.grounded && ((p.swing > 0 && d < 3.2 && Math.abs(dy) < 2) || (d < 1.7 && Math.abs(dy) < 1.2))) { b.dodgeCd = 2.6 - b.ph * 0.4; if (Math.random() < 0.45 + b.ph * 0.12) { const a = toP + Math.PI + rand(-0.9, 0.9), at = inside(new THREE.Vector3(b.pos.x + Math.sin(a) * 5, b.pos.y, b.pos.z + Math.cos(a) * 5)); at.y = Math.max(0, groundAt(G.world.solids, at.x, at.z, b.pos.y + 0.5)); hop(b, at, 0.8); say(b, 'HOP!'); break; } }
            if (b.grounded && b.hopCd <= 0 && !p.dead) {
                if (dy > 0.8 && d < 16) { const at = pickShelf(b, p.pos, 0.8); if (at) { hop(b, at, 1.1); b.hopCd = 1.1; say(b, 'HOP!'); break; } }
                else if (dy > -0.5 && b.cd > 0.8 && b.ph > 1 && Math.random() < 0.35) { const at = pickShelf(b, new THREE.Vector3(b.pos.x + rand(-8, 8), 3.4, b.pos.z + rand(-8, 8)), 1.2); b.hopCd = 4; if (at) { hop(b, at, 1.1); break; } }
                else b.hopCd = 0.6;
            }
            if (b.sideT <= 0) { b.sideT = rand(1.2, 2.6); b.side = Math.random() < 0.5 ? -1 : 1; }
            { const v = (d > 11 ? 5 : 3.3) * sp, a = d > 6.5 ? toP + b.side * 0.35 : d < 2.6 ? toP + Math.PI : toP + b.side * 1.35; vx = Math.sin(a) * v; vz = Math.cos(a) * v; if (dy < -0.8 && d < 9) { vx = Math.sin(toP) * v; vz = Math.cos(toP) * v; } }
            if (b.cd <= 0 && b.grounded && !p.dead && d < 34) {
                b.n++; const same = Math.abs(dy) < 1.4, opts = d < 4.2 && same ? ['slam', 'slam', 'dash'] : d < 12 && same ? ['dash', 'leap', 'volley'] : ['leap', 'volley']; if (b.ph === 3) opts.push('rain'); if (d < 9 && b.ph > 1) opts.push('leap'); let k = opts[Math.floor(Math.random() * opts.length)]; if (k === b.last && opts.length > 1) k = opts[(opts.indexOf(k) + 1) % opts.length]; b.last = k; const q = S.fire * (1.1 - b.ph * 0.1);
                if (k === 'slam') start(b, 'slamW', 0.62 * q, sayBismillah(b, TOP, 14) ? null : 'HOOOP!'); else if (k === 'dash') { start(b, 'dashW', 0.6 * q, '!'); playSfx('hit', { rate: 0.7, vol: 0.4 }); } else if (k === 'volley') { start(b, 'volW', 0.5 * q, 'AL!'); m.cash.visible = true; } else if (k === 'rain') start(b, 'rainW', 0.9 * q, 'YA ALLAH!'); else { start(b, 'leapW', 0.5 * q, 'YUKARIDAN!'); }
            }
        } break;
        case 'slamW': m.armR.rotation.x = -0.45 - 2.5 * (1 - Math.max(0, b.t) / b.T); m.body.position.y = -0.07; if (b.t <= 0) { wave(b, 9); m.armR.rotation.x = -0.6; if (b.ph === 3 && !b.twice) { b.twice = true; start(b, 'slamW', 0.42 * S.fire); } else { b.twice = false; tired(b, 1.25 - b.ph * 0.12); } } break;
        case 'volW': m.armL.rotation.x = 1.2 * (1 - Math.max(0, b.t) / b.T); if (b.t <= 0) { volley(b); m.armL.rotation.x = -1.6; m.cash.visible = false; if (b.ph > 1 && !b.twice) { b.twice = true; start(b, 'volW', 0.38 * S.fire); m.cash.visible = true; } else { b.twice = false; tired(b, 0.8); } } break;
        case 'dashW': m.body.rotation.x = 0.3; m.armR.rotation.x = 0.7; b.dir = toP; if (b.t <= 0) { start(b, 'dash', 0.62); b.hitWall = false; playSfx('boom', { rate: 1.9, vol: 0.35 }); } break;
        case 'dash': { want = b.dir; m.body.rotation.x = 0.45; m.armR.rotation.x = -1.5; const v = 14.5 * Math.min(1.25, sp); vx = Math.sin(b.dir) * v; vz = Math.cos(b.dir) * v; const s = halkSmoke(); if (s) s.emit({ x: b.pos.x, y: b.pos.y + 0.2, z: b.pos.z }, { x: 0, y: 0.6, z: 0 }, 0.5, 1.7, 0.7, [0.3, 0.29, 0.27], 0.4, 0, 1); if (b.t <= 0 || b.hitWall) { if (b.hitWall) { addTrauma(0.3); playSfx('hit', { rate: 0.5, vol: 0.8 }); say(b, 'GÜM!'); } m.body.rotation.x = 0; tired(b, (b.hitWall ? 1.9 : 1.15) - b.ph * 0.1); } } break;
        case 'leapW': m.body.position.y = -0.14 * (1 - Math.max(0, b.t) / b.T); if (b.t <= 0) { const at = inside(new THREE.Vector3(p.pos.x + p.vel.x * 0.4, 0, p.pos.z + p.vel.z * 0.4)); at.y = Math.max(0, groundAt(G.world.solids, at.x, at.z, p.pos.y + 0.4)); hop(b, at, 3.4); b.land = ringOf(at, 2.3); b.st = 'leap'; m.armR.rotation.x = -2.9; playSfx('hit', { rate: 1.4, vol: 0.4 }); } break;
        case 'leap': if (b.land) b.land.material.opacity = 0.5 + 0.4 * Math.sin(G.time * 24); if (!b.air) { if (b.land) { G.scene.remove(b.land); b.land = null; } blast(b.pos.clone(), 2.2); wave(b, 6.5); m.armR.rotation.x = -0.6; tired(b, 1.35 - b.ph * 0.12); } break;
        case 'rainW': m.armL.rotation.x = m.armR.rotation.x = -2.9; if (b.t <= 0) { for (let i = 0; i < 7; i++) { const at = inside(new THREE.Vector3(p.pos.x + (i ? rand(-6, 6) : 0), 0, p.pos.z + (i ? rand(-6, 6) : 0))); at.y = Math.max(0, groundAt(G.world.solids, at.x, at.z, 9)); b.rain.push({ at, t: 1.1 + i * 0.22, ring: ringOf(at, 1.7), ball: null }); } rest(b); b.cd = 1.4; } break;
        case 'tired': m.body.rotation.x = 0.22 + Math.sin(G.time * 9) * 0.05; if (b.stars) b.stars.material.rotation += dt * 3; if (b.t <= 0) { rest(b); b.cd = (1.5 - b.ph * 0.35) * S.fire + rand(0, 0.4); } break;
    }
    // fizik: yükselirken rafların altından geçer, inerken üstüne basar
    if (!b.air) { b.vel.x = vx; b.vel.z = vz; } b.vel.y = Math.max(b.vel.y - GR * dt, -26); const up = b.vel.y > 0, sol = up ? G.world.solids.filter(a => a.type === 'wall' || a.type === 'ground') : G.world.solids, was = b.vel.x * b.vel.x + b.vel.z * b.vel.z;
    const res = moveBody({ pos: b.pos, vel: b.vel, ...BODY }, dt, sol); b.grounded = res.grounded; if (res.grounded && !up) b.air = false; if (res.wallHit && was > 1) { b.hitWall = true; if (b.st === 'move' && b.grounded && b.hopCd <= 0) { const at = inside(new THREE.Vector3(b.pos.x + Math.sin(toP) * 3.4, 0, b.pos.z + Math.cos(toP) * 3.4)); at.y = Math.max(0, groundAt(G.world.solids, at.x, at.z, b.pos.y + 3)); if (at.y - b.pos.y < 3.8) { hop(b, at, 1); b.hopCd = 0.8; } } } if (b.pos.y < -6) { b.pos.copy(b.home); b.vel.set(0, 0, 0); b.air = false; }
    b.facing = dampAngle(b.facing, want, b.st === 'dash' ? 20 : 7, dt); m.root.rotation.y = b.facing;
    if (b.st === 'move' || b.st === 'dash') { const v = Math.hypot(vx, vz), arm = m.armR.rotation.x, al = m.armL.rotation.x; b.phase += dt * (3 + v * 1.7); walkPose(m, b.phase, b.air ? 0.3 : v > 0.2 ? 0.9 : 0); m.armR.rotation.x = b.st === 'dash' ? arm : -0.45; if (b.air) { m.armL.rotation.x = -2; m.legL.rotation.x = -0.7; m.legR.rotation.x = 0.5; } }
    const raised = b.st === 'slamW' || b.st === 'leap' || b.st === 'rainW' || b.st === 'dash'; m.cane.rotation.x = b.st === 'dash' ? -0.2 : raised ? 0 : -(TILT + m.armR.rotation.x); if (b.spin > 0) { b.spin -= dt; m.cane.rotation.z = b.spin * 40; } else m.cane.rotation.z = 0;
    const angry = b.ph > 1 || raised; m.brows.forEach((q, i) => { q.rotation.z = (i ? -1 : 1) * (angry ? 0.38 : -0.12); }); m.mouth.scale.y = 0.018 * (raised || b.st === 'talk' ? 3 : 1);
    for (let i = b.rain.length - 1; i >= 0; i--) {   // dev tesbih taneleri
        const r = b.rain[i]; r.t -= dt; r.ring.material.opacity = 0.5 + 0.4 * Math.sin(G.time * 18 + i); if (r.t < 0.6 && !r.ball) { r.ball = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), mat('#7a1f12')); r.ball.castShadow = true; G.scene.add(r.ball); } if (r.ball) r.ball.position.set(r.at.x, r.at.y + 0.4 + Math.max(0, r.t) * 26, r.at.z);
        if (r.t <= 0) { G.scene.remove(r.ring); G.scene.remove(r.ball); b.rain.splice(i, 1); blast(r.at, 1.8); }
    }
    if (!p.dead && Math.abs(dx) < 0.8 && Math.abs(dz) < 0.8 && b.st !== 'talk') { const head = b.pos.y + TOP; if (p.vel.y < 0 && p.pos.y > head - 0.5 && p.pos.y < head + 0.5) { flingPlayer(b.pos, 12); damage(b, 2, b.pos.clone().setY(head), 'stomp'); } else if (p.pos.y < head - 0.5 && p.pos.y > b.pos.y - 1.7) { if (b.st === 'dash') hurtPlayer(b.pos, { knock: 11 }); else bumpPlayer(b.pos); } }   // değmek can götürmez, hücum götürür
}
function wave(b, speed) { const at = b.pos.clone().add(new THREE.Vector3(Math.sin(b.facing) * 0.8, 0, Math.cos(b.facing) * 0.8)); makeRing(at, { speed: speed * diff().speed, maxR: 13 }); burst(at.clone().setY(at.y + 0.1), { n: 16, color: ['#d6d3d1', '#a8a29e', '#fde047'], speed: 5, up: 2.5, size: 0.15, life: 0.5 }); playSfx('hit', { rate: 0.5, vol: 0.8 }); addTrauma(0.35); }

function damage(b, n, point, how) {
    if (b.dead || b.st === 'talk') return; if (b.hurtT > 0 && how !== 'ammo') return;
    if (how === 'ammo' && b.st === 'move' && !b.air && Math.random() < 0.55 + b.ph * 0.08) { b.spin = 0.25; blockFx(b.pos.clone().setY(b.pos.y + 1.2)); if (G.time - (b.blockT || 0) > 0.8) { b.blockT = G.time; say(b, 'ÇELDİ!', '#93c5fd'); } return; }   // bastonla çeler
    b.hp -= n; b.hurtT = how === 'ammo' ? 0.12 : 0.55; setBossBar(b); playSfx('hit', { rate: 0.85, vol: 0.9 }); addTrauma(how === 'ammo' ? 0.08 : 0.4); bossHit(b, how !== 'ammo'); const at = b.pos.clone().setY(b.pos.y + 1.4); spawnFx('pow', at, 1.2); burst(at, { n: 10, color: ['#26312b', '#fde047', '#f7f5ee'], speed: 4, up: 4 });
    const ph = phaseOf(b); if (b.hp > 0 && ph > b.ph) { b.ph = ph; playVoice('yaallah'); say(b, 'YA ALLAH!', '#ef4444'); addTrauma(0.4); clean(b); rest(b); b.cd = 0.5; const s = pickShelf(b, new THREE.Vector3(-b.pos.x, 4, -424 - b.pos.z), 1); if (s) hop(b, s, 1.4); else makeRing(b.pos.clone(), { speed: 8, maxR: 11 }); }   // yeni evre: yüksek bir rafa çekilir
    if (b.hp <= 0) defeat(b);
}
function defeat(b) {
    b.dead = true; b.deadT = 0; clean(b); b.air = false; b.m.cash.visible = false; b.m.body.rotation.set(0, 0, 0); b.m.armL.rotation.set(0, 0, 0.3); b.m.armR.rotation.set(0, 0, -0.3); b.m.cane.rotation.set(0, 0, 0); addScore(26000); const c = b.pos.clone();
    [-2, 2].forEach((x, i) => spawnFx('confetti', c.clone().add(new THREE.Vector3(x, 3.2, 0)), 2, 0.3 + i * 0.3)); burst(c.clone().setY(c.y + 1.3), { n: 30, color: ['#e30a17', '#ffffff', '#a3e635', '#26312b'], speed: 7, up: 8, size: 0.2, life: 1.2 }); playSfx('boom', { vol: 0.9 }); addTrauma(0.9);
    floatText('HASRET BİTTİ!', c.clone().setY(c.y + 3.6), '#fde047', 0.8, 2.5); G.projectiles.forEach(p => { if (p.type === 'dollar1') p.life = 0; });
}
