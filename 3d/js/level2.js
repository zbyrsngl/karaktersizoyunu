// HIRHIZ 3D — 2. BÖLÜM: 4'LÜ ÇETEYİ KURTAR (17-25 Aralık 2013)
// İstanbul Emniyet Müdürlüğü'ne giden cadde, yağmurlu gece (dünya: vatan.js): ıslak asfalt, apartmanlar, Bozdoğan Kemeri, polis araçları,
// "son dakika" ekranları, muhabirler, ayakkabı kutusu yığınları. Yolun üstünde iki yaya üst geçidi: üstlerinde SINAYPIRCI.
// 17/25 polisleri (police.js) rüşvetle susturulur; ayakkabı kutuları toplanır; kapıdan geçince canavar SAYGILI (boss_saygili.js).
import * as THREE from '../vendor/three.module.min.js';
import { tr } from './i18n.js?v=1.41';
import { G } from './state.js?v=1.41';
import { box, canvasTex, fitText, rand } from './util.js?v=1.41';
import { T1, T2, HW, signBoard } from './world.js?v=1.41';
import { spawnSaygili } from './boss_saygili.js?v=1.41';
import { egemenOutro } from './outro.js?v=1.41';
import { VATAN, policeGate, footbridge } from './vatan.js?v=1.41';
import './police.js?v=1.41';

const BRIDGES = [-52, -122];                 // köprülerin z konumu; tabliye 2.3–2.6 m (altından yürünür, üstüne zıplanır)
const DECK_LO = 2.3, DECK_HI = 2.6;
const NEWS = ['17 ARALIK OPERASYONU: 3 BAKANIN OĞLU GÖZALTINDA', 'AYAKKABI KUTULARINDA 4,5 MİLYON DOLAR',
              'BAKAN OĞLUNUN EVİNDE PARA SAYMA MAKİNELERİ', "SAVCI AKKAŞ: 'POLİS TALİMATIMI UYGULAMADI'", '25 ARALIK: İKİNCİ DALGA ENGELLENDİ'];

export const LEVEL2 = {
    id: 2, name: "4'LÜ ÇETEYİ KURTAR", menuTitle: "2 · 4'LÜ ÇETEYİ KURTAR",
    desc: '17/25 polislerini rüşvetle sustur, ayakkabı kutularını topla, SAYGILI\'yı yen!',
    mission: "11 POLİSİ RÜŞVETLE SUSTUR, SAYGILI'YI YEN!",
    music: '../bozkir_dortnal.mp3',
    sky: ['#64748b', '#9aa8ba', '#d3dae3'], fog: '#1a1c26', hemi: ['#5b6c96', '#3d3027', 0.95], sun: ['#a9bfee', 0.85],
    hq: VATAN, far: 900, fogRange: [35, 430],   // gerçekçi dünya: vatan.js
    ground: { top: 'road', side: 'dirt', arena: 'concrete', rep: [16, 4] }, outer: 'concrete', outerRep: 4, pitFloor: '#292524',
    edge: { color: '#9ca3af', h: 1.0, w: 0.25 }, pitSign: 'YOL ÇALIŞMASI',
    segs: [[10, -34], [-37.5, -66], [-69.5, -104], [-107.5, -140], [-143.5, -184]],
    shelves: [
        [-3.5, T1, -12, 4, 2.4], [1.5, T2, -17, 3.5, 2.4], [4, T1, -27, 4, 2.4],
        [-4, T1, -46, 4, 2.4], [3, T1, -59, 4, 2.4], [3, T2, -63.5, 3.5, 2.4],
        [0, T1, -78, 5, 2.4], [-4, T2, -83, 4, 2.4], [4, T1, -94, 4, 2.4],
        [-3, T1, -116, 4, 2.4], [3, T1, -131, 4, 2.4], [-2, T2, -135.5, 3.5, 2.4],
        [2, T1, -160, 4, 2.4], [-3, T1, -172, 4, 2.4],
        [-11, T1, -200, 5, 3], [11, T1, -222, 5, 3]
    ],
    solids: BRIDGES.map(z => [-HW, DECK_LO, z - 1.5, HW, DECK_HI, z + 1.5]),
    items: [
        ...[[-3.5, T1, -12], [1.5, T2, -17], [-5, 0, -30], [-1, DECK_HI, -52], [3, T2, -63.5], [-4, T2, -83], [5, 0, -98],
            [-1, DECK_HI, -122], [-2, T2, -135.5], [-3, T1, -172]].map(p => ['shoebox', ...p]),
        ['heart', 5, 0, -44], ['heart', -5, 0, -150]
    ],
    collect: { kind: 'shoebox', icon: '📦', name: 'Ayakkabı kutusu', word: 'AYAKKABI KUTUSU!' },
    brickRows: [[0, -24], [-4, -90], [3, -155]],
    checkpointZ: -96,
    spawns: [
        ['police', 2, -22], ['police', -3, -31],
        ['gas', 0, -42], ['riot', 3, -58], ['police', -4, -63], ['sniper', 3, BRIDGES[0], DECK_HI],
        ['police', -3, -76], ['riot', 4, -88], ['police', 3, -92], ['gas', -4, -101],
        ['riot', 0, -112], ['police', -4, -128], ['sniper', 3, BRIDGES[1], DECK_HI], ['gas', 4, -134],
        ['police', -3, -150], ['riot', 3, -165], ['police', 0, -176]
    ],
    target: 11, cry: 'GÖZALTI İPTAL!', ammo: 'bribe', ammoName: 'RÜŞVET',
    gateWho: 'POLİS', gateColor: '#1e3a8a', gateOpen: "11 POLİS SUSTU! KAPI AÇILDI — SAYGILI'YA GİT!",
    boss: (scene) => spawnSaygili(scene, new THREE.Vector3(0, 0, -218)),
    outro: (scene) => egemenOutro(scene),   // Egemen Bağış'a benzeyen karakter gelip kutlar
    wonTitle: 'BÖLÜM 2 TAMAM!', wonNote: "4'lü çete ve Bilal kurtuldu, dosya kapandı!",
    buildGate: policeGate,   // kırmızı-beyaz polis bariyerleri, iki kat
    decorate
};

// Ayakkabı kutusu yığını
function shoePile(scene, x, z) {
    const tex = canvasTex(64, 32, (c) => { c.fillStyle = '#ea580c'; c.fillRect(0, 0, 64, 32); c.fillStyle = '#fff7ed'; c.font = 'bold 13px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SHOES', 32, 17); }, { pixel: true });
    tex.magFilter = THREE.LinearFilter;
    const m = new THREE.MeshLambertMaterial({ map: tex });
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r; i++) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.32, 0.45), m);
        b.position.set(x + (i - (3 - r) / 2) * 0.78, 0.16 + r * 0.33, z); b.rotation.y = rand(-0.1, 0.1); scene.add(b);
    }
    scene.add(box(0.4, 0.05, 0.25, '#16a34a', x + 0.2, 1.35, z, false));
}
// "Son dakika" ekranı (direkli)
function newsScreen(scene, x, z, rot, text) {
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
        c.fillStyle = '#64748b'; c.fillRect(150, 40, 212, 110); c.fillStyle = '#ea580c'; c.fillRect(180, 90, 70, 40); c.fillRect(260, 95, 70, 35);
        c.fillStyle = '#16a34a'; c.fillRect(190, 80, 40, 12); c.fillRect(270, 86, 40, 12);
    });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 1.86), new THREE.MeshBasicMaterial({ map: t }));
    scr.position.set(0, 3.9, 0.12); g.add(scr);
}

function decorate(scene, W) {
    // Çakarlı polis araçları, ayakkabı kutusu yığınları, son dakika ekranları, yol tabelası
    [[-1, 2], [1, -20], [-1, -40], [1, -72], [-1, -98], [1, -118], [-1, -146], [1, -168]].forEach(([s, z], i) => VATAN.policeCar(scene, s * (HW + 2.6), z, (i % 2 ? Math.PI : 0) + rand(-0.2, 0.2)));
    [[-11, -28], [11, -60], [-11, -130], [11, -178]].forEach(([x, z]) => shoePile(scene, x, z));
    [[-1, -14], [1, -48], [-1, -88], [1, -126], [-1, -160]].forEach(([s, z], i) => newsScreen(scene, s * (HW + 2.2), z, -s * Math.PI / 2 * 0.7, NEWS[i % NEWS.length]));
    [[-0.02, Math.PI], [0.02, 0]].forEach(([dz, r]) => { const b = signBoard('EMNİYET MÜDÜRLÜĞÜ →', '#f8fafc', '#1e3a8a', 6, 1.3); b.position.set(0, 6.2, -5 + dz); b.rotation.y = r; scene.add(b); });
    scene.add(box(HW * 2 + 1.4, 0.22, 0.22, '#6b7280', 0, 7, -5)); [-1, 1].forEach(s => scene.add(box(0.26, 7, 0.26, '#6b7280', s * (HW + 0.7), 3.5, -5)));

    // Yaya üst geçitleri: çelik korkuluklu tabliye; altından geçerken kamera görsün diye tabliye saydamlaşır
    BRIDGES.forEach(bz => {
        const fb = footbridge(scene, bz, DECK_LO, DECK_HI), deckM = fb.deck; deckM.vertexColors = false; deckM.transparent = true;
        const deck = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + 2.6, DECK_HI - DECK_LO, 3), deckM);
        deck.position.set(0, (DECK_LO + DECK_HI) / 2, bz); deck.castShadow = true; deck.receiveShadow = true; scene.add(deck);
        W.movers.push(() => {
            const p = G.player, c = G.camera;
            // köprü kamerayla oyuncunun arasındaysa (ya da kamera içindeyse) gizlenir
            const under = p && c && p.pos.y < DECK_LO - 0.3 && bz > Math.min(c.position.z, p.pos.z) - 1.7 && bz < Math.max(c.position.z, p.pos.z) + 1.7;
            deckM.opacity = under ? 0.3 : 1; deckM.depthWrite = !under; fb.g.visible = !under;
        });
    });
}
