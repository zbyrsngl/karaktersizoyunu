// HIRHIZ 3D — 5. BÖLÜM: 15 TEMMUZ (2016)
// Gece, Boğaz Köprüsü'nün tabliyesi: dev kuleler, sarkan halatlar, köprü lambaları; çok aşağıda deniz ve kıyı ışıkları.
// Köprü kesilmiş (çukurlar: düşen denize düşer), yolda ateş eden tanklar (üstlerine çıkılır; kulelerinde nişancılar), alçak uçan F-16'lar,
// bayraklı kalabalık. Darbeci askerler (soldiers.js) kelepçe atılarak tutuklanır. Tank barikatı açılınca canavar HOCA (boss_hoca.js);
// yenilince HIRHIZ konuşur, ardından "son peygamber" adamı gelir (outro.js).
import * as THREE from '../vendor/three.module.min.js';
import { tr } from './i18n.js?v=1.42';
import { G } from './state.js?v=1.42';
import { rbox as box, mat, canvasTex, fitText } from './util.js?v=1.42';
import { T1, T2, HW, signBoard } from './world.js?v=1.42';
import { spawnHoca } from './boss_hoca.js?v=1.42';
import { peygamberOutro } from './outro.js?v=1.42';
import { KOPRU } from './kopru.js?v=1.42';
import { fireTank, runTanks, platforms, bridgeScenes, roughSolids, drawRough } from './kopru_sahne.js?v=1.42';
import './soldiers.js?v=1.42';

const TANKS = [[3.5, -46], [-3.5, -84], [3.5, -120], [-3.5, -158]];   // yoldaki tanklar (kulelerine çıkılır)
const HULL = 1.5, TURRET = 2.3;
const NEWS = ['BOĞAZ KÖPRÜSÜ ASKERLER TARAFINDAN KAPATILDI', "F-16'LAR ANKARA'DA ALÇAK UÇUŞ YAPIYOR", 'TBMM BOMBALANDI'];

let gateTanks = [];
export const LEVEL5 = {
    id: 5, seed: 4, name: '15 TEMMUZ', menuTitle: '5 · 15 TEMMUZ',
    desc: 'Darbeci askerleri ve askeri öğrencileri kelepçele: hepsi tutuklanıp götürülür! Tankların ateşinden kaç, sonunda HOCA\'yla hasret gider!',
    mission: "11 DARBECİYİ TUTUKLA, HOCA'YI YAKALA!",
    music: '../chiptune_level3.mp3',
    sky: ['#020617', '#0c1445', '#1e3a8a'], fog: '#0b1433', hemi: ['#6f86b8', '#3a3230', 1.0], sun: ['#aec4f5', 1.0],
    hq: KOPRU, far: 1200, fogRange: [60, 900],   // gerçekçi dünya: kopru.js
    ground: { top: 'road', side: 'concrete', arena: 'concrete', rep: [16, 4] }, outer: 'concrete', noOuter: true, pitFloor: null,
    edge: { color: '#94a3b8', h: 1.1, w: 0.15 }, pitSign: 'KÖPRÜ KESİLDİ',
    segs: [[10, -34], [-37.5, -66], [-69.5, -104], [-107.5, -140], [-143.5, -184]],
    shelves: [
        [-3.5, T1, -12, 4, 2.4], [1.5, T2, -17, 3.5, 2.4], [4, T1, -27, 4, 2.4],
        [-4, T1, -50, 4, 2.4], [3, T1, -60, 4, 2.4], [3, T2, -64.5, 3.5, 2.4],
        [3, T1, -78, 4, 2.4], [4, T1, -96, 4, 2.4],
        [-3, T1, -114, 4, 2.4], [-3, T1, -130, 4, 2.4],
        [3, T1, -150, 4, 2.4], [-3, T1, -172, 4, 2.4],
        [-5.6, T2, -7, 3, 2.6], [5.6, T2, -52, 3, 2.6], [-5.8, T2, -120, 3, 2.6], [5.8, T2, -155, 3, 2.6],
        // canavar meydanı: üç katlı platformlar (HOCA hepsine çıkar)
        [-11, T1, -200, 6, 3], [11, T1, -222, 6, 3], [9, T1, -198, 4.5, 3], [-9, T1, -225, 4.5, 3],
        [-4.6, 3.4, -204, 4.4, 3], [4.6, 3.4, -219.5, 4.4, 3], [-14.6, 3.4, -219, 4, 4], [14.6, 3.4, -203, 4, 4],
        [0, 5, -211.5, 6, 4]
    ],
    // tank gövdesi ve kulesi (katı: üstüne çıkılır, düşmanlar içinden geçmez)
    solids: TANKS.flatMap(([x, z]) => [[x - 1.5, 0, z - 3, x + 1.5, HULL, z + 3, 'solid'], [x - 1, HULL, z - 1.4, x + 1, TURRET, z + 0.6, 'solid']]).concat(roughSolids()),
    items: [
        ...[[-3.5, T1, -12], [1.5, T2, -17], [-5, 0, -30], [3.5, HULL, -43.5], [3, T2, -64.5], [-3.5, TURRET, -85],
            [5, 0, -100], [-3, T1, -130], [3, T1, -150], [-3, T1, -172]].map(p => ['bag', ...p]),
        ['heart', -5, 0, -60], ['heart', 5, 0, -170]
    ],
    collect: { kind: 'bag', icon: '💰', name: 'Kul hakkı torbası', word: 'KUL HAKKI!' },
    brickRows: [[0, -24], [0, -92], [0, -136]],
    checkpointZ: -96,
    spawns: [
        ['soldier', 2, -20], ['cadet', -3, -28],
        ['shieldsoldier', -2, -42], ['soldier', 0, -56], ['gassoldier', -4, -62],
        ['cadet', -1, -76], ['soldier', 4, -90], ['shieldsoldier', 0, -100], ['tanksniper', -3.5, -84.4, TURRET],
        ['gassoldier', -4, -112], ['soldier', 0, -126], ['cadet', -4, -136], ['tanksniper', 3.5, -120.4, TURRET],
        ['shieldsoldier', 0, -150], ['soldier', 3, -166], ['cadet', -2, -178], ['tanksniper', -3.5, -158.4, TURRET]
    ],
    target: 11, cry: 'TUTUKLANDI!', ammo: 'cuffs', ammoName: 'KELEPÇE',
    gateWho: 'DARBECİ', gateColor: '#7f1d1d', gateOpen: "11 DARBECİ TUTUKLANDI! TANKLAR ÇEKİLDİ — HOCA'YA GİT!",
    boss: (scene) => spawnHoca(scene, new THREE.Vector3(0, 0, -218)),
    outro: (scene) => peygamberOutro(scene),
    wonTitle: 'BÖLÜM 5 TAMAM!', wonNote: 'Darbe bastırıldı, darbeciler tutuklandı! Şimdi uçağa!',
    buildGate(g) {   // iki tank yolu kapatmış
        gateTanks = [-4, 4].map(x => fireTank(g, x, -0.5, Math.PI * 0.02 * Math.sign(x)));
    },
    decorate
};

function newsBoard(scene, x, z, rot, text) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
    g.add(box(0.18, 3.2, 0.18, '#374151', 0, 1.6, 0));
    g.add(box(3.6, 2.1, 0.22, '#0f172a', 0, 3.9, 0));
    const t = canvasTex(512, 288, (c, Wd, H) => {
        c.fillStyle = '#1e293b'; c.fillRect(0, 0, Wd, H);
        c.fillStyle = '#dc2626'; c.fillRect(0, H - 96, Wd, 96); c.fillStyle = '#facc15'; c.fillRect(0, H - 120, 210, 28);
        c.fillStyle = '#111827'; c.font = 'bold 20px Arial Black, Arial'; c.textBaseline = 'middle'; c.fillText(tr('SON DAKİKA'), 12, H - 106);
        c.fillStyle = '#fef2f2'; c.textAlign = 'center';
        const words = text.split(' '), mid = Math.ceil(words.length / 2);
        fitText(c, words.slice(0, mid).join(' '), Wd / 2, H - 70, Wd - 30, 34); fitText(c, words.slice(mid).join(' '), Wd / 2, H - 32, Wd - 30, 34);
        c.fillStyle = '#4d5b2a'; c.fillRect(170, 80, 170, 50); c.fillRect(220, 60, 70, 24); c.fillRect(280, 66, 90, 8);   // tank
    });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 1.86), new THREE.MeshBasicMaterial({ map: t }));
    scr.position.set(0, 3.9, 0.12); g.add(scr);
}

function decorate(scene, W) {   // köprü, deniz, kalabalık, helikopter ve jetler: kopru.js
    // Yoldaki tanklar (katı kutuları level verisinde)
    runTanks(scene, W, [...TANKS.map(([x, z]) => fireTank(scene, x, z)), ...gateTanks]);
    drawRough(scene);
    // bakım sepetleri: çukurların üstünden geçirir, yukarı kaldırır; meydanda iki asansör ve bir gezer platform
    platforms(scene, W, [{ a: [-6, 0.4, -20], b: [-6, 4.2, -20], w: 2.8, d: 2.6, T: 7 }, { a: [5.8, 1.2, -31], b: [5.8, 1.2, -40.5], w: 2.8, d: 2.6, T: 7 }, { a: [-5.8, 1.2, -100.5], b: [-5.8, 1.2, -111], w: 2.8, d: 2.6, T: 7.5, ph: 0.4 }, { a: [5.8, 1.4, -137], b: [5.8, 3, -146.5], w: 2.8, d: 2.6, T: 8 },
        { a: [-15.6, 0.4, -204], b: [-15.6, 5, -204], w: 3.2, d: 3.2, T: 8 }, { a: [15.6, 0.4, -217], b: [15.6, 5, -217], w: 3.2, d: 3.2, T: 8, ph: 0.5 }, { a: [-9, 3.4, -231.5], b: [9, 3.4, -231.5], w: 3.6, d: 3, T: 10 }]);
    bridgeScenes(scene, W);
    // Son dakika ekranları, giriş tabelası (iki yüzü de okunur)
    [[1, -12], [-1, -70], [1, -134]].forEach(([s, z], i) => newsBoard(scene, s * (HW + 2.9), z, -s * Math.PI / 2 * 0.7, NEWS[i % NEWS.length]));
    [[0.08, 0], [-0.08, Math.PI]].forEach(([dz, r]) => { const b = signBoard('15 TEMMUZ ŞEHİTLER KÖPRÜSÜ', '#f8fafc', '#14532d', 8.6, 1.4); b.position.set(0, 7.2, -5 + dz); b.rotation.y = r; scene.add(b); });
    [6.6, 7.8].forEach(y => scene.add(box(HW * 2 + 1.2, 0.16, 0.16, '#8a929b', 0, y, -5))); [-1, 1].forEach(q => scene.add(box(0.28, 8, 0.28, '#8a929b', q * (HW + 0.55), 4, -5)));
}
