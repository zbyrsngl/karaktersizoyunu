// HIRHIZ 3D — 1. BÖLÜM: GEZİ PARKI (Mayıs-Haziran 2013)
// Topçu Kışlası inşaatı çukurları, çınar fidanları, baret + maske, Gezi kahramanları (gezi.js), Duran Adam,
// barikat (11 kişi yenilince iner), canavar TOMA (boss_toma.js), penguenler. Cadde, park, meydan ve AKM: taksim.js.
import * as THREE from '../vendor/three.module.min.js';
import { rbox as box, mat } from './util.js?v=1.42';
import { T1, T2, signBoard } from './world.js?v=1.42';
import { spawnToma } from './boss_toma.js?v=1.42';
import { grannyOutro } from './outro.js?v=1.42';
import { HQ, bigBarricade } from './taksim.js?v=1.42';
import './gezi.js?v=1.42';

export const LEVEL1 = {
    id: 1, name: 'GEZİ PARKI', menuTitle: '1 · GEZİ PARKI',
    desc: "11 kişiyi yen, barikatı aç, TOMA'nın üstüne zıpla!",
    mission: "11 ÇAPULCUYU YEN, TOMA'YI DURDUR!",
    music: '../chiptune_level1.mp3',
    sky: ['#5b9bd5', '#a9cdee', '#e8f1f8'], fog: '#c9cfd4', hemi: ['#e2ded6', '#a8916c', 1.35], sun: ['#ffe3b8', 4.6],
    hq: HQ, far: 900, fogRange: [45, 520],   // gerçekçi dünya: taksim.js
    ground: { top: 'pave', side: 'dirt', arena: 'pave' }, outer: 'grass', pitFloor: '#3b2a1a',
    edge: { color: '#2f5d1f', h: 0.9, w: 0.8 }, pitSign: 'TOPÇU KIŞLASI İNŞAATI',
    segs: [[10, -36], [-39.5, -70], [-73.5, -126], [-129.5, -158], [-161.5, -184]],
    shelves: [
        [-3.5, T1, -12, 4, 2.4], [1.5, T2, -17, 3.5, 2.4], [4, T1, -28, 4, 2.4],
        [-4, T1, -47, 4, 2.4], [3, T1, -60, 4, 2.4], [3, T2, -64.5, 3.5, 2.4],
        [0, T1, -80, 5, 2.4], [-4, T2, -85, 4, 2.4], [4, T1, -104, 4, 2.4], [-3, T1, -115, 4, 2.4], [2, T2, -120, 4, 2.4],
        [-3, T1, -136, 4, 2.4], [3, T1, -150, 4, 2.4], [0, T1, -170, 4, 2.4],
        [-11, T1, -200, 5, 3], [11, T1, -222, 5, 3]
    ],
    items: [
        ...[[-3.5, T1, -12], [1.5, T2, -17], [-5, 0, -33], [3, T2, -64.5], [-4, T2, -85], [5, 0, -95],
            [2, T2, -120], [-3, T1, -136], [6, 0, -155], [0, T1, -170]].map(p => ['fidan', ...p]),
        ...[[5, 0, -44], [-6, 0, -100], [5, 0, -165]].map(p => ['mask', ...p])
    ],
    collect: { kind: 'fidan', icon: '🌱', name: 'Çınar fidanı', word: 'ÇINAR!' },
    brickRows: [[0, -24], [-4, -92], [3, -145]],
    checkpointZ: -96,
    spawns: [
        ['carsi', 2, -22], ['kirmizi', -3, -31],
        ['sema', 0, -46], ['tencere', 3, -55], ['capulcu', -4, -63],
        ['carsi', -3, -82], ['kirmizi', 4, -90], ['tencere', 0, -101], ['sema', -4, -109], ['capulcu', 4, -118],
        ['tencere', 0, -138], ['carsi', -4, -146], ['kirmizi', 4, -152],
        ['sema', -3, -167], ['capulcu', 3, -176],
        ['duran', 5, -50], ['duran', -5, -143]
    ],
    target: 11, cry: 'ÇAPULCU!', ammo: 'tea', ammoName: 'ÇAY AT',
    gateWho: 'KİŞİ', gateColor: '#7f1d1d', gateOpen: "11 KİŞİ TAMAM! BARİKAT AÇILDI — TOMA'YA GİT!",
    boss: (scene) => spawnToma(scene, new THREE.Vector3(0, 0, -222)),
    outro: (scene) => grannyOutro(scene),   // 2D'deki gibi başörtülü teyzeler koşarak gelir
    wonTitle: 'BÖLÜM 1 TAMAM!', wonNote: 'Park boşaltıldı, TOMA sustu!',
    buildGate: bigBarricade,   // taş, kalas, lastik ve bariyerlerden barikat
    decorate
};

function decorate(scene, W) {
    // Penguenler ve "PENGUEN BELGESELİ" yayını yapan televizyon
    const peng = (x, z, r) => {
        const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r;
        const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.4, 4, 8), mat('#111827')); b.position.y = 0.5; g.add(b);
        g.add(box(0.3, 0.45, 0.1, '#f8fafc', 0, 0.45, 0.2, false));
        g.add(box(0.12, 0.06, 0.14, '#f59e0b', 0, 0.82, 0.28, false));
        g.add(box(0.14, 0.05, 0.22, '#f59e0b', -0.1, 0.03, 0.08, false)); g.add(box(0.14, 0.05, 0.22, '#f59e0b', 0.1, 0.03, 0.08, false));
        scene.add(g);
        const ph = Math.random() * 6;
        W.movers.push((dt, t) => { g.rotation.z = Math.sin(t * 4 + ph) * 0.12; });
    };
    peng(-11, -2, 0.6); peng(-12.2, -3.1, 0.9); peng(-10.5, -4, 0.3); peng(-12.5, -1.2, 1.4);
    {
        const tv = new THREE.Group(); tv.position.set(-12, 0, -7); tv.rotation.y = Math.PI / 3; scene.add(tv);
        tv.add(box(0.15, 2.2, 0.15, '#374151', 0, 1.1, 0));
        tv.add(box(2.6, 1.6, 0.2, '#111827', 0, 2.8, 0));
        const scr = signBoard('PENGUEN BELGESELİ', '#f8fafc', '#1d4ed8', 2.3, 1.3); scr.position.set(0, 2.8, 0.11); tv.add(scr);
    }
}
