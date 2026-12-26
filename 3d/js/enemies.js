// HIRHIZ 3D: düşman çekirdeği — kayıt, güncelleme, hasar, ortak hareketler ve mermiler.
// Düşman türleri kendi dosyalarında kaydolur: gezi.js (1. bölüm), police.js (2. bölüm).
//   TYPES[skin] = { kind, name, hp, score, build(), update(e, dt, c), shieldFront?, bribable?, onSpawn? }
// Aynı anda en çok 2 düşman saldırıya geçer (adil olsun diye).
// Oyuncunun nişanlı atışı (çay paketi ya da rüşvet destesi) 1, balyoz 2 hasar verir; üstüne zıplamak hemen yener.
import * as THREE from '../vendor/three.module.min.js';
import { tr } from './i18n.js?v=1.47';
import { walkPose, nameLabel } from './models.js?v=1.47';
import { G, diff, addScore } from './state.js?v=1.47';
import { hurtPlayer, shieldBlocks, blockFx, bouncePlayer, bumpPlayer, HAMMER_REACH, COMBO } from './player.js?v=1.47';
import { burst, floatText, spawnFx, addTrauma, impact } from './fx.js?v=1.47';
import { playSfx } from './audio.js?v=1.47';
import { groundAt } from './physics.js?v=1.47';
import { layBlood, floorAt, halkSmoke } from './halk.js?v=1.47';
import { AABB, angDiff, dampAngle, textSprite, disposeSprite, canvasTex, mat, rand } from './util.js?v=1.47';

export const TYPES = {};
export const ALERT = 17, LOB_G = 16;
const MAX_ATTACKERS = 2;
// Can: türün canı (T.hp) + bölümün sertliği (levelN.js tough) + zorluk (state.js foe). Balyoz 2-2-3, atış 1, üstüne zıplama 3, el bombası 12 götürür
export const foeHp = T => Math.max(1, T.hp + (G.level.tough || 0) + diff().foe);

export function spawnEnemies(scene, list) {
    G.enemies = [];
    list.forEach(([skin, x, z, y = 0], i) => {
        const T = TYPES[skin], m = T.build();
        m.root.position.set(x, y, z);
        scene.add(m.root);
        const label = nameLabel(T.name, T.labelY || 2.45); m.root.add(label);
        const e = {
            T, kind: T.kind, skin, m, label, pos: m.root.position, home: new THREE.Vector3(x, y, z), idx: i,
            facing: T.facing || 0, phase: Math.random() * 6, hp: foeHp(T), maxHp: foeHp(T), hitAt: -99, angry: 0, dead: false, deadT: 0,
            pat: Math.random() < 0.5 ? 1 : -1, axisZ: i % 3 === 0,
            st: 'idle', t: 0, cd: rand(0.8, 2.0), steer: 0, alt: i % 2, hit: false,
            refused: 0, hurtT: 0, pop: 0, warn: null, how: null,
            ramp: i < 2 ? 1.3 : i >= 8 ? 0.9 : 1     // bölümün başında yavaş, sonra hızlanır
        };
        if (T.kind === 'duran') {   // katı engel
            e.aabb = new AABB(x - 0.35, 0, z - 0.3, x + 0.35, 1.9, z + 0.3, 'solid');
            G.world.solids.push(e.aabb);
        }
        T.onSpawn && T.onSpawn(e);
        G.enemies.push(e);
    });
}

export function clearEnemies(scene) {
    G.enemies.forEach(e => { scene.remove(e.m.root); disposeSprite(e.label); if (e.warn) disposeSprite(e.warn); if (e.bubble) disposeSprite(e.bubble); e.T.onRemove && e.T.onRemove(e); });
    if (G.world) G.world.solids = G.world.solids.filter(a => !G.enemies.some(e => e.aabb === a));
    G.enemies = [];
    G.projectiles.forEach(p => killProj(p)); G.projectiles = [];
}

const busy = e => e.st !== 'idle' && e.st !== 'stun';
// Çok oyunculu: her düşman kendisine en yakın (canlı) oyuncuyu hedef alır. Hedef, düşmanın güncellemesi süresince G.player olur;
// hurtPlayer yalnızca bu cihazın oyuncusuna işler (arkadaşın canını kendi cihazı yönetir).
export function nearestPlayer(pos) {
    const ps = G.players;
    if (!ps || ps.length < 2) return G.player;
    let best = null, bd = Infinity;
    for (const q of ps) { if (q.dead) continue; const d = Math.hypot(q.pos.x - pos.x, q.pos.z - pos.z); if (d < bd) { bd = d; best = q; } }
    return best || G.player;
}
export const isGuest = () => !!(G.net && G.net.guest);
export function updateEnemies(dt) {
    const local = G.player;
    let attackers = 0;
    for (const e of G.enemies) if (!e.dead && busy(e)) attackers++;
    try { for (const e of G.enemies) {
        if (e.dead) { updateDead(e, dt); continue; }
        if (e.kind === 'duran') continue;
        const p = G.player = nearestPlayer(e.pos);
        if (e.hurtT > 0) e.hurtT -= dt;
        if (e.cd > 0) e.cd -= dt;
        if (e.angry > 0) e.angry -= dt;
        const dx = p.pos.x - e.pos.x, dz = p.pos.z - e.pos.z;
        const c = { d: Math.hypot(dx, dz), dy: p.pos.y - e.pos.y, toP: Math.atan2(dx, dz) };
        c.alert = (c.d < (e.T.alert || ALERT) || e.angry > 0) && Math.abs(c.dy) < 4 && !p.dead;   // vurulan uzaktan da fark eder
        c.canStart = e.cd <= 0 && attackers < MAX_ATTACKERS && !(G.calm > 0);   // bölüm başı sakin süre (main.js)
        const wasBusy = busy(e);
        if (e.st === 'stun') updateStun(e, dt);
        else e.T.update(e, dt, c);
        e.T.tick && e.T.tick(e, dt, c);   // her karede (sersemken de): ör. semazen hep döner
        if (e.bubble && (e.bubbleT -= dt) <= 0) setBubble(e, null);
        if (!wasBusy && busy(e)) attackers++;
        e.m.root.rotation.y = e.facing;
        // Vurulunca gövde bir an şişer
        if (e.pop > 0) popStep(e, dt);
        // Temas can götürmez, yalnızca saldırı götürür: üstüne zıplarsa ezilir, yandan değerse gövdeler birbirini iter
        const h = e.T.height || 1.9;
        if (!p.dead && c.d < (e.T.r || 0.75) && c.dy > -1.6 && c.dy < h) {
            if (p.vel.y < -1 && c.dy > h - 0.9) { bouncePlayer(10); damageEnemy(e, 3, 'stomp'); }
            else {
                bumpPlayer(e.pos);
                if (!e.T.still && !(p.roll > 0) && e.pos.y < 0.1 && (e.st === 'idle' || e.st === 'rest')) stepToward(e, c.toP + Math.PI, 2, dt);
            }
        }
    } } finally { G.player = local; }   // hata olsa bile asıl oyuncu geri gelsin
    updateProjectiles(dt);
}

// --- ORTAK HAREKETLER (tür dosyaları kullanır) ---
export function patrol(e, dt, spd) {
    const ax = e.axisZ ? 'z' : 'x';
    const off = e.pos[ax] - e.home[ax];
    if (off > 2.5) e.pat = -1; else if (off < -2.5) e.pat = 1;
    e.pos[ax] += e.pat * spd * dt;
    const want = e.axisZ ? (e.pat > 0 ? 0 : Math.PI) : (e.pat > 0 ? Math.PI / 2 : -Math.PI / 2);
    e.facing = dampAngle(e.facing, want, 6, dt);
    e.phase += dt * 7; walkPose(e.m, e.phase, 0.7);
}
// Mesafeyi koru: yakınsa geri çekil, uzaksa yaklaş
export function keepRange(e, dt, c, near, far, spd) {
    e.facing = dampAngle(e.facing, c.toP, 5, dt);
    let moved = false;
    if (c.d < near) moved = stepToward(e, c.toP + Math.PI, spd * 0.8, dt);
    else if (c.d > far) moved = stepToward(e, c.toP, spd, dt);
    if (moved) { e.phase += dt * 7; walkPose(e.m, e.phase, 0.6); } else walkPose(e.m, e.phase, 0);
}
// Zeminden çıkmadan yürür (çukura düşmez); yürüyebildiyse true
export function stepToward(e, ang, spd, dt) {
    const nx = e.pos.x + Math.sin(ang) * spd * dt, nz = e.pos.z + Math.cos(ang) * spd * dt;
    const g = groundAt(G.world.solids, nx, nz, 0.5, 0.4);
    if (g > -0.1 && g < 0.1 && !G.world.solids.some(a => a.active && (a.type === 'wall' || a.type === 'solid') && nx > a.min.x - 0.4 && nx < a.max.x + 0.4 && nz > a.min.z - 0.4 && nz < a.max.z + 0.4)) {
        e.pos.x = nx; e.pos.z = nz; return true;
    }
    return false;
}
export function setWarn(e, txt, col) {
    if (e.warn) { e.m.root.remove(e.warn); disposeSprite(e.warn); e.warn = null; }
    if (!txt) return;
    e.warn = textSprite(txt, { size: 60, height: 0.55, color: col || (txt.includes('!') ? '#ef4444' : '#fde047'), bg: null, stroke: '#111827' });
    e.warn.position.y = (e.T.labelY || 2.45) + 0.5; e.m.root.add(e.warn);
}
// Konuşma balonu: kafanın üstünde birkaç saniye durur (saldırı değil, can götürmez)
export function setBubble(e, txt, t = 2.2) {
    if (e.bubble) { e.m.root.remove(e.bubble); disposeSprite(e.bubble); e.bubble = null; }
    if (!txt) return;
    e.bubble = textSprite(txt, { size: 40, height: 0.4, color: '#111827', bg: 'rgba(248,250,252,0.96)' });
    e.bubble.position.y = (e.T.labelY || 2.45) + 1.05; e.m.root.add(e.bubble); e.bubbleT = t;
}
export function go(e, st, t, warn) { e.st = st; e.t = t; if (warn !== undefined) setWarn(e, warn); }
export function finish(e, cd) { go(e, 'idle', 0, null); e.cd = cd * diff().fire * e.ramp * rand(0.85, 1.15); resetPose(e); }
export function resetPose(e) {
    const m = e.m;
    m.armL.rotation.set(0, 0, 0); m.armR.rotation.set(0, 0, 0); m.body.rotation.set(0, 0, 0);
}
// Sersemleme (kalkana çarpınca vb.): yıldızlar, sallanır, saldırmaz
export function stun(e, t) { resetPose(e); go(e, 'stun', t, '★ ★'); }
function updateStun(e, dt) {
    e.t -= dt;
    e.m.body.rotation.z = Math.sin(G.time * 14) * 0.15;
    if (e.warn) e.warn.material.rotation += dt * 4;
    if (e.t <= 0) { e.m.body.rotation.z = 0; finish(e, 1.2); }
}
// Oyuncu kalkanı kaldırmış ve saldırana dönükse true
export function shieldFacing(c) {
    const p = G.player;
    return p.shield && Math.abs(angDiff(p.facing, c.toP + Math.PI)) < 1.3;
}
export function midPoint(e) { return e.pos.clone().setY(e.pos.y + 1.2).lerp(G.player.pos.clone().setY(G.player.pos.y + 1.2), 0.5); }

// --- HASAR ---
// how: 'hammer' | 'ammo' (çay/rüşvet) | 'stomp'
export function damageEnemy(e, power = 2, how = 'hammer') {
    if (e.dead) return;
    if (isGuest() && !e.netKill) {   // misafir: hasara ev sahibi karar verir; burada yalnızca vuruş hissi
        if (e.kind === 'duran') { sayOnce(e, 'KIPIRDAMIYOR!', '#e5e7eb'); return; }
        if (e.hurtT > 0 && how !== 'ammo') return;
        e.hurtT = 0.25; e.pop = 1; e.hitAt = G.time;
        playSfx('hit', { vol: how === 'ammo' ? 0.35 : 0.6, rate: how === 'ammo' ? 1.4 : 1 });
        hitFeel(e, how, e.hp - power <= 0);
        return;
    }
    if (e.kind === 'duran') { sayOnce(e, 'KIPIRDAMIYOR!', '#e5e7eb'); return; }
    if (e.hurtT > 0 && how !== 'ammo') return;
    e.hp -= power; e.hurtT = 0.25; e.pop = 1; G.calm = Math.min(G.calm || 0, 0.01);   // ilk vuruş sakin süreyi bitirir
    playSfx('hit', { vol: how === 'ammo' ? 0.35 : 0.6, rate: how === 'ammo' ? 1.4 : 1 });
    if (e.hp > 0 && e.T.hurtSfx) playSfx(e.T.hurtSfx, { vol: 0.7, rate: rand(0.95, 1.08) });
    hitFeel(e, how, e.hp <= 0);
    // Balyoz hazırlanan saldırıyı keser (mermi kesmez)
    if (how !== 'ammo' && (e.st === 'wind' || e.st === 'bang' || e.st === 'aim')) finish(e, 1.0);
    e.hitAt = G.time;   // can çubuğu görünür (isaret.js)
    if (e.hp > 0) {   // ayakta kaldı: uzaktan vurulduysa da oyuncunun üstüne gelir, karşılığı gecikmez
        e.angry = 5; if (e.st === 'idle') e.cd = Math.min(e.cd, 0.8 * diff().fire);
        return;
    }
    e.dead = true; e.deadT = 0; e.how = how; setWarn(e, null); setBubble(e, null); e.label.visible = false;
    e.T.onDeath && e.T.onDeath(e);
    G.kills++;
    addScore(e.T.score || 3000);
    const bribed = (how === 'ammo' && G.level.ammo === 'bribe' && e.T.bribable) || e.T.alwaysLeave;   // tank her durumda teslim olur
    const txt = e.T.deathText || (bribed ? 'DOSYA KAPANDI!' : G.level.cry);
    floatText(txt, e.pos.clone().setY(e.pos.y + 2.5), bribed ? '#86efac' : e.T.arrest ? '#fca5a5' : '#f8fafc', 0.5);
    if (bribed) { e.leave = true; resetPose(e); e.m.armR.rotation.x = -2.6; burst(e.pos.clone().setY(e.pos.y + 2), { n: 8, color: ['#22c55e', '#16a34a'], speed: 2, up: 3 }); }
    else if (e.T.arrest) arrest(e);   // 5. bölüm: darbeci asker silahını bırakır, elleri arkadan kelepçelenir, götürülür
    else spawnFx('poof', e.pos.clone().setY(e.pos.y + 0.05), 1.6);
    playSfx(e.T.cry || 'cry', { vol: e.T.cry ? 0.8 : 0.5 });
    G.onKill && G.onKill(e);
}
const CUFF_GEO = new THREE.TorusGeometry(0.07, 0.022, 5, 10);
function arrest(e) {
    e.leave = true; e.arrested = true; resetPose(e);
    e.m.armL.rotation.set(0.55, 0, 0.35); e.m.armR.rotation.set(0.55, 0, -0.35);
    if (e.m.weapon) e.m.weapon.visible = false;
    const cm = mat('#e5e7eb');
    [-0.07, 0.07].forEach(x => { const c = new THREE.Mesh(CUFF_GEO, cm); c.position.set(x, 0.3, -0.3); c.rotation.y = Math.PI / 2; e.m.torso.add(c); });
    burst(e.pos.clone().setY(e.pos.y + 1), { n: 6, color: ['#e5e7eb', '#94a3b8'], speed: 2, up: 2, size: 0.08 });
}
// Vuruş hissi: mermi hafif, balyoz/zıplama orta, öldüren balyoz/zıplama büyük (donma + yakınlaşma + şok halkası)
function hitFeel(e, how, kill) {
    const tier = how === 'ammo' ? (kill ? 'medium' : 'small') : (kill ? 'large' : 'medium');
    impact(tier, e.pos.clone().setY(e.pos.y + 1.2), { model: e.m, from: G.player.pos, ground: e.pos });
    if (kill && how !== 'ammo') playSfx('hit', { vol: 0.5, rate: 0.6 });   // öldüren darbe: altta kalın bir gümleme
}
export function sayOnce(e, txt, col) {
    if (G.time - e.refused < 0.9) return;
    e.refused = G.time;
    floatText(txt, e.pos.clone().setY(e.pos.y + 2.7), col, 0.42);
}

// Ezil-uzan yay: önce basılır, biraz uzar, yerine oturur (bitince ölçek tam 1)
function popStep(e, dt) {
    e.pop = Math.max(0, e.pop - dt * 2.2);
    const t = (1 - e.pop) / 2.2, w = e.pop ? Math.exp(-7 * t) * Math.cos(t * 22) : 0;
    e.m.body.scale.set(1 + 0.2 * w, 1 - 0.22 * w, 1 + 0.2 * w);
}
// Ölen düşman kaybolmaz: yüzüstü yere kapaklanır, altında kan büyür (rüşvet alan ve kelepçelenen de). Tank beyaz bayrakla durur, tüter.
function updateDead(e, dt) {
    if (!e.m.root.parent || e.settled) { if (e.T.alwaysLeave && e.m.root.visible) wreckSmoke(e, dt); return; }
    if (e.pop > 0) popStep(e, dt);
    e.deadT += dt;
    if (e.T.alwaysLeave) { if (e.deadT > 1) e.settled = true; return; }
    const m = e.m, k = Math.min(1, e.deadT * 3.2), f = k * k;
    if (e.deadT <= dt) { resetArms(e); e.fallV = 0; }
    m.body.rotation.set(f * Math.PI / 2, 0, m.body.rotation.z * (1 - k)); m.body.position.y = (e.bodyY ?? (e.bodyY = m.body.position.y)) + 0.15 * f;
    if (!e.arrested) { m.armL.rotation.x = -2.3 * f; m.armL.rotation.z = 0.5 * f; m.armR.rotation.x = -1.7 * f; m.armR.rotation.z = -0.65 * f; }
    if (m.legL) { m.legL.rotation.x = 0.06 * f; m.legR.rotation.x = -0.1 * f; }
    const g = floorAt(e.pos.x, e.pos.z, e.pos.y);
    if (e.pos.y > g + 0.01) { e.fallV = (e.fallV || 0) + 20 * dt; e.pos.y = Math.max(g, e.pos.y - e.fallV * dt); }
    if (k >= 1 && e.pos.y <= g + 0.01) { e.settled = true; const h = (e.T.height || 1.9) * 0.58; layBlood(e.pos.x + Math.sin(e.m.root.rotation.y) * h, e.pos.y, e.pos.z + Math.cos(e.m.root.rotation.y) * h, 1); }
    else if (e.pos.y < -40) e.settled = true;
}
function resetArms(e) { if (!e.arrested) { e.m.armL.rotation.set(0, 0, 0); e.m.armR.rotation.set(0, 0, 0); } }
function wreckSmoke(e, dt) {
    const s = halkSmoke(); if (!s || (e.smokeT = (e.smokeT || 0) - dt) > 0) return; e.smokeT = 0.22;
    s.emit({ x: e.pos.x + rand(-0.3, 0.3), y: e.pos.y + (e.T.height || 1.9) * 0.8, z: e.pos.z + rand(-0.3, 0.3) }, { x: rand(-0.2, 0.2), y: 1.5, z: 0 }, 0.5, 2.4, 2.6, [0.05, 0.05, 0.055], 0.6, 0, 0.2);
}

// Balyoz vuruşu: önündeki düşmanlar (serinin üçüncü vuruşu çevresindekiler). p.heavy: dükkândaki ağır balyoz
export function hammerHit(point, p) {
    let hit = false;
    const C = COMBO[p.combo || 0];
    for (const e of G.enemies) {
        if (e.dead) continue;
        const dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z, d = Math.hypot(dx, dz);
        const big = p.power && p.power.hammer > 0;   // dev balyoz: menzil, açı ve güç artar
        if (d < HAMMER_REACH * C.reach * (big ? 1.7 : p.heavy ? 1.15 : 1) && Math.abs(e.pos.y - p.pos.y) < (big ? 2.2 : 1.6) && Math.abs(angDiff(p.facing, Math.atan2(dx, dz))) < Math.max(C.arc, big ? 1.6 : 0)) {
            damageEnemy(e, C.pow + (big ? 1 : 0) + (p.heavy ? 1 : 0), 'hammer'); hit = true;   // kıvılcım/parlama impact() içinde
            if (e.dead && p.combo === 2 && !p.remote && G.stats) G.stats.slam++;   // günlük görev (gunluk.js)
        }
    }
    if (hit) spawnFx('hit', point, 0.8);
    return hit;
}

// --- DÜŞMAN MERMİLERİ (tür dosyaları kullanır) ---
export function handPos(e, up = 1.6) {
    return e.pos.clone().add(new THREE.Vector3(Math.sin(e.facing) * 0.45 + Math.cos(e.facing) * 0.3, up, Math.cos(e.facing) * 0.45 - Math.sin(e.facing) * 0.3));
}
// Düz giden mermi (slogan, kurşun): mesh verilir, oyuncuya doğru gider
export function shootStraight(mesh, from, speed, { spread = 0, type = 'bullet', life = 3.2 } = {}) {
    const p = G.player;
    const to = p.pos.clone().setY(p.pos.y + 1.1).sub(from);
    to.applyAxisAngle(new THREE.Vector3(0, 1, 0), spread);
    mesh.position.copy(from); G.scene.add(mesh);
    const v = to.normalize().multiplyScalar(speed);
    if (!mesh.isSprite) mesh.lookAt(from.clone().add(v));
    G.projectiles.push({ type, mesh, pos: mesh.position, vel: v, life, ownGeo: false, update: updateStraight });
}
// Belli bir noktaya düz giden mermi (nişancı: kilitlendiği yere)
export function shootAt(mesh, from, to, speed, life = 2) {
    mesh.position.copy(from); G.scene.add(mesh);
    const v = to.clone().sub(from).normalize().multiplyScalar(speed);
    mesh.lookAt(from.clone().add(v));
    G.projectiles.push({ type: 'bullet', mesh, pos: mesh.position, vel: v, life, ownGeo: false, update: updateStraight });
}
// Kavisli atış: oyuncunun gideceği yere düşecek hız. onLand(yer noktası) düşünce çağrılır; hurtsOnHit: doğrudan çarparsa can götürür
// to: hedef nokta verilirse oyuncu yerine oraya atılır (yelpaze atışları)
export function throwLob(from, mesh, { type = 'lob', onLand = null, hurtsOnHit = true, trail = null, lead = 0.5, g = LOB_G, to = null } = {}) {
    const p = G.player, aim = to || p.pos;
    const d = Math.hypot(aim.x - from.x, aim.z - from.z), T = 0.6 + d / 13;
    const tx = aim.x + p.vel.x * T * lead, tz = aim.z + p.vel.z * T * lead;
    const gy = groundAt(G.world.solids, tx, tz, p.pos.y + 0.2);
    const ty = gy > -10 ? gy : p.pos.y;
    const vel = new THREE.Vector3((tx - from.x) / T, (ty - from.y) / T + 0.5 * g * T, (tz - from.z) / T);
    mesh.position.copy(from); G.scene.add(mesh);
    G.projectiles.push({ type, mesh, pos: mesh.position, vel, life: 4, ownGeo: false, g, onLand, hurtsOnHit, trail, update: updateLob });
}

export function hitsPlayer(p, pad = 0.55) {
    const pl = G.player;
    return !pl.dead && Math.abs(p.pos.x - pl.pos.x) < pad && Math.abs(p.pos.z - pl.pos.z) < pad && p.pos.y > pl.pos.y - 0.1 && p.pos.y < pl.pos.y + pl.h;
}
function updateStraight(p, dt) {
    for (let s = 0; s < 2; s++) {
        p.pos.addScaledVector(p.vel, dt / 2);
        if (hitsPlayer(p)) {
            if (shieldBlocks(p.pos, p.vel)) blockFx(p.pos.clone()); else hurtPlayer(p.pos);
            killProj(p); return;
        }
    }
    const g = groundAt(G.world.solids, p.pos.x, p.pos.z, p.pos.y + 0.6);
    if (p.pos.y <= g || insideSolid(p.pos)) { burst(p.pos, { n: 4, color: '#f8fafc', speed: 1.5, up: 1.5, size: 0.08 }); killProj(p); }
}
function updateLob(p, dt) {
    p.vel.y -= p.g * dt;
    p.pos.addScaledVector(p.vel, dt);
    p.mesh.rotation.x += dt * 9; p.mesh.rotation.z += dt * 4;
    if (p.trail && Math.random() < dt * 40) burst(p.pos, { n: 1, color: p.trail, speed: 0.3, up: 0.5, gravity: -0.5, size: 0.1, life: 0.5 });
    if (hitsPlayer(p, 0.6)) {
        if (shieldBlocks(p.pos, p.vel)) { blockFx(p.pos.clone()); killProj(p); return; }
        if (p.hurtsOnHit) { hurtPlayer(p.pos); killProj(p); return; }
    }
    const g = groundAt(G.world.solids, p.pos.x, p.pos.z, p.pos.y + 0.6);
    if (p.pos.y <= g) {
        p.onLand && p.onLand(new THREE.Vector3(p.pos.x, g, p.pos.z));
        playSfx('hit', { rate: 0.6, vol: 0.35 });
        killProj(p);
    } else if (p.pos.y < -5) killProj(p);
}
function insideSolid(pos) {
    for (const a of G.world.solids) {
        if (!a.active || a.type === 'wall') continue;
        if (pos.x > a.min.x && pos.x < a.max.x && pos.y > a.min.y && pos.y < a.max.y && pos.z > a.min.z && pos.z < a.max.z) return a;
    }
    return null;
}

// --- OYUNCUNUN NİŞANLI ATIŞI: çay paketi (1. bölüm) ya da rüşvet destesi (2. bölüm) ---
const AMMO = {};
function ammoMat(kind) {
    if (AMMO[kind]) return AMMO[kind];
    if (kind === 'cuffs') return (AMMO[kind] = new THREE.MeshLambertMaterial({ color: '#e5e7eb', emissive: '#334155' }));
    const tex = kind === 'tea'
        ? canvasTex(64, 32, (g) => {
            g.fillStyle = '#dc2626'; g.fillRect(0, 0, 64, 32); g.fillStyle = '#fef3c7'; g.fillRect(4, 4, 56, 24);
            g.fillStyle = '#b91c1c'; g.font = 'bold 18px Arial Black, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(tr('ÇAY'), 32, 17);
        }, { pixel: true })
        : canvasTex(64, 32, (g) => {
            g.fillStyle = '#15803d'; g.fillRect(0, 0, 64, 32); g.fillStyle = '#bbf7d0'; g.fillRect(3, 3, 58, 26);
            g.fillStyle = '#166534'; g.font = 'bold 20px Arial Black, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$100', 32, 17);
            g.fillStyle = '#facc15'; g.fillRect(28, 0, 8, 32);
        }, { pixel: true });
    return (AMMO[kind] = new THREE.MeshLambertMaterial({ map: tex }));
}
const AMMO_GEO = { tea: new THREE.BoxGeometry(0.3, 0.08, 0.2), bribe: new THREE.BoxGeometry(0.34, 0.1, 0.17), cuffs: new THREE.TorusGeometry(0.13, 0.035, 6, 12) };
export function throwAmmo(from, dir) {
    const kind = G.level.ammo;
    const m = new THREE.Mesh(AMMO_GEO[kind], ammoMat(kind)); m.position.copy(from); G.scene.add(m);
    G.projectiles.push({ type: 'ammo', kind, mesh: m, pos: m.position, vel: dir.clone().multiplyScalar(30), life: 1.6, ownGeo: false, update: updateAmmo });
}
function updateAmmo(p, dt) {
    p.mesh.rotation.y += dt * 20; p.mesh.rotation.x += dt * 7;
    for (let s = 0; s < 2; s++) {   // iki alt adım: hızlı mermi düşmanın içinden geçmesin
        p.vel.y -= 3 * dt / 2;
        p.pos.addScaledVector(p.vel, dt / 2);
        for (const e of G.enemies) {
            if (e.dead || !e.m.root.parent) continue;
            const h = e.T.height || 1.95;
            if (Math.abs(p.pos.x - e.pos.x) < 0.45 && Math.abs(p.pos.z - e.pos.z) < 0.45 && p.pos.y > e.pos.y && p.pos.y < e.pos.y + h) {
                // Kalkanlı polis: önden gelen mermiyi kalkanı durdurur
                const fromFront = Math.abs(angDiff(e.facing, Math.atan2(-p.vel.x, -p.vel.z))) < 1.2;
                if (e.covered) { sayOnce(e, 'SİPERDE! KALKINCA VUR!', '#fde047'); blockFx(p.pos.clone()); G.onAmmoHit && G.onAmmoHit(false); killProj(p); return; }   // 9. bölüm: barikatın/çukurun içinde
                if (e.kind === 'duran') sayOnce(e, 'KIPIRDAMIYOR!', '#e5e7eb');
                else if (e.T.shieldFront && fromFront && e.st !== 'stun' && e.st !== 'rest') {
                    sayOnce(e, 'KALKANLI! YANDAN VUR!', '#fde047'); blockFx(p.pos.clone()); G.onAmmoHit && G.onAmmoHit(false); killProj(p); return;
                } else damageEnemy(e, 1, 'ammo');
                ammoSplash(p); G.onAmmoHit && G.onAmmoHit(e.kind !== 'duran'); killProj(p); return;
            }
        }
        const B = G.boss;
        if (B && !B.dead && B.hitTest(p.pos)) { if (!isGuest()) B.onAmmo && B.onAmmo(p); ammoSplash(p); killProj(p); return; }
        const a = insideSolid(p.pos);
        if (a) { if (a.type === 'brick') G.onBrickHit && G.onBrickHit(a, 'ammo'); ammoSplash(p); killProj(p); return; }
    }
    if (p.pos.y < -5) killProj(p);
}
function ammoSplash(p) {
    const col = { tea: ['#14532d', '#78350f', '#dc2626'], bribe: ['#22c55e', '#16a34a', '#bbf7d0'], cuffs: ['#e5e7eb', '#94a3b8', '#fde047'] }[p.kind];
    burst(p.pos, { n: 7, color: col, speed: 2.5, up: 2.5, size: 0.08, life: 0.5 });
}

export function killProj(p) {
    if (p.dead) return;
    p.dead = true;
    G.scene.remove(p.mesh);
    if (p.mesh.isSprite) disposeSprite(p.mesh); else if (p.mesh.geometry && p.ownGeo !== false) p.mesh.geometry.dispose?.();
}

function updateProjectiles(dt) {
    for (const p of G.projectiles) {
        if (p.dead) continue;
        p.life -= dt;
        if (p.life <= 0) { killProj(p); continue; }
        p.update(p, dt);
    }
    G.projectiles = G.projectiles.filter(p => !p.dead);
}
export { mat };
