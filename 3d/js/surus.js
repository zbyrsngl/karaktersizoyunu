// HIRHIZ 3D: 12. bölümün oyunu: GARANTİLİ GEÇİŞ. HIRHIZ kendi köprüsünün sayacını doldurmak için makam arabasıyla tur atar.
// Her şey yol koordinatındadır (yol.js): d = yol boyunca metre (hep artar, LEN bir tur), x = yolun ortasından sağa, y = asfalttan yukarı.
// Araba: gaza basılmazsa durur; ÇAKAR (✕ / Boşluk / Shift) kısa süre hızlandırır, sivil trafik yol verir, düşmana çarpınca hasar verir. Trafiğe, korkuluğa,
// kapalı bariyere, düşmana değmek can götürmez, yalnız yavaşlatır; canı düşmanların attığı şeyler, dolmuşun ani freni ve DEV GİŞE'nin kolları götürür.
// Rüşvet öndeki en yakın düşmana kendiliğinden döner. Kalkan arabanın önünü korur (o sırada rüşvet atılmaz). Rampalar zıplatır.
// Düşmanlar ve attıkları surus_dusman.js, canavar boss_gise.js, araçların biçimi araclar.js, yol ve dünya yol.js.
// İki kişilik: tek araba. Ev sahibi sürer, ikisi de rüşvet atar ve kalkan açar. Araba, trafik, düşmanlar ve canavar yalnız ev sahibinde çalışır, misafir
// onun durumunu (netState → netApply) çizer; darbe ikisinden de can götürür (dr_hit), her cihaz kendi canını kendi düşer.
import * as THREE from '../vendor/three.module.min.js';
import { G, diff, addScore, toast } from './state.js?v=1.49';
import { input, keyLabel } from './input.js?v=1.49';
import { tr, tf, numFmt } from './i18n.js?v=1.49';
import { resetPlayer, hurtPlayer, updateHearts } from './player.js?v=1.49';
import { waveCape } from './kiyafet.js?v=1.49';
import { makeShield, buildHirhiz } from './models.js?v=1.49';
import { addTrauma } from './fx.js?v=1.49';
import { playSfx, engine, horn, screech, chime, siren, clang, crash, shout, stopShouts, loadCrowd } from './audio.js?v=1.49';
import { textSprite, disposeSprite, clamp, damp, rand } from './util.js?v=1.49';
import { netEvent } from './net.js?v=1.49';
import { achEvent } from './achievements.js?v=1.49';
import { makeSmoke } from './jets.js?v=1.49';
import { SUN } from './taksim.js?v=1.49';
import { buildRoad, roadTime, at, yawAt, pitchAt, curvAt, wrap, frame, LEN, HALF, LANES, GATES, PLAZA, BRIDGE, COAST, BOARD, EXITS, RADAR, exitX } from './yol.js?v=1.49';
import { makamArabasi, SEAT, Trafik, rampa, RAMP, etiket, bariyer, glow } from './araclar.js?v=1.49';
import { makeFoes } from './surus_dusman.js?v=1.49';
import { makeGise } from './boss_gise.js?v=1.49';

export const VMAX = 36, VTURBO = 50;          // m/s; göstergede 1,35 × 3,6 ile çarpılır
const HW = 0.97, HL = 2.6, GRAV = 21, START = PLAZA - 66;
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const TAGS = [[BRIDGE[0] + 96, -5.1, 1.3], [BRIDGE[0] + 205, 1.7, 3.7], [BRIDGE[0] + 300, 5.1, 1.3], [BRIDGE[0] + 412, -3.4, 3.7], [BRIDGE[1] + 60, 0, 1.3], [COAST[0] - 60, 5.1, 1.3], [COAST[0] + 118, -5.1, 1.3], [COAST[0] + 322, -3.4, 3.7], [COAST[0] + 520, 1.7, 1.3], [COAST[1] + 60, 3.4, 3.7]];
const RAMPS = [[TAGS[1][0] - 19, 1.7], [TAGS[3][0] - 19, -3.4], [TAGS[7][0] - 19, -3.4], [TAGS[9][0] - 19, 3.4]];
const CAMS = RADAR;                                // hız kameraları (ceza kendiliğinden silinir)
const TZ = EXITS;                                  // trafiğin yola girdiği ve çıktığı yer (tünel ağızları)

export function makeDriveMode() {
    let F = null;   // bölüm durumu
    const mode = { kind: 'drive', coop: true, fov: 0, yaw: 0 };
    mode.debug = () => F;
    const NET = () => !!(G.net && G.net.open && G.level && G.level.mode === mode), GUEST = () => NET() && G.net.guest;
    const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion(), e1 = new THREE.Euler(0, 0, 0, 'YXZ'), m1 = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1), TURN = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);

    // --- ORTAK ARAÇLAR (düşmanlar ve canavar da kullanır) ---
    // Nesneyi yol koordinatına koyar: yaw yola göre (sola +), pitch burnu yukarı +, roll
    const place = (o, d, x, y, yaw = 0, pitch = 0, roll = 0) => { at(d, x, y, o.position); o.rotation.set(pitchAt(d) + pitch, yawAt(d) + yaw, roll, 'YXZ'); };
    // Bir nesneyle birlikte giden yazı (dünyada duran yazı bu hızda bir anda arkada kalır)
    function note(text, par, y, color = '#fde047', size = 0.7, life = 1.1) { const s = textSprite(text, { color, bg: null, stroke: '#111827', size: 56, height: size }); for (const n of F.notes) if (n.par === par && n.life > n.max * 0.3 && Math.abs(n.s.position.y - y) < 0.62) y = n.s.position.y + 0.72;   // üst üste binmesin
        s.position.set(0, y, 0); par.add(s); F.notes.push({ s, par, life, max: life }); while (F.notes.length > 9) dropNote(F.notes.shift()); return s; }
    const dropNote = n => { n.par.remove(n.s); disposeSprite(n.s); };
    // Yolla birlikte akan parçacık: (d, x, y)'den, yol boyunca vd, yana vx, yukarı vy hızla
    const dirW = (d, vd, vx, vy) => { const a = yawAt(d); return v2.set(-Math.sin(a) * vd + Math.cos(a) * vx, vy, -Math.cos(a) * vd - Math.sin(a) * vx); };
    const puff = (d, x, y, vd, vx, vy, s0, s1, life, c, a = 0.5, add = 0, drag = 0) => F.smoke.emit(at(d, x, y, v1), dirW(d, vd, vx, vy), s0, s1, life, c, a, add, drag);
    const DUST = [0.62, 0.57, 0.48], DARK = [0.09, 0.085, 0.08], SPARK = [3, 1.6, 0.5], PAPER = [1.5, 1.45, 1.3], GREEN = [0.25, 1.2, 0.35], GOLD = [2.2, 1.5, 0.3];
    const sparks = (d, x, y, v, n = 8) => { for (let i = 0; i < n; i++) puff(d, x, y, v - rand(2, 14), rand(-5, 5), rand(1, 6), 0.16, 0.05, rand(0.2, 0.45), SPARK, 1, 1, 0.8); };
    const dust = (d, x, y, v, n = 6, k = 1, c = DUST) => { for (let i = 0; i < n; i++) puff(d, x + rand(-0.6, 0.6) * k, y, v * rand(0.2, 0.7), rand(-3, 3) * k, rand(0.6, 3) * k, 0.7 * k, 3 * k, rand(0.5, 1), c, 0.42, 0, 1.4); };
    const pop = (d, x, y, v, c, n = 10, k = 1) => { for (let i = 0; i < n; i++) puff(d, x, y, v + rand(-7, 7) * k, rand(-7, 7) * k, rand(-1, 7) * k, 0.5 * k, 0.12 * k, rand(0.35, 0.8), c, 0.95, 0.5, 1); };
    const fire = (d, x, y, v, k = 1) => { for (let i = 0; i < 10; i++) puff(d, x, y, v + rand(-8, 8) * k, rand(-8, 8) * k, rand(0, 8) * k, 0.9 * k, 3.4 * k, rand(0.35, 0.8), i % 3 ? [2.6, 0.85, 0.16] : [3, 1.7, 0.5], 0.9, 0.9, 2); for (let i = 0; i < 8; i++) puff(d, x, y, v * 0.8 + rand(-6, 6) * k, rand(-6, 6) * k, rand(2, 9) * k, 1.4 * k, 6 * k, rand(0.9, 1.7), DARK, 0.7, 0, 1.6); };
    const X = { get F() { return F; }, mode, NET, GUEST, place, note, puff, sparks, dust, pop, fire, HW, HL, DUST, DARK, PAPER, GREEN, GOLD, rel: d0 => wrap(d0 - F.C.d + 70) - 70, hurt, shieldOn, clearShots: () => F.foes.clearShots(), bossDown };

    mode.build = (scene, L) => {
        buildRoad(scene); const W = { L, solids: [], items: [], bricks: [], movers: [] };
        F = { scene, W, notes: [], bribes: [], C: null, mate: null, laf: null, boss: null, passes: 0, sun: scene.children.find(o => o.isDirectionalLight) };
        F.smoke = makeSmoke(scene, 0); F.car = makamArabasi(); F.car.g.rotation.order = 'YXZ'; scene.add(F.car.g);
        F.shield = makeShield(4.4); F.shield.position.set(0, 0.55, -3.7); F.shield.visible = false; F.car.g.add(F.shield);
        F.flames = [-0.56, 0.56].map(x => { const s = glow('#5ab0ff', 1.1, 0); s.material.depthTest = false; s.position.set(x, 0.36, 2.95); F.car.g.add(s); return s; });
        F.T = new Trafik(scene); F.cars = F.T.slots.map(s => ({ ...s, on: false, d: 0, x: 0, v: 0, vt: 0, vx: 0, yaw: 0, spin: 0, lane: 0, tx: 0, was: 0 }));
        F.tags = TAGS.map(([d, x, y]) => { const m = etiket(); m.g.matrixAutoUpdate = true; at(d, x, y, m.g.position); m.base = m.g.position.y; m.g.rotation.y = yawAt(d); scene.add(m.g); return { d, x, y, m, got: false }; });
        F.ramps = RAMPS.map(([d, x]) => { const g = rampa(); g.applyMatrix4(frame(d, x, 0.02)); g.updateMatrix(); g.matrixAutoUpdate = false; scene.add(g); return { d, x }; });
        F.arms = GATES.map((x, i) => { const p = new THREE.Group(), a = bariyer(4.0); a.position.set(0, 0, 0); p.add(a); p.applyMatrix4(frame(PLAZA + 1.5, x - 2.05, 1.05, 0, false)); scene.add(p); const lamp = glow('#ff2a2a', 1.7, 0.9); at(PLAZA - 9.4, x, 7.3, lamp.position); scene.add(lamp); return { x, p, a, lamp, open: 0, want: 0, fly: null, i }; });
        F.flash = CAMS.map(d => { const s = glow('#ffffff', 0.01, 0); s.material.depthTest = false; at(d - 0.6, 7.7, 5.3, s.position); scene.add(s); return { d, s, t: 0 }; });
        F.streak = streaks(); scene.add(F.streak.g); F.foes = makeFoes(X); F.foes.warm();
        makeGise(X, { warm: true });   // canavarın modeli baştan kurulur, gelince takılma olmaz
        if (F.sun) { Object.assign(F.sun.shadow.camera, { left: -20, right: 20, top: 30, bottom: -26, near: 1, far: 120 }); F.sun.shadow.camera.updateProjectionMatrix(); }
        home(); return W;
    };
    function streaks() {   // hız çizgileri: kameranın önünde arkaya akar
        const n = 34, p = new Float32Array(n * 6), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, fog: false })); m.frustumCulled = false; m.renderOrder = 5;
        const L = Array.from({ length: n }, () => { const a = rand(0, 6.28), r = rand(3.2, 9); return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.7, z: rand(-70, 0) }; });
        return { g: m, set(cam, dt, v, k) { m.material.opacity = k * 0.42; m.visible = k > 0.02; if (!m.visible) return; m.position.copy(cam.position); m.quaternion.copy(cam.quaternion); L.forEach((o, i) => { o.z += v * 1.7 * dt; if (o.z > -2) o.z = -70; const l = 1.2 + v * 0.07; p.set([o.x, o.y, o.z, o.x, o.y, o.z - l], i * 6); }); g.attributes.position.needsUpdate = true; } };
    }
    const home = () => { F.C = { d: START, x: 0, y: 0, v: 0, vx: 0, vy: 0, air: false, turbo: false, meter: 1, steer: 0, gas: false, brake: false, throwCd: 0, spin: 0, lastV: 0 }; F.cx = 0; F.cy = 0; F.t = F.t || 0; F.wheel = 0; };
    function clearAll() {
        F.bribes.forEach(b => F.scene.remove(b.mesh)); F.bribes = []; F.notes.forEach(dropNote); F.notes = []; dropLaf(); F.smoke.clear(); F.foes.clear();
        if (F.boss) { F.boss.remove(); F.boss = null; } G.boss = null; document.getElementById('boss-bar').hidden = true;
        F.cars.forEach(c => { c.on = false; F.T.hide(c); }); F.T.flush(); F.lap = -1;
    }
    mode.reset = () => { clearAll(); home(); F.passes = 0; BOARD.draw(0); F.tags.forEach(t => { t.got = false; }); F.arms.forEach(a => { a.fly = null; a.open = a.want = 0; }); F.spawnT = 0; F.bossT = 0; F.bossPhase = false; F.sawBoss = false; F.gate = 1; F.inv = 0; F.idleT = 0; F.over = 0; F.gone = new Set(); loadCrowd(2); sit(); pose(0); };
    // Kaldığı yerden: araba durur, düşmanlar yeniden gelir; canavar da yeniden gelir
    mode.retry = () => {
        const boss = F.bossPhase, down = !!(F.boss && F.boss.dead), d = F.C.d, m = F.C.meter; clearAll(); home(); F.C.d = d; F.C.meter = Math.max(0.5, m); F.C.x = clamp(F.C.x, -5, 5); resetPlayer(G.player, G.player.pos.clone()); G.player.invuln = 2.5; F.inv = 2.5; F.spawnT = 1.2; F.idleT = 0; F.over = 0; sit();
        if (down) G.bossPending = !GUEST(); else if (boss && !GUEST()) bossIn(true);
    };
    // HIRHIZ açılır tavanda: bacakları arabanın içinde, balyozu bırakmış
    function sit() { const p = G.player, m = p.m; m.hammer.visible = false; m.legL.visible = m.legR.visible = false; m.root.visible = true; m.body.position.set(0, 0, 0); m.body.rotation.set(0, 0, 0); m.body.scale.set(1, 1, 1); m.torso.rotation.set(0, 0, 0); p.big.visible = false; }
    mode.leave = () => { stopShouts(); const m = G.player && G.player.m; if (m) { m.hammer.visible = m.legL.visible = m.legR.visible = m.shield.visible = true; m.torso.rotation.set(0, 0, 0); m.root.rotation.set(0, 0, 0); } input.drive = false; };
    mode.hint = (touch, pad, lefty) => pad
        ? 'Sol çubuk ya da R2: gaz ve yön · L2 fren<br>□ basılı tut: rüşvet · △ kalkan · ✕ ÇAKAR (hız) · Start duraklat'
        : touch
        ? lefty ? 'Sağ: gaz ve yön (aşağı çek: fren)<br>□ basılı tut: rüşvet · △ kalkan · ✕ ÇAKAR (hız)' : 'Sol: gaz ve yön (aşağı çek: fren)<br>□ basılı tut: rüşvet · △ kalkan · ✕ ÇAKAR (hız)'
        : tf('{0} gaz · {1} fren · {2} / {3} yön · {4}: ÇAKAR (hız)<br>Sol tık / {5} basılı tut: rüşvet · {6} / sağ tık: kalkan · {7} duraklat', ...['up', 'down', 'left', 'right', 'jump', 'throw', 'shield', 'pause'].map(keyLabel));
    mode.idle = dt => { F.t = (F.t || 0) + dt; roadTime(F.t); if (F.C.v || F.C.d !== START || F.boss || F.foes.list.length) { clearAll(); home(); } sit(); tagsSpin(dt); pose(dt); F.smoke.update(dt); };

    // --- KAMERA: arabanın arkasında, yukarıdan; hızlanınca geri çekilir ve açısı genişler ---
    const camP = new THREE.Vector3(), camL = new THREE.Vector3();
    mode.camera = (camera, dt) => {
        if (!F) return; const C = F.C, p = G.player, port = camera.aspect < 1;
        if (F.cine && G.state !== 'menu') { F.cine(camera, dt); mode.fov = damp(mode.fov, 0, 3, dt); }
        else if (G.state === 'menu') { const a = 0.62 + Math.sin(F.t * 0.16) * 0.4; at(C.d + 1 - Math.cos(a) * 8.2, Math.sin(a) * 8, 2.6 + Math.sin(F.t * 0.23) * 0.4, camP); camera.position.copy(camP); camera.lookAt(at(C.d + 9, -1.5, 2.6, camL)); mode.fov = 0; }
        else {
            F.cx = damp(F.cx, C.x * 0.92 + C.vx * 0.05, 9, dt); F.cy = damp(F.cy, C.y * 0.62, 7, dt); const k = clamp(C.v / VTURBO, 0, 1), T = F.boss, under = T && !T.dead && T.st === 'gecit' && T.d - C.d < 9 ? 1 : 0; F.low = damp(F.low || 0, under, under ? 9 : 3, dt); const back = (port ? 11.5 : 9.0) + k * 1.7 - F.low * 1.6;   // geçidin altından geçerken kamera alçalır
            at(C.d - back, F.cx, (port ? 5.2 : 4.5) * (1 - F.low) + 2.75 * F.low + F.cy, camP); camera.position.copy(camP); at(C.d + 15, F.cx * 0.97, 0.9 + F.cy * 0.75, camL); camera.lookAt(camL); camera.rotation.z += -C.vx * 0.0016;
            mode.fov = damp(mode.fov, (3 + k * k * 11 + (C.turbo ? 5 : 0)) * (port ? 0.5 : 1), 4, dt);
        }
        mode.yaw = Math.atan2(camera.position.x - p.pos.x, camera.position.z - p.pos.z);
        if (F.sun) { at(C.d + (G.state === 'menu' ? 0 : 11), C.x * 0.5, 0, v1); F.sun.target.position.copy(v1); F.sun.position.copy(v1).addScaledVector(SUN, 60); }
        F.streak.set(camera, dt, C.v, G.state === 'menu' ? 0 : clamp((C.v - 33) / 17, 0, 1)); F.boss && F.boss.look && F.boss.look(camera);
    };

    // --- GİRİŞ ---
    function controls() {
        const st = clamp(input.mx * (input.touch ? 1.25 : 1.42), -1, 1), stick = input.touch || input.pad;
        return { steer: st, gas: (input.gas > 0.15) || (stick ? Math.hypot(input.mx, input.my) > 0.05 && input.my > -0.45 : input.my > 0.2), brake: input.brake > 0.15 || input.my < -0.5 };
    }
    function shieldOn() { return (input.shieldHeld && !G.player.dead) || !!(F.mate && F.mate.fresh() && F.mate.shield && !F.mate.dead); }
    // Bir saldırı arabaya işledi (yalnız ev sahibi karar verir): iki kişilikte ikisinden de can gider
    function hurt(text, slow = 0.6) {
        if (F.inv > 0 || G.state !== 'play' || G.outro) return false; F.inv = 1.7; F.lastHurt = text; F.C.v *= slow; if (text) note(text, F.car.g, 3.4, '#f87171', 0.8); if (NET()) netEvent('dr_hit', { w: text || '' });
        crash(0.9); addTrauma(0.55); hurtPlayer(null); return true;
    }

    // --- HER KARE ---
    mode.update = dt => {
        if (!F) return; F.t += dt; roadTime(F.t); input.drive = true; const p = G.player, C = F.C; if (p.invuln > 0) p.invuln -= dt; if (F.inv > 0) F.inv -= dt;
        const play = G.state === 'play', ctl = play && !p.dead && !G.outro ? controls() : { steer: 0, gas: !!G.outro, brake: false };
        if (GUEST()) follow(dt); else { move(dt, ctl); traffic(dt); }
        gates(dt); tags(dt); cams(dt); tagsSpin(dt); shoot(dt, play); bribes(dt); F.foes.update(dt); if (F.boss) F.boss.update(dt);
        if (!GUEST() && play && !G.outro) flow(dt);
        pose(dt); F.smoke.update(dt); updNotes(dt); updLaf(dt); updMate();
        if (!p.dead && (play || G.state === 'won')) engine(C.v, { gas: C.gas, turbo: C.turbo, air: C.air }); mode.hud2(dt);
    };
    function flow(dt) {   // düşman akışı ve canavarın gelişi
        const C = F.C; if (C.v < 1 && C.d === START) { F.idleT += dt; if (F.idleT > 2.4) { F.idleT = -5; toast(input.touch ? 'GAZA BAS: PARMAĞINI YUKARI İT!' : input.pad ? 'GAZA BAS: R2 YA DA SOL ÇUBUK!' : tf('GAZA BAS: {0}', keyLabel('up')), 2600); } return; }
        if (F.bossPhase) { if (F.bossT > 0 && (F.bossT -= dt) <= 0) bossIn(false); return; }
        if (G.kills >= G.target) { F.bossPhase = true; F.bossT = 1.8; F.foes.leave(); return; }
        if (C.d < PLAZA + 12) return; F.spawnT -= dt; const want = (G.kills < 2 ? 2 : G.kills < 7 ? 3 : 4) + (diff().foe > 0 ? 1 : diff().foe < 0 && G.kills > 4 ? -1 : 0);
        if (F.spawnT <= 0 && F.foes.alive() < Math.min(want, G.target - G.kills)) { F.spawnT = rand(2.3, 3.7) * diff().fire; F.foes.spawn(); }
    }
    function bossIn(again) { F.bossPhase = true; F.bossT = 0; F.foes.clearShots(); F.boss = makeGise(X, { again }); }
    function bossDown() { G.onBossDefeated && G.onBossDefeated(); }

    // --- SÜRÜŞ ---
    function move(dt, ctl) {
        const C = F.C, p = G.player, o = C.d; C.gas = ctl.gas; C.brake = ctl.brake; C.steer = damp(C.steer, ctl.steer, 12, dt);
        // çakar: basınca açılır, göstergesi bitince ya da yeniden basınca kapanır
        if (input.jumpPressed && !p.dead && G.state === 'play' && !G.outro) { if (C.turbo) C.turbo = false; else if (C.meter > 0.2) { C.turbo = true; siren(1.6); note('ÇAKAR!', F.car.g, 3.3, '#93c5fd', 0.7, 0.8); addTrauma(0.15); } else note('ÇAKAR DOLMADI!', F.car.g, 3.3, '#cbd5e1', 0.55, 0.8); }
        if (C.turbo) { if (ctl.gas || C.v > 4) C.meter -= dt / 4.4; if (C.meter <= 0 || p.dead) { C.meter = Math.max(0, C.meter); C.turbo = false; } } else C.meter = Math.min(1, C.meter + dt / 15);
        const vm = C.turbo ? VTURBO : VMAX;
        if (ctl.brake) C.v = Math.max(0, C.v - 34 * dt);
        else if (G.outro) { /* bölüm sonu: hızı sahne yönetir (boss_gise.js outro) */ }
        else if (ctl.gas && !p.dead) { if (C.v < vm) C.v = Math.min(vm, C.v + (C.turbo ? 27 : 17) * (1 - 0.72 * (C.v / vm) ** 2) * dt); else C.v = damp(C.v, vm, 1.6, dt); }
        else C.v = Math.max(0, C.v - (3.2 + C.v * 0.22) * dt);
        const K = curvAt(C.d), want = C.steer * Math.min(13.5, C.v * 0.62); C.vx = damp(C.vx, want, C.air ? 0.9 : 7, dt); if (!C.air) C.vx -= K * C.v * C.v * 0.9 * dt;
        if (!C.air && Math.abs(want - C.vx) > 7.5 && C.v > 22 && Math.random() < 0.3) { screech(0.35); dust(C.d - 1.6, C.x, 0.1, C.v, 2, 0.7, [0.75, 0.75, 0.76]); }
        C.d += C.v * dt; C.x += C.vx * dt; const lim = HALF - HW;
        if (Math.abs(C.x) > lim) { const s = Math.sign(C.x); C.x = s * lim; if (Math.abs(C.vx) > 1.5 || C.v > 12) { if (C.vx * s > 5) { clang(0.35); addTrauma(0.2); } sparks(C.d + rand(-2, 2), s * (HALF + 0.1), 0.6, C.v, 2); C.v = Math.max(Math.min(C.v, 15), C.v - 20 * dt); } C.vx = Math.min(0, C.vx * s) * s; }
        // rampa ve hava
        let g = 0; for (const r of F.ramps) { const q = -X.rel(r.d), u = (q + RAMP.l / 2) / RAMP.l, dx = C.x - r.x; if (u < -0.12 || u > 1.05) continue; if (Math.abs(dx) > RAMP.w + HW * 0.55) continue; if (C.y < clamp(u, 0, 1) * RAMP.h - 0.75) { C.x = r.x + Math.sign(dx || 1) * (RAMP.w + HW * 0.56); C.vx = Math.sign(dx || 1) * 3; sparks(C.d, C.x, 0.5, C.v, 3); continue; } if (u <= 1) g = Math.max(g, clamp(u, 0, 1) * RAMP.h); }
        if (C.air) { C.vy -= GRAV * dt; C.y += C.vy * dt; if (C.y <= g) { C.y = g; C.air = false; if (C.vy < -6) { addTrauma(0.3); clang(0.2); dust(C.d - 1, C.x, 0.1, C.v, 8, 1); [-0.9, 0.9].forEach(a => sparks(C.d + 1.5, C.x + a, 0.1, C.v, 4)); } C.vy = 0; } }
        else if (g > 0) { C.y = g; C.up = (RAMP.h / RAMP.l) * C.v; }
        else if (C.y > 0.02) { C.air = true; C.vy = Math.min(13.5, Math.max(0, C.up || 0) * 1.22 + 0.6); C.up = 0; if (C.vy > 5) { note('HOP!', F.car.g, 3.3, '#fde047', 0.7, 0.7); addScore(300); } }
        islands(C);
        F.wheel += (C.d - o) / 0.36;
    }
    // Gişe adaları: araba üstüne gelirse en yakın geçide itilir
    function islands(C) { const q = -X.rel(PLAZA); if (Math.abs(q) > 9.5) return; for (const x of [-2.6, 2.6]) { const dx = C.x - x, w = HW + 0.62; if (Math.abs(dx) >= w || C.y > 1) continue; const s = Math.sign(dx) || 1; if (q < -8.4 && C.v > 6) { C.v *= 0.62; crash(0.5); addTrauma(0.3); } sparks(C.d + 1.5, C.x, 0.6, C.v, 3); C.x = x + s * w; C.vx = s * 2; } }

    // --- SİVİL TRAFİK ---
    function traffic(dt) {
        const C = F.C, lap = Math.floor(C.d / LEN), b = lap * LEN, a0 = b + TZ[0], a1 = b + TZ[1], near = C.d > a0 - 430 && C.d < a1 + 40;
        if (near && !F.bossPhase) {   // yolu doldur: sol şerit hızlı, sağ şerit yavaş
            for (let l = 0; l < 4; l++) { let last = -1e9; for (const c of F.cars) if (c.on && c.lane === l && c.d > last) last = c.d; const lim = Math.min(C.d + 350, a1 - 70); let q = Math.max(last, F.lap === lap ? Math.min(C.d + 170, lim) : a0 - 30 + l * 9, a0 - 30);
                for (let g = 0; g < 14; g++) { q += rand(24, 47) + (last < 0 && !g ? rand(0, 20) : 0); if (q > lim) break; const f = F.cars.filter(c => !c.on); if (!f.length) break; const c = f[Math.random() * f.length | 0]; Object.assign(c, { on: true, d: q, lane: l, x: LANES[l], tx: LANES[l], v: 19 - l * 2.1 + rand(-1, 1), vx: 0, yaw: 0, spin: 0, was: 1, hop: 0, y: 0 }); c.vt = c.v; } }
            F.lap = lap;
        }
        const wide = [...F.foes.list.filter(e => !e.dead), ...(F.boss ? [F.boss] : [])];
        for (const c of F.cars) {
            if (!c.on) continue; const D = c.d - C.d;
            if (D < -46 || D > 480) { c.on = false; F.T.hide(c); continue; }
            let vt = c.vt; for (const o of F.cars) if (o !== c && o.on && o.lane === c.lane && o.d > c.d) { const g = o.d - c.d - o.hl - c.hl; if (g < 9) vt = Math.min(vt, Math.max(4, o.v + (g - 5) * 0.8)); }
            if (D < 0 && Math.abs(c.x - C.x) < c.hw + HW + 0.4) vt = Math.min(vt, Math.max(0, C.v + (-D - c.hl - HL - 4) * 0.8));   // arkadan gelen, duran arabaya çarpıp itmez
            // yol ver: çakarlı makam arabasına, düşmanlara, canavara; bölüm sonunda trafik sağa çekilir
            let tx = LANES[c.lane], push = 0; if (C.turbo && D > 0 && D < 62 && Math.abs(c.x - C.x) < 3) push = Math.sign(c.x - C.x) || (C.x > 0 ? -1 : 1); for (const e of wide) if (Math.abs(e.d - c.d) < 15 && Math.abs(e.x - c.x) < 2.6) push = Math.sign(c.x - e.x) || 1;
            if (push) { tx = c.x + push * 3.4; if (Math.abs(tx) > 6.6) tx = Math.sign(tx) * 6.75; } if (F.bossPhase) { tx = 6.9; vt *= 0.4; }
            const out = c.d - a1; if (out > 0) { tx = exitX(out / 100); vt = Math.min(vt, 15); if (out > 104) { c.on = false; F.T.hide(c); continue; } } else if (out > -150 && !push && c.lane < 3) tx = Math.min(5.1, tx + (150 + out) * 0.09);
            const inn = c.d - a0; if (inn < 60 && inn > -40) { const u = clamp((inn + 40) / 100, 0, 1); tx = 22.6 + (LANES[c.lane] - 22.6) * u * u * (3 - 2 * u); c.x = tx; }
            c.v = damp(c.v, vt, 1.4, dt); const w = clamp((tx - c.x) * 2.2, -7.5, 7.5); c.vx = damp(c.vx, w, 5, dt); c.x += c.vx * dt; c.d += c.v * dt; c.yaw = damp(c.yaw, -Math.atan2(c.vx, Math.max(9, c.v)), 9, dt); if (c.spin) { c.spin = Math.abs(c.spin) < 0.1 ? 0 : c.spin * Math.exp(-1.6 * dt); c.yaw += c.spin * dt; } if (c.hop > 0) { c.hop -= dt; c.y = Math.max(0, Math.sin(c.hop / 0.5 * Math.PI)) * 0.5; } else c.y = 0;
            collide(c, C, dt);
        }
    }
    function collide(c, C, dt) {
        const D = c.d - C.d, dx = c.x - C.x, w = c.hw + HW, l = c.hl + HL, ax = Math.abs(dx), ad = Math.abs(D);
        if (ad < l && ax < w) {
            if (C.y > c.h - 0.55) { if (C.vy < 0) { C.vy = 8.5; C.air = true; C.y = Math.max(C.y, c.h - 0.3); c.hop = 0; note('TAVANDAN GEÇTİ!', F.car.g, 3.3, '#fde047', 0.62); addScore(1000); crash(0.5); addTrauma(0.25); } return; }
            const s = Math.sign(dx) || 1, ox = w - ax, od = l - ad;
            if (C.turbo && D > 0) { c.vx = s * 13; c.spin = -s * rand(3, 6); c.hop = 0.5; c.x += s * ox; c.v = Math.max(c.v, C.v * 0.8); C.v *= 0.93; crash(0.6); addTrauma(0.25); sparks(C.d + 2.4, C.x + s * 0.5, 0.7, C.v, 8); horn(0.7); return; }
            if (ox < od * 0.42 || ox < 0.35) { c.x += s * ox * 0.45; C.x -= s * ox * 0.6; C.vx = -s * Math.max(2.4, Math.abs(C.vx) * 0.35); c.vx = s * 3; sparks(C.d + clamp(D, -2, 2), C.x + s * HW, 0.7, C.v, 3); if (F.t - (F.bumpT || 0) > 0.35) { F.bumpT = F.t; C.v *= 0.93; clang(0.25); addTrauma(0.16); horn(0.6); } }
            else if (D > 0) { const v0 = C.v; C.d = c.d - l; C.v = Math.min(C.v, Math.max(3, c.v * 0.72)); c.v = Math.max(c.v, v0 * 0.72); if (v0 - c.vt > 7) { crash(0.7); addTrauma(0.35); sparks(C.d + 2.6, C.x, 0.6, C.v, 9); horn(0.9); laf(c, Math.random() < 0.5 ? 0 : 2); } }
            else { c.d = C.d - l; c.v = Math.min(c.v, C.v); }
            c.was = 0; return;
        }
        if (c.was === 1 && D < 0) { c.was = 0; const gap = ax - w; if (gap < 1.15 && C.v - c.v > 11 && !C.air) { C.meter = Math.min(1, C.meter + 0.14); addScore(500); F.makas = (F.t - (F.makasT || -9) < 2.2 ? F.makas : 0) + 1; F.makasT = F.t; if (F.makas >= 5) achEvent('makas'); note(tr('MAKAS!') + (F.makas > 1 ? ' ×' + F.makas : ''), F.car.g, 3.3, '#a5f3fc', 0.6 + Math.min(0.3, F.makas * 0.05), 0.8); chime(0.9 + F.makas * 0.08); if (Math.random() < 0.5) horn(0.45); laf(c, C.turbo ? 3 : Math.random() < 0.5 ? 1 : 4); } }
        else if (D > 0) c.was = 1;
    }
    // Trafikteki sürücü bağırır: hazır kayıt (sfx/halk12_<dil>.mp3) ve arabasının üstünde balon; biri konuşurken başkası karışmaz
    const LAF = ['Önüne bak, önüne!', 'Burası bedava yol, köprüden git!', 'Sıraya gir, sıraya!', 'Çakarı yakan geçiyor!', 'Makam arabasıymış, bak sen!'];
    function laf(c, i, net) {
        if (F.laf || (!net && F.t - (F.lafT ?? -9) < 6.5)) return; const len = shout(LAF[i], { woman: c.i % 3 === 2, seed: c.k * 0.37 + c.i * 0.13 }); if (len < 0) return; F.lafT = F.t; const o = new THREE.Object3D(), s = textSprite(LAF[i], { size: 40, height: 0.55, color: '#111827', bg: 'rgba(248,250,252,0.95)' }); s.position.y = 0.9; o.add(s); F.scene.add(o); F.laf = { o, s, c, t: Math.max(2.2, len + 0.4) }; if (NET() && !GUEST()) netEvent('dr_laf', { c: F.cars.indexOf(c), s: i });
    }
    function updLaf(dt) { const L = F.laf; if (!L) return; L.t -= dt; const D = L.c.d - F.C.d; if (L.t <= 0 || !L.c.on) { dropLaf(); return; } at(D < -4 ? F.C.d - 4 : L.c.d, clamp(L.c.x, -6, 6), L.c.h + (L.c.y || 0), L.o.position); }   // arkada kalsa da balonu okunur kalsın
    const dropLaf = () => { if (!F.laf) return; F.scene.remove(F.laf.o); disposeSprite(F.laf.s); F.laf = null; };

    // --- GİŞELER: bir geçit açık (yeşil), ikisi kapalı; kapalı kol kırılır, can gitmez ---
    function gates(dt) {
        const q = X.rel(PLAZA), C = F.C;
        if (!GUEST()) { if (q > 60 && q < 130 && F.gSet !== F.passes) { F.gSet = F.passes; F.gate = Math.random() * 3 | 0; F.arms.forEach(a => { a.fly = null; a.p.visible = true; }); } const all = C.turbo && q < 70; F.arms.forEach((a, i) => { a.want = all || i === F.gate ? 1 : 0; }); }
        F.arms.forEach(a => { a.open = damp(a.open, q < 62 && q > -14 ? a.want : 0, 7, dt); if (a.fly) { const f = a.fly; f.t += dt; a.a.position.x += f.vx * dt; a.a.position.y += (f.vy -= 14 * dt) * dt; a.a.position.z -= f.vz * dt; a.a.rotation.z += f.w * dt; a.a.rotation.x += f.w * 1.7 * dt; if (f.t > 1.5) a.p.visible = false; } else { a.a.position.set(0, 0, 0); a.a.rotation.set(0, 0, a.open * 1.42); } a.lamp.material.color.set(a.want && q < 62 ? '#3dff6a' : '#ff2a2a'); });
        if (GUEST()) return;
        if (F.pq > 0 && q <= 0 && F.pq < 30) {   // çizgiyi geçti
            const i = C.x < -2.6 ? 0 : C.x > 2.6 ? 2 : 1, a = F.arms[i]; F.passes++; pass(i, a.open < 0.6 && C.y < 1.4);
        }
        F.pq = q;
    }
    function pass(i, broke) {
        const a = F.arms[i], C = F.C, n = F.passes; BOARD.draw(n, true); F.boardT = 2; addScore(5000);
        if (broke) { a.fly = { t: 0, vx: rand(-3, 3), vy: 7, vz: C.v * 0.9, w: rand(6, 11) }; if (!GUEST()) C.v *= 0.82; crash(0.7); addTrauma(0.35); sparks(C.d + 2.5, C.x, 1.1, C.v, 10); note('BARİYER GİTTİ!', F.car.g, 3.4, '#fdba74', 0.7); } else chime(1);
        toast(tf('GEÇİŞ {0} · GARANTİYE {1} KALDI!', n, numFmt(1e6 - n)), 2600, '#fde047'); if (NET() && !GUEST()) netEvent('dr_pass', { i, b: broke ? 1 : 0, n });
    }

    // --- GEÇİŞ ETİKETLERİ, HIZ KAMERASI ---
    function tagsSpin(dt) { F.tags.forEach((t, i) => { t.m.g.visible = !t.got; if (t.got) return; t.m.o.rotation.y = Math.sin(F.t * 1.9 + i) * 0.75; t.m.g.position.y = t.m.base + Math.sin(F.t * 2.4 + i * 1.3) * 0.12; t.m.h.material.opacity = 0.42 + Math.sin(F.t * 5 + i) * 0.12; }); if (F.boardT > 0 && (F.boardT -= dt) <= 0) BOARD.draw(F.passes); }
    function tags(dt) { const C = F.C; if (GUEST() || G.player.dead) return; F.tags.forEach((t, i) => { if (t.got) return; const q = X.rel(t.d); if (Math.abs(q) < 2.9 && Math.abs(t.x - C.x) < 1.75 && Math.abs(t.y - C.y - 1.0) < 1.75) { t.got = true; G.collect++; addScore(5000); mode.hud(); tagFx(t); if (NET()) netEvent('dr_tag', { i }); } }); }
    function tagFx() { const C = F.C; C.meter = Math.min(1, C.meter + 0.3); note('ETİKET!', F.car.g, 3.5, '#fde047', 0.75); playSfx('coin', { vol: 0.6 }); pop(C.d + 1, C.x, C.y + 1.6, C.v, GOLD, 12); }
    function cams(dt) { const C = F.C; F.flash.forEach(f => { const q = X.rel(f.d); if (f.p > 0 && q <= 0 && f.p < 20 && C.v > 41 && !GUEST()) { f.t = 0.35; chime(1.7); note('HIZ CEZASI: SİLİNDİ!', F.car.g, 3.4, '#e2e8f0', 0.62, 1.3); addScore(1000); } f.p = q; if (f.t > 0) { f.t -= dt; const k = Math.max(0, f.t / 0.35); f.s.scale.setScalar(16 * k + 0.01); f.s.material.opacity = k; } }); }

    // --- RÜŞVET: öndeki en yakın düşmana döner ---
    let bM = null; const bG = new THREE.BoxGeometry(0.62, 0.16, 0.34);
    function shoot(dt, play) {
        const C = F.C, p = G.player; C.throwCd -= dt; if (!play || p.dead || G.outro || !(input.throwPressed || input.throwHeld)) return;
        if (input.shieldHeld) { if (input.throwPressed && F.t - (F.tipT ?? -9) > 2) { F.tipT = F.t; note('KALKAN AÇIKKEN ATILMAZ!', F.car.g, 3.4, '#fde047', 0.55); } return; }
        if (C.throwCd > 0) return; C.throwCd = 0.23; p.throwT = 0.2; addBribe(!GUEST()); if (NET()) netEvent('dr_bribe', {}); playSfx('hit', { rate: 2.2, vol: 0.2 });
    }
    function addBribe(real) {
        const C = F.C; bM = bM || new THREE.MeshLambertMaterial({ color: '#2fae57', emissive: '#0c5a26' }); const m = new THREE.Mesh(bG, bM); F.scene.add(m); if (F.bribes.length > 26) { F.scene.remove(F.bribes.shift().mesh); }
        F.bribes.push({ mesh: m, d: C.d + 0.8, x: C.x + rand(-0.25, 0.25), y: C.y + 2.35, vd: C.v + 58, vx: C.vx * 0.3, vy: 1.2, life: 0.95, real, r: rand(0, 6) });
    }
    function bribes(dt) {
        F.bribes = F.bribes.filter(b => {
            b.life -= dt; let best = null, bd = 1e9; for (const e of F.foes.list) { if (e.dead) continue; const D = e.d - b.d; if (D > -1 && D < 52 && Math.abs(e.x - b.x) < 3.5 + D * 0.55 && D < bd) { bd = D; best = e; } } const T = F.boss; if (T && !T.dead && T.aim) { const a = T.aim(b), D = a.d - b.d; if (D > -2 && D < 95 && D < bd) { bd = D; best = a; } }
            if (best) { const t = Math.max(0.06, (best.d - b.d) / Math.max(18, b.vd - best.v)), k = 1 - Math.exp(-9 * dt); b.vx += ((best.x - b.x) / t - b.vx) * k; b.vy += (((best.ay ?? 1.5) - b.y) / t - b.vy) * k; b.vx = clamp(b.vx, -30, 30); } else b.vy -= 5 * dt;
            b.d += b.vd * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += dt * 17; place(b.mesh, b.d, b.x, b.y, b.r, 0.3);
            for (const e of F.foes.list) if (!e.dead && Math.abs(e.d - b.d) < e.hl + 1.0 && Math.abs(e.x - b.x) < e.hw + 0.4 && b.y < e.h + 0.7) { if (b.real) F.foes.hit(e, 1); else pop(b.d, b.x, b.y, b.vd * 0.5, GREEN, 4, 0.7); F.scene.remove(b.mesh); return false; }
            if (T && !T.dead && T.hitTest(b)) { if (b.real) T.hit(1, b); F.scene.remove(b.mesh); return false; }
            if (b.life <= 0 || b.y < 0) { F.scene.remove(b.mesh); return false; } return true;
        });
    }

    // --- GÖRÜNTÜ: araba, HIRHIZ, tekerlek, çakar, duman ---
    function pose(dt) {
        const C = F.C, p = G.player, c = F.car, g = c.g; if (!p) return; const acc = dt ? clamp((C.v - C.lastV) / dt, -30, 30) : 0; C.lastV = C.v; F.nod = damp(F.nod || 0, acc * 0.0022, 6, dt || 0.016); F.roll = damp(F.roll || 0, C.vx * 0.0095, 8, dt || 0.016);
        const yaw = -Math.atan2(C.vx * 0.9, Math.max(11, C.v)); F.yawV = damp(F.yawV || 0, yaw, 14, dt || 0.016); place(g, C.d, C.x, C.y, F.yawV + (C.spin || 0), (C.air ? clamp(C.vy * 0.018, -0.16, 0.2) : C.y > 0.02 ? 0.17 : 0), 0); c.body.rotation.set(F.nod, 0, F.roll); c.body.position.y = Math.sin(F.t * 31) * 0.006 * Math.min(1, C.v / 20);
        c.wheels.forEach(w => { w.i.rotation.x = -(F.wheel % 6.2832); if (w.front) w.o.rotation.y = -C.steer * 0.34; }); c.flags.forEach((f, i) => { const P = f.geometry.attributes.position; for (let k = 0; k < P.count; k++) { const x = P.getX(k); P.setZ(k, Math.sin(x * 14 - F.t * 22 + i) * 0.05 * x * (1 + C.v * 0.02)); } P.needsUpdate = true; f.rotation.z = -0.5 + Math.min(0.5, C.v * 0.03); });
        c.flash(C.turbo, F.t); c.stop.forEach(s => { s.material.opacity = damp(s.material.opacity, C.brake && C.v > 1 ? 0.95 : 0.12, 14, dt || 0.016); }); F.flames.forEach(s => { s.material.opacity = C.turbo ? 0.65 + Math.random() * 0.35 : 0; s.scale.setScalar(0.6 + Math.random() * 0.5); });
        const sh = shieldOn(); F.shield.visible = sh; if (sh) F.shield.rotation.set(Math.sin(F.t * 3) * 0.03, Math.sin(F.t * 2.1) * 0.05, 0);
        // HIRHIZ
        g.updateMatrixWorld(true); const m = p.m; v1.set(SEAT[0] + (F.mate && F.mate.fresh() ? (GUEST() ? 0.3 : -0.3) : 0), SEAT[1], SEAT[2]); c.body.localToWorld(v1); p.pos.copy(v1); c.body.getWorldQuaternion(q1).multiply(TURN); m.root.quaternion.copy(q1); p.facing = Math.atan2(2 * (q1.w * q1.y + q1.x * q1.z), 1 - 2 * (q1.x * q1.x + q1.y * q1.y)); at(C.d, 0, 0, v2); p.vel.set(-Math.sin(yawAt(C.d)) * C.v * 0.28, 0, -Math.cos(yawAt(C.d)) * C.v * 0.28);
        waveCape(p, dt || 0.016); if (p.throwT > 0) p.throwT -= dt; const th = p.throwT > 0 && !sh ? clamp(1 - p.throwT / 0.2, 0, 1) : -1; m.armL.rotation.x = sh && input.shieldHeld ? -1.45 : th >= 0 ? -2.7 + 1.5 * th : -0.35 + Math.sin(F.t * 3) * 0.05; m.armR.rotation.x = C.turbo ? -2.6 + Math.sin(F.t * 12) * 0.25 : -0.5 - C.steer * 0.2; m.body.rotation.z = -C.steer * 0.12; m.torso.rotation.x = damp(m.torso.rotation.x, p.dead ? 1.05 : 0, 7, dt || 1); m.body.rotation.x = p.dead ? 0 : clamp(C.v * 0.003, 0, 0.12); m.shield.visible = !(sh && input.shieldHeld); m.root.visible = g.visible = !(p.invuln > 0 && G.state === 'play' && Math.floor(p.invuln * 12) % 2 === 0) || p.dead;
        if (dt && G.state !== 'menu') { if (p.dead && Math.random() < 0.5) puff(C.d + 1.9, C.x + rand(-0.4, 0.4), 1.0, C.v * 0.6, 0, 3, 0.6, 3.2, 1.2, DARK, 0.6, 0, 1); else if (C.gas && C.v > 3 && Math.random() < 0.12) puff(C.d - 2.9, C.x + (Math.random() < 0.5 ? -0.56 : 0.56), C.y + 0.35, C.v * 0.35, 0, 0.5, 0.18, 0.9, 0.5, [0.55, 0.55, 0.58], 0.22, 0, 2); if (C.v > 24 && !C.air && Math.random() < 0.25) puff(C.d - 1.7, C.x + (Math.random() < 0.5 ? -0.9 : 0.9), 0.12, C.v * 0.3, rand(-1, 1), 0.8, 0.25, 1.4, 0.6, DUST, 0.14, 0, 1.5); }
    }
    function updNotes(dt) { F.notes = F.notes.filter(n => { n.life -= dt; if (n.life <= 0) { dropNote(n); return false; } n.s.position.y += dt * 0.8; n.s.material.opacity = Math.min(1, n.life / n.max * 3); return true; }); }

    // --- EKRAN ---
    const $ = id => document.getElementById(id); let shown = [-1, -1, 0];
    mode.hud = () => { $('kills').textContent = `${Math.min(G.kills, G.target)} / ${G.target}`; };
    mode.hud2 = () => { const C = F.C, k = Math.round(C.v * 4.86), m = Math.round(C.meter * 50) * 2, on = C.turbo ? 1 : 0; if (k !== shown[0]) $('dr-kmh').textContent = shown[0] = k; if (m !== shown[1]) $('dr-fill').style.width = (shown[1] = m) + '%'; if (on !== shown[2] || (m > 20) !== shown[3]) { shown[2] = on; shown[3] = m > 20; $('drive').classList.toggle('on', !!on); $('drive').classList.toggle('ready', !on && m > 20); $('b-jump').classList.toggle('empty', !on && m <= 20); } };

    // --- BÖLÜM SONU ---
    mode.outro = () => F.boss ? F.boss.outro() : { update: () => true, remove() {} };

    // --- İKİ KİŞİLİK: ikinci HIRHIZ yanında ayakta ---
    function mateModel() {
        const m = buildHirhiz(); m.hammer.visible = m.legL.visible = m.legR.visible = false; m.root.scale.setScalar(0.96); F.scene.add(m.root); const host = G.net && G.net.guest, tag = textSprite(host ? '1P' : '2P', { size: 44, height: 0.32, color: '#111827', bg: host ? 'rgba(148,163,184,0.95)' : 'rgba(252,211,77,0.95)' }); tag.position.y = 2.25; m.root.add(tag);
        F.mate = { m, at: 0, shield: 0, dead: false, throwT: 0, fresh: () => NET() && performance.now() - F.mate.at < 2000 };
    }
    function updMate() { const M = F.mate; if (!M) return; const on = M.fresh(); M.m.root.visible = on; if (!on) return; const c = F.car; v1.set(GUEST() ? -0.3 : 0.3, SEAT[1], SEAT[2]); c.body.localToWorld(v1); M.m.root.position.copy(v1); c.body.getWorldQuaternion(q1).multiply(TURN); M.m.root.quaternion.copy(q1); M.m.faceGroup.rotation.y = Math.PI; if (M.throwT > 0) M.throwT -= 1 / 60; M.m.armL.rotation.x = M.shield ? -1.45 : M.throwT > 0 ? -2.7 + 1.5 * (1 - M.throwT / 0.2) : -0.35; M.m.armR.rotation.x = -0.5; M.m.torso.rotation.x = M.dead ? 1.05 : 0; }
    mode.netPos = () => F && [input.shieldHeld && !G.player.dead ? 1 : 0, G.player.dead ? 1 : 0];
    mode.netPartner = a => { if (!F) return; if (!F.mate) mateModel(); const M = F.mate; M.shield = a[0]; M.dead = !!a[1]; M.at = performance.now(); };
    mode.netState = () => {
        if (!F) return null; const C = F.C, cars = F.cars.map((c, i) => [c, i]).filter(([c]) => c.on && c.d - C.d > -26 && c.d - C.d < 210).map(([c, i]) => [i, r1(c.d - C.d), r1(c.x), r1(c.v), r2(c.yaw)]);
        return { c: [r2(C.d), r2(C.x), r2(C.y), r2(C.v), r2(C.vx), C.turbo ? 1 : 0, r2(C.meter), C.gas ? 1 : 0, C.brake ? 1 : 0, r2(C.steer)], t: cars, g: [F.gate, F.passes, ...F.arms.map(a => a.want)], tg: F.tags.reduce((s, t, i) => s + (t.got ? 1 << i : 0), 0), f: F.foes.state(), bp: F.bossPhase ? 1 : 0, b: F.boss ? F.boss.state() : null };
    };
    mode.netApply = s => {
        if (!F || !GUEST() || !s.c || (G.state !== 'play' && G.state !== 'pause' && G.state !== 'dead')) return; const C = F.C, [d, x, y, v, vx, tb, me, gas, br, st] = s.c;
        if (!F.tgt || Math.abs(d - C.d) > 60) { C.d = d; C.x = x; } F.tgt = { d, x, y, vx }; C.v = v; C.vx = vx; C.meter = me; C.gas = !!gas; C.brake = !!br; C.steer = st; if (tb && !C.turbo) { siren(1.6); note('ÇAKAR!', F.car.g, 3.3, '#93c5fd', 0.7, 0.8); } C.turbo = !!tb;
        const on = new Set(); (s.t || []).forEach(([i, q, cx, cv, yw]) => { const c = F.cars[i]; on.add(i); if (!c.on || Math.abs(c.d - d - q) > 20) { c.d = d + q; c.x = cx; } c.on = true; c.td = d + q; c.tx = cx; c.v = cv; c.yaw = yw; }); F.cars.forEach((c, i) => { if (c.on && !on.has(i)) { c.on = false; F.T.hide(c); } });
        F.gate = s.g[0]; if (F.passes !== s.g[1]) { F.passes = s.g[1]; BOARD.draw(F.passes); } F.arms.forEach((a, i) => { a.want = s.g[2 + i]; }); F.tags.forEach((t, i) => { t.got = !!(s.tg & 1 << i); });
        F.bossPhase = !!s.bp; F.foes.apply(s.f, d); if (s.b) { if (!F.boss) { F.boss = makeGise(X, { mirror: s.b, again: F.sawBoss }); F.sawBoss = true; } F.boss.apply(s.b, d); } else if (F.boss && !F.boss.dead) { F.boss.remove(); F.boss = null; G.boss = null; $('boss-bar').hidden = true; }
    };
    function follow(dt) {   // misafir: ev sahibinin arabasına yumuşakça uyar
        const C = F.C, t = F.tgt; if (t) { t.d += C.v * dt; t.x += t.vx * dt; const k = 1 - Math.exp(-9 * dt), o = C.d; C.d += C.v * dt; C.d += (t.d - C.d) * k; C.x += (t.x - C.x) * k; C.y += (t.y - C.y) * (1 - Math.exp(-14 * dt)); C.air = C.y > 0.1; F.wheel += (C.d - o) / 0.36; }
        const k = 1 - Math.exp(-8 * dt); F.cars.forEach(c => { if (!c.on) return; c.td += c.v * dt; c.d += c.v * dt; c.d += (c.td - c.d) * k; c.x += (c.tx - c.x) * k; c.y = 0; });
    }
    mode.onNet = (k, m) => {
        if (!F || (G.state !== 'play' && G.state !== 'pause' && G.state !== 'dead')) return;
        if (k === 'dr_bribe') { if (F.mate) F.mate.throwT = 0.2; addBribe(!GUEST()); return; } if (!GUEST()) return;
        if (k === 'dr_hit') { if (m.w) note(m.w, F.car.g, 3.4, '#f87171', 0.8); crash(0.9); addTrauma(0.55); hurtPlayer(null); } else if (k === 'dr_pass') { F.passes = m.n; pass(m.i, !!m.b); } else if (k === 'dr_laf') { if (F.cars[m.c]) laf(F.cars[m.c], m.s, true); } else if (k === 'dr_tag') { const t = F.tags[m.i]; if (t) { t.got = true; tagFx(t); } } else F.foes.onNet(k, m);
    };
    mode.respawn = () => { const p = G.player; resetPlayer(p, p.pos.clone()); p.invuln = 2.5; F.inv = Math.max(F.inv, 1.5); sit(); updateHearts(); toast('YENİDEN ARABADASIN!', 1600, '#86efac'); };

    // Trafiği ekran kartına yaz (her çizimden önce)
    mode.draw = () => { const any = F.cars.some(c => c.on); F.T.show(any); if (!any) return; for (const c of F.cars) if (c.on) { at(c.d, c.x, c.y || 0, v1); e1.set(pitchAt(c.d), yawAt(c.d) + c.yaw, 0); F.T.put(c, m1.compose(v1, q1.setFromEuler(e1), ONE)); } F.T.flush(); };
    const cam0 = mode.camera; mode.camera = (c, dt) => { cam0(c, dt); if (F) mode.draw(); };
    return mode;
}
