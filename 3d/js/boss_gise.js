// HIRHIZ 3D: 12. bölümün canavarı DEV GİŞE. Köprünün gişesi yerinden sökülüp tekerleklenmiş, arabanın önünde geri geri bakarak gider.
// Üç geçidi var. Saldırıları: FATURA (yola yayılan sıra, hep iki kişilik boşluk), BARİYER (kırmızı yanan şeride uzun kol iner), BOZUK PARA (yuvarlanır),
// GEÇİT (üstüne gelir: bir geçit yeşil, ikisi kapalı). Yeşilden tam gaz geçilince bozulur, kasası açılır: o sırada her rüşvet üç kat vurur.
// Alnındaki sayaç canı azaldıkça dolar; canı bitince 1.000.000 olur ve kalan garantinin faturası HIRHIZ'a çıkar (bölüm sonu buradadır).
// İki kişilik: ev sahibi yönetir, state()/apply() ile misafir çizer; geçidin ve kolların hasarına ev sahibi karar verir.
import * as THREE from '../vendor/three.module.min.js';
import { G, diff, addScore, toast } from './state.js?v=1.49';
import { showBossBar, setBossBar } from './boss_core.js?v=1.49';
import { spawnFx, addTrauma } from './fx.js?v=1.49';
import { playSfx, horn, siren, crash, chime, printer, musicRate } from './audio.js?v=1.49';
import { canvasTex, fitText, textSprite, disposeSprite, clamp, damp, rand } from './util.js?v=1.49';
import { tr, tf, numFmt } from './i18n.js?v=1.49';
import { roundGeo } from './look.js?v=1.49';
import { Mesher, mx, CYL, CYL6, SPH } from './taksim.js?v=1.49';
import { GATES, PLAZA, at } from './yol.js?v=1.49';
import { amats, wheel, meshes, bariyer, glow, para, once } from './araclar.js?v=1.49';

const HOLD = 22, ARM_N = 7, ARM_L = 3.7, POSTS = [-7.75, -2.6, 2.6, 7.75], ST = ['gir', 'yol', 'fatura', 'bariyer', 'para', 'gecit', 'atla', 'acik', 'son'];
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;

// ------------------------------------------------------------------ MODEL (yüzü +Z'ye, arkadan gelen oyuncuya bakar)
function model(scene) {
    amats(); const g = new THREE.Group(), W = '#eceeed', B = '#1f5fa8', R = '#c9252b', K = '#22262b', Y = '#f2b51d';
    const S = new Mesher(); POSTS.forEach((x, i) => {
        S.geo('kaporta', roundGeo(1.15, 0.95, 5.2, 0.2), mx(x, 0.95, 0), K); for (let k = 0; k < 6; k++) S.geo('kaporta', roundGeo(0.19, 0.5, 0.1, 0.03), mx(x - 0.47 + k * 0.19, 1.0, 2.62), k % 2 ? '#17191c' : Y); [-1.75, 1.75].forEach(z => [-1, 1].forEach(s => wheel(S, 'parca', x + s * 0.42, z, 0.56, 0.36, '#9aa0a6')));
        S.geo('kaporta', roundGeo(0.85, 3.9, 1.7, 0.16), mx(x, 3.1, 0), W); for (let k = 0; k < 5; k++) S.geo('kaporta', roundGeo(0.88, 0.32, 1.73, 0.1), mx(x, 1.75 + k * 0.72, 0), k % 2 ? W : R); S.geo('parca', CYL6, mx(x + 0.3, 1.9, -1.1, 0, 0.09, 2.2, 0.09, 0.15), '#c9ced3'); });
    // kiriş: gişenin yüzü
    S.geo('kaporta', roundGeo(17.0, 2.1, 3.0, 0.42), mx(0, 5.75, 0), W); S.geo('kaporta', roundGeo(17.2, 0.42, 3.2, 0.16), mx(0, 4.86, 0), B); S.geo('kaporta', roundGeo(17.2, 0.3, 3.2, 0.12), mx(0, 6.85, 0), B); S.geo('parca', roundGeo(8.0, 1.02, 0.16, 0.06), mx(0, 5.62, 1.5), '#0b0f16');
    [-1, 1].forEach(s => { S.geo('parca', CYL, mx(s * 5.75, 5.8, 1.46, 0, 0.92, 0.3, 0.92, Math.PI / 2), K); S.geo('kaporta', roundGeo(0.5, 0.5, 0.5, 0.12), mx(s * 7.9, 7.2, 0.9), K); for (let k = 0; k < 3; k++) S.geo('parca', CYL, mx(s * (6.6 + k * 0.5), 7.4, -0.9, 0, 0.13, 1.1 + k * 0.25, 0.13), '#a9aeb3'); });
    for (let i = 0; i < 9; i++) S.geo('parca', SPH, mx(-8 + i * 2, 4.9, 1.62, 0, 0.07), '#c9ced3'); meshes(S, g, k => k === 'kaporta');
    // gözler: iri projektör, göz bebeği oyuncuyu izler, kapak kızınca iner
    const eyeM = new THREE.MeshBasicMaterial({ color: '#fff6d8' }), eyes = [-5.75, 5.75].map(x => { const e = new THREE.Group(); e.position.set(x, 5.8, 1.62); const w = new THREE.Mesh(new THREE.CircleGeometry(0.8, 28), eyeM), p = new THREE.Mesh(new THREE.CircleGeometry(0.36, 22), new THREE.MeshBasicMaterial({ color: '#141414' })); p.position.z = 0.02; const L = new Mesher(); L.geo('kaporta', roundGeo(1.95, 0.8, 0.12, 0.05), mx(0, 0, 0), B); const lid = meshes(L, new THREE.Group()); lid.position.set(0, 1.0, 0.07); lid.rotation.z = x < 0 ? -0.24 : 0.24; const h = glow('#ffd070', 4, 0.35); h.position.z = 0.1; e.add(w, p, lid, h); g.add(e); return { p, lid, h, x }; });
    // ağız: ışıklı yazı (sayaç ya da söz)
    const cv = document.createElement('canvas'); cv.width = 640; cv.height = 84; const c = cv.getContext('2d'), t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; let last = '';
    const led = (txt, col) => { const k = txt + col; if (k === last) return; last = k; c.fillStyle = '#07090d'; c.fillRect(0, 0, 640, 84); c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, txt, 320, 46, 610, 78, '"Courier New", monospace'); t.needsUpdate = true; }; led('0000000', '#fde047');
    const mouth = new THREE.Mesh(new THREE.PlaneGeometry(7.7, 0.9), new THREE.MeshBasicMaterial({ map: t })); mouth.position.set(0, 5.62, 1.6); g.add(mouth);
    // tepede kasa: kapağı açılınca altınlar görünür
    const box = new THREE.Group(), Q = new Mesher(); Q.geo('kaporta', roundGeo(3.4, 1.15, 1.7, 0.12), mx(0, 0.55, -0.35), '#5a636d'); Q.geo('parca', roundGeo(3.0, 0.86, 0.1, 0.04), mx(0, 0.56, 0.5), '#0c0d0f'); for (let i = 0; i < 26; i++) Q.geo('parca', CYL, mx(-1.25 + (i % 9) * 0.31, 0.26 + (i / 9 | 0) * 0.2, 0.56, 0, 0.15, 0.06, 0.15, Math.PI / 2 + (i % 3) * 0.2), i % 2 ? '#f2c230' : '#d9a21c'); meshes(Q, box, k => k === 'kaporta'); box.position.set(0, 6.98, 0.5); g.add(box);
    const D = new Mesher(); D.geo('kaporta', roundGeo(3.2, 1.0, 0.12, 0.05), mx(0, 0.5, 0), '#78828d'); D.geo('parca', CYL, mx(0, 0.52, 0.1, 0, 0.27, 0.08, 0.27, Math.PI / 2), '#d8dde2'); for (let i = 0; i < 4; i++) D.geo('parca', roundGeo(0.06, 0.66, 0.05, 0.02), mx(0, 0.52, 0.16, 0, 1, 1, 1, 0, i * Math.PI / 4), '#aeb6be'); const door = meshes(D, new THREE.Group(), k => k === 'kaporta'); door.position.set(0, 0.04, 0.56); box.add(door); const gold = glow('#ffc93a', 7, 0); gold.position.set(0, 0.6, 1.1); box.add(gold);
    // geçit ışıkları ve kapalı geçit kolları
    const okT = once('okT', () => [0, 1].map(k => canvasTex(128, 128, (q, w) => { q.fillStyle = k ? '#0a5f2a' : '#6b0f12'; q.fillRect(0, 0, w, w); q.strokeStyle = k ? '#7dffa5' : '#ff6a62'; q.lineWidth = 20; q.lineCap = 'round'; q.beginPath(); if (k) { q.moveTo(64, 104); q.lineTo(64, 26); q.moveTo(30, 58); q.lineTo(64, 24); q.lineTo(98, 58); } else { q.moveTo(32, 32); q.lineTo(96, 96); q.moveTo(96, 32); q.lineTo(32, 96); } q.stroke(); })));
    const gates = GATES.map(x => { const o = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.35), new THREE.MeshBasicMaterial({ map: okT[0] })); o.position.set(x, 4.0, 1.0); const h = glow('#ff3a30', 3.6, 0.35); h.position.set(x, 4.0, 1.2); const a = new THREE.Group(), b = bariyer(4.0, 0.12); a.add(b); a.position.set(x - 2.02, 1.45, 1.1); g.add(o, h, a); return { x, o, h, a, set(k) { o.material.map = okT[k ? 1 : 0]; h.material.color.set(k ? '#39ff7a' : '#ff3a30'); } }; });
    const sir = [-7.9, 7.9].map((x, i) => { const h = glow(i ? '#3b82ff' : '#ff2a2a', 4.5, 0); h.position.set(x, 7.6, 1.1); g.add(h); return h; });
    g.visible = false; scene.add(g);
    // yere inen uzun kollar ve kırmızı şeritler yol boyunca kıvrılır: parça parça, yol koordinatında yerleştirilir
    const segM = new THREE.MeshBasicMaterial({ color: '#ff2418', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }), strips = [0, 1].map(() => Array.from({ length: 9 }, () => { const o = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.0).rotateX(-Math.PI / 2), segM); o.renderOrder = 2; o.visible = false; scene.add(o); return o; }));
    const arms = [0, 1].map(() => Array.from({ length: ARM_N }, (_, i) => { const q = new THREE.Group(), A = new Mesher(); A.geo('mat', roundGeo(0.5 - i * 0.035, 0.42 - i * 0.03, ARM_L, 0.08), mx(0, 0, 0), i % 2 ? '#f8fafc' : R); meshes(A, q); q.visible = false; scene.add(q); return q; }));
    return { g, eyes, eyeM, led, mouth, box, door, gold, gates, sir, strips, arms, segM };
}

// ------------------------------------------------------------------ CANAVAR
let MOD = null, modScene = null;
export function makeGise(X, { warm = false, again = false, mirror = null } = {}) {
    if (!MOD || modScene !== X.F.scene) { MOD = model(X.F.scene); modScene = X.F.scene; } if (warm) return MOD;
    const m = MOD, F = X.F, hp0 = mirror ? mirror[3] : Math.round(260 * diff().boss);
    const T = { name: 'DEV GİŞE', root: m.g, pos: m.g.position, hp: hp0, maxHp: hp0, dead: false, d: F.C.d - 40, x: 0, y: 0, v: F.C.v, gap: -40, st: 'gir', t: 0, n: 0, lanes: [], gate: 1, open: 0, hurtT: 0, hw: 8, hl: 2.4, slam: 0, cd: 1, wave: 0, passed: false, told: again, fallT: 0, stunN: 0, update, hitTest, hit, aim, state, apply, remove, outro, look };
    m.g.visible = true; m.g.rotation.order = 'YXZ'; m.box.visible = true; m.g.scale.setScalar(1); G.boss = T; showBossBar(T);
    if (!mirror) { toast(again ? 'DEV GİŞE GERİ GELDİ!' : 'BÖLÜM SONU CANAVARI: DEV GİŞE!', 2600, '#fca5a5'); } else if (!again) toast('BÖLÜM SONU CANAVARI: DEV GİŞE!', 2600, '#fca5a5'); siren(2); addTrauma(0.3);
    const tempo = v => { if (T.rate !== v) musicRate(T.rate = v); };
    const C = () => F.C, phase = () => T.hp > T.maxHp * 0.66 ? 0 : T.hp > T.maxHp * 0.33 ? 1 : 2, go = s => { T.st = s; T.t = 0; T.wave = 0; T.slam = 0; if (s !== 'bariyer') T.lanes = []; };
    const SEQ = [['fatura', 'bariyer', 'gecit'], ['para', 'bariyer', 'fatura', 'gecit'], ['bariyer', 'para', 'fatura', 'bariyer', 'gecit']], spd = () => 0.86 + 0.14 * diff().speed;
    function aim(b) { const x = T.st === 'acik' ? 0 : clamp(b.x, -7, 7); return { d: T.d, x, v: T.v, ay: T.st === 'acik' ? 7.4 + T.y : 5.7 + T.y }; }
    function hitTest(b) { return T.st !== 'son' && Math.abs(b.d - T.d) < 2.2 && b.y > 3.6 + T.y && Math.abs(b.x) < 8.6; }
    function hit(n, b) {   // kasası açıkken beş kat işler
        if (T.dead || T.st === 'gir') return; const k = T.st === 'acik' ? 3 : 0.6; T.hp -= n * k; T.hurtT = 0.1; setBossBar(T); if (b) X.pop(b.d, b.x, b.y, T.v, k > 1 ? X.GOLD : X.GREEN, k > 1 ? 9 : 4); playSfx('hit', { rate: k > 1 ? 1.1 : 1.4, vol: 0.4 }); if (k > 1) { addScore(150); addTrauma(0.05); if (Math.random() < 0.4) playSfx('coin', { vol: 0.25 }); }
        if (T.hp <= 0) die();
    }
    function die() { if (T.dead) return; T.hp = 0; T.dead = true; go('son'); if (!X.GUEST()) addScore(20000); F.foes.clearShots(); X.fire(T.d, 0, 5.5, T.v, 1.6); X.fire(T.d, -6, 4, T.v, 1.1); X.fire(T.d, 6, 4, T.v, 1.1); crash(1.2); playSfx('boom', { vol: 1 }); addTrauma(0.9); X.note(numFmt(1e6) + '!', F.car.g, 4.2, '#fde047', 1.2, 2.2); setBossBar(T); }

    function update(dt) {
        const c = C(); T.t += dt; if (T.hurtT > 0) T.hurtT -= dt;
        if (X.GUEST()) { T.d += T.v * dt; if (T.td !== undefined) { T.td += T.v * dt; T.d += (T.td - T.d) * (1 - Math.exp(-9 * dt)); } T.gap = T.d - c.d; T.y += ((T.ty || 0) - T.y) * (1 - Math.exp(-12 * dt)); if (T.st === 'bariyer') T.slam = T.lanes.length && T.t > T.tel ? 1 : 0; }
        else think(dt, c); draw(dt, c); tempo(T.st === 'son' ? 1 : [1.05, 1.1, 1.16][phase()]);   // kızdıkça müzik hızlanır
    }
    function think(dt, c) {
        const live = !G.player.dead && G.state === 'play' && !G.outro, o = T.d; T.gap = T.d - c.d;
        const keep = h => { T.d += (c.v + (h - T.gap) * 1.6) * dt; };
        switch (T.st) {
            case 'gir': case 'atla': {   // arkadan zıplayıp önüne iner
                const L = T.st === 'gir' ? 2.5 : 1.55, a = T.st === 'gir' ? 1.0 : 0.25, k = clamp((T.t - a) / (L - a), 0, 1), h = T.open ? 15 : HOLD; if (T.t < a) { T.d = c.d + (T.st === 'gir' ? -40 + 27 * T.t / a : T.from ?? -10); T.y = 0; } else { T.g0 = T.g0 ?? T.gap; T.d = c.d + T.g0 + (h - T.g0) * k; T.y = Math.sin(k * Math.PI) * 10.5; }
                if (T.t >= L) { T.y = 0; T.g0 = undefined; land(); if (T.open) { go('acik'); } else { go('yol'); T.cd = 0.7; } } break; }
            case 'yol': keep(HOLD); if (live && (T.cd -= dt) <= 0) { const s = SEQ[phase()]; go(s[T.n++ % s.length]); begin(c); } break;
            case 'fatura': { keep(HOLD); const W = 2 + (phase() === 2 ? 1 : 0), g = phase() ? 0.85 : 1.0; if (T.wave < W && T.t > 0.75 + T.wave * g) { T.wave++; bills(c); } if (T.t > 1.35 + (W - 1) * g) { go('yol'); T.cd = 0.45 * diff().fire; } break; }
            case 'para': { keep(HOLD + 2); if (T.wave < 4 && T.t > 0.6 + T.wave * 0.5) { const s = T.wave++ % 2 ? 1 : -1; [s * 2.4, s * 6.6].forEach(x => F.foes.fire('para', T.d - 2, x, 1, c.v - 18 * spd(), -s * rand(1.6, 3.2), 0, 1.0)); playSfx('coin', { vol: 0.4 }); } if (T.t > 3.2) { go('yol'); T.cd = 0.6 * diff().fire; } break; }
            case 'bariyer': { keep(HOLD - 2); const N = 2 + (phase() === 2 ? 1 : 0); if (T.slam && T.t > T.tel + 0.55) { T.slam = 0; if (++T.wave < N) aimArms(c); else { go('yol'); T.cd = 0.5 * diff().fire; } }
                else if (!T.slam && T.lanes.length && T.t > T.tel) { T.slam = 1; crash(0.8); addTrauma(0.4); T.lanes.forEach(i => { X.sparks(c.d + 1, GATES[i], 0.3, c.v, 8); X.dust(c.d + 4, GATES[i], 0.2, c.v, 6, 1.3); }); if (live && c.y < 1.1 && T.lanes.some(i => Math.abs(c.x - GATES[i]) < 2.35)) X.hurt('BARİYER!', 0.6); } break; }
            case 'gecit': {   // yavaşlayıp üstüne gelir
                const w = T.t < 0.9 ? 0 : [10.5, 12, 13.5][phase()]; if (T.t < 0.9) keep(HOLD); else T.d += (c.v - w) * dt; T.gap = T.d - c.d;
                if (Math.abs(T.gap) < 5 && !T.passed) posts(c); if (T.gap < 1.2 && !T.passed) { T.passed = true; crossing(c, live); } if (T.gap < -10) { T.from = T.gap; go('atla'); } break; }
            case 'acik': keep(15); if (T.t > (phase() === 2 ? 4.8 : 5.6)) { T.open = 0; go('yol'); T.cd = 0.8; } break;
            case 'son': T.fallT += dt; if (T.y > 0) { T.vy = (T.vy || 0) - 30 * dt; T.y = Math.max(0, T.y + T.vy * dt); if (!T.y) land(); } T.v = damp(T.v, 0, 1.1, dt); T.d += Math.max(0, T.v) * dt; if (T.d < c.d + 15) { T.d = c.d + 15; } if (T.fallT > 1.7 && !T.told2) { T.told2 = true; X.bossDown(); } return;
        }
        if (T.st !== 'son') T.v = dt ? clamp((T.d - o) / dt, -10, 90) : T.v;
    }
    function begin(c) {
        if (T.st === 'bariyer') aimArms(c); else if (T.st === 'gecit') { const now = c.x < -2.6 ? 0 : c.x > 2.6 ? 2 : 1, f = [0, 1, 2].filter(i => i !== now); T.gate = f[Math.random() * 2 | 0]; T.passed = false; chime(0.8); toast('YEŞİL GEÇİTTEN TAM GAZ GEÇ!', 2300, '#86efac'); } else if (T.st === 'fatura') horn(0.7);
    }
    function aimArms(c) { const now = c.x < -2.6 ? 0 : c.x > 2.6 ? 2 : 1, L = [now]; if (phase() > 0 || G.difficulty === 'hard') { L.push(now === 1 ? (Math.random() < 0.5 ? 0 : 2) : 2 - now); } T.lanes = L;   // iki kol inerken yandaki şerit hep boş: kaçacak yer yakında
        T.t = 0; T.tel = [1.1, 1.0, 0.9][phase()] * (0.75 + 0.25 * diff().fire); if (phase() === 2 && T.wave) F.foes.fire('para', T.d - 2, rand(-5, 5), 1, c.v - 17 * spd(), rand(-3, 3), 0, 1.0); T.slam = 0; horn(0.6); }
    function bills(c) {   // yolu kaplayan sıra: yan yana iki fatura hep eksik
        const Tm = Math.max(0.6, T.gap / (20 * spd())), hole = Math.floor(rand(0, 6)); for (let i = 0; i < 7; i++) if (i !== hole && i !== hole + 1) { const x = -7.2 + i * 2.4; F.foes.fire('fatura', T.d - 2, x * 0.55, 5.4, c.v - 20 * spd(), (x - x * 0.55) / Tm, 0, 0.8); } X.note('ÖDE!', m.g, 8.6, '#fca5a5', 1.5, 0.9); playSfx('hit', { rate: 1.6, vol: 0.3 });
    }
    // Geçidin ayakları: araba ayağa denk gelirse en yakın geçide itilir
    function posts(c) { for (const x of POSTS) { const dx = c.x - x, w = X.HW + 0.6; if (Math.abs(dx) >= w || Math.abs(T.gap) > 4.6) continue; const s = Math.abs(x) > 5 ? -Math.sign(x) : Math.sign(dx) || 1; c.x = x + s * w; c.vx = s * 2; X.sparks(c.d + 1, c.x, 0.7, c.v, 3); } }
    function crossing(c, live) {
        const i = c.x < -2.6 ? 0 : c.x > 2.6 ? 2 : 1; if (!live) return;
        if (i === T.gate) { if (c.v < 21) { X.note('DAHA HIZLI GEÇ!', F.car.g, 3.5, '#fde047', 0.75); return; } T.open = 1; T.stunN++; X.note('KAÇAK GEÇİŞ!', F.car.g, 3.5, '#4ade80', 1.0, 1.5); chime(1.4); addScore(3000); X.sparks(c.d + 3, GATES[i], 4.4, c.v, 16); X.fire(c.d + 4, GATES[i], 5, c.v, 0.6); addTrauma(0.3); }
        else { m.gates[i].hitT = 1; X.sparks(c.d + 2.5, c.x, 1.3, c.v, 12); if (c.y < 1.2) X.hurt('BARİYER!', 0.55); }
    }
    function land() { const c = C(); crash(1); addTrauma(0.65); POSTS.forEach(x => X.dust(T.d - 1, x, 0.2, c.v * 0.9, 7, 1.7)); }

    // --- GÖRÜNTÜ ---
    const E = new THREE.Vector3();
    function draw(dt, c) {
        const t = F.t, st = T.st, sway = st === 'son' ? 0 : Math.sin(t * 1.7) * 0.25, acik = st === 'acik', hop = T.y > 0.05; X.place(m.g, T.d, sway, T.y, 0, hop ? (T.st === 'gir' ? 0.14 : 0.1) * Math.cos(clamp(T.t, 0, 2) * 2) : acik ? Math.sin(t * 17) * 0.012 : Math.sin(t * 9) * 0.004, acik ? Math.sin(t * 8) * 0.02 : 0);
        if (st === 'son') fall(dt);
        // yüz
        const mad = st === 'fatura' || st === 'bariyer' || (st === 'para' && T.t < 1), dizzy = acik || st === 'son'; m.eyeM.color.set(T.hurtT > 0 ? '#ff5a4a' : dizzy ? '#b9c2cc' : mad ? '#ffb3a0' : '#fff6d8');
        m.eyes.forEach((e, i) => { e.p.position.x = dizzy ? Math.cos(t * 9 + i * 2) * 0.34 : clamp((c.x - e.x) * 0.05, -0.34, 0.34); e.p.position.y = dizzy ? Math.sin(t * 9 + i * 2) * 0.34 : -0.2; e.lid.position.y = damp(e.lid.position.y, mad ? 0.52 : dizzy ? 0.7 : 0.94, 9, dt); e.h.material.opacity = mad ? 0.7 : 0.3; e.h.material.color.set(mad ? '#ff5a3a' : '#ffd070'); });
        const cnt = Math.round((1 - T.hp / T.maxHp) * 1e6); if (st === 'gecit') m.led(tr('GEÇ BAKALIM!'), '#4ade80'); else if (acik) m.led(Math.floor(t * 5) % 2 ? tr('HATA!') : tr('KASA AÇIK!'), '#f87171'); else if (st === 'fatura' && T.t < 1.1) m.led(tr('ÖDE! ÖDE! ÖDE!'), '#f87171'); else if (st === 'bariyer') m.led(tr('KIRMIZIDAN ÇEKİL!'), '#f87171'); else if (st === 'para') m.led(tr('PARA ÜSTÜ YOK!'), '#fde047'); else m.led(String(cnt).padStart(7, '0'), T.dead ? '#4ade80' : '#fde047');
        const op = acik || (T.open && st === 'atla') ? 1 : 0; m.door.rotation.x = damp(m.door.rotation.x, op ? 1.9 : 0, 9, dt); m.gold.material.opacity = op * (0.6 + Math.sin(t * 14) * 0.2); if (acik && Math.random() < 0.6) X.puff(T.d - 1, rand(-1.2, 1.2), 7.6, T.v - rand(2, 9), rand(-4, 4), rand(3, 8), 0.34, 0.2, 0.8, X.GOLD, 1, 0.3, 0.4); if (acik && Math.random() < 0.5) X.puff(T.d, rand(-8, 8), rand(4, 7), T.v * 0.7, 0, 3, 0.8, 4, 1.2, X.DARK, 0.5, 0, 1);
        m.sir.forEach((s, i) => { s.material.opacity = st !== 'son' && Math.floor(t * 6) % 2 === i ? 0.9 : 0; });
        m.gates.forEach((q, i) => { const green = st === 'gecit' ? i === T.gate : false, up = st === 'gecit' ? green : st === 'gir' || st === 'atla'; q.set(green); q.h.material.opacity = green ? 0.9 : 0.4; q.a.rotation.z = damp(q.a.rotation.z, up ? 1.45 : st === 'son' ? 0.9 : 0, 8, dt); });
        // kollar ve kırmızı şeritler
        const tel = T.lanes.length && st === 'bariyer' ? clamp(T.t / T.tel, 0, 1) : 0; m.segM.opacity = tel ? (T.slam ? 0.62 : 0.2 + 0.26 * (Math.sin(T.t * (9 + tel * 12)) * 0.5 + 0.5)) : 0;
        m.strips.forEach((L, k) => { const i = T.lanes[k], on = tel > 0 && i !== undefined; L.forEach((o, n) => { o.visible = on; if (on) X.place(o, T.d - 3.5 - n * 3.95, GATES[i], 0.12); }); });
        m.arms.forEach((L, k) => { const i = T.lanes[k], on = tel > 0 && i !== undefined, a = T.slam ? Math.max(0, 1.35 - (T.t - T.tel) * 11) : 1.35 + 0.25 * tel, ext = T.slam ? 1 : 0.18 + tel * 0.82, lift = T.slam && T.t - T.tel > 0.4 ? (T.t - T.tel - 0.4) * 3 : 0; L.forEach((o, n) => { o.visible = on; if (!on) return; const s = 1.2 + (n + 0.5) * ARM_L * ext, A = a + lift; X.place(o, T.d - 1.6 - s * Math.cos(A), GATES[i], (T.slam ? 0.45 + 2.9 * clamp(A / 1.35, 0, 1) : 3.35) + s * Math.sin(A), 0, -A); }); });
        if (dt && st !== 'son' && T.y < 0.1 && T.v > 10) POSTS.forEach(x => { if (Math.random() < 0.12) X.puff(T.d + 2.4, x, 0.3, T.v * 0.4, rand(-1, 1), 1, 0.5, 2.4, 0.7, X.DUST, 0.2, 0, 1.4); });
    }
    function fall(dt) {   // yıkılış: yana yatar, tekerlekleri tüter
        const k = clamp(T.fallT / 1.1, 0, 1); m.g.rotation.z += 0.10 * k; m.g.position.y -= 1.05 * k * k; m.g.rotation.x += 0.10 * k + Math.sin(T.fallT * 20) * 0.02 * (1 - k); if (X.GUEST()) { T.fallT += dt; T.v = damp(T.v, 0, 1.1, dt); T.ty = 0; } if (Math.random() < 0.5) X.puff(T.d, rand(-7, 7), rand(2, 6), T.v * 0.5, 0, 4, 1, 5, 1.6, X.DARK, 0.55, 0, 1); if (T.fallT < 1.6 && Math.random() < 0.25) X.fire(T.d - 1, rand(-7, 7), rand(3, 6), T.v, 0.5);
    }
    function look() {}
    function remove() { musicRate(1); m.g.visible = false; m.strips.flat().forEach(o => { o.visible = false; }); m.arms.flat().forEach(o => { o.visible = false; }); }

    // --- İKİ KİŞİLİK ---
    function state() { return [r1(T.d), r2(T.y), Math.max(0, r1(T.hp)), T.maxHp, T.dead ? 1 : 0, ST.indexOf(T.st), r2(T.t), T.gate, T.lanes, T.open, r2(T.tel || 1), r1(T.v)]; }
    function apply(s) {
        const [d, y, hp, mh, dead, st, t, gate, lanes, open, tel, v] = s, n = ST[st]; if (Math.abs(T.d - d) > 25) T.d = d; T.td = d; T.ty = y; T.v = v; T.maxHp = mh; T.gate = gate; T.open = open; T.tel = tel; if (hp < T.hp) { T.hurtT = 0.1; playSfx('hit', { rate: 1.2, vol: 0.3 }); } T.hp = hp; setBossBar(T);
        if (n !== T.st || String(lanes) !== String(T.lanes) || t < T.t - 0.5) { if (n === 'gecit' && T.st !== 'gecit') toast('YEŞİL GEÇİTTEN TAM GAZ GEÇ!', 2300, '#86efac'); if ((T.st === 'gir' || T.st === 'atla') && (n === 'yol' || n === 'acik')) land(); T.st = n; T.t = t; } T.lanes = lanes; if (dead && !T.dead) die();
    }

    // ------------------------------------------------------------------ BÖLÜM SONU: kalan garantinin faturası HIRHIZ'a çıkar
    function outro() {
        const o = { t: 0, ps: [], step: 0 }, sc = F.scene, c = C(), g = new THREE.Group(); sc.add(g);
        const W = 3.0, L = 15, paper = canvasTex(384, 1920, (q, w, h) => {
            q.fillStyle = '#fffef6'; q.fillRect(0, 0, w, h); q.textAlign = 'center'; q.textBaseline = 'middle'; const row = (s, y, z, col = '#1f2937') => { q.fillStyle = col; fitText(q, s, w / 2, y, w - 40, z); }; const two = (a, b, y, col = '#1f2937') => { q.fillStyle = col; q.textAlign = 'left'; fitText(q, a, 22, y, 196, 40); q.textAlign = 'right'; fitText(q, b, w - 22, y, 150, 40); q.textAlign = 'center'; };
            for (let i = 0; i < 2; i++) { const y = i * 960; row(tr('GARANTİ FATURASI'), y + 70, 60, '#b91c1c'); q.fillStyle = '#9ca3af'; for (let k = 0; k < 24; k++) q.fillRect(16 + k * 15, y + 122, 9, 4); two(tr('GARANTİ'), numFmt(1e6), y + 190); two(tr('GEÇEN'), String(Math.max(1, F.passes)), y + 262); two(tr('EKSİK'), numFmt(1e6 - Math.max(1, F.passes)), y + 334, '#b91c1c'); q.fillStyle = '#9ca3af'; for (let k = 0; k < 24; k++) q.fillRect(16 + k * 15, y + 388, 9, 4); row(tr('ÖDEYECEK:'), y + 460, 48); row('HIRHIZ', y + 560, 110, '#b91c1c'); two(tr('ÇUVAL'), tr('YETMEZ'), y + 680); two(tr('YAZLIK'), tr('YETMEZ'), y + 746); two(tr('SARAY'), tr('OLABİLİR'), y + 812); q.fillStyle = '#111827'; for (let k = 0, x = 40; x < w - 50; k++) { const b = 3 + (k * 7 % 5) * 2; q.fillRect(x, y + 860, b, 60); x += b + 4 + (k * 3 % 4); } }
        });
        const N = 30, geo = new THREE.PlaneGeometry(W, 1, 2, N), pm = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: paper, side: THREE.DoubleSide, emissive: '#6a675c' })); pm.frustumCulled = false; pm.castShadow = true; g.add(pm);
        const d0 = () => T.d - 1.9, V = new THREE.Vector3(), P = geo.attributes.position, U = geo.attributes.uv;
        // kâğıt: ağızdan çıkar, öne eğilip yere iner, arabanın üstüne doğru yürür
        const shape = len => { for (let i = 0; i <= N; i++) { const s = len * i / N, r = 2.2; let q, y; const out = 0.5; if (s < out) { q = s; y = 4.7; } else { const u = s - out, fall = 3.4; if (u < fall) { const a = u / fall; q = out + 1.1 * Math.sin(a * 1.4); y = 4.7 - fall * a * (0.86 + 0.14 * a) - 0.0; } else { q = out + 1.08 + (u - fall); y = 0.9 - 0.72 * Math.min(1, (u - fall) / 1.6) + Math.abs(Math.sin((u - fall) * 1.3 - o.t * 1.5)) * 0.2; } } y = Math.max(0.12, y); for (let k = 0; k < 3; k++) { at(d0() - q, (k - 1) * W / 2, y, V); const n = i * 3 + k; P.setXYZ(n, V.x, V.y, V.z); U.setXY(n, k / 2, Math.min(1, (len - s) / L)); } } P.needsUpdate = U.needsUpdate = true; geo.computeVertexNormals(); };
        T.gapO = 15; shape(0.01); o.coins = []; const say = (txt, par, y, h) => { const b = textSprite(txt, { size: 44, height: h, color: '#111827', bg: 'rgba(248,250,252,0.96)' }); b.position.set(0, y, 0); par.add(b); o.ps.push([b, par]); return b; };
        // kamera: arabanın önünden yana, hem HIRHIZ hem fatura görünsün
        const cp = new THREE.Vector3(), cl = new THREE.Vector3(), side = a => Math.min(8.3, c.x + a); document.body.classList.add('cine'); F.cine = (cam, dt) => {
            const near = o.t > 5.4, port = cam.aspect < 1; if (near && !o.cut) { o.cut = true; o.look = null; }   // söz sırasında yakın çekime geçer
            if (near) at(c.d + (port ? 7.4 : 4.7), side(port ? 3.4 : 3.1), 2.95, cp); else { const k = clamp(o.t / 1.5, 0, 1), e = k * k * (3 - 2 * k); at(c.d - 10 + 4.4 * e, side((port ? 2.4 : 4.6) * e), 4.5 - 1.0 * e, cp); }
            at(c.d + (near ? 0.1 : 6.5), c.x * (near ? 1 : 0.75), near ? 2.55 : 2.75, cl); if (!o.look) { o.look = cl.clone(); o.pos = near || !o.pos ? (near ? cp : cam.position).clone() : o.pos; } o.pos.lerp(cp, 1 - Math.exp(-5 * dt)); o.look.lerp(cl, 1 - Math.exp(-4 * dt)); cam.position.copy(o.pos); cam.lookAt(o.look); };   // sarsıntı birikmesin diye kendi yerini tutar
        // rampanın ya da gişelerin içinde durmasın: önü açılana kadar ağır ağır sürer
        const blocked = () => c.air || c.y > 0.05 || F.ramps.some(r => { const q = X.rel(r.d); return q > -9 && q < 34; }) || (q => q > -30 && q < 36)(X.rel(PLAZA)); o.wait = 0;
        o.update = dt => {
            T.d = Math.max(T.d, c.d + 14.5); T.gapO = T.d - c.d; if (T.v > 0) T.v = damp(T.v, 0, 4, dt); if (!X.GUEST()) { if (o.wait < 5 && !o.go && blocked()) { o.wait += dt; c.v = damp(c.v, 24, 3, dt); return false; } o.go = true; c.v = Math.max(0, c.v - 26 * dt); if (c.v > 2) c.x = damp(c.x, -1.6, 1.6, dt); } o.t += dt;
            if (o.step === 0 && o.t > 0.5) { o.step = 1; spawnFx('confetti', at(T.d - 2, -4, 6, V).clone(), 3, 0); spawnFx('confetti', at(T.d - 2, 4, 6, V).clone(), 3, 0.3); chime(1.2); toast(tf('SAYAÇ DOLDU: {0}!', numFmt(1e6)), 2200, '#86efac'); }
            if (o.step === 1 && o.t > 2.1) { o.step = 2; printer(3.0); m.led(tr('FATURA'), '#f87171'); }
            const k = clamp((o.t - 2.1) / 3.2, 0, 1); if (o.t > 2.1) shape(0.4 + (T.gapO - 2.6) * k);
            if (o.step === 2 && o.t > 5.5) { o.step = 3; say('Ben mi ödeyeceğim?!', F.car.g, 3.45, 0.5); crash(0.3); }
            if (o.step === 3 && o.t > 7.2) { o.step = 4; o.pay = 0; }
            if (o.step >= 4 && o.t < 10) { o.pay -= dt; if (o.pay <= 0) { o.pay = 0.09; const p = para(0.24); p.g.position.copy(G.player.pos).y += 1.3; sc.add(p.g); o.coins.push({ g: p.g, a: p.g.position.clone(), t: 0 }); if (Math.random() < 0.4) playSfx('coin', { vol: 0.3 }); } const s = G.player.m.sack; s.scale.setScalar(Math.max(0.25, s.scale.x - dt * 0.5)); }
            o.coins = o.coins.filter(q => { q.t += dt / 0.95; at(T.d - 1.5, 0, 5.2, E); q.g.position.lerpVectors(q.a, E, q.t); q.g.position.y += Math.sin(q.t * Math.PI) * 2.6; q.g.rotation.x += dt * 9; if (q.t < 1) return true; sc.remove(q.g); return false; });
            if (o.step === 4 && o.t > 9.6) { o.step = 5; o.ps.forEach(([b, par]) => { par.remove(b); disposeSprite(b); }); o.ps = []; say('ÇUVAL BOŞ! KALANI TAKSİTLE!', F.car.g, 3.45, 0.44); chime(0.6); }
            return o.t > 12;
        };
        o.remove = () => { F.cine = null; document.body.classList.remove('cine'); sc.remove(g); paper.dispose(); geo.dispose(); o.ps.forEach(([b, par]) => { par.remove(b); disposeSprite(b); }); o.ps = []; o.coins.forEach(q => sc.remove(q.g)); o.coins = []; };
        return o;
    }
    return T;
}
