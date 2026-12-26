// HIRHIZ 3D: gizli sokak kedileri. Yürünen her bölümde 3 kedi saklanır (toplam 27); yaklaşınca miyavlar, dokununca sevilir ve kaçar.
// Bulunanlar cihazda kalır (hirhiz3dKedi: ["1a", "1b", ...]) ve bir daha çıkmaz. Her kedi kasaya hazine koyar, hepsi bulununca altın balyoz.
// Yerleri bölümden bölüme değişir (PLACES), hep yürünerek ya da raflardan zıplayarak ulaşılır; dünya her açılışta aynı kurulduğu için sabittir.
// İki kişilik oyunda herkes kendi kedisini bulur (karşıya bildirilmez). Canavar koşusunda yoktur.
import * as THREE from '../vendor/three.module.min.js';
import { G, toast } from './state.js?v=1.48';
import { tr, tf, numFmt } from './i18n.js?v=1.48';
import { angDiff } from './util.js?v=1.48';
import { HW, T2, START_Z, ARENA } from './world.js?v=1.48';
import { groundAt } from './physics.js?v=1.48';
import { meow, playSfx } from './audio.js?v=1.48';
import { burst, floatText, spawnFx } from './fx.js?v=1.48';
import { earn, give } from './dukkan.js?v=1.48';
import { achEvent } from './achievements.js?v=1.48';

const KEY = 'hirhiz3dKedi', PRIZE = 15000;
const TEST = new URLSearchParams(location.search).get('test');
// arka: başlangıcın arkası · sokak: ara sokağın dibi · siper: bir siperin görünmeyen yüzü · raf: yüksek raf · meydan: canavar meydanının köşesi. İkinci sayı kaçıncısı olduğunu seçer
const PLACES = {
    1: [['arka', 1], ['siper', 3], ['raf', 2]], 2: [['sokak', 1], ['raf', 1], ['meydan', 0]], 3: [['siper', 1], ['arka', 0], ['raf', 3]], 4: [['raf', 0], ['siper', 4], ['meydan', 1]],
    5: [['arka', 0], ['raf', 5], ['siper', 2]], 8: [['sokak', 0], ['raf', 4], ['siper', 5]], 9: [['siper', 2], ['arka', 1], ['raf', 2]], 10: [['raf', 1], ['sokak', 1], ['siper', 6]],
    11: [['sokak', 2], ['raf', 2], ['meydan', 1]]   // karanlıkta gözleri parlar (fener.js)
};
export const CAT_TOTAL = Object.keys(PLACES).length * 3;
let found = [];
export function loadCats() { try { const a = JSON.parse(localStorage.getItem(KEY)); found = Array.isArray(a) ? a.filter(k => /^(1|2|3|4|5|8|9|10|11)[abc]$/.test(k)) : []; } catch (e) { found = []; } found = [...new Set(found)]; }
loadCats();
const save = () => { if (TEST && TEST !== 'kedi') return; try { localStorage.setItem(KEY, JSON.stringify(found)); } catch (e) {} };
G.cats = () => [found.length, CAT_TOTAL];   // dükkândaki kilitli ödülün yazısı
export const catsIn = lv => PLACES[lv] ? ['a', 'b', 'c'].filter(x => found.includes(lv + x)).length : -1;   // menü: bölümde bulunan (kedisi olmayan bölüm: -1)

// --- YER BULMA ---
function spot(W, L, [kind, n]) {
    const S = W.solids, free = (x, y, z) => !S.some(a => a.type !== 'terrain' && a.max.x > x - 0.32 && a.min.x < x + 0.32 && a.max.z > z - 0.32 && a.min.z < z + 0.32 && a.max.y > y + 0.1 && a.min.y < y + 0.9);
    const at = (x, z, top = 1) => { const y = groundAt(S, x, z, top, 0.15); return y > -1 && free(x, y, z) ? [x, y, z] : null; }, sg = n % 2 ? 1 : -1;
    const tries = {
        arka: () => { for (const x of [6.2, 5.2, 4, 3]) for (const z of [START_Z + 4.4, START_Z + 3.6, START_Z + 5]) { const q = at(sg * x, z); if (q) return q; } },
        sokak: () => { const J = W.plan.junctions, j = J[n % (J.length || 1)]; if (!j) return null; for (const dx of [1.6, 2.6, 4, 6]) for (const dz of [j.hw - 1, 1 - j.hw, 0]) { const q = at(j.s * (HW + j.len - dx), j.z + dz); if (q) return q; } },
        raf: () => { const R = L.shelves.filter(s => s[1] === T2 && s[2] > ARENA.z0 + 8); for (let i = 0; i < R.length; i++) { const [x, y, z, w] = R[(n + i) % R.length]; for (const e of [sg, -sg]) { const px = x + e * (w / 2 - 0.5); if (free(px, y, z)) return [px, y, z]; } } },
        meydan: () => { for (const dx of [1.6, 3, 5]) for (const dz of [2, 4, 6]) { const q = at(sg * (ARENA.hw - dx), ARENA.z1 + dz); if (q) return q; } },
        siper: () => {   // yol boyundaki alçak siperler: doğuş yönünden bakınca arkada kalan yüzü
            const P = S.filter(a => a.type === 'solid' && a.active && a.min.y < 0.1 && a.max.y > 0.85 && a.max.y < 2.3 && a.max.x - a.min.x > 1.5 && Math.abs((a.min.x + a.max.x) / 2) < HW - 1 && a.max.z < 4 && a.min.z > ARENA.z0 + 6).sort((a, b) => b.min.z - a.min.z);
            for (let i = 0; i < P.length; i++) { const a = P[(n + i) % P.length], q = at((a.min.x + a.max.x) / 2, a.min.z - 0.55); if (q && Math.abs(q[1]) < 0.3) return q; }
        }
    };
    return tries[kind]() || tries.arka() || null;
}

// --- MODEL: oturan kedi (tekir, sarman, siyah, beyaz, boz) ---
const COATS = [['#8b6b4a', '#4a3524'], ['#d97f2b', '#a3551a'], ['#1f1f24', '#1f1f24'], ['#efe9df', '#c9beac'], ['#7d828a', '#4d525a']];
const SPH = new THREE.SphereGeometry(1, 11, 8), CONE = new THREE.ConeGeometry(1, 1, 7), FUR = new THREE.MeshLambertMaterial({ vertexColors: true });
function part(g, geo, col, x, y, z, sx, sy, sz) { const m = new THREE.Mesh(geo, FUR); m.userData.col = col; m.position.set(x, y, z); m.scale.set(sx, sy, sz); g.add(m); return m; }
// Grubun parçalarını tek parçada birleştirir (renk köşelerde): kedi başına 25 yerine 3 çizim
function fuse(g) {
    const P = [], N = [], C = [], I = [], v = new THREE.Vector3(), nm = new THREE.Matrix3(), c = new THREE.Color();
    for (const m of g.children.filter(o => o.isMesh)) {
        m.updateMatrix(); nm.getNormalMatrix(m.matrix); c.set(m.userData.col); const a = m.geometry.attributes, base = P.length / 3;
        for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(m.matrix); P.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); }
        for (const i of m.geometry.index.array) I.push(base + i); g.remove(m);
    }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setIndex(I);
    const o = new THREE.Mesh(q, FUR); o.castShadow = true; g.add(o);
}
function buildCat(i) {
    const [c, d] = COATS[i % COATS.length], g = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), tail = new THREE.Group(); g.add(body); body.add(head, tail);
    part(body, SPH, c, 0, 0.17, -0.04, 0.13, 0.17, 0.17); part(body, SPH, c, 0, 0.27, 0.05, 0.095, 0.15, 0.1).rotation.x = 0.25;
    if (c !== d) [0.12, 0.2, 0.28].forEach((y, k) => { const s = part(body, SPH, d, 0, y + 0.02, -0.085 + k * 0.02, 0.122 - k * 0.012, 0.02, 0.135); s.rotation.x = -0.35; });
    [-0.05, 0.05].forEach(x => { part(body, SPH, c === '#1f1f24' ? '#f5f5f4' : '#f5efe4', x, 0.03, 0.14, 0.035, 0.03, 0.05); part(body, SPH, c, x, 0.12, 0.12, 0.034, 0.11, 0.036); });
    head.position.set(0, 0.45, 0.09); part(head, SPH, c, 0, 0, 0, 0.115, 0.1, 0.1); part(head, SPH, '#f5efe4', 0, -0.03, 0.075, 0.05, 0.035, 0.035);
    part(head, SPH, '#e58a8a', 0, -0.012, 0.108, 0.013, 0.009, 0.01);
    [-1, 1].forEach(s => { const e = part(head, CONE, c, s * 0.065, 0.1, -0.005, 0.042, 0.085, 0.03); e.rotation.z = -s * 0.22; part(head, CONE, '#e9a7a0', s * 0.065, 0.098, 0.012, 0.024, 0.055, 0.02).rotation.z = -s * 0.22; part(head, SPH, '#d9f26b', s * 0.043, 0.02, 0.083, 0.021, 0.024, 0.014); part(head, SPH, '#111827', s * 0.043, 0.02, 0.095, 0.007, 0.02, 0.006); });
    for (let i = 0; i < 15; i++) { const k = i * 6 / 14; part(tail, SPH, k > 4.2 ? d : c, 0.05 * k * 0.9, 0.02 + k * k * 0.006, -0.16 - Math.sin(k * 0.5) * 0.05, 0.036, 0.034, 0.036); }   // sık: boncuk gibi kopuk durmasın
    [body, head, tail].forEach(fuse); g.scale.setScalar(1.25); g.userData = { head, tail }; return g;
}

let scene = null, cats = [];
// loadLevel çağırır: bulunmamış kedileri koy
export function placeCats(sc, W) {
    scene = sc; cats = []; const L = G.level, P = PLACES[L.id]; if (!P || !W.solids) return;
    P.forEach((p, i) => {
        const id = L.id + 'abc'[i]; if (found.includes(id)) return;
        const at = spot(W, L, p); if (!at) return;
        const m = buildCat(L.id * 3 + i); m.position.set(...at); m.rotation.y = i * 2.1; scene.add(m);
        cats.push({ id, m, pos: m.position, kind: p[0], t: i, next: 0, run: 0, home: at });
        (W.cull = W.cull || []).push({ o: m, x: at[0], z: at[2], cat: true });
    });
}
export const levelCats = () => cats;   // fener.js (gözleri) ve test
export function updateCats(dt) {
    if (!cats.length) return;
    const p = G.player, rush = !!G.rush;
    for (const c of cats) {
        if (rush) { if (c.m.parent) scene.remove(c.m); continue; }
        if (!c.m.parent) scene.add(c.m);
        const dx = p.pos.x - c.pos.x, dz = p.pos.z - c.pos.z, d = Math.hypot(dx, dz), { head, tail } = c.m.userData; c.t += dt;
        if (c.run > 0) {   // sevildi: zıplayarak uzaklaşır, küçülüp kaybolur
            c.run -= dt; const k = 1 - c.run / 0.9; c.pos.x += c.vx * dt; c.pos.z += c.vz * dt; c.pos.y = c.y0 + Math.abs(Math.sin(k * Math.PI * 3)) * 0.35; c.m.rotation.y = Math.atan2(c.vx, c.vz); c.m.scale.setScalar(1.25 * Math.min(1, c.run * 2.5));
            if (c.run <= 0) { scene.remove(c.m); c.m.traverse(o => o.geometry && o.geometry.dispose()); c.gone = true; } continue;
        }
        if (d > 26) continue;
        tail.rotation.y = Math.sin(c.t * 1.7) * 0.5; tail.rotation.z = Math.sin(c.t * 2.3) * 0.12;
        const look = d < 9 ? Math.max(-1.2, Math.min(1.2, angDiff(c.m.rotation.y, Math.atan2(dx, dz)))) : Math.sin(c.t * 0.5) * 0.5; head.rotation.y += (look - head.rotation.y) * Math.min(1, dt * 5);
        if (d < 13 && c.t > c.next && G.state === 'play') { c.next = c.t + 3.5 + Math.random() * 3; meow(Math.max(0.12, 1 - d / 14)); if (d < 7) floatText('Miyav!', c.pos.clone().setY(c.pos.y + 1), '#fef3c7', 0.26, 0.9); }
        if (d < 0.95 && Math.abs(p.pos.y - c.pos.y) < 1.2 && !p.dead && G.state === 'play') pet(c, dx, dz);
    }
    if (cats.some(c => c.gone)) cats = cats.filter(c => !c.gone);
}
function pet(c, dx, dz) {
    const l = Math.hypot(dx, dz) || 1; c.run = 0.9; c.y0 = c.pos.y; c.vx = -dx / l * 5; c.vz = -dz / l * 5;
    if (!found.includes(c.id)) { found.push(c.id); save(); }
    earn(PRIZE); meow(1); setTimeout(() => playSfx('coin', { rate: 1.4, vol: 0.7 }), 180);
    burst(c.pos.clone().setY(c.pos.y + 0.7), { n: 12, color: ['#fb7185', '#fda4af', '#fecdd3'], speed: 2, up: 3.5, size: 0.12, life: 0.9, gravity: 3 }); spawnFx('collect', c.pos.clone().setY(c.pos.y + 0.4), 1.5);
    toast(tf('🐱 GİZLİ KEDİ {0} / {1} · +{2} 💰', found.length, CAT_TOTAL, numFmt(PRIZE)), 2600, '#fda4af');
    if (found.length >= CAT_TOTAL) { give('hammer:altin'); achEvent('cats'); setTimeout(() => toast('BÜTÜN KEDİLERİ BULDUN: ALTIN BALYOZ DÜKKÂNDA!', 3600, '#fde047'), 2700); }
}
