// HIRHIZ 3D — 4. BÖLÜM: ŞARJ BİTMESİN! (15 Temmuz 2016 gecesi, Marmaris)
// Gece sahil yolu (tahta iskele), solda ay ışıklı deniz ve ışıklı yatlar, sağda oteller ve palmiyeler.
// Telefonun şarjı azalır (bitince 1 can gider), yoldaki şarj aletleri doldurur. Mini tanklar (tanks.js) ve polisler rüşvetle teslim alınır;
// cankurtaran kulelerinde nişancılar. Kum torbalı kontrol noktası açılınca canavar DARBE TANKI (boss_darbetank.js);
// yenilince HIRHIZ: "15 Temmuz Allah'ın bir lütfü!", sonra yalarım amca gelir (outro.js yalarimOutro).
import * as THREE from '../vendor/three.module.min.js';
import { tr } from './i18n.js?v=1.45';
import { rbox as box, mat, canvasTex, fitText, rand } from './util.js?v=1.45';
import { T1, T2, HW, ARENA, signBoard } from './world.js?v=1.45';
import { getHeadTex } from './models.js?v=1.45';
import { spawnDarbeTank } from './boss_darbetank.js?v=1.45';
import { yalarimOutro } from './outro.js?v=1.45';
import { crowd, poseCycle, bubbleTalk, looks, HOLD, Batch, table, chair } from './decor.js?v=1.45';
import { MARMARIS, checkpoint } from './marmaris.js?v=1.45';
import './police.js?v=1.45';
import './tanks.js?v=1.45';

const TOWERS = [-52, -122], TOWER_X = -4, DECK = 2.6;
const NEWS = ['CANLI: CUMHURBAŞKANI FACETIME İLE BAĞLANDI', "BOĞAZ KÖPRÜSÜ'NDE TANKLAR", "TRT'DE DARBE BİLDİRİSİ OKUNDU"];

export const LEVEL4 = {
    id: 4, seed: 5, name: 'ŞARJ BİTMESİN!', menuTitle: '4 · ŞARJ BİTMESİN!',
    desc: 'Telefonun şarjı azalıyor! Şarj aletlerini topla, tankları rüşvetle teslim al, DARBE TANKI\'nı durdur!',
    mission: 'ŞARJ BİTMEDEN TANKLARI TESLİM AL!',
    music: '../bozkir_dortnal.mp3',
    sky: ['#020617', '#111a4a', '#2b3a7a'], fog: '#131c33', hemi: ['#7488ba', '#42382e', 1.0], sun: ['#b9cdf7', 1.25],
    hq: MARMARIS, far: 900, fogRange: [70, 760],   // gerçekçi dünya: marmaris.js
    ground: { top: 'boards', side: 'concrete', arena: 'pave' }, outer: 'sand', outerRep: 3, pitFloor: '#0b1433',
    edge: { color: '#e7e5e4', h: 0.6, w: 0.3 }, pitSign: 'TEKNE KANALI',
    battery: true,
    segs: [[10, -34], [-37.5, -66], [-69.5, -104], [-107.5, -140], [-143.5, -184]],
    shelves: [
        [-3.5, T1, -12, 4, 2.4], [1.5, T2, -17, 3.5, 2.4], [4, T1, -27, 4, 2.4],
        [-4, T1, -46, 4, 2.4], [3, T1, -59, 4, 2.4], [3, T2, -63.5, 3.5, 2.4],
        [0, T1, -78, 5, 2.4], [-4, T2, -83, 4, 2.4], [4, T1, -94, 4, 2.4],
        [-3, T1, -116, 4, 2.4], [3, T1, -131, 4, 2.4], [-2, T2, -135.5, 3.5, 2.4],
        [2, T1, -160, 4, 2.4], [-3, T1, -172, 4, 2.4],
        [-11, T1, -200, 5, 3], [11, T1, -222, 5, 3]
    ],
    solids: TOWERS.map(z => [TOWER_X - 1.1, DECK - 0.3, z - 1.1, TOWER_X + 1.1, DECK, z + 1.1]),   // cankurtaran kulelerinin platformu
    items: [
        ...[[-3.5, T1, -12], [1.5, T2, -17], [-5, 0, -30], [TOWER_X + 0.6, DECK, -51.6], [3, T2, -63.5], [-4, T2, -83], [5, 0, -98],
            [TOWER_X + 0.6, DECK, -121.6], [-2, T2, -135.5], [-3, T1, -172]].map(p => ['bag', ...p]),
        ...[[5, 0, -6], [-5, 0, -42], [5, 0, -74], [-6, 0, -92], [5, 0, -112], [-5, 0, -146], [5, 0, -166]].map(p => ['charger', ...p]),
        ['heart', 5, 0, -44]
    ],
    collect: { kind: 'bag', icon: '💰', name: 'Kul hakkı torbası', word: 'KUL HAKKI!' },
    brickRows: [[0, -24], [-4, -90], [3, -155]],
    checkpointZ: -96,
    spawns: [
        ['police', 2, -20], ['minitank', -3, -30],
        ['minitank', 3, -44], ['riot', 0, -58], ['police', -4, -62], ['sniper', TOWER_X, TOWERS[0] - 0.3, DECK],
        ['minitank', -2, -76], ['police', 4, -88], ['gas', 0, -100], ['minitank', 4, -97],
        ['police', 4, -112], ['minitank', 3, -128], ['riot', 0, -134], ['sniper', TOWER_X, TOWERS[1] - 0.3, DECK],
        ['gas', -3, -150], ['minitank', 3, -162], ['police', 0, -176]
    ],
    target: 11, cry: 'GÖZALTI İPTAL!', ammo: 'bribe', ammoName: 'RÜŞVET',
    gateWho: 'DÜŞMAN', gateColor: '#365314', gateOpen: "11 DÜŞMAN TESLİM! KONTROL NOKTASI AÇILDI — DARBE TANKI'NA GİT!",
    boss: (scene) => spawnDarbeTank(scene, new THREE.Vector3(0, 0, -220)),
    outro: (scene) => yalarimOutro(scene),   // HIRHIZ "15 Temmuz Allah'ın bir lütfü!", ardından yalarım amca gelir
    wonTitle: 'BÖLÜM 4 TAMAM!', wonNote: 'FaceTime bağlantısı kopmadı! Şimdi köprüye!',
    buildGate: checkpoint,   // kum torbalı askeri kontrol noktası
    decorate
};

// FaceTime ekranı: telefon çerçevesinde HIRHIZ'ın yüzü, "CANLI" etiketi
function faceTimeScreen(scene, x, y, z, rot, scale = 1) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; g.scale.setScalar(scale); scene.add(g);
    g.add(box(5.4, 3.4, 0.25, '#0f172a', 0, 0, 0));
    const bg = canvasTex(512, 320, (c, W, H) => {
        const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#1e3a8a'); gr.addColorStop(1, '#0f172a'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
        c.fillStyle = '#dc2626'; c.fillRect(16, 16, 110, 40); c.fillStyle = '#fff'; c.font = 'bold 26px Arial Black, Arial'; c.textBaseline = 'middle'; c.fillText(tr('CANLI'), 26, 37);
        c.fillStyle = '#dc2626'; c.fillRect(0, H - 70, W, 70); c.fillStyle = '#fef2f2'; c.textAlign = 'center';
        fitText(c, 'CUMHURBAŞKANI FACETIME İLE BAĞLANDI', W / 2, H - 34, W - 30, 32);
        c.fillStyle = '#111827'; c.beginPath(); c.roundRect(W / 2 - 70, 30, 140, 200, 18); c.fill();   // telefon
        c.fillStyle = '#e2e8f0'; c.fillRect(W / 2 - 60, 46, 120, 166);
    });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(5.1, 3.15), new THREE.MeshBasicMaterial({ map: bg })); scr.position.z = 0.13; g.add(scr);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.48), new THREE.MeshBasicMaterial({ map: getHeadTex(), transparent: true, alphaTest: 0.4 }));
    face.position.set(-0.03, 0.42, 0.15); g.add(face);
    return g;
}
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
        c.fillStyle = '#4d5b2a'; c.fillRect(170, 80, 170, 50); c.fillRect(220, 60, 70, 24); c.fillRect(280, 66, 90, 8);
    });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 1.86), new THREE.MeshBasicMaterial({ map: t }));
    scr.position.set(0, 3.9, 0.12); g.add(scr);
}

// Ekranın önünde canlı yayını izleyen kalabalık: yola taşmaz; bir kısmı bayrak sallar, sırayla tezahürat eder
function watchers(scene, W, sx, sz, rot, n, seed = 0) {
    const nx = Math.sin(rot), nz = Math.cos(rot), tx = Math.cos(rot), tz = -Math.sin(rot), list = [];
    for (let tries = 0; list.length < n && tries < 80; tries++) {
        const f = rand(1.6, 4.8), l = rand(-3.2, 3.2), x = sx + nx * f + tx * l, z = sz + nz * f + tz * l;
        if (Math.abs(x) < HW + 0.9 || list.some(o => Math.hypot(o.x - x, o.z - z) < 0.75)) continue;
        const L = Math.random() < 0.35 ? looks.woman() : looks.man();
        list.push({ ...L, x, z, yaw: Math.atan2(sx - x, sz - z) + rand(-0.2, 0.2), hold: Math.random() < 0.3 ? HOLD.flag : Math.random() < 0.3 ? HOLD.phone : null });
    }
    poseCycle(scene, W, list, [o => o.hold === HOLD.phone ? 'phone' : 'stand', o => o.hold === HOLD.phone ? 'phone' : 'cheer', 'clap', 'stand'], [2.2, 1.2, 1.4, 1.8], { offset: seed });
    // tezahürat balonları
    const mid = list[Math.floor(list.length / 2)];
    if (mid) bubbleTalk(scene, W, [
        [{ x: mid.x, y: 2.6, z: mid.z }, 'MEYDANLARA!', 2], [{ x: list[0].x, y: 2.6, z: list[0].z }, 'DARBEYE GEÇİT YOK!', 2.2],
        [{ x: list[list.length - 1].x, y: 2.6, z: list[list.length - 1].z }, 'ŞARJ BİTMESİN!', 2]
    ], { start: seed, gap: 1.4, near: 30 });
}

function decorate(scene, W) {
    // Cankurtaran kuleleri (üstünde nişancı; platforma zıplanır)
    TOWERS.forEach(z => {
        [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]].forEach(([dx, dz]) => scene.add(box(0.14, DECK - 0.3, 0.14, '#f8fafc', TOWER_X + dx, (DECK - 0.3) / 2, z + dz)));
        scene.add(box(2.2, 0.3, 2.2, '#dc2626', TOWER_X, DECK - 0.15, z));
        scene.add(box(2.4, 0.12, 2.4, '#dc2626', TOWER_X, DECK + 1.9, z, false)); const rf = new THREE.Mesh(new THREE.ConeGeometry(1.75, 0.6, 4), mat('#dc2626')); rf.rotation.y = Math.PI / 4; rf.position.set(TOWER_X, DECK + 2.25, z); scene.add(rf);
        for (let i = 0; i < 6; i++) scene.add(box(0.7, 0.06, 0.1, '#f8fafc', TOWER_X, 0.3 + i * 0.4, z + 1.15 + (5 - i) * 0.09, false)); [-0.38, 0.38].forEach(d => { const l = box(0.07, 2.6, 0.07, '#f8fafc', TOWER_X + d, 1.2, z + 1.36, false); l.rotation.x = -0.21; scene.add(l); });
        [[-1.05, -1.05], [1.05, -1.05], [-1.05, 1.05], [1.05, 1.05]].forEach(([dx, dz]) => scene.add(box(0.08, 1.9, 0.08, '#f8fafc', TOWER_X + dx, DECK + 0.95, z + dz, false)));
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.09, 12, 30), mat('#f97316')); ring.position.set(TOWER_X + 1.12, DECK - 0.6, z); ring.rotation.y = Math.PI / 2; scene.add(ring);
        const sign = signBoard('CANKURTARAN', '#f8fafc', '#dc2626', 2, 0.4); sign.position.set(TOWER_X, DECK + 0.5, z + 1.12); scene.add(sign);
    });
    // Son dakika ekranları, FaceTime ekranları, giriş tabelası
    [[1, -14], [-1, -70], [1, -126]].forEach(([s, z], i) => newsScreen(scene, s * (HW + 2.2), z, -s * Math.PI / 2 * 0.7, NEWS[i % NEWS.length]));
    [[1, -14], [-1, -70], [1, -126]].forEach(([s, z], i) => watchers(scene, W, s * (HW + 2.2), z, -s * Math.PI / 2 * 0.7, 9, i * 1.7));
    faceTimeScreen(scene, HW + 4, 4.5, -36, -Math.PI / 2 * 0.65);
    watchers(scene, W, HW + 4, -36, -Math.PI / 2 * 0.65, 8, 0.6);
    // Otel önünde kafe: masalarda telefondan yayını izleyenler, duvarda televizyon
    [-22, -104, -150].forEach((z, k) => {
        const b = new Batch(), x0 = HW + 6;
        for (let i = 0; i < 3; i++) {
            const tx = x0 + (i % 2) * 2.6, tz = z - i * 2.4;
            table(b, tx, tz, 0, { w: 1.1, d: 1.1, top: '#f5f5f4', leg: '#a8a29e' });
            chair(b, tx - 0.8, tz, Math.PI / 2, '#b45309'); chair(b, tx + 0.8, tz, -Math.PI / 2, '#b45309');
            b.box(new THREE.Matrix4(), 0.07, 0.1, 0.07, '#fef3c7', tx, 0.82, tz);
        }
        scene.add(b.mesh());
        const sit = [];
        for (let i = 0; i < 3; i++) {
            const tx = x0 + (i % 2) * 2.6, tz = z - i * 2.4;
            sit.push({ ...looks.man(), pose: 'desk', x: tx - 0.8, z: tz, yaw: Math.PI / 2, hold: HOLD.phone });
            if (i !== 1) sit.push({ ...looks.woman(), pose: 'desk', x: tx + 0.8, z: tz, yaw: -Math.PI / 2, hold: HOLD.cup });
        }
        crowd(scene, sit);
        newsScreen(scene, x0 + 5.2, z - 2.4, -Math.PI / 2, NEWS[(k + 1) % NEWS.length]);
    });
    faceTimeScreen(scene, 0, 9, ARENA.z1 - 6, 0, 2);
    [[0.08, 0], [-0.08, Math.PI]].forEach(([dz, r]) => { const b = signBoard('MARMARİS', '#f8fafc', '#1e3a8a', 6, 1.3); b.position.set(0, 6.2, -5 + dz); b.rotation.y = r; scene.add(b); });
    scene.add(box(HW * 2 + 1.4, 0.2, 0.2, '#8a6444', 0, 7, -5)); [-1, 1].forEach(q => scene.add(box(0.26, 7, 0.26, '#8a6444', q * (HW + 0.55), 3.5, -5)));
}
