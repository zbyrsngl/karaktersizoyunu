// HIRHIZ 3D: 11. bölüm canavarı TRAFO KEDİSİ: elektrik çarpmış dev sokak kedisi. Tüyleri diken diken, gövdesi cereyanlı.
//   Şarjlıyken balyoz işlemez (vuranı geri iter, can götürmez), atışın azı işler. KEDİ IŞIĞIN PEŞİNDEN ATLAR: atlamaya hazırlanırken (kuyruk sokumunu
//   sallar) fener dolu bir trafoya tutulursa oraya atlar → KISA DEVRE: birkaç saniye serilir, asıl hasarı o zaman alır. Trafo sonra yeniden dolar.
//   Işık tutulmazsa oyuncunun üstüne atlar (hedef halkası, iniş dalgası); inince kısa süre soluklanır, o arada da hasar alır.
//   Saldırılar: pençe · atlayış · işaretli yerlere yıldırım · kuyruk savurma (dibinde duranı da vurur) · evre geçişinde portale çıkıp cereyanlı yumak atma (balyozla vurulan yumak kediye geri uçar).
//   Üç evre; sonuncuda acil ışıklar da söner. Yenilince zarar görmez: elektriği boşalır, avuç içi kadar yavru kedi olur (outro.js kediOutro).
// İki kişilik: kararları ev sahibi verir, durumlar net.js 'bs' alanıyla misafire gider (netState / netApply).
import * as THREE from '../vendor/three.module.min.js';
import { G, diff, toast, addScore } from './state.js?v=1.50';
import { playSfx, beep, meow, growl, catHiss, zap, shortCircuit, musicRate } from './audio.js?v=1.50';
import { burst, floatText, spawnFx, addTrauma, bossHit, groundRing } from './fx.js?v=1.50';
import { hurtPlayer, flingPlayer } from './player.js?v=1.50';
import { makeRing, addHazard } from './hazards.js?v=1.50';
import { isGuest } from './enemies.js?v=1.50';
import { textSprite, disposeSprite, dampAngle, damp, angDiff, clamp, rand } from './util.js?v=1.50';
import { ARENA } from './world.js?v=1.50';
import { showBossBar, setBossBar } from './boss_core.js?v=1.50';
import { halkSmoke } from './halk.js?v=1.50';
import { arc, glow, flash, hold, voltDisc, BLUE, HOT } from './elektrik.js?v=1.50';
import { torchList, setYard, setTorch } from './fener.js?v=1.50';
import { TRAFOS, TR } from './karanlik.js?v=1.50';
import { buildKedi, poseKedi } from './kedi_model.js?v=1.50';

const V = new THREE.Vector3(), W = new THREE.Vector3(), LEN = 1.35, RAD = 0.95, TOP = 2.75;   // gövde: önden arkaya yarı boy, yarıçap, baş yüksekliği
const PERCH = { y: 8.75, z: ARENA.z1 - 4 };   // portalin üstü (karanlik.js merkez)
const STATES = ['talk', 'prowl', 'swipeW', 'swipe', 'wiggle', 'leap', 'land', 'boltW', 'spinW', 'spin', 'climb', 'yarn', 'short', 'wake'];
const tempo = b => musicRate([1, 1.12, 1.2, 1.3][b.dead ? 0 : b.ph]);
const phaseOf = b => b.hp > b.maxHp * 0.667 ? 1 : b.hp > b.maxHp * 0.334 ? 2 : 3;
const soft = b => b.st === 'short' || b.st === 'land' || b.st === 'wake';   // balyozun işlediği anlar
const mine = () => G.players ? G.players.find(q => !q.remote) || G.player : G.player;
// Canı yalnız bu cihazın oyuncusu kaybeder: canavar o an arkadaşa dönük olsa da yakındaki kendi oyuncumuz denenir
function hitMine(test, from, knock) { const was = G.player, p = mine(); G.player = p; try { if (!p.dead && test(p)) hurtPlayer(from, { knock }); } finally { G.player = was; } }

export function spawnKedi(scene, pos) {
    const m = buildKedi(); scene.add(m.root); m.root.position.set(0, PERCH.y, PERCH.z);
    const hp = Math.max(24, Math.round(38 * diff().boss));
    const b = {
        m, root: m.root, pos: m.root.position, name: 'TRAFO KEDİSİ', hp, maxHp: hp, dead: false, deadT: 0, home: pos.clone(), facing: 0, st: 'talk', t: 2.6, T: 2.6, cd: 1.4, ph: 1, hurtT: 0, side: 1, sideT: 0, back: 0, n: 0, seq: 0, data: [], combo: 0, charge: 1, lure: -1, lureT: -9, hint: 0, last: '', mark: null, stars: null, bubble: null,
        tr: TRAFOS.map(([x, z]) => trafoLamp(scene, x, z)),
        update: dt => update(b, dt),
        hitTest: p => p.y > b.pos.y && p.y < b.pos.y + TOP + 0.2 && bodyDist(b, p) < RAD,
        onHammer: p => hammered(b, p), guestHammer: () => { if (!soft(b) && b.st !== 'talk') shock(b, mine()); }, onAmmo: p => damage(b, b.st === 'short' || b.st === 'land' ? 1 : 0.34, p.pos, 'ammo'), onBlast: p => damage(b, b.st === 'short' ? 6 : 3, p, 'blast'),
        onRemove: () => { clean(b); b.tr.forEach(t => t.remove()); setTorch(1); setYard(0); musicRate(1); },
        reset: () => { clean(b); const go2 = b.ph > 1; Object.assign(b, { hp: b.maxHp * (go2 ? 0.66 : 1), ph: go2 ? 2 : 1, charge: 1, combo: 0, cd: 1.6, lure: -1 });   // ikinci evreye geçilmişse baştan değil, oradan sürer
            b.pos.copy(b.home); b.tr.forEach(t => { t.wait = 0; }); enter(b, 'prowl', 2); setBossBar(b); setTorch(1); setYard(0.07); tempo(b); },
        netState: () => [b.seq, STATES.indexOf(b.st), b.ph, ...b.data], netApply: a => { if (!a || a[0] === b.seq || b.dead) return; b.seq = a[0]; if (a[2] !== b.ph) { b.ph = a[2]; tempo(b); } begin(b, STATES[a[1]], a.slice(3)); }
    };
    setYard(0.07); tempo(b); b.bubble = textSprite('Gel pisi pisi... AMAN!', { size: 40, height: 0.42, color: '#111827', bg: 'rgba(248,250,252,0.96)' }); b.bubble.position.set(0, 2.6, 0); mine().m.root.add(b.bubble);
    meow(1, 0.3); setTimeout(() => growl(1.3, 0.9), 700);
    toast('BÖLÜM SONU CANAVARI: TRAFO KEDİSİ!', 2600, '#fca5a5'); G.boss = b; b.forceDefeat = () => { if (!b.dead) defeat(b); }; showBossBar(b); return b;
}
// --- TRAFO LAMBASI: yeşil: dolu (kedi çekilebilir), sönük kırmızı: boşaldı, doluyor ---
const LG = new THREE.SphereGeometry(0.13, 14, 10);
function trafoLamp(scene, x, z) {
    const g = new THREE.Group(), bulb = new THREE.Mesh(LG, new THREE.MeshBasicMaterial({ color: '#36ff7a', fog: false })), ring = new THREE.Mesh(new THREE.RingGeometry(1.95, 2.12, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe14d', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    g.position.set(x, 0, z); bulb.position.set(0, 2.18, TR.d / 2 + 0.02); ring.position.y = 0.06; g.add(bulb, ring); scene.add(g);
    const t = { x, z, wait: 0, lit: 0, tick: Math.random(), pos: new THREE.Vector3(x, 0, z), ready: () => t.wait <= 0,
        update(dt, hot) {
            if (t.wait > 0 && (t.wait -= dt) <= 0) zap(0.4, 0.3);
            t.lit = damp(t.lit, hot ? 1 : 0, 14, dt); const ok = t.ready(); bulb.material.color.set(ok ? (Math.floor(G.time * 2) % 2 ? '#36ff7a' : '#1fae52') : Math.floor(G.time * 5) % 2 ? '#ff3b2f' : '#4a0f0c'); ring.material.opacity = 0.9 * t.lit; ring.scale.setScalar(1 + 0.05 * Math.sin(G.time * 14));
            if ((t.tick -= dt) <= 0) { t.tick = 0.1; const s = halkSmoke(); if (ok) { if (Math.random() < 0.1 + t.lit * 0.6) { const a = -0.7 + Math.floor(Math.random() * 2) * 0.7; arc(V.set(x + a, 2.5, z), W.set(x + a + 0.7, 2.5, z), { life: 0.1, w: 0.03 + t.lit * 0.02, amp: 0.25 }); } glow(V.set(x, 2.2, z + TR.d / 2 + 0.1), 0.8 + t.lit, [0.15, 1, 0.4], 0.11, 0.5); } else if (s && t.wait > 3) s.emit(V.set(x + rand(-0.5, 0.5), 2.1, z), W.set(0.2, 1.5, 0), 0.5, 2, 1.8, [0.05, 0.05, 0.06], 0.6, 0, 0.3); }
        },
        remove() { scene.remove(g); bulb.material.dispose(); ring.geometry.dispose(); ring.material.dispose(); } };
    return t;
}
// Noktanın gövdeye (kuyruk sokumundan başa uzanan doğru) yatay uzaklığı
function bodyDist(b, p) { const s = Math.sin(b.facing), c = Math.cos(b.facing), dx = p.x - b.pos.x, dz = p.z - b.pos.z, k = clamp(dx * s + dz * c, -LEN * 0.9, LEN * 1.15); return Math.hypot(dx - s * k, dz - c * k); }
function drop(s) { if (s) { s.parent && s.parent.remove(s); disposeSprite(s); } return null; }
function clean(b) { b.bubble = drop(b.bubble); b.stars = drop(b.stars); if (b.mark) { b.mark.remove(); b.mark = null; } }
const say = (b, s, c = '#fde047', k = 0.55) => floatText(s, b.pos.clone().setY(b.pos.y + TOP + 0.7), c, k, 1.1);
const inside = v => { v.x = clamp(v.x, -ARENA.hw + 2, ARENA.hw - 2); v.z = clamp(v.z, ARENA.z1 + 2, ARENA.z0 - 2.5); return v; };
// Trafo kutularının içinden geçmez
function slide(b, pad = 0.95) { for (const [x, z] of TRAFOS) { const hx = TR.w / 2 + pad, hz = TR.d / 2 + pad, dx = b.pos.x - x, dz = b.pos.z - z; if (Math.abs(dx) < hx && Math.abs(dz) < hz) { if (hx - Math.abs(dx) < hz - Math.abs(dz)) b.pos.x = x + Math.sign(dx || 1) * hx; else b.pos.z = z + Math.sign(dz || 1) * hz; } } }

// --- DURUMLAR ---
// enter: ev sahibi yeni duruma geçer ve bildirir; begin: durumu başlatır (misafirde de)
function enter(b, st, t, ...more) { b.seq = (b.seq + 1) % 100000; begin(b, st, [Math.round(t * 100) / 100, ...more.map(v => Math.round(v * 100) / 100)]); }
function begin(b, st, d) {
    const was = b.st; b.st = st; b.data = d; b.t = b.T = d[0]; if (b.mark && st !== 'leap') { b.mark.remove(); b.mark = null; } if (st !== 'short') b.stars = drop(b.stars);
    if (was === 'talk') b.bubble = drop(b.bubble); if (st === 'boltW') b.cast = false; if (was === 'boltW' && !b.cast && isGuest()) { b.cast = true; strikes(b, G.player); }   // misafir: ev sahibi büyüyü bitirdi
    switch (st) {
        case 'swipeW': beep('swing'); say(b, '!', '#ef4444'); break;
        case 'swipe': {
            const a = b.facing, w = d[1] || 1; playSfx('hit', { rate: 1.5, vol: 0.4 }); beep('swing'); catHiss(0.5, 0.35);
            for (let i = -1; i < 2; i++) { const q = a - w * 0.9, r = a + w * 0.9, k = 2.9 + i * 0.35; V.set(b.pos.x + Math.sin(q) * k, 1.5 + i * 0.25, b.pos.z + Math.cos(q) * k); W.set(b.pos.x + Math.sin(r) * k, 0.7 + i * 0.2, b.pos.z + Math.cos(r) * k); arc(V, W, { life: 0.2, w: 0.08, amp: 0.25 }); }
            flash(V.set(b.pos.x + Math.sin(a) * 2.5, 1.2, b.pos.z + Math.cos(a) * 2.5), BLUE, 60, 0.2); hitMine(p => { const dx = p.pos.x - b.pos.x, dz = p.pos.z - b.pos.z; return Math.hypot(dx, dz) < 3.9 && Math.abs(angDiff(a, Math.atan2(dx, dz))) < 1.05 && p.pos.y < 1.7; }, b.pos, 9); break;
        }
        case 'wiggle': growl(b.t, 0.8, 74, 21); if (b.hint < 2) { b.hint++; toast('KEDİ IŞIĞA ATLAR: FENERİ TRAFOYA TUT!', 2000, '#7dd3fc'); } break;
        case 'leap': {   // d: [süre, hedef x, z, trafo (-1 yok), tepe]
            b.from = b.pos.clone(); b.to = new THREE.Vector3(d[1], d[3] >= 0 ? TR.h : 0, d[2]); b.lure = d[3]; b.arcH = d[4]; b.facing = Math.atan2(b.to.x - b.pos.x, b.to.z - b.pos.z); meow(0.8, 0.42); playSfx('hit', { rate: 0.6, vol: 0.5 });
            if (d[3] < 0) { b.mark = b.mark || voltDisc(G.scene, b.to, 2.4); } break;
        }
        case 'land': {
            const tame = d[1]; addTrauma(0.5); playSfx('boom', { rate: 1.2, vol: 0.7 }); groundRing(b.pos, { r: 4.5, color: '#93c5fd', life: 0.4 }); makeRing(b.pos.clone(), { speed: 7 * (0.85 + 0.15 * diff().speed), maxR: 5.5 + b.ph }); flash(V.copy(b.pos).setY(1), BLUE, 110, 0.35);
            hitMine(p => Math.hypot(p.pos.x - b.pos.x, p.pos.z - b.pos.z) < 2.5 && p.pos.y < 1.3, b.pos, 10); if (tame) say(b, '★', '#fde047'); break;
        }
        case 'boltW': catHiss(1, b.t); say(b, 'FSSSS!', '#93c5fd'); break;
        case 'spinW': growl(b.t, 0.7, 110, 32); say(b, '!', '#ef4444'); break;
        case 'spin': beep('swing'); zap(0.8, 0.45); break;
        case 'climb': b.from = b.pos.clone(); b.to = new THREE.Vector3(d[1], PERCH.y, PERCH.z); b.arcH = 3; meow(1, 0.36); say(b, 'MIRNAV!', '#93c5fd'); setYard(b.ph === 3 ? 0.012 : 0.045); if (b.ph === 3) { setTorch(0.6); toast('IŞIKLAR SÖNDÜ!', 1500, '#93c5fd'); } break;
        case 'yarn': b.shots = d[1]; b.shotT = 0.5; break;
        case 'short': {   // d: [süre, trafo]
            const t = b.tr[d[1]]; b.charge = 0; shortCircuit(); addTrauma(0.9); setTorch(0.35); setTimeout(() => setTorch(1), 700); toast('KISA DEVRE! ŞİMDİ VUR!', 1900, '#fde047');
            if (t) { t.wait = 13; const c = V.set(t.x, TR.h + 0.5, t.z).clone(); for (let i = 0; i < 9; i++) { const a = i * 0.7; arc(c, W.set(c.x + Math.cos(a) * rand(1.5, 3.5), rand(0.2, 4.5), c.z + Math.sin(a) * rand(1.5, 3.5)), { life: rand(0.25, 0.6), w: 0.09, amp: 0.6, fork: true, col: i % 2 ? BLUE : HOT }); } flash(c, HOT, 260, 0.6); glow(c, 9, HOT, 0.25, 1); spawnFx('boom', c, 2.2); burst(c, { n: 26, color: ['#fef08a', '#fde047', '#f8fafc', '#fb923c'], speed: 8, up: 9, size: 0.09, life: 1.1 }); const out = Math.atan2(-t.x, ARENA.cz - t.z); b.pos.set(t.x + Math.sin(out) * 3.1, 0, t.z + Math.cos(out) * 3.1); b.facing = out + 0.6; }
            b.stars = textSprite('★ ★ ★', { size: 60, height: 0.6, color: '#fde047', bg: null, stroke: '#111827' }); b.stars.position.y = 2.3; b.root.add(b.stars); setTimeout(() => G.boss === b && b.st === 'short' && meow(0.8, 0.55), 500); break;
        }
        case 'wake': b.charge = 0.4; catHiss(0.9, 0.5); say(b, 'FSSS!', '#93c5fd'); break;
        case 'prowl': if (was === 'wake') { zap(0.9, 0.4); addTrauma(0.3); groundRing(b.pos, { r: 5, color: '#7dd3fc', life: 0.4 }); const q = mine(); if (!q.dead && bodyDist(b, q.pos) < 2.6) shock(b, q, false); } break;   // yeniden şarj oldu: dibindekini iter, can götürmez
    }
}
// Atlanacak yer: fener dolu bir trafoya tutuluyorsa orası, yoksa oyuncunun gideceği yer
function lookLight(b) {
    let best = -1, bs = 0.26; for (const t of torchList()) b.tr.forEach((q, i) => { if (!q.ready()) return; V.set(q.x - t.p.x, 0, q.z - t.p.z); const d = V.length(); if (d > 32 || d < 1.5) return; const a = Math.abs(angDiff(Math.atan2(t.d.x, t.d.z), Math.atan2(V.x, V.z))) - Math.min(0.2, 1.2 / d); if (a < bs) { bs = a; best = i; } });
    if (best >= 0) { b.lure = best; b.lureT = G.time; } return best;
}
function choose(b, p, d, off) {   // sıradaki saldırı
    const S = diff(), q = (1.12 - b.ph * 0.09) * S.fire, near = d < 4, o = [];
    if (near) o.push('swipe', 'swipe', 'spin', 'pounce'); else if (d < 9) o.push('pounce', 'pounce', 'bolt', 'swipe'); else o.push('pounce', 'bolt', 'bolt');
    if (b.back > 0.8) o.splice(0, 9, 'spin'); if (b.n > 2 && !b.sinceP) b.sinceP = 0; b.sinceP = (b.sinceP || 0) + 1; if (b.sinceP > 2) o.splice(0, 9, 'pounce');   // ışık numarası sık sık denenebilsin
    let k = o[Math.floor(Math.random() * o.length)]; if (k === b.last && o.some(x => x !== k)) k = o.find(x => x !== k); b.last = k; b.n++;
    if (k === 'swipe') { b.combo = b.ph > 1 ? 2 : 1; enter(b, 'swipeW', (near ? 0.55 : 0.75) * q, 1); }
    else if (k === 'spin') enter(b, 'spinW', 0.62 * q);
    else if (k === 'bolt') enter(b, 'boltW', 0.75 * q);
    else { b.sinceP = 0; b.combo = b.ph; enter(b, 'wiggle', [0, 1.5, 1.25, 1.1][b.ph] * (0.6 + 0.4 * S.fire)); }
}
function strikes(b, p) {   // işaretli yerlere yıldırım
    const n = 3 + b.ph; for (let i = 0; i < n; i++) { const at = inside(new THREE.Vector3(p.pos.x + (i ? rand(-6, 6) : p.vel.x * 0.35), 0, p.pos.z + (i ? rand(-6, 6) : p.vel.z * 0.35))); strike(at, 0.95 + i * 0.17); }
}
function strike(at, warn) {
    const R = 1.55, D = voltDisc(G.scene, at, R), h = { kind: 'strike', pos: at, r: R, t: warn + 0.45, max: warn + 0.45, done: false };
    h.update = dt => {
        h.t -= dt; const el = h.max - h.t; if (el < warn) { D.set(0.12 * el / warn, 0.35 + 0.6 * Math.abs(Math.sin(el * (8 + el * 9))), dt); return; }
        if (!h.done) { h.done = true; const p = G.player; V.set(at.x, 0.1, at.z); for (let i = 0; i < 3; i++) arc(W.set(at.x + rand(-1.5, 1.5), 15, at.z + rand(-1.5, 1.5)), V, { life: 0.28, w: 0.16 - i * 0.04, amp: 0.9, fork: true }); flash(V.set(at.x, 1.4, at.z), BLUE, 150, 0.35); glow(V, 4.5, BLUE, 0.18, 1); zap(clamp(1.2 - Math.hypot(p.pos.x - at.x, p.pos.z - at.z) / 26, 0.1, 1), 0.35); playSfx('boom', { rate: 1.7, vol: 0.35 }); burst(V.set(at.x, 0.2, at.z), { n: 7, color: ['#dbeafe', '#93c5fd', '#fde047'], speed: 5, up: 5, size: 0.07, life: 0.5 }); addTrauma(0.12); if (!p.dead && p.pos.y < 2 && Math.hypot(p.pos.x - at.x, p.pos.z - at.z) < R + 0.1) hurtPlayer(at, { knock: 8 }); }
        D.set(clamp(h.t / 0.4, 0, 1), 0, dt);
    };
    h.remove = () => D.remove(); addHazard(h);
}
// Cereyanlı yumak: portalden düşer, zıplaya zıplaya oyuncuya doğru yuvarlanır
let yarnG = null, yarnM = null;
function yarnMesh() {
    if (!yarnG) { const pts = []; for (let i = 0; i < 420; i++) { const a = i * 0.21, q = Math.sin(i * 0.031) * 1.45; pts.push(new THREE.Vector3(Math.cos(a) * Math.cos(q), Math.sin(q) * Math.cos(i * 0.017) + Math.sin(a) * 0.25, Math.sin(a) * Math.cos(q)).normalize().multiplyScalar(0.5)); } yarnG = [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 700, 0.045, 4), new THREE.SphereGeometry(0.49, 18, 12)]; yarnM = new THREE.MeshLambertMaterial({ color: '#e0344a', emissive: '#3a0d3a' }); }
    const g = new THREE.Group(); yarnG.forEach(q => { const o = new THREE.Mesh(q, yarnM); o.castShadow = true; g.add(o); }); return g;
}
function yarn(b, p) {
    const m = yarnMesh(), a = b.pos.clone(), lead = 0.5, to = inside(new THREE.Vector3(p.pos.x + p.vel.x * lead + rand(-1.2, 1.2), 0, p.pos.z + p.vel.z * lead)), r = 0.55; a.y += 1.6; a.z += 1; m.position.copy(a); G.scene.add(m);
    const dir = Math.atan2(to.x - a.x, to.z - a.z), sp = 6.1 * (0.85 + 0.15 * diff().speed), T = 1.0, d0 = Math.max(1, Math.hypot(to.x - a.x, to.z - a.z) - 5), v = new THREE.Vector3(Math.sin(dir) * d0 / T, (r - a.y) / T + 0.5 * 24 * T, Math.cos(dir) * d0 / T), h = { kind: 'yarn', pos: m.position, r, v, t: 4.4, spark: 0, down: false };
    h.update = dt => {
        h.t -= dt; if (h.back) { home(b, h, dt); return; } if (h.down) for (const q of G.players || [G.player]) {   // balyozla vurulan yumak kediye geri uçar
            if (q.dead || !(q.swing > 0) || q.pos.y > 1.6) continue; const ax = m.position.x - q.pos.x, az = m.position.z - q.pos.z; if (Math.hypot(ax, az) > 2.5 || Math.abs(angDiff(q.facing, Math.atan2(ax, az))) > 1.3) continue;
            h.back = true; h.t = 2.4; playSfx('hit', { rate: 1.2, vol: 0.9 }); addTrauma(0.25); spawnFx('hit', m.position.clone(), 1.2); floatText('GERİ GÖNDERDİN!', m.position.clone().setY(2), '#86efac', 0.42); return;
        }
        v.y -= 24 * dt; m.position.addScaledVector(v, dt); m.rotation.x += dt * 11; m.rotation.z += dt * 3; const q = G.player, c = m.position;
        if (c.y < r) { c.y = r; if (!h.down) { h.down = true; v.set(Math.sin(dir) * sp, 0, Math.cos(dir) * sp); } v.y = 4.2; playSfx('hit', { rate: 1.3, vol: 0.25 }); }
        if (h.down && h.t > 2.6 && !q.dead) { const w = Math.atan2(q.pos.x - c.x, q.pos.z - c.z), k = Math.atan2(v.x, v.z), n = k + clamp(angDiff(k, w), -0.45 * dt, 0.45 * dt); v.x = Math.sin(n) * sp; v.z = Math.cos(n) * sp; }   // önce hafifçe döner
        if ((h.spark -= dt) <= 0) { h.spark = 0.07; const e = rand(0, 6.28); arc(c, V.set(c.x + Math.cos(e) * 0.95, Math.max(0.05, c.y + rand(-0.6, 0.6)), c.z + Math.sin(e) * 0.95), { life: 0.09, w: 0.035, amp: 0.2 }); if (Math.random() < 0.4) glow(c, 1.7, BLUE, 0.09, 0.5); }
        if (Math.abs(c.x) > ARENA.hw - 0.6 && h.down) v.x *= -1, c.x = clamp(c.x, -ARENA.hw + 0.6, ARENA.hw - 0.6); if (h.down && c.z > ARENA.z0 - 0.6) h.t = 0;
        if (!q.dead && Math.hypot(q.pos.x - c.x, q.pos.z - c.z) < r + 0.42 && q.pos.y < c.y + r && q.pos.y + 1.7 > c.y - r) { hurtPlayer(c.clone().setY(0), { knock: 8 }); h.t = 0; }
    };
    h.remove = () => { flash(m.position, BLUE, 60, 0.2); burst(m.position, { n: 9, color: ['#e0344a', '#93c5fd'], speed: 3, up: 3, size: 0.09, life: 0.5 }); G.scene.remove(m); }; addHazard(h); beep('swing');
}

function home(b, h, dt) {   // geri dönen yumak
    const c = h.pos; V.copy(b.pos).setY(b.pos.y + 1.4).sub(c); const l = V.length(); if (b.dead) { h.t = 0; return; } if (l < 1.4) { h.t = 0; if (!isGuest()) damage(b, 3, c.clone(), 'blast'); return; } c.addScaledVector(V, Math.min(1, 19 * dt / l)); if (Math.random() < 0.5) glow(c, 2, HOT, 0.12, 0.6);
}

function update(b, dt) {
    const p = G.player, m = b.m, S = diff(), host = !isGuest(), sp = (0.92 + b.ph * 0.13) * S.speed; if (b.hurtT > 0) b.hurtT -= dt; b.t -= dt;
    if (b.dead) { dying(b, dt); return; }
    const dx = p.pos.x - b.pos.x, dz = p.pos.z - b.pos.z, d = Math.hypot(dx, dz), toP = Math.atan2(dx, dz), off = Math.abs(angDiff(b.facing, toP)), end = b.t <= 0 && host, P = { walk: 0, crouch: 0, wiggle: 0, arch: 0, paw: 0, spread: 0, jaw: 0, pupil: 0.45, ears: 0, lie: 0, sit: 0, look: 0, tail: 0 };
    b.tr.forEach((t, i) => t.update(dt, b.st === 'wiggle' && b.lure === i && G.time - b.lureT < 0.4));
    let turn = 0;
    switch (b.st) {
        case 'talk': {   // portalin üstünde: önce yalnız gözleri görünür, sonra aşağı atlar
            P.sit = 1; P.pupil = 0.2; P.look = angDiff(0, toP); b.charge = damp(b.charge, b.t < 1.3 ? 1 : 0.05, 5, dt); b.facing = 0; if (end) enter(b, 'leap', 0.95, b.home.x, b.home.z, -1, 3); break;
        }
        case 'prowl': {   // çevresinde dolanır, gözü oyuncuda
            if (b.sideT <= 0) { b.sideT = rand(1.4, 2.8); b.side = Math.random() < 0.5 ? -1 : 1; } b.sideT -= dt;
            const v = (d > 11 ? 5.6 : 3.4) * sp, a = d > 8 ? toP + b.side * 0.4 : d < 3.4 ? toP + b.side * 1.9 : toP + b.side * 1.25; b.vx = damp(b.vx || 0, Math.sin(a) * v, 5, dt); b.vz = damp(b.vz || 0, Math.cos(a) * v, 5, dt);
            if (host) { b.pos.x += b.vx * dt; b.pos.z += b.vz * dt; } const s = Math.hypot(b.vx, b.vz); b.facing = dampAngle(b.facing, d < 4 ? toP : Math.atan2(b.vx, b.vz), 5, dt); P.walk = Math.min(1, s / 3.4); P.look = clamp(angDiff(b.facing, toP), -1.1, 1.1); P.crouch = 0.25; P.ears = 0.3; b.speed = s;
            b.back = d < 3.2 && off > 1.5 ? b.back + dt : Math.max(0, b.back - dt); b.cd -= dt; if (host && !p.dead && (b.cd <= 0 || b.back > 0.9)) choose(b, p, d, off); break;
        }
        case 'swipeW': { const k = 1 - Math.max(0, b.t) / b.T; b.facing = dampAngle(b.facing, toP, 7, dt); if (d > 2.7 && host) { const v = 5 * sp * dt; b.pos.x += Math.sin(toP) * v; b.pos.z += Math.cos(toP) * v; P.walk = 0.7; b.speed = 4; } P.paw = k; P.side = b.data[1] || 1; P.jaw = 0.4; P.ears = 1; P.pupil = 0.2; if (end) enter(b, 'swipe', 0.26, b.data[1] || 1); break; }
        case 'swipe': P.paw = -1; P.side = b.data[1] || 1; P.jaw = 0.7; P.ears = 1; if (end) { if (--b.combo > 0) enter(b, 'swipeW', 0.34 * S.fire, -(b.data[1] || 1)); else again(b, 1.0); } break;
        case 'wiggle': {   // yere siner, arkasını sallar; gözbebekleri ışıkla büyür
            const lit = lookLight(b), k = 1 - Math.max(0, b.t) / b.T; P.crouch = 1; P.wiggle = 1; P.ears = -0.4; P.pupil = lit >= 0 ? 1 : 0.8; const t = lit >= 0 ? b.tr[lit].pos : p.pos, a = Math.atan2(t.x - b.pos.x, t.z - b.pos.z); b.facing = dampAngle(b.facing, a, lit >= 0 ? 9 : 5, dt); P.tail = 1;
            if (lit >= 0 && b.said !== b.seq) { b.said = b.seq; say(b, 'IŞIK!', '#fde047'); }
            if (lit < 0 && b.pos.y < 1) { if (!b.mark) b.mark = voltDisc(G.scene, p.pos, 2.4); const q = inside(W.set(p.pos.x + p.vel.x * 0.3, 0, p.pos.z + p.vel.z * 0.3)); [b.mark.d, b.mark.e].forEach(o => { o.position.x = q.x; o.position.z = q.z; }); b.mark.set(0, 0.25 + 0.5 * k * Math.abs(Math.sin(G.time * 13)), dt); } else if (b.mark) b.mark.set(0, 0, dt);
            if (end) { const ok = b.lure >= 0 && G.time - b.lureT < 0.45 && b.tr[b.lure].ready(), q = ok ? b.tr[b.lure].pos : inside(W.set(p.pos.x + p.vel.x * 0.3, 0, p.pos.z + p.vel.z * 0.3)); if (b.mark) { b.mark.remove(); b.mark = null; } enter(b, 'leap', clamp(Math.hypot(q.x - b.pos.x, q.z - b.pos.z) / 16, 0.62, 1.0), q.x, q.z, ok ? b.lure : -1, 2.6); } break;
        }
        case 'climb': case 'leap': {
            const k = clamp(1 - b.t / b.T, 0, 1); if (host || Math.hypot(b.to.x - b.pos.x, b.to.z - b.pos.z) > 0.1) { b.pos.lerpVectors(b.from, b.to, k); b.pos.y += 4 * b.arcH * k * (1 - k); } P.spread = Math.sin(k * Math.PI); P.jaw = 0.6; P.ears = 0.8; P.pupil = 0.9; b.pitch = (0.5 - k) * 0.9; if (b.mark) b.mark.set(0.25 * k, 0.4 + 0.5 * Math.abs(Math.sin(G.time * 20)), dt);
            if (end) { b.pitch = 0; b.pos.copy(b.to); if (b.st === 'climb') enter(b, 'yarn', b.ph === 3 ? 4.9 : 4.3, b.ph === 3 ? 4 : 3); else if (b.lure >= 0) { b.sinceP = 0; enter(b, 'short', 4.3 - b.ph * 0.2, b.lure); } else enter(b, 'land', [0, 1.25, 1.05, 0.95][b.ph], 0); } break;
        }
        case 'land': { b.pitch = 0; const k = 1 - Math.max(0, b.t) / b.T; P.crouch = 0.9 - k * 0.5; P.jaw = 0.5 + 0.2 * Math.sin(G.time * 12); P.ears = 0.2; P.pupil = 0.6; b.charge = damp(b.charge, 0.35, 8, dt); b.facing = dampAngle(b.facing, toP, 2, dt);
            if (end) { b.charge = 1; if (--b.combo > 0 && !p.dead) enter(b, 'wiggle', [0, 1, 0.95, 0.85][b.ph] * (0.6 + 0.4 * S.fire)); else again(b, 1.2); } break; }
        case 'boltW': { const k = 1 - Math.max(0, b.t) / b.T; P.arch = k; P.jaw = 0.8 * k; P.ears = 1; P.pupil = 0.15; P.tail = 2; b.facing = dampAngle(b.facing, toP, 4, dt); if (Math.random() < dt * 26 * k) { const a = rand(0, 6.28); arc(V.set(b.pos.x, 2.4, b.pos.z), W.set(b.pos.x + Math.cos(a) * 2.6, rand(0.5, 5), b.pos.z + Math.sin(a) * 2.6), { life: 0.14, w: 0.06, amp: 0.4, fork: true }); } if (end) { b.cast = true; strikes(b, p); enter(b, 'prowl', 9); b.cd = (1.9 - b.ph * 0.2) * S.fire; } else if (b.t <= 0 && !host && !b.cast) { b.cast = true; strikes(b, p); } break; }
        case 'spinW': P.crouch = 0.6; P.tail = 2; P.ears = 1; P.jaw = 0.3; if (end) enter(b, 'spin', 0.62); break;
        case 'spin': {   // elektrikli kuyruk yere yakın süpürür: üstünden zıplanır
            const k = clamp(1 - b.t / b.T, 0, 1); turn = k * Math.PI * 2 * (b.side || 1); P.crouch = 0.5; P.tail = 3; if (k > 0.12 && k < 0.9) { const a = b.facing + turn + Math.PI; arc(V.set(b.pos.x + Math.sin(a) * 1.4, 0.7, b.pos.z + Math.cos(a) * 1.4), W.set(b.pos.x + Math.sin(a) * 3.9, 0.45, b.pos.z + Math.cos(a) * 3.9), { life: 0.12, w: 0.08, amp: 0.25 }); if (!b.hit) hitMine(q => { const ok = Math.hypot(q.pos.x - b.pos.x, q.pos.z - b.pos.z) < 3.9 && q.pos.y < 0.85; if (ok) b.hit = true; return ok; }, b.pos, 10); }
            if (end) { b.hit = false; b.back = 0; again(b, 1.1); } break;
        }
        case 'yarn': {   // portalin üstünde: yumak atar; ışıkla trafoya ya da süre dolunca üstüne iner
            P.crouch = 0.5; P.look = 0; b.facing = dampAngle(b.facing, clamp(toP, -0.9, 0.9), 6, dt); b.shotT -= dt; P.side = b.shots % 2 ? 1 : -1; P.paw = b.shotT < 0.25 ? 1 : b.shotT > 0.6 ? -0.6 : 0; P.tail = 1; P.pupil = 0.7; if (b.shots > 0 && b.shotT <= 0) { b.shots--; b.shotT = b.ph === 3 ? 1.0 : 1.2; if (!p.dead) yarn(b, p); } if (end) { b.combo = 1; enter(b, 'wiggle', 1.35 * (0.6 + 0.4 * S.fire)); } break;
        }
        case 'short': P.lie = 1; P.jaw = 0.45; P.pupil = 0.95; P.ears = -1; if (b.stars) b.stars.material.rotation += dt * 3; b.soot = 1; if (Math.random() < dt * 5) { const s = halkSmoke(); s && s.emit(V.set(b.pos.x + rand(-1, 1), 1, b.pos.z + rand(-1, 1)), W.set(0, 1.4, 0), 0.4, 1.8, 1.5, [0.07, 0.07, 0.08], 0.5, 0, 0.3); } if (end) enter(b, 'wake', 0.75); break;
        case 'wake': P.arch = 0.7; P.ears = 1; P.jaw = 0.6; b.charge = damp(b.charge, 1, 5, dt); if (end) { b.charge = 1; again(b, 0.9); } break;
    }
    b.soot = b.st === 'short' ? 1 : damp(b.soot || 0, 0, 0.7, dt);
    if (b.pos.y < 0.5 && b.st !== 'leap' && b.st !== 'climb') { inside(b.pos); slide(b); b.pos.y = damp(b.pos.y, 0, 12, dt); }
    m.root.rotation.y = b.facing + turn; m.body.rotation.x = damp(m.body.rotation.x, b.pitch || 0, 14, dt);
    if (b.charge > 0.05) aura(b, dt); poseKedi(m, P, dt, { charge: b.charge, soot: b.soot || 0, speed: b.speed || 0, blink: b.hurtT > 0 });
    if (b.st === 'talk' || b.st === 'climb' || b.st === 'yarn' || (b.st === 'leap' && b.pos.y > 1.3)) return;
    body(b);
}
const again = (b, cd) => { b.cd = cd * (1.25 - b.ph * 0.15) * diff().fire + rand(0, 0.35); enter(b, 'prowl', 9); };
// Gövdesine değmek can götürmez, iter; tepesine basan savrulur (yalnız serilmişken ya da soluklanırken hasar verir)
function body(b) {
    if (!isGuest() && soft(b) && G.players) for (const q of G.players) if (q.remote && !q.dead && q.vel.y < -1 && bodyDist(b, q.pos) < RAD && q.pos.y > b.pos.y + 0.8 && q.pos.y < b.pos.y + 2.4) damage(b, 2, b.pos.clone().setY(1.5), 'stomp');   // arkadaş üstüne bastı
    const p = mine(); if (p.dead || p.roll > 0) return; const d = bodyDist(b, p.pos), top = b.st === 'short' ? 1.5 : 2.35; if (d > RAD || p.pos.y > b.pos.y + top) return;
    if (p.vel.y < -1 && p.pos.y > b.pos.y + top - 0.7) { const was = G.player; G.player = p; flingPlayer(b.pos, 12); G.player = was; if (b.st === 'short' || b.st === 'land') { if (!isGuest()) damage(b, 2, b.pos.clone().setY(top), 'stomp'); } else shock(b, p); return; }
    const s = Math.sin(b.facing), c = Math.cos(b.facing), dx = p.pos.x - b.pos.x, dz = p.pos.z - b.pos.z, k = clamp(dx * s + dz * c, -LEN * 0.9, LEN * 1.15), nx = dx - s * k, nz = dz - c * k, l = Math.hypot(nx, nz) || 1, q = RAD - d;
    p.pos.x = clamp(p.pos.x + (nx || 1) / l * q, -ARENA.hw + 0.4, ARENA.hw - 0.4); p.pos.z = clamp(p.pos.z + nz / l * q, ARENA.z1 + 0.4, Math.max(ARENA.z0 - 0.4, p.pos.z));
}
function aura(b, dt) {   // cereyan: tüylerden tüylere kıvılcım, çevreye mavi ışık
    hold(V.copy(b.pos).setY(b.pos.y + 0.45).clone(), BLUE, 20 * b.charge); if ((b.spark = (b.spark || 0) - dt) > 0) return; b.spark = rand(0.05, 0.14) / Math.max(0.3, b.charge);
    const s = Math.sin(b.facing), c = Math.cos(b.facing), at = (v, k, h) => { const a = rand(-1, 1); return v.set(b.pos.x + s * k + c * a * 0.7, b.pos.y + h, b.pos.z + c * k - s * a * 0.7); }; arc(at(V, rand(-1.6, 1.2), rand(1.5, 2.5)), at(W, rand(-1.8, 1.8), rand(0.9, 2.9)), { life: 0.1, w: 0.04, amp: 0.3 });
    if (Math.random() < 0.16) arc(at(V, rand(-1, 1), 0.8), W.set(V.x + rand(-1.3, 1.3), 0.04, V.z + rand(-1.3, 1.3)), { life: 0.12, w: 0.045, amp: 0.3 }); if (Math.random() < 0.12) zap(0.16, 0.12);
}
function shock(b, p, tell = true) {   // şarjlı kediye balyozla ya da ayakla vurdu: geri savrulur, can gitmez
    const dx = p.pos.x - b.pos.x, dz = p.pos.z - b.pos.z, l = Math.hypot(dx, dz) || 1; p.vel.x = dx / l * 9; p.vel.z = dz / l * 9; p.vel.y = Math.max(p.vel.y, 5); p.grounded = false; p.slow = Math.max(p.slow, 0.5); V.copy(b.pos).setY(b.pos.y + 1.4); arc(V, W.copy(p.pos).setY(p.pos.y + 1.2), { life: 0.22, w: 0.09, amp: 0.4, fork: true }); flash(W, BLUE, 90, 0.25); zap(1, 0.3); addTrauma(0.25);
    if (tell && G.time - (b.shockT ?? -9) > 1) { b.shockT = G.time; floatText('ÇARPTI!', p.pos.clone().setY(p.pos.y + 2.5), '#7dd3fc', 0.5); if ((b.shocks = (b.shocks || 0) + 1) % 3 === 1) toast('ELEKTRİKLİ! IŞIĞINLA TRAFOYA ÇEK, SONRA VUR', 2600, '#7dd3fc'); }
}
function hammered(b, pt) {
    if (b.st === 'talk' || b.dead) return; if (soft(b)) { damage(b, 2, pt, 'hammer'); return; }
    let best = null, bd = 9; for (const q of G.players || [G.player]) { const d = Math.hypot(q.pos.x - pt.x, q.pos.z - pt.z); if (!q.dead && d < bd) { bd = d; best = q; } } if (best) shock(b, best);
}
function damage(b, n, at, how) {
    if (b.dead || b.st === 'talk') return; if (b.hurtT > 0 && how !== 'ammo') return;
    b.hp -= n; setBossBar(b); if (how !== 'ammo') b.hurtT = b.st === 'short' ? 0.25 : 0.42; const weak = n < 1; playSfx('hit', { rate: weak ? 1.6 : 0.95, vol: weak ? 0.3 : 0.8 }); addTrauma(how === 'ammo' ? 0.05 : 0.35);
    if (weak) { if (G.time - (b.burnT ?? -9) > 2.5) { b.burnT = G.time; say(b, 'PARA YANDI!', '#fdba74', 0.42); } } else { bossHit(b, how !== 'ammo'); const q = b.pos.clone().setY(b.pos.y + 1.6); spawnFx('pow', q, 1.1); burst(q, { n: 9, color: ['#a8a29e', '#57534e', '#f5f5f4', '#93c5fd'], speed: 4, up: 4, size: 0.1 }); if (how !== 'ammo') meow(0.55, 0.62); }
    if (b.hp <= 0) { defeat(b); return; }
    const ph = phaseOf(b); if (ph > b.ph) { b.ph = ph; tempo(b); b.charge = 1; b.combo = 0; clean(b); addTrauma(0.4); enter(b, 'climb', 1.05, clamp(b.pos.x * 0.5, -8, 8)); }   // yeni evre: portale kaçar
}
function defeat(b) {
    b.dead = true; b.deadT = 0; tempo(b); clean(b); b.pitch = 0; b.from = b.pos.clone(); b.to = inside(b.pos.clone()).setY(0); setTorch(1); addScore(28000); shortCircuit(); addTrauma(0.9); setYard(0.5); const c = b.pos.clone().setY(b.pos.y + 1.6);
    for (let i = 0; i < 12; i++) { const a = i * 0.524; arc(c, W.set(c.x + Math.cos(a) * 5, rand(0.2, 9), c.z + Math.sin(a) * 5), { life: rand(0.3, 0.8), w: 0.1, amp: 0.8, fork: true }); } flash(c, BLUE, 300, 0.8); b.tr.forEach(t => { t.wait = 0; arc(c, W.set(t.x, 2.6, t.z), { life: 0.7, w: 0.12, amp: 1.2, fork: true }); });
    [-2, 2].forEach((x, i) => spawnFx('confetti', c.clone().add(new THREE.Vector3(x, 1.5, 0)), 2, 0.5 + i * 0.3)); floatText('ELEKTRİĞİ BOŞALDI!', c.clone().setY(c.y + 2.3), '#fde047', 0.75, 2.4); meow(1, 0.45);
}
const KIT = 0.24;   // yavru kedinin boyu (devin oranı)
function dying(b, dt) {   // elektriği boşalır, döne döne küçülür, oturur, miyavlar
    if (b.tame) { b.tr.forEach(t => t.update(dt, false)); return; }   // bölüm sonu sahnesi devraldı (outro.js)
    b.from = b.from || b.pos.clone(); b.to = b.to || b.pos.clone().setY(0); b.deadT += dt; const k = clamp((b.deadT - 0.5) / 1.7, 0, 1), e = k * k * (3 - 2 * k), s = 1 + (KIT - 1) * e, was = b.size || 1; b.size = s; b.root.scale.setScalar(s); b.pos.lerpVectors(b.from, b.to, Math.min(1, b.deadT * 1.6)); if (b.from.y > 0.5) b.pos.y = b.from.y * Math.max(0, 1 - b.deadT * 1.6); b.root.rotation.y = b.facing + e * Math.PI * 6; b.charge = Math.max(0, 1 - b.deadT * 0.8); b.soot = Math.max(0, (b.soot || 0) - dt);
    b.tr.forEach(t => t.update(dt, false)); if (was > 0.3 && Math.random() < dt * 30) glow(V.copy(b.pos).setY(b.pos.y + s), 2.5 * s, BLUE, 0.15, 0.6); if (b.charge > 0.05) aura(b, dt);
    if (k >= 1 && !b.mew) { b.mew = true; meow(1, 1.25); burst(b.pos.clone().setY(0.5), { n: 12, color: ['#fb7185', '#fda4af', '#fecdd3'], speed: 1.6, up: 3, size: 0.1, life: 0.9, gravity: 3 }); say({ pos: b.pos.clone().setY(-1.9) }, 'miyav?', '#fef3c7', 0.4); }
    poseKedi(b.m, { walk: 0, crouch: 0, wiggle: 0, arch: 0, paw: 0, spread: 0, jaw: 0, pupil: 0.8, ears: 0, lie: 1 - Math.min(1, b.deadT * 2), sit: e, look: Math.sin(b.deadT * 2) * 0.4 * e, tail: 1 }, dt, { charge: b.charge, soot: b.soot, speed: 0, blink: false });
    if (b.deadT > 3.4 && !b.reported) { b.reported = true; G.onBossDefeated && G.onBossDefeated(); }
}
