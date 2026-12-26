// HIRHIZ 3D: 12. bölümün düşmanları ve attıkları (sürüş surus.js'te, araç biçimleri araclar.js'te).
//  hafriyat kamyonu: damperini kaldırıp yola moloz döker (zıplanır, yana kaçılır, kalkan kırar)
//  dolmuş: önüne geçip sinyal yakar, sonra ANİ FREN yapar (şerit değiştir); arada bozuk para saçar
//  gişeci: tekerlekli kulübesinin penceresinden fatura fırlatır: beşli yelpaze (hep bir boşluk var) ya da nişanlı üçlü (kalkan durdurur)
// Hepsi arabanın önünde belli bir uzaklıkta gider; araba durursa geri geri gelir. Değmek can götürmez: çakarla çarpan onlara hasar verir.
// İki kişilikte her şey ev sahibinde döner; misafir state()/apply() listesini çizer.
import * as THREE from '../vendor/three.module.min.js';
import { G, diff, addScore } from './state.js?v=1.49';
import { addTrauma } from './fx.js?v=1.49';
import { playSfx, horn, clang, crash, chime } from './audio.js?v=1.49';
import { clamp, damp, rand } from './util.js?v=1.49';
import { netEvent } from './net.js?v=1.49';
import { HALF, LANES, BRIDGE, COAST, wrap } from './yol.js?v=1.49';
import { hafriyat, dolmus, gisePulu, kaya, fatura, para } from './araclar.js?v=1.49';

const KINDS = {   // hold: arabanın ne kadar önünde gider · hp: kaç rüşvette teslim olur · ay: rüşvetin nişan aldığı yükseklik
    kamyon: { make: hafriyat, hold: 23.5, hp: 17, score: 4000, ay: 1.7 },
    dolmus: { make: dolmus, hold: 15.5, hp: 14, score: 3000, ay: 1.4 },
    gise: { make: gisePulu, hold: 25, hp: 13, score: 3000, ay: 2.2 }
};
const ORDER_B = ['kamyon', 'gise', 'kamyon', 'gise', 'dolmus'], ORDER_C = ['dolmus', 'kamyon', 'dolmus', 'gise', 'dolmus'];
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;

export function makeFoes(X) {
    const Y = { list: [], shots: [] }, pool = { kamyon: [], dolmus: [], gise: [] }, spool = { kaya: [], fatura: [], para: [] }; let nid = 0, seq = 0;
    // Can çubuğu: vurulunca görünür
    const bg = new THREE.PlaneGeometry(1, 1), bM = new THREE.MeshBasicMaterial({ color: '#0b0f16', transparent: true, opacity: 0.75, depthTest: false }), fM = ['#4ade80', '#facc15', '#ef4444'].map(c => new THREE.MeshBasicMaterial({ color: c, transparent: true, depthTest: false }));
    const bar = m => { const g = new THREE.Group(), b = new THREE.Mesh(bg, bM), f = new THREE.Mesh(bg, fM[0]); b.scale.set(2.1, 0.26, 1); f.scale.set(1.98, 0.15, 1); f.position.z = 0.01; b.renderOrder = 7; f.renderOrder = 8; g.add(b, f); g.position.set(0, m.h + (m.arms ? 0.72 : m.bed ? 1.65 : 0.42), m.hl * 0.9); g.visible = false; m.g.add(g); m.bar = { g, f }; return m; };
    const get = k => { const P = pool[k]; let m = P.pop(); if (!m) { m = bar(KINDS[k].make()); X.F.scene.add(m.g); } m.g.visible = true; m.bar.g.visible = false; return m; };
    const put = e => { e.m.g.visible = false; pool[e.k].push(e.m); };
    const getS = k => { let m = spool[k].pop(); if (!m) { m = k === 'kaya' ? kaya(1) : k === 'para' ? para(1) : fatura(1); X.F.scene.add(m.g); } m.g.visible = true; return m; };
    const putS = s => { s.m.g.visible = false; spool[s.k].push(s.m); };
    // Modeller ve attıkları önceden kurulur: oyunda ilk çıkışta takılma olmasın
    Y.warm = () => { Object.keys(pool).forEach(k => { const a = [get(k), get(k)]; a.forEach(m => { m.g.visible = false; pool[k].push(m); }); }); Object.keys(spool).forEach(k => { const a = Array.from({ length: k === 'fatura' ? 10 : 5 }, () => getS(k)); a.forEach(m => { m.g.visible = false; spool[k].push(m); }); }); };
    Y.clear = () => { Y.list.forEach(put); Y.list = []; Y.clearShots(); seq = 0; };
    Y.clearShots = () => { Y.shots.forEach(putS); Y.shots = []; };
    Y.alive = () => Y.list.filter(e => !e.dead).length;
    Y.leave = () => Y.list.forEach(e => { if (!e.dead) down(e, true); });   // canavar geliyor: kalanlar kenara çekilir

    function add(k, id, d, x) {
        const K = KINDS[k], m = get(k), e = { id, k, m, d, x, v: 12, tx: x, hw: m.hw, hl: m.hl, h: m.h, ay: K.ay, hp: K.hp, max: K.hp, st: '', t: 0, cd: rand(0.8, 1.6), laneT: rand(1, 2), n: 0, dead: 0, deadT: 0, hurtT: 0, yaw: 0, bed: 0, roll: 0, was: 1 };
        Y.list.push(e); return e;
    }
    Y.spawn = kind => {
        const C = X.F.C, q = wrap(C.d + 150), onB = q < BRIDGE[1] + 120 || q > COAST[1] + 150, L = onB ? ORDER_B : ORDER_C, k = kind || L[seq++ % L.length], busy = Y.list.filter(e => !e.dead).map(e => e.tx);
        const free = LANES.filter(x => !busy.some(b => Math.abs(b - x) < 2.5)), x = (free.length ? free : LANES)[Math.random() * (free.length || 4) | 0], e = add(k, ++nid, C.d + (C.v < 4 ? 75 : 145), x); e.hp = e.max = Math.max(3, KINDS[k].hp + (diff().foe < 0 ? -2 : diff().foe > 0 ? 4 : 0)); e.v = Math.max(9, C.v * 0.5); return e;
    };

    // --- VURULMA ---
    Y.hit = (e, n) => {
        if (e.dead) return; e.hp -= n; e.hurtT = 0.12; X.pop(e.d + e.hl, e.x, e.ay, e.v, X.GREEN, n > 1 ? 10 : 4, 0.8); playSfx('hit', { rate: 1.3, vol: 0.35 });
        if (e.hp <= 0) { G.kills++; addScore(KINDS[e.k].score); X.mode.hud(); down(e, false); }
    };
    function down(e, quiet) {
        e.dead = quiet ? 2 : 1; e.deadT = 0; e.st = ''; if (quiet) return; X.note('TESLİM!', e.m.g, e.h + 0.7, '#f8fafc', 1.0, 1.5); X.pop(e.d + e.hl, e.x, 1.8, e.v, X.GREEN, 14); playSfx('coin', { vol: 0.45 }); playSfx('hit', { rate: 0.9, vol: 0.6 });
        X.F.C.meter = Math.min(1, X.F.C.meter + 0.2);
    }

    // --- HER KARE ---
    Y.update = dt => { Y.list = Y.list.filter(e => { const ok = X.GUEST() ? mirror(e, dt) : step(e, dt); if (ok) draw(e, dt); else put(e); return ok; }); shots(dt); };
    function step(e, dt) {
        const F = X.F, C = F.C, K = KINDS[e.k], gap = e.d - C.d, live = !G.player.dead && G.state === 'play' && !G.outro; if (e.hurtT > 0) e.hurtT -= dt;
        if (e.dead) {   // zarfı kapan şoför sağa çeker, dörtlüleri yakar
            e.deadT += dt; e.v = damp(e.v, 0, 0.75, dt); e.x = damp(e.x, HALF - e.hw * 0.75, 1.5, dt); e.yaw = damp(e.yaw, -0.1 * Math.min(1, e.v / 8), 4, dt); e.bed = damp(e.bed, 0, 3, dt); e.d += e.v * dt; bump(e, C, dt); return e.d - C.d > -45 && e.deadT < 24;
        }
        let want = C.v + (K.hold + (e.off || 0) - gap) * 0.75; if (gap > K.hold + 14) want = C.v < 4 ? -11 : Math.max(want, Math.min(C.v * 0.55, 15)); if (e.st === 'fren') want = C.v - 22; want = clamp(want, -20, 43); if (gap < -3) want = C.v + 16;   // geçildiyse yeniden öne geçer
        e.v = damp(e.v, want, e.st === 'fren' ? 7 : 2.6, dt); e.d += e.v * dt;
        if ((e.laneT -= dt) < 0 && e.st === '') { e.laneT = rand(1.8, 3.6); e.tx = LANES[Math.random() * 4 | 0]; }
        for (const o of Y.list) if (o !== e && !o.dead && Math.abs(o.d - e.d) < 11 && Math.abs(o.x - e.x) < 2.9) { const s = Math.sign(e.x - o.x) || (e.id > o.id ? 1 : -1); e.tx = clamp(o.x + s * 3.4, -5.6, 5.6); if (Math.abs(e.tx - o.x) < 2.5) { e.tx = clamp(o.x - s * 3.4, -5.6, 5.6); } if (Math.abs(e.x) > 5) e.off = (e.off || 0) + dt * 6; } if (e.off) e.off = damp(e.off, 0, 0.3, dt);
        if (gap < 6 && gap > -7 && Math.abs(e.x - C.x) < 2.4 && e.st !== 'fren') e.tx = clamp(C.x + (Math.sign(e.x - C.x) || 1) * 3.6, -5.8, 5.8);   // yanımızdayken içimize girmesin
        const ox = e.x; e.x += clamp((e.tx - e.x) * 1.9, -6.5, 6.5) * dt; e.vx = (e.x - ox) / dt; e.yaw = damp(e.yaw, -Math.atan2(e.vx, Math.max(12, e.v)), 7, dt); e.roll = damp(e.roll, e.vx * 0.012, 6, dt);
        bump(e, C, dt); e.t += dt;
        if (!live) { e.st = ''; e.cd = Math.max(e.cd, 0.8); return true; }
        if (e.st === '') { if (gap < K.hold + 13 && gap > 5 && (e.cd -= dt) <= 0) start(e, C); }
        else ATT[e.k](e, C, dt);
        return gap > -60;
    }
    function start(e, C) { e.t = 0; e.n++; e.k2 = 0; if (e.k === 'kamyon') { e.st = 'kalk'; X.note('MOLOZ!', e.m.g, e.h + 0.8, '#fdba74', 1.1); } else if (e.k === 'gise') { e.st = e.n % 3 === 0 ? 'uclu' : 'yelpaze'; } else if (e.n % 3 === 2) { e.st = 'para'; X.note('PARA ÜSTÜ!', e.m.g, e.h + 0.8, '#fde047', 1.0); } else { e.st = 'yanas'; X.note('İNECEK VAR!', e.m.g, e.h + 0.8, '#fca5a5', 1.0); horn(0.5); } }
    const rest = (e, a, b) => { e.st = ''; e.cd = rand(a, b) * 0.85 * diff().fire; e.laneT = 0.4; };
    const spd = () => 0.86 + 0.14 * diff().speed;
    const ATT = {
        kamyon(e, C, dt) {   // damper kalkar, moloz dökülür
            if (e.st === 'kalk') { e.bed = damp(e.bed, 0.52, 4.5, dt); e.tx = clamp(C.x + (e.n % 2 ? 0.9 : -0.9), -5.6, 5.6); if (e.t > 0.85) { e.st = 'dok'; e.t = 0; } }
            else { if (e.k2 < 4 && e.t > e.k2 * 0.3) { e.k2++; const s = [-0.9, 0.9, 0, rand(-1, 1)][e.k2 - 1]; fire('kaya', e.d - 4.6, e.x + s, 1.7, e.v - rand(13, 17), s * rand(0.8, 2.4) + rand(-1, 1), 2.2, rand(0.62, 0.9)); clang(0.22); X.dust(e.d - 4.6, e.x + s, 0.6, e.v * 0.7, 3, 1); } if (e.t > 1.5) { e.bed = damp(e.bed, 0, 5, dt); if (e.t > 2.0) rest(e, 1.1, 2.0); } }
        },
        dolmus(e, C, dt) {
            if (e.st === 'yanas') { e.tx = clamp(C.x, -5.9, 5.9); if (e.t > 1.05) { e.st = 'fren'; e.t = 0; e.tx = e.x; e.hot = true; horn(0.8); } }
            else if (e.st === 'fren') { if (e.t > 1.0) { e.hot = false; rest(e, 1.2, 2.1); } }
            else { if (e.k2 < 3 && e.t > 0.45 + e.k2 * 0.34) { e.k2++; fire('para', e.d - 3.4, e.x, 0.8, e.v - 20 * spd(), (C.x - e.x) * 0.55 + (e.k2 - 2) * 2.1, 0, 0.72); } if (e.t > 1.6) rest(e, 1.2, 2.1); }
        },
        gise(e, C, dt) {   // kollar kalkar, faturalar uçar
            e.arm = damp(e.arm || 0, e.t < 0.55 ? 1 : 0, 9, dt);
            if (e.st === 'yelpaze') { if (e.t > 0.6 && !e.k2) { e.k2 = 1; const gapI = Math.floor(rand(-1, 2)), T = Math.max(0.5, (e.d - C.d) / (21 * spd())); for (let i = -2; i <= 2; i++) if (i !== gapI) fire('fatura', e.d - 1.6, e.x + i * 0.3, 2.2, C.v - 21 * spd(), (clamp(C.x, -5.5, 5.5) + i * 3.1 - e.x - i * 0.3) / T, 0, 0.8); X.note('ÖDE!', e.m.g, e.h + 0.9, '#fca5a5', 1.0, 0.8); playSfx('hit', { rate: 1.7, vol: 0.25 }); } if (e.t > 1.1) rest(e, 0.9, 1.7); }
            else { if (e.k2 < 3 && e.t > 0.55 + e.k2 * 0.36) { e.k2++; e.arm = 1; const T = Math.max(0.5, (e.d - C.d) / (24 * spd())); fire('fatura', e.d - 1.6, e.x, 2.2, C.v - 24 * spd(), (C.x + C.vx * 0.25 - e.x) / T, 0, 0.8); playSfx('hit', { rate: 1.9, vol: 0.25 }); } if (e.t > 1.8) rest(e, 0.9, 1.7); }
        }
    };
    const F0 = () => X.F.t;
    // Araba düşmana değerse: ani fren yapan dolmuş can götürür (saldırısı); öbür değmeler yalnız yavaşlatır. Çakarla çarpınca hasarı o alır
    function bump(e, C, dt) {
        const D = e.d - C.d, dx = e.x - C.x, w = e.hw + X.HW, l = e.hl + X.HL, ax = Math.abs(dx), ad = Math.abs(D); if (ad >= l || ax >= w || C.y > e.h - 0.7) return; const s = Math.sign(dx) || 1;
        if (e.hot && D > 0) { e.hot = false; X.sparks(C.d + 2.6, C.x, 0.7, C.v, 10); if (X.shieldOn()) { X.note('KALKAN!', X.F.car.g, 3.4, '#86efac', 0.7); crash(0.6); addTrauma(0.3); } else X.hurt('ANİ FREN!', 0.7); }
        if (C.turbo && D > 0 && !e.dead && X.F.t - (e.ram || -9) > 0.7) { e.ram = X.F.t; Y.hit(e, 4); crash(0.8); addTrauma(0.35); X.sparks(C.d + 2.6, C.x, 0.8, C.v, 12); if (!e.dead) X.note('ÇARPTIN!', e.m.g, e.h + 0.7, '#93c5fd', 0.8); e.v = C.v + 9; e.d += 0.5; C.v *= 0.86; return; }
        if (e.dead) { const q = w - ax, r = Math.min(q * 0.3, 0.25); e.x = Math.min(HALF - e.hw * 0.5, e.x + r); C.x -= (s > 0 ? 1 : -1) * r; if (F0() - (e.ram || -9) > 0.5) { e.ram = F0(); C.v *= 0.9; clang(0.25); X.sparks(C.d + 2, C.x + s * X.HW, 0.7, C.v, 4); } return; }   // teslim olan yolu kapatmaz: sıyrılıp geçilir
        if (w - ax < (l - ad) * 0.45) { C.x -= s * (w - ax) * 0.7; e.x += s * (w - ax) * 0.3; C.vx = -s * 2.5; X.sparks(C.d + clamp(D, -2, 2), C.x + s * X.HW, 0.7, C.v, 2); }
        else if (D > 0) { C.d = Math.min(C.d, e.d - l); if (C.v > e.v + 5) { clang(0.3); addTrauma(0.18); } C.v = Math.min(C.v, Math.max(0, e.v)); } else { e.d = C.d - l; e.v = Math.min(e.v, C.v); }
    }
    function draw(e, dt) {
        const m = e.m, t = X.F.t; X.place(m.g, e.d, e.x, 0, e.yaw, 0, e.roll); m.g.position.y += Math.abs(Math.sin(t * 13 + e.id)) * 0.02 * Math.min(1, e.v / 10); if (m.bed) { m.bed.rotation.x = e.bed; m.gate.rotation.x = -e.bed * 1.7; } if (m.arms) m.arms.forEach((a, i) => { a.rotation.x = -1.2 - (e.arm || 0) * 1.7 + Math.sin(t * 6 + i * 2) * 0.12; });
        const on = e.dead || e.st === 'yanas' || e.st === 'fren' || e.st === 'kalk' || e.st === 'dok', b = on && (e.st === 'fren' || Math.floor(t * (e.dead ? 3 : 8)) % 2 === 0) ? 1 : 0; m.blink.forEach(q => { q.material.opacity = b; });
        { const q = e.hp / e.max, b = m.bar; b.g.visible = !e.dead && q < 1; if (b.g.visible) { b.f.scale.x = 1.98 * Math.max(0.02, q); b.f.position.x = -0.99 * (1 - q); b.f.material = fM[q > 0.6 ? 0 : q > 0.3 ? 1 : 2]; } }
        m.g.visible = !(e.hurtT > 0 && Math.floor(e.hurtT * 40) % 2 === 0); if (!e.dead && e.hp <= e.max * 0.4 && Math.random() < 0.25) X.puff(e.d - e.hl * 0.6, e.x, 1.2, e.v * 0.6, 0, 2, 0.5, 2.2, 0.9, X.DARK, 0.45, 0, 1);
        if (dt && e.v > 14 && Math.random() < 0.12) X.puff(e.d - e.hl, e.x + rand(-1, 1), 0.2, e.v * 0.3, 0, 0.8, 0.4, 1.8, 0.7, X.DUST, 0.16, 0, 1.4);
    }

    // --- ATILANLAR ---
    function fire(k, d, x, y, vd, vx, vy, r, id) {
        const m = getS(k), s = { id: id || ++nid, k, m, d, x, y, vd, vx, vy, r, t: 0, ph: rand(0, 6) }; if (k !== 'fatura') m.o.scale.setScalar(r); Y.shots.push(s); return s;
    }
    Y.fire = fire;
    function shots(dt) {
        const F = X.F, C = F.C, guest = X.GUEST();
        Y.shots = Y.shots.filter(s => {
            s.t += dt; s.d += s.vd * dt; s.x += s.vx * dt; const m = s.m;
            if (s.k === 'kaya') { s.vy -= 20 * dt; s.y += s.vy * dt; if (s.y < s.r * 0.85) { s.y = s.r * 0.85; if (s.vy < -3) { X.dust(s.d, s.x, 0.1, s.vd * 0.6, 2, 0.7); clang(0.05); } s.vy = Math.abs(s.vy) < 2 ? 0 : -s.vy * 0.36; s.vd = damp(s.vd, 3, 0.55, dt * 3); s.vx = damp(s.vx, 0, 0.6, dt); } if (Math.abs(s.x) > HALF - s.r) { s.x = Math.sign(s.x) * (HALF - s.r); s.vx *= -0.5; } X.place(m.g, s.d, s.x, s.y); m.o.rotation.x -= s.vd * dt / s.r * 0.9; m.o.rotation.z += s.vx * dt * 0.8; }
            else if (s.k === 'para') { s.y = s.r; X.place(m.g, s.d, s.x, s.y, Math.sin(s.t * 3 + s.ph) * 0.35); m.o.rotation.x += 9 * dt; if (Math.abs(s.x) > HALF - s.r) { s.x = Math.sign(s.x) * (HALF - s.r); s.vx *= -0.8; } }
            else { s.y = damp(s.y, C.y > 1.6 ? 2.2 : 1.35, 2.5, dt); X.place(m.g, s.d, s.x, s.y, Math.sin(s.t * 5 + s.ph) * 0.4, -0.15, Math.sin(s.t * 4 + s.ph) * 0.25); }
            const D = s.d - C.d; if (D < -14 || s.t > 9) { putS(s); return false; } if (guest || G.state !== 'play') return true;
            const ax = Math.abs(s.x - C.x), rr = s.k === 'fatura' ? 0.62 : s.r * 0.82, over = C.y + 0.12 > s.y + rr * 0.8;   // üstünden atladı mı
            if (X.shieldOn() && D > 0 && D < 4.7 && ax < 1.85 + rr) { blocked(s, 1); putS(s); return false; }
            if (Math.abs(D) < X.HL + rr * 0.6 && ax < X.HW + rr * 0.72 && !over && s.y - rr < C.y + 1.7) { const h = X.hurt(s.k === 'kaya' ? 'MOLOZ!' : s.k === 'para' ? 'BOZUK PARA!' : 'FATURA KESİLDİ!', s.k === 'kaya' ? 0.5 : 0.75); burst(s, 0); if (X.NET()) netEvent('dr_shot', { id: s.id, b: 0 }); if (h || s.k !== 'kaya') { putS(s); return false; } putS(s); return false; }
            return true;
        });
    }
    function blocked(s, mine) { burst(s, 1); if (!X.GUEST()) { addScore(100); if (s.k === 'kaya') X.F.C.v *= 0.88; if (X.NET()) netEvent('dr_shot', { id: s.id, b: 1 }); } }
    function burst(s, blk) {
        const v = X.F.C.v; if (s.k === 'kaya') { X.dust(s.d, s.x, s.y, v, 9, 1.2); X.pop(s.d, s.x, s.y, v * 0.8, [0.5, 0.45, 0.38], 9); crash(blk ? 0.45 : 0.3); } else if (s.k === 'para') { X.pop(s.d, s.x, s.y, v, X.GOLD, 10); chime(0.7); } else { X.pop(s.d, s.x, s.y, v, X.PAPER, 10); playSfx('hit', { rate: 1.8, vol: 0.4 }); }
        if (blk) { X.note(s.k === 'fatura' ? 'ÖDEMEM!' : 'KALKAN!', X.F.car.g, 3.4, '#86efac', 0.6, 0.7); addTrauma(0.1); }
    }

    // --- İKİ KİŞİLİK ---
    Y.state = () => ({ e: Y.list.map(e => [e.id, 'kdg'.indexOf(e.k[0]), r1(e.d), r2(e.x), r1(e.v), r2(e.yaw), e.hp, e.dead, r2(e.bed || e.arm || 0), ['', 'kalk', 'dok', 'yanas', 'fren', 'para', 'yelpaze', 'uclu'].indexOf(e.st), e.max]), s: Y.shots.map(s => [s.id, 'kfp'.indexOf(s.k[0]), r1(s.d), r2(s.x), r2(s.y), r1(s.vd), r1(s.vx), r1(s.vy), r2(s.r)]) });
    Y.apply = o => {
        if (!o) return; const seen = new Set(); o.e.forEach(([id, k, d, x, v, yaw, hp, dead, b, st, max]) => {
            seen.add(id); let e = Y.list.find(q => q.id === id); if (!e) { if (dead && d - X.F.C.d < -20) return; e = add(['kamyon', 'dolmus', 'gise'][k], id, d, x); e.first = !dead; } const s = ['', 'kalk', 'dok', 'yanas', 'fren', 'para', 'yelpaze', 'uclu'][st];
            if (s !== e.st) { if (s === 'kalk') X.note('MOLOZ!', e.m.g, e.h + 0.8, '#fdba74', 1.1); else if (s === 'yanas') X.note('İNECEK VAR!', e.m.g, e.h + 0.8, '#fca5a5', 1.0); else if (s === 'para') X.note('PARA ÜSTÜ!', e.m.g, e.h + 0.8, '#fde047', 1.0); e.st = s; }
            if (hp < e.hp) { e.hurtT = 0.12; X.pop(e.d + e.hl, e.x, e.ay, e.v, X.GREEN, 4, 0.8); playSfx('hit', { rate: 1.3, vol: 0.3 }); } e.hp = hp; e.max = max; if (dead && !e.dead) down(e, dead === 2); e.td = d; e.txx = x; e.v = v; e.yaw = yaw; if (e.k === 'kamyon') e.bed = b; else e.arm = b;
        });
        Y.list = Y.list.filter(e => seen.has(e.id) || (put(e), false)); const S = new Set(); o.s.forEach(([id, k, d, x, y, vd, vx, vy, r]) => { S.add(id); if (X.F.gone.has(id)) return; let s = Y.shots.find(q => q.id === id); if (!s) fire(['kaya', 'fatura', 'para'][k], d, x, y, vd, vx, vy, r, id); else { s.d += (d - s.d) * 0.35; s.x += (x - s.x) * 0.35; s.vd = vd; s.vx = vx; } }); Y.shots = Y.shots.filter(s => S.has(s.id) || s.t < 0.3 || (putS(s), false));
    };
    function mirror(e, dt) { if (e.hurtT > 0) e.hurtT -= dt; if (e.dead) e.deadT += dt; e.d += e.v * dt; if (e.td !== undefined) { e.td += e.v * dt; const k = 1 - Math.exp(-9 * dt); e.d += (e.td - e.d) * k; e.x += (e.txx - e.x) * k; } return true; }
    Y.onNet = (k, m) => { if (k !== 'dr_shot') return; X.F.gone.add(m.id); const s = Y.shots.find(q => q.id === m.id); if (s) { burst(s, m.b); putS(s); Y.shots.splice(Y.shots.indexOf(s), 1); } };
    return Y;
}
