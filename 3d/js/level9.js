// HIRHIZ 3D — 9. BÖLÜM: SELO DAĞDA! (Selo dağa kaçtı; yollar terörist dolu)
// Dağ yolu: iki yanda kayalık yamaçlar, uzakta karlı zirveler, çam ağaçları, mağaralar, terör kampı (çadırlar, cephane sandıkları, kamp ateşi).
// Düşmanlar teröristler (terrorists.js): KELEŞLİ barikat arkasından kalkıp ateş eder, BOMBACI çukurdan bomba atar,
// CANLI BOMBA bağırarak koşar, yola rastgele MAYINLAR gömülü (yaklaşınca bip bip, sonra patlar).
// Kelepçeyle yakalanırlar. 11 terörist → kamp kapısı → canavar SELO (boss_human.js). Yenilince hücre parmaklığı iner.
import * as THREE from '../vendor/three.module.min.js';
import { box, mat, rand, AABB } from './util.js?v=44';
import { T1, T2, HW, ARENA, signBoard, entrySign } from './world.js?v=44';
import { spawnSelo, seloJail } from './boss_human.js?v=44';
import { Batch, mat4 } from './decor.js?v=44';
import { makeMines } from './terrorists.js?v=44';
import { Sculpt } from './sculpt.js?v=44';
import { bagWall, crate, tyre, log, wire } from './barricades.js?v=44';
import { buildMountain, heightAt, makeFlags, makePosters } from './mountain.js?v=44';

const TOWERS = [-50, -120], TOWER_X = -4.5, DECK = 2.8;
const SEGS = [[10, -36], [-39.5, -70], [-73.5, -106], [-109.5, -142], [-145.5, -184]];
const BRICK_Z = [-24, -102, -164];
// Mayınlar: her bölüm açılışında rastgele (yolun üstünde; çukur, tuğla sırası ve kontrol noktasından uzak)
// Tohumlu rastgele: iki kişilik oyunda iki telefonda da mayınlar aynı yerde olsun
function seeded(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function minePlaces(n) {
    const out = [], R = seeded(9091), rr = (a, b) => a + R() * (b - a);
    for (let tries = 0; out.length < n && tries < 400; tries++) {
        const z = rr(-12, -178), x = rr(-HW + 1.2, HW - 1.2);
        if (!SEGS.some(([a, b]) => z < a - 1.5 && z > b + 1.5)) continue;
        if (BRICK_Z.some(bz => Math.abs(z - bz) < 2.5) || Math.abs(z + 106) < 4) continue;
        if (out.some(([ox, oz]) => Math.hypot(ox - x, oz - z) < 7)) continue;
        out.push([x, z]);
    }
    return out;
}

export const LEVEL9 = {
    id: 9, name: 'SELO DAĞDA!', menuTitle: '9 · SELO',
    desc: 'Selo dağa kaçtı! Keleşliler barikattan ateş eder, bombacılar çukurdan bomba atar, canlı bombalar koşar, mayınlar öter. SELO\'yu yen, içeri at!',
    mission: 'TERÖRİSTLERİ GEÇ, SELO\'YU YAKALA!',
    music: '../bozkir_dortnal.mp3', bossMusic: '../sfx/selo_turku.mp3',
    sky: ['#0284c7', '#38bdf8', '#e0f2fe'], fog: '#cbd5e1', hemi: ['#f8fafc', '#57534e', 1.35], sun: ['#fff7ed', 2.0],
    ground: { top: 'dirt', side: 'dirt', arena: 'dirt' }, outer: 'dirt', outerRep: 4, pitFloor: '#292524',
    edge: { color: '#78716c', h: 0.7, w: 0.5 }, pitSign: 'UÇURUM',
    segs: SEGS,
    shelves: [
        [3.5, T1, -12, 4, 2.4], [-1, T2, -17, 3.5, 2.4], [-4, T1, -28, 4, 2.4],
        [3, T1, -46, 4, 2.4], [-1.5, T2, -51, 3.5, 2.4], [3, T1, -62, 4, 2.4],
        [-3, T1, -80, 4, 2.4], [1.5, T2, -85, 3.5, 2.4], [5, T1, -96, 3.5, 2.4],
        [3, T1, -116, 4, 2.4], [-1, T2, -121, 3, 2.4], [-3, T1, -134, 4, 2.4],
        [3, T1, -152, 4, 2.4], [-1, T2, -157, 3.5, 2.4], [-4, T1, -170, 4, 2.4]
    ],
    solids: TOWERS.map(z => [TOWER_X - 1.1, DECK - 0.3, z - 1.1, TOWER_X + 1.1, DECK, z + 1.1]),   // kaya çıkıntıları (üstünde keleşli)
    items: [
        ...[[-1, T2, -17], [-4, T1, -28], [TOWER_X + 0.6, DECK, -49.6], [-1.5, T2, -51], [1.5, T2, -85], [5, T1, -96],
            [TOWER_X + 0.6, DECK, -119.6], [-1, T2, -121], [-1, T2, -157], [5, 0, -176]].map(p => ['bag', ...p]),
        ['heart', 5, 0, -66], ['heart', -5, 0, -148]
    ],
    collect: { kind: 'bag', icon: '💰', name: 'Kul hakkı torbası', word: 'KUL HAKKI!' },
    brickRows: [[0, -24], [3, -102], [0, -164]],
    checkpointZ: -106,
    spawns: [
        ['keles', 2, -20], ['canli', -2, -32],
        ['bombaci', 3, -44], ['keles', -3, -58], ['keles', TOWER_X, TOWERS[0] - 0.3, DECK],
        ['canli', 0, -78], ['bombaci', 4, -90], ['keles', -3, -99],
        ['canli', 3, -112], ['bombaci', 0, -130], ['keles', TOWER_X, TOWERS[1] - 0.3, DECK],
        ['keles', -3, -150], ['canli', 3, -162], ['bombaci', 0, -175]
    ],
    target: 11, cry: 'YAKALANDI!', ammo: 'cuffs', ammoName: 'KELEPÇE',
    gateWho: 'TERÖRİST', gateColor: '#3f4a22', gateOpen: '11 TERÖRİST YAKALANDI! KAMPIN KAPISI AÇILDI — SELO\'YA GİT!',
    boss: (scene) => spawnSelo(scene, new THREE.Vector3(0, heightAt(0, -223), -223)),
    outro: (scene) => seloJail(scene),
    wonTitle: 'BÖLÜM 9 TAMAM!', wonNote: 'Dağdaki kamp dağıldı, Selo içeride! AİHM kararı mı? Tanımıyoruz! Sıra İstanbul\'da: Ekrem!',
    buildGate(g) {   // kampın kapısı: sivri uçlu kütükler, demir kuşaklar, dibinde torbalar ve lastikler, üstünde dikenli tel
        const S = new Sculpt(), r = seeded(77);
        [-1, 1].forEach(s => { log(S, s * (HW - 0.4), 2.3, 0, 4.6, 0.3, [0, 0, 0], r); S.add('cone', '#d8b384', [0.6, 0.6, 0.6], [s * (HW - 0.4), 4.9, 0], { tex: 'wood' }); });
        for (let i = 0; i < 27; i++) { const x = -HW + 0.95 + i * (HW * 2 - 1.9) / 26, h = 2.9 + r() * 0.35; log(S, x, h / 2, 0, h, 0.25, [0, r() * 3, 0], r); S.add('cone', '#d8b384', [0.48, 0.5, 0.48], [x, h + 0.25, 0], { tex: 'wood' }); }
        [0.7, 2.4].forEach(y => { S.add('box', '#3a3a3c', [HW * 2 - 1, 0.16, 0.06], [0, y, 0.28]); for (let i = 0; i < 14; i++) S.add('ball', '#77777a', [0.09, 0.09, 0.09], [-HW + 1 + i * 1.08, y, 0.32]); });
        [-5.2, 5.2].forEach(x => { S.at(new THREE.Matrix4().makeTranslation(x, 0, 0.75)); bagWall(S, 3.4, 3, r); });
        S.at(null); tyre(S, -2.9, 0.34, 0.7, [0.25, 0, 0]); tyre(S, 2.8, 0.34, 0.7, [0.25, 0.3, 0]);
        S.at(new THREE.Matrix4().makeTranslation(0, 3.05, 0)); wire(S, HW * 2 - 1.4, 0.3, 0, r); S.at(null);
        g.add(S.mesh());
        const s = signBoard('TERÖR KAMPI', '#fef2f2', '#7f1d1d', 4.5, 0.7); s.position.set(0, 4.75, 0.3); g.add(s);
    },
    decorate
};

function decorate(scene, W) {
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler();
    // --- Kayalık yamaçlar: yolun iki yanında kademeli kaya blokları (yükselerek uzaklaşır) ---
    const rocks = [];
    for (let z = 16; z > ARENA.z0 + 1; z -= 3.2) [-1, 1].forEach(s => {
        const edge = HW;
        for (let k = 0; k < 4; k++) {
            if (Math.random() < 0.3) continue;
            const x = s * (edge + 3 + k * 5.5 + rand(0, 2.5)), h = 1.5 + k * 3.2 + rand(0, 2.5), w = rand(3, 6);
            rocks.push([x, z + rand(-1, 1), w, h, rand(0, 6), k]);
        }
    });
    const rockG = new THREE.IcosahedronGeometry(1, 1);   // pürüzlü kaya
    { const p = rockG.attributes.position, f = (x, y, z) => 1 + 0.13 * Math.sin(x * 4.1 + y * 2.3) + 0.11 * Math.sin(y * 5.3 + z * 3.7) - 0.1 * Math.abs(Math.sin(z * 4.7 + x * 2)); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = f(x, y, z); p.setXYZ(i, x * k, y * k, z * k); } rockG.computeVertexNormals(); }
    const rm = [new THREE.InstancedMesh(rockG, mat('#78716c', { flatShading: true }), rocks.length), new THREE.InstancedMesh(rockG, mat('#57534e', { flatShading: true }), rocks.length)];
    const cnt = [0, 0];
    rocks.forEach(([x, z, w, h, r, k]) => { const i = (k + (r > 3 ? 1 : 0)) % 2; M.compose(P.set(x, h * 0.45, z), Q.setFromEuler(E.set(rand(-0.2, 0.2), r, rand(-0.2, 0.2))), S.set(w * 0.6, h * 0.65, w * 0.55)); rm[i].setMatrixAt(cnt[i]++, M); });
    rm.forEach((m, i) => { m.count = cnt[i]; m.castShadow = true; m.receiveShadow = true; scene.add(m); });
    // yolda küçük taşlar
    const pebbles = []; for (let i = 0; i < 160; i++) pebbles.push([rand(-HW - 2, HW + 2), rand(-180, 10), rand(0.1, 0.25)]);
    const pb = new THREE.InstancedMesh(rockG, mat('#a8a29e', { flatShading: true }), pebbles.length);
    pebbles.forEach(([x, z, s], i) => { M.compose(P.set(x, s * 0.4, z), Q.setFromEuler(E.set(rand(0, 3), rand(0, 3), 0)), S.set(s, s * 0.7, s)); pb.setMatrixAt(i, M); });
    scene.add(pb);
    // --- Uzakta karlı zirveler ---
    const peakM = mat('#64748b', { flatShading: true, fog: false }), snowM = mat('#f8fafc', { flatShading: true, fog: false });
    [[-120, -260, 70, 60], [-40, -330, 90, 85], [60, -300, 80, 70], [150, -220, 60, 55], [-170, -120, 55, 45], [170, -80, 60, 50], [0, -420, 120, 100]].forEach(([x, z, r, h]) => {
        const p = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), peakM); p.position.set(x, h / 2 - 4, z); p.rotation.y = rand(0, 6); scene.add(p);
        const c = new THREE.Mesh(new THREE.ConeGeometry(r * 0.32, h * 0.32, 7), snowM); c.position.set(x, h - 4 - h * 0.16 + 0.5, z); c.rotation.y = p.rotation.y; scene.add(c);
    });
    // --- Çamlar (yamaçlarda) ---
    const pines = [];
    for (let z = 10; z > -262; z -= 4) [-1, 1].forEach(s => { if (Math.random() < 0.55) { const zz = z + rand(-2, 2), arena = zz < ARENA.z0, x = s * ((arena ? ARENA.hw : HW) + rand(arena ? 2 : 4, 24)); pines.push([x, zz, rand(0.8, 1.5), arena ? heightAt(x, zz) - 0.3 : 1.0 + Math.abs(x) * 0.05]); } });
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.22, 1.6, 6), mat('#4a3426'), pines.length);
    const c1 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.3, 2.6, 7), mat('#14532d', { flatShading: true }), pines.length);
    const c2 = new THREE.InstancedMesh(new THREE.ConeGeometry(0.95, 2.1, 7), mat('#166534', { flatShading: true }), pines.length);
    pines.forEach(([x, z, s, base], i) => {
        M.compose(P.set(x, base + 0.8 * s, z), Q.identity(), S.set(s, s, s)); trunk.setMatrixAt(i, M);
        M.compose(P.set(x, base + 2.4 * s, z), Q, S); c1.setMatrixAt(i, M);
        M.compose(P.set(x, base + 3.6 * s, z), Q, S); c2.setMatrixAt(i, M);
    });
    scene.add(trunk, c1, c2);
    // --- Mağaralar (yamaçta karanlık ağızlar) ---
    [[-1, -40], [1, -86], [-1, -128], [1, -170]].forEach(([s, z]) => {
        const x = s * (HW + 6.5);
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2, 0), mat('#57534e', { flatShading: true })); rock.scale.set(1, 0.8, 1.1); rock.position.set(x + s * 1.5, 2.2, z); scene.add(rock);
        const mouth = new THREE.Mesh(new THREE.CircleGeometry(1.5, 10), new THREE.MeshBasicMaterial({ color: '#0c0a09' })); mouth.scale.y = 1.2; mouth.position.set(x - s * 1.9, 1.5, z); mouth.rotation.y = -s * Math.PI / 2; scene.add(mouth);
    });
    // --- Terör kampı: çadırlar, cephane sandıkları, kamp ateşi, telsiz anteni ---
    const b = new Batch(), MM = mat4(0, 0, 0), C = new Sculpt(), R = seeded(4242);
    const tent = (x, z, yaw, col, y = 0) => {   // sırtlı çadır: iki yan bez, direkler, kapı perdesi, gergi ipleri
        C.at(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z));
        [-1, 1].forEach(s => C.add('box', col, [0.05, 2.35, 3.4], [s * 0.78, 0.9, 0], { rot: [0, 0, s * 0.72], tex: 'camo' }));
        C.add('box', '#1a1714', [1.7, 0.02, 3.2], [0, 0.03, 0]).add('box', '#4c4a35', [0.9, 1.2, 0.04], [0.42, 0.55, 1.6], { rot: [0, 0.5, 0.35], tex: 'burlap' }).add('box', '#14110f', [1.5, 0.9, 0.03], [0, 0.45, -1.6]).add('box', '#14110f', [0.8, 0.7, 0.03], [0, 1.15, -1.6]);
        [-1.65, 1.65].forEach(q => log(C, 0, 0.9, q, 1.85, 0.04, [0, 0, 0], R)); log(C, 0, 1.8, 0, 3.6, 0.04, [Math.PI / 2, 0, 0], R);
        [-1, 1].forEach(s => [-1.5, 1.5].forEach(q => C.add('box', '#c9b98f', [1.2, 0.015, 0.015], [s * 2.0, 0.25, q], { rot: [0, 0, -s * 0.5] })));
        C.at(null);
    };
    const campfire = (x, y, z, i) => {
        for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; C.add('softBox', k % 2 ? '#79736c' : '#8d877f', [0.24, 0.18, 0.2], [x + Math.cos(a) * 0.55, y + 0.06, z + Math.sin(a) * 0.55], { rot: [0, a, 0] }); }
        for (let k = 0; k < 5; k++) log(C, x + Math.sin(k * 1.26) * 0.15, y + 0.2, z + Math.cos(k * 1.26) * 0.15, 0.75, 0.05, [Math.cos(k * 1.26) * -0.9, 0, Math.sin(k * 1.26) * 0.9], R);
        const fire = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.85, 7), new THREE.MeshBasicMaterial({ color: '#f97316' })); fire.position.set(x, y + 0.5, z); scene.add(fire);
        const core = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.5, 6), new THREE.MeshBasicMaterial({ color: '#fde047' })); core.position.y = -0.1; core.scale.setScalar(1.1); fire.add(core); fire.material.transparent = true; fire.material.opacity = 0.75;
        const light = new THREE.PointLight('#fb923c', 4, 7, 1.6); light.position.set(x, y + 1, z); scene.add(light);
        W.movers.push((dt, t) => { const k = 0.8 + Math.sin(t * 17 + i) * 0.2; fire.scale.set(k, 0.8 + Math.abs(Math.sin(t * 11 + i)) * 0.5, k); light.intensity = 3 + Math.sin(t * 23 + i) * 1; });
    };
    [[1, -16], [-1, -66], [1, -104], [-1, -140]].forEach(([s, z], i) => {
        const x = s * (HW + 5);
        tent(x, z, -s * Math.PI / 2, ['#ffffff', '#c9c2a4', '#aab08c'][i % 3]); tent(x + s * 1.5, z - 4.2, -s * Math.PI / 2, '#c9c2a4');
        crate(C, x - s * 0.6, 0, z + 2.7, 0.1); crate(C, x - s * 0.55, 0.5, z + 2.72, -0.15); crate(C, x - s * 0.6, 0, z + 3.5, 0.3);
        C.at(new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(x - s * 2.4, 0, z - 2)); bagWall(C, 2.6, 3, R); C.at(null);
        campfire(x - s * 0.8, 0, z - 7.2, i);
        C.add('cyl', '#9ca3af', [0.05, 5, 0.05], [x + s * 2.4, 2.5, z - 1]); [3.6, 4.2, 4.8].forEach((y, k) => C.add('box', '#9ca3af', [0.9 - k * 0.2, 0.03, 0.03], [x + s * 2.4, y, z - 1]));   // telsiz anteni
    });
    // kaya çıkıntıları (üstünde keleşli; platforma zıplanır)
    TOWERS.forEach(z => {
        const r = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6, 0), mat('#78716c', { flatShading: true })); r.scale.set(1.0, (DECK - 0.3) / 1.6 * 0.75, 1.0); r.position.set(TOWER_X, (DECK - 0.3) / 2, z); scene.add(r);
        b.box(MM, 2.2, 0.3, 2.2, '#57534e', TOWER_X, DECK - 0.15, z);
    });
    // Meydan: yükselen dağlık alan; tepede kamp ve mağara, yamaçlarda bayraklar ve posterler
    {
        const S = buildMountain(scene, W), H = heightAt;
        const cz = -235.7, cy = H(0, cz + 1.4);   // mağara ağzı: karanlık oyuk, kemer kayaları, ahşap tahkimat
        const mouth = new THREE.Mesh(new THREE.CircleGeometry(2.6, 20), new THREE.MeshBasicMaterial({ color: '#0c0a09' })); mouth.scale.y = 1.25; mouth.position.set(0, cy + 1.6, cz); scene.add(mouth);
        for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI, k = 1.5 + (i * 7 % 4) * 0.22; S.add('softBox', ['#7d7770', '#8f8982', '#6b655f'][i % 3], [k, k, 2.4], [Math.cos(a) * 3.1, cy + 0.9 + Math.sin(a) * 3.9, cz - 0.4], { rot: [i * 0.3, i, i * 0.7], tex: 'stone' }); }
        [-1.9, 1.9].forEach(x => log(S, x, cy + 1.6, cz + 0.35, 3.6, 0.16, [0, 0, 0], R)); log(S, 0, cy + 3.35, cz + 0.35, 4.6, 0.17, [0, 0, Math.PI / 2], R);
        [[-9.5, -233.5, 0.35], [10.5, -234, -0.4]].forEach(([x, z, yaw]) => tent(x, z, yaw, '#ffffff', H(x, z) - 0.15));
        campfire(5.2, H(5.2, -225.5), -225.5, 9);
        [[-3.4, -234.5, 0.3], [-4.5, -234.3, -0.2], [3.6, -235, 0.1]].forEach(([x, z, q]) => crate(C, x, H(x, z) - 0.05, z, q)); crate(C, -3.9, H(-3.9, -234.4) + 0.42, -234.4, 0.1);
        [[-9.5, -192.5, 0.25], [10, -194, -0.3]].forEach(([x, z, yaw]) => {   // girişte iki mevzi
            const y = H(x, z); S.at(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y - 0.1, z)); bagWall(S, 3.2, 4, R); wire(S, 2.6, 0.95, 0, R); S.at(null);
            W.solids.push(new AABB(x - 1.55, y - 0.5, z - 0.45, x + 1.55, y + 0.85, z + 0.45, 'solid'));
        });
        const fl = (x, z, len, w, yaw = 0) => [x, H(x, z) - 0.2, z, len, w, yaw];
        makeFlags(scene, W, S, [fl(-10, -187, 5, 2.4), fl(9.6, -187, 5, 2.4), fl(-16.5, -200, 5, 2.6, 0.3), fl(16, -205, 5, 2.6, -0.2), fl(-15.5, -221, 5.5, 3, 0.2), fl(15.8, -223.5, 5.5, 3, -0.1),
            fl(-6.4, -235.6, 6.5, 3.6, 0.1), fl(5, -235.6, 6.5, 3.6, 0), fl(-11.5, -204, 3.6, 1.9, 0.4), fl(0, -243.5, 7, 6)]);
        makePosters(scene, S, [[-16.2, -193.5, 0.75, 2.6, true], [16.4, -197, -0.8, 2.6, true], [-16.6, -210.5, 1.1, 2.8, true], [16.8, -213.5, -1.1, 2.8, true], [-8.6, -236.3, 0.25, 3.4, true], [10.4, -236.3, -0.25, 3.4, true]]);
        scene.add(S.mesh());
    }
    scene.add(C.mesh());
    scene.add(b.mesh());
    // --- Mayınlar ve uyarı tabelaları ---
    makeMines(scene, W, minePlaces(12));
    [[1, 4], [-1, -76], [1, -140]].forEach(([s, z]) => {
        const sg = signBoard('DİKKAT MAYIN!', '#fef2f2', '#b91c1c', 2.6, 0.6); sg.position.set(s * (HW + 1.6), 1.6, z); sg.rotation.y = -s * Math.PI / 2; scene.add(sg);
        scene.add(box(0.1, 1.3, 0.1, '#44403c', s * (HW + 1.6), 0.65, z));
        const sk = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide })); sk.position.set(s * (HW + 1.58), 2.2, z); sk.rotation.set(0, -s * Math.PI / 2, Math.PI / 4); scene.add(sk);
    });
    entrySign(scene, 'DAĞ YOLU', '#3f4a22');
}
