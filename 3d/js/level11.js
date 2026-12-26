// HIRHIZ 3D: 11. BÖLÜM: TRAFO KEDİSİ (seçim gecesi)
// Oylar sayılırken mahallenin elektriği gider; televizyondaki uydurma spiker "trafoya kedi girdi" der. HIRHIZ'ın para sayma makinesi de durmuştur:
// el fenerini alır, sokak sokak 10 sigortayı bulup lambaları yakar (fener.js), kaçak elektrik çetesiyle (kacak.js) dövüşür, KEDAŞ trafo merkezinde elektrik
// çarpmış dev kediyi (boss_kedi.js) ışıkla trafolara çeker. Dünya: karanlik.js. Partiler, adaylar ve şirket uydurmadır; kediye zarar verilmez, sonunda küçülür.
import * as THREE from '../vendor/three.module.min.js';
import { box, canvasTex, fitText } from './util.js?v=1.50';
import { tr } from './i18n.js?v=1.50';
import { T1, T2, HW } from './world.js?v=1.50';
import { KARANLIK, SEGS, TRAFOS, TR } from './karanlik.js?v=1.50';
import { spawnKedi } from './boss_kedi.js?v=1.50';
import { kediOutro } from './outro.js?v=1.50';
import './kacak.js?v=1.50';

export const LEVEL11 = {
    id: 11, name: 'TRAFO KEDİSİ', menuTitle: '11 · TRAFO KEDİSİ',
    desc: 'Seçim gecesi, elektrik kesik! Fenerini al, sigortaları bulup sokakları aydınlat, trafoya giren dev kediyi yakala!',
    mission: 'SİGORTALARI BUL, SOKAKLARI AYDINLAT, KEDİYİ YAKALA!',
    music: '../gece_kedisi.mp3',   // canavar gelince hızlanır (boss_kedi.js tempo)
    sky: ['#02040a', '#070c1a', '#0c1426'], fog: '#05070d', hemi: ['#46587f', '#171a22', 0.30], sun: ['#8fa8dd', 0.42],
    hq: KARANLIK, far: 1000, fogRange: [40, 420],
    ground: { top: 'road', side: 'dirt', arena: 'concrete', rep: [16, 4] }, outer: 'concrete', outerRep: 4,
    edge: { color: '#9ca3af', h: 1.0, w: 0.12 }, pitSign: 'KABLO KANALI', openPits: false,
    segs: SEGS,
    shelves: [
        [-3.5, T1, -8, 4, 2.4], [0.8, T2, -13, 3.5, 2.4], [-3.5, T1, -26, 4, 2.4],
        [4, T1, -43, 4, 2.4], [0, T2, -47.5, 3.5, 2.4],
        [-4, T1, -70, 4, 2.4], [3, T1, -77, 4, 2.4], [-1, T2, -82, 3.5, 2.4],
        [3.5, T1, -109, 4, 2.4], [-1, T2, -114, 3.5, 2.4], [4, T1, -130, 4, 2.4],
        [-3.5, T1, -145, 4, 2.4], [1, T2, -149, 3.5, 2.4], [-3, T1, -166, 4, 2.4]
    ],
    solids: TRAFOS.map(([x, z]) => [x - TR.w / 2, 0, z - TR.d / 2, x + TR.w / 2, TR.h, z + TR.d / 2, 'solid']),
    // sigortaların sırası fener.js SECT ile aynıdır: i. sigorta kendi sokağını yakar
    items: [
        ...[[2.2, 0, 82], [-3.4, 0, 57], [4.2, 0, 27], [0.8, T2, -13], [0, T2, -47.5], [-1, T2, -82], [-1, T2, -114], [4, T1, -130], [1, T2, -149], [-3, T1, -166]].map(p => ['sigorta', ...p]),
        ['heart', 5, 0, -59], ['heart', -5.4, 0, -133]
    ],
    collect: { kind: 'sigorta', icon: '⚡', name: 'Sigorta', word: 'SİGORTA!' },
    brickRows: [[0, -37], [3, -92], [-3, -158]],
    checkpointZ: -105,
    spawns: [
        ['kablocu', -2, -17], ['faturaci', 2.5, -27],
        ['kacak', -1, -40], ['kablocu', 3, -48], ['bekci', -1, -58],
        ['kablocu', -4, -74], ['kacak_direk', -1, -82, T2], ['bekci', 0, -94],
        ['faturaci', -3, -108], ['kablocu', 3, -114], ['bekci', -2, -127],
        ['kacak', -3, -146], ['kablocu', 4, -149], ['faturaci', 0, -160], ['bekci', 4, -171], ['kablocu', -2, -178]
    ],
    tough: 2, target: 11, cry: 'YAKALANDI!', ammo: 'bribe', ammoName: 'RÜŞVET',
    gateWho: 'ÇETE ÜYESİ', gateColor: '#7c5a07', gateOpen: '11 ÇETE ÜYESİ YENİLDİ! TRAFO MERKEZİ AÇILDI: KEDİYİ BUL!',
    boss: scene => spawnKedi(scene, new THREE.Vector3(0, 0, -222)),
    outro: scene => kediOutro(scene),
    wonTitle: 'BÖLÜM 11 TAMAM!', wonNote: 'Elektrik geldi, sayım sürüyor, para sayma makinesi çalışıyor. Kedi de yeni evini sevdi!',
    buildGate, decorate
};

// Trafo merkezinin kapısı: iki kanat tel örgü, uyarı levhası, jiletli tel
function buildGate(g) {
    const P = '#8b949b', cv = canvasTex(64, 64, c => { c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); for (const [a, b, d, e] of [[-8, 24, 24, -8], [-8, 72, 72, -8], [40, 72, 72, 40], [-8, 40, 24, 72], [-8, -8, 72, 72], [40, -8, 72, 24]]) { c.moveTo(a, b); c.lineTo(d, e); } c.stroke(); }, { repeat: [44, 7] });
    const net = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2 - 0.4, 2.5), new THREE.MeshLambertMaterial({ map: cv, color: '#aab2b8', alphaTest: 0.35, side: THREE.DoubleSide })); net.position.set(0, 1.35, 0); g.add(net);
    [-7.8, -3.95, -0.1, 0.1, 3.95, 7.8].forEach(x => g.add(box(0.12, 2.9, 0.12, P, x, 1.45, 0))); [0.12, 1.35, 2.6].forEach(y => g.add(box(HW * 2 - 0.4, 0.09, 0.09, P, 0, y, 0, false)));
    const wire = []; for (let i = 0; i <= 200; i++) { const a = i * 0.62; wire.push(new THREE.Vector3(-7.9 + i / 200 * 15.8, 2.95 + Math.cos(a) * 0.27, Math.sin(a) * 0.27)); }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wire), 700, 0.012, 3), new THREE.MeshLambertMaterial({ color: '#c3c9ce' })));
    [-4, 4].forEach(x => { const s = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, map: canvasTex(384, 280, (c, W, H) => { c.fillStyle = '#f7c600'; c.fillRect(0, 0, W, H); c.strokeStyle = '#141414'; c.lineWidth = 14; c.strokeRect(10, 10, W - 20, H - 20); c.fillStyle = '#141414'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, tr(x < 0 ? 'ÖLÜM TEHLİKESİ' : 'DİKKAT'), W / 2, 92, W - 60, 74); fitText(c, tr(x < 0 ? 'YÜKSEK GERİLİM' : 'KEDİ GİREBİLİR'), W / 2, 186, W - 60, 56); }) })); s.position.set(x, 1.6, 0.09); g.add(s); });
}
function decorate() { /* sokakları, telleri ve trafo merkezini karanlik.js kurar */ }
