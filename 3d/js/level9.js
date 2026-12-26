// HIRHIZ 3D — 9. BÖLÜM: SELO DAĞDA! (Selo dağa kaçtı; yollar terörist dolu)
// Dağ yolu: iki yanda kayalık yamaçlar, uzakta karlı zirveler, çam ağaçları, mağaralar, terör kampı (çadırlar, cephane sandıkları, kamp ateşi).
// Düşmanlar teröristler (terrorists.js): KELEŞLİ barikat arkasından kalkıp ateş eder, BOMBACI çukurdan bomba atar,
// CANLI BOMBA bağırarak koşar, yola rastgele MAYINLAR gömülü (yaklaşınca bip bip, sonra patlar).
// Kelepçeyle yakalanırlar. 11 terörist → kamp kapısı → canavar SELO (boss_human.js). Yenilince hücre parmaklığı iner.
import * as THREE from '../vendor/three.module.min.js';
import { box, AABB } from './util.js?v=1.47';
import { T1, T2, HW, signBoard, entrySign } from './world.js?v=1.47';
import { spawnSelo, seloJail } from './boss_human.js?v=1.47';
import { makeMines } from './terrorists.js?v=1.47';
import { Sculpt } from './sculpt.js?v=1.47';
import { bagWall, crate, tyre, log, wire } from './barricades.js?v=1.47';
import { buildMountain, heightAt, makeFlags, makePosters } from './mountain.js?v=1.47';
import { DAG, CAMPS, coverRocks, flames, landAt } from './dag.js?v=1.47';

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
    sky: ['#0284c7', '#38bdf8', '#e0f2fe'], fog: '#b9cbdc', hemi: ['#cfdff2', '#7d6c58', 1.25], sun: ['#ffe6c4', 4.6],
    hq: DAG, far: 1000, fogRange: [70, 760], openPits: true,   // gerçekçi dünya: dag.js
    ground: { top: 'dirt', side: 'dirt', arena: 'dirt' }, outer: 'dirt', outerRep: 4,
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
    W.fires = W.fires || [];
    // --- Terör kampı: çadırlar, cephane sandıkları, kamp ateşi, telsiz anteni ---
    const C = new Sculpt(), fires = [], R = seeded(4242);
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
        fires.push([x, y + 0.08, z, 0.95]); W.fires.push([x, y + 1.1, z]);
    };
    CAMPS.forEach(([s, z], i) => {
        const x = s * (HW + 5);
        tent(x, z, -s * Math.PI / 2, ['#ffffff', '#c9c2a4', '#aab08c'][i % 3]); tent(x + s * 1.5, z - 4.2, -s * Math.PI / 2, '#c9c2a4');
        crate(C, x - s * 0.6, 0, z + 2.7, 0.1); crate(C, x - s * 0.55, 0.5, z + 2.72, -0.15); crate(C, x - s * 0.6, 0, z + 3.5, 0.3);
        C.at(new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(x - s * 2.4, 0, z - 2)); bagWall(C, 2.6, 3, R); C.at(null);
        campfire(x - s * 0.8, 0, z - 7.2, i);
        C.add('cyl', '#9ca3af', [0.05, 5, 0.05], [x + s * 2.4, 2.5, z - 1]); [3.6, 4.2, 4.8].forEach((y, k) => C.add('box', '#9ca3af', [0.9 - k * 0.2, 0.03, 0.03], [x + s * 2.4, y, z - 1]));   // telsiz anteni
    });
    // Meydan: yükselen dağlık alan; tepede kamp ve mağara, yamaçlarda bayraklar ve posterler
    {
        const S = buildMountain(scene, W, coverRocks), H = heightAt;
        const cz = -235.7, cy = H(0, cz + 1.4);   // mağara ağzı: karanlık oyuk, kemer kayaları, ahşap tahkimat
        const mouth = new THREE.Mesh(new THREE.CircleGeometry(2.6, 20), new THREE.MeshBasicMaterial({ color: '#0c0a09' })); mouth.scale.y = 1.25; mouth.position.set(0, cy + 1.6, cz); scene.add(mouth);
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
    scene.add(flames(fires)); W.terrain = landAt;   // kamera yamacın içine girmesin
    // --- Mayınlar ve uyarı tabelaları ---
    makeMines(scene, W, minePlaces(12));
    [[1, 4], [-1, -76], [1, -140]].forEach(([s, z]) => {
        const sg = signBoard('DİKKAT MAYIN!', '#fef2f2', '#b91c1c', 2.6, 0.6); sg.position.set(s * (HW + 1.6), 1.6, z); sg.rotation.y = -s * Math.PI / 2; scene.add(sg);
        scene.add(box(0.1, 1.3, 0.1, '#44403c', s * (HW + 1.6), 0.65, z));
        const sk = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide })); sk.position.set(s * (HW + 1.58), 2.2, z); sk.rotation.set(0, -s * Math.PI / 2, Math.PI / 4); scene.add(sk);
    });
    entrySign(scene, 'DAĞ YOLU', '#3f4a22');
}
