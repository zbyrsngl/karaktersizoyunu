// HIRHIZ 3D — 10. BÖLÜM: EKREM (Saraçhane gecesi)
// İBB binasının önü: telefon ışıkları yanan kalabalık, bayraklar, uzakta Bozdoğan Kemeri ve Şehzade Camii; çevik kuvvet
// otobüslerinin üstünde nişancılar. 11 polis → bariyer → canavar EKREM (boss_human.js). İlk yenilgide "YSK: SEÇİM İPTAL!",
// SEÇİM TEKRARI ile büyüyüp geri gelir; ikinci kez yenilince diploma iptal, Silivri hücresi: "15 MİLYON OY: ADAY!" — HIRHIZ: "ADAY OLAMAZ!"
import * as THREE from '../vendor/three.module.min.js';
import { box } from './util.js?v=1.47';
import { T1, T2, HW, signBoard } from './world.js?v=1.47';
import { spawnEkrem, ekremJail } from './boss_human.js?v=1.47';
import './police.js?v=1.47';
import { SARACHANE, BUSES, BUS_TOP } from './sarachane.js?v=1.47';
import { policeGate } from './vatan.js?v=1.47';

export const LEVEL10 = {
    id: 10, name: 'EKREM', menuTitle: '10 · EKREM',
    desc: 'Saraçhane gecesi! Polisleri geç, EKREM\'i iki kez yen: seçim iptal, seçim tekrarı, sonra Silivri!',
    mission: 'SARAÇHANE\'DEN GEÇ, EKREM\'İ DURDUR!',
    music: '../chiptune_level3.mp3',
    sky: ['#020617', '#111a3a', '#3b0764'], fog: '#141c30', hemi: ['#6f83b0', '#4a3a30', 0.62], sun: ['#a9bfe8', 0.75],
    hq: SARACHANE, far: 1000, fogRange: [60, 620],   // gerçekçi dünya: sarachane.js
    ground: { top: 'cobble', side: 'concrete', arena: 'slabs' }, outer: 'cobble', outerRep: 3,
    edge: { color: '#9ca3af', h: 1.0, w: 0.12 }, pitSign: 'METRO İNŞAATI',
    segs: [[10, -32], [-35.5, -68], [-71.5, -102], [-105.5, -140], [-143.5, -184]],
    shelves: [
        [-3.5, T1, -10, 4, 2.4], [1, T2, -15, 3.5, 2.4], [4.5, T1, -20, 3.5, 2.4], [-3, T1, -27, 4, 2.4],
        [-3, T1, -42, 4, 2.4], [1, T2, -47, 3.5, 2.4], [-4, T1, -62, 4, 2.4],
        [3, T1, -78, 4, 2.4], [-1, T2, -83, 3.5, 2.4], [-4, T1, -94, 4, 2.4],
        [3, T1, -112, 4, 2.4], [-3, T1, -134, 4, 2.4],
        [3, T1, -150, 4, 2.4], [-1, T2, -155, 3.5, 2.4], [-4.5, T1, -160, 3, 2.4], [2, T1, -172, 4, 2.4],
        [-11, T1, -200, 5, 3], [11, T1, -222, 5, 3]
    ],
    // çevik kuvvet otobüsleri: üstlerine çıkılır, damda nişancı
    solids: BUSES.map(([x, z]) => [x - 1.2, 0, z - 4.5, x + 1.2, BUS_TOP, z + 4.5, 'solid']),
    items: [
        ...[[1, T2, -15], [4.5, T1, -20], [1, T2, -47], [BUSES[0][0], BUS_TOP, BUSES[0][1] + 3], [-1, T2, -83], [-5, 0, -98],
            [BUSES[1][0], BUS_TOP, BUSES[1][1] + 3], [-3, T1, -134], [-1, T2, -155], [5, 0, -178]].map(p => ['bag', ...p]),
        ['heart', 5, 0, -66], ['heart', -5, 0, -146]
    ],
    collect: { kind: 'bag', icon: '💰', name: 'Kul hakkı torbası', word: 'KUL HAKKI!' },
    brickRows: [[0, -36], [-3, -106], [3, -164]],
    checkpointZ: -104,
    spawns: [
        ['police', -2, -22], ['riot', 2, -32],
        ['gas', -3, -46], ['police', 0, -60], ['sniper', BUSES[0][0], BUSES[0][1] - 1, BUS_TOP],
        ['riot', 0, -76], ['police', 4, -88], ['gas', -2, -100],
        ['police', 3, -112], ['riot', 0, -132], ['sniper', BUSES[1][0], BUSES[1][1] - 1, BUS_TOP],
        ['gas', 3, -148], ['police', -3, -162], ['riot', 0, -176], ['police', 4, -180]
    ],
    tough: 2,   // düşmanların canına eklenir (enemies.js foeHp)
    target: 11, cry: 'DOSYA KAPANDI!', ammo: 'bribe', ammoName: 'RÜŞVET',
    gateWho: 'POLİS', gateColor: '#1e3a8a', gateOpen: '11 POLİS GEÇİLDİ! BARİYER AÇILDI — EKREM\'E GİT!',
    boss: (scene) => spawnEkrem(scene, new THREE.Vector3(0, 0, -222)),
    outro: (scene) => ekremJail(scene),
    wonTitle: 'BÖLÜM 10 TAMAM!', wonNote: 'Seçim iptal, seçim tekrarı, diploma iptal... ve Silivri. Ama 15 milyon oy hâlâ ortada!',
    buildGate(g) {   // iki sıra polis bariyeri, jiletli tel
        policeGate(g); const s = signBoard('POLİS — GEÇİLMEZ', '#f8fafc', '#1e3a8a', 4.5, 0.7); s.position.set(0, 3.5, 0.2); g.add(s);
        [-1, 1].forEach(sd => { g.add(box(0.12, 3.8, 0.12, '#374151', sd * 2.1, 1.9, 0.05)); });
    },
    decorate
};

function decorate(scene) {   // şehri, kalabalığı, otobüsleri ve ışıkları sarachane.js kurar
    [[-0.02, Math.PI], [0.02, 0]].forEach(([dz, r]) => { const b = signBoard('SARAÇHANE', '#f8fafc', '#0b4a8f', 5, 1.1); b.position.set(0, 6.3, -5 + dz); b.rotation.y = r; scene.add(b); });
    scene.add(box(HW * 2 + 1.4, 0.2, 0.2, '#6b7280', 0, 7, -5)); [-1, 1].forEach(s => scene.add(box(0.24, 7, 0.24, '#6b7280', s * (HW + 0.7), 3.5, -5)));
}
