// HIRHIZ 3D — 8. BÖLÜM: PENSİLVANYA (FETÖ: SON)
// Saylorsburg'daki çiftlik evinin bahçesi (bahar): çimenler, çiçek tarhları, şimşir çitler, süs havuzu, kameriyeler, ahşap evler, kırmızı ahır.
// Düşmanların hepsi ABİ (abiler.js): kitap atar, tesbih boyna asılıp patlar, takke bomba gibi düşer. Kameriyelerin üstünde kitapçı abiler.
// Arka planda canlı sahneler (decor.js): başörtülü ablalar seyreder, aileler piknik yapar, cemaat namaz kılar, bir vaiz vaaz verir.
// Çiftliğin kapısı açılınca bahçede FETÖ: SON — tümsekli, raflı meydanda kovalar, raflara kolayca zıplar.
// Yenilince mezara girer (outro.js graveOutro): "FETÖ öldü ve mezara girdi!"
import * as THREE from '../vendor/three.module.min.js';
import { G } from './state.js?v=1.47';
import { rbox as box, mat, canvasTex, rand } from './util.js?v=1.47';
import { T1, T2, HW, ARENA, signBoard } from './world.js?v=1.47';
import { spawnFeto } from './boss_feto.js?v=1.47';
import { graveOutro } from './outro.js?v=1.47';
import { Batch, crowd, poseCycle, bubbleTalk, looks, HOLD, mat4, pick } from './decor.js?v=1.47';
import { CIFTLIK, gardenGate, STANDS, STAND_X, DECK, MOUNDS, SCENES } from './ciftlik.js?v=1.47';
import './abiler.js?v=1.47';

export const LEVEL8 = {
    id: 8, name: 'PENSİLVANYA', menuTitle: '8 · PENSİLVANYA',
    desc: 'Çiftlik evinin bahçesi! Abileri geç: kitap atarlar, tesbih boynuna asılıp patlar, takke bomba gibi düşer. Sonra FETÖ: SON!',
    mission: 'ÇİFTLİK EVİNİN BAHÇESİNE GİR!',
    music: '../chiptune_level1.mp3',
    sky: ['#3b82f6', '#93c5fd', '#e0f2fe'], fog: '#c6d6dd', hemi: ['#dce6f0', '#8f9a62', 1.55], sun: ['#ffe0b0', 4.6],
    hq: CIFTLIK, far: 1000, fogRange: [60, 640],   // gerçekçi dünya: ciftlik.js
    ground: { top: 'cobble', side: 'dirt', arena: 'grass' }, outer: 'grass', outerRep: 4, pitFloor: '#1e3a8a',
    edge: { color: '#166534', h: 0.8, w: 0.45 }, pitSign: 'SÜS HAVUZU',
    segs: [[10, -30], [-33.5, -64], [-67.5, -100], [-103.5, -138], [-141.5, -184]],
    shelves: [
        [-4, T1, -9, 3.5, 2.4], [-1, T2, -13.5, 3.5, 2.4], [2.5, T1, -18, 3.5, 2.4], [5, T2, -22.5, 3, 2.4],
        [-3, T1, -40, 4, 2.4], [1, T2, -45, 3.5, 2.4], [-3.5, T1, -56, 4, 2.4],
        [3, T1, -72, 4, 2.4], [-1, T2, -77, 3.5, 2.4], [-5, T1, -82, 3.5, 2.4], [2, T1, -93, 4, 2.4],
        [-4, T1, -108, 4, 2.4], [0, T2, -112.5, 3.5, 2.4], [4, T1, -128, 4, 2.4], [0, T2, -132.5, 3.5, 2.4],
        [-3, T1, -150, 4, 2.4], [1, T2, -155, 3.5, 2.4], [5, T1, -160, 3, 2.4], [-2, T1, -172, 4, 2.4],
        // FETÖ meydanı: daha çok raf (iniş-çıkış, kaçış yolları)
        [-11, T1, -198, 5, 3], [11, T1, -204, 5, 3], [0, T2, -214, 4, 2.4], [-10, T1, -226, 5, 3], [10, T1, -226, 5, 3],
        [-4.5, T1, -205, 3, 2.4], [4.5, T1, -220, 3, 2.4], [-15, T2, -212, 3, 2.4], [15, T2, -216, 3, 2.4], [0, T1, -232, 4, 2.4]
    ],
    solids: [
        ...STANDS.map(z => [STAND_X - 1.1, DECK - 0.3, z - 1.1, STAND_X + 1.1, DECK, z + 1.1]),   // kameriyelerin döşemesi
        ...MOUNDS.map(([x, z, w, d, h]) => [x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2, 'solid'])
    ],
    items: [
        ...[[-1, T2, -13.5], [5, T2, -22.5], [1, T2, -45], [STAND_X - 0.6, DECK, -47.6], [-1, T2, -77], [-5, 0, -96],
            [0, T2, -112.5], [STAND_X - 0.6, DECK, -117.6], [0, T2, -132.5], [1, T2, -155]].map(p => ['bag', ...p]),
        ['heart', -5, 0, -60], ['heart', 4, 0, -146]
    ],
    collect: { kind: 'bag', icon: '💰', name: 'Kul hakkı torbası', word: 'KUL HAKKI!' },
    brickRows: [[0, -28], [-3, -88], [3, -122], [-2, -166]],
    checkpointZ: -102,
    spawns: [
        ['abi_kitap', 2, -26], ['abi_tesbih', -2, -34],
        ['abi_takke', 3, -50], ['abi_kitap', -4, -60], ['abi_kule', STAND_X, STANDS[0] - 0.3, DECK],
        ['abi_tesbih', 0, -74], ['abi_kitap', 4, -86], ['abi_takke', -3, -96],
        ['abi_kitap', 3, -110], ['abi_tesbih', -1, -124], ['abi_kule', STAND_X, STANDS[1] - 0.3, DECK],
        ['abi_takke', 3, -142], ['abi_kitap', -3, -158], ['abi_tesbih', 2, -170], ['abi_takke', 0, -178]
    ],
    tough: 1,   // düşmanların canına eklenir (enemies.js foeHp)
    target: 11, cry: 'İTİRAFÇI OLDU!', ammo: 'bribe', ammoName: 'RÜŞVET',
    gateWho: 'ABİ', gateColor: '#7c2d12', gateOpen: '11 ABİ GEÇİLDİ! ÇİFTLİĞİN KAPISI AÇILDI — FETÖ\'YE GİT!',
    boss: (scene) => spawnFeto(scene, new THREE.Vector3(0, 0, -222), { son: true }),
    outro: (scene) => graveOutro(scene),
    wonTitle: 'BÖLÜM 8 TAMAM!', wonNote: 'FETÖ öldü ve mezara girdi! Sıra dağda: Selo ve teröristler!',
    buildGate(g) {   // çiftliğin beyaz bahçe çiti ve kapısı, "PRIVATE PROPERTY" tabelaları
        gardenGate(g);
        [-1, 1].forEach(s => { const sg = signBoard('PRIVATE PROPERTY', '#fef2f2', '#991b1b', 2.6, 0.5); sg.position.set(s * 5, 1.9, 0.25); g.add(sg); });
    },
    decorate
};

function decorate(scene, W) {
    const s0 = signBoard('GOLDEN GENERATION RETREAT CENTER', '#fef3c7', '#14532d', 15, 1.2); s0.position.set(0, 8.55, -243.42); scene.add(s0);
    STANDS.forEach(z => { const sign = signBoard('KAMERİYE', '#f8fafc', '#14532d', 1.8, 0.4); sign.position.set(STAND_X, DECK - 0.55, z + 1.16); scene.add(sign); });
    // --- CANLI SAHNELER ---
    const side = (s, off) => s * (HW + off);
    picnic(scene, W, side(SCENES.picnic1[0], 7), SCENES.picnic1[1]);
    picnic(scene, W, side(SCENES.picnic2[0], 7), SCENES.picnic2[1]);
    picnic(scene, W, side(SCENES.picnic3[0], 7), SCENES.picnic3[1]);
    namaz(scene, W, side(SCENES.namaz1[0], 8), SCENES.namaz1[1], 4, 3);
    namaz(scene, W, side(SCENES.namaz2[0], 8), SCENES.namaz2[1], 5, 2);
    vaaz(scene, W, side(SCENES.vaaz[0], 8.5), SCENES.vaaz[1]);
    // başörtülü ablalar: yol kenarında seyirci (sırayla alkışlar, el sallar)
    [[1, -14], [-1, -50], [1, -66], [-1, -112], [1, -130], [-1, -172]].forEach(([s, z], i) => ablalar(scene, W, s, z, i));
    [-1, 1].forEach((s, i) => ablalar(scene, W, s, -205, 6 + i, ARENA.hw + 1.8, 9));
    // Posta kutuları ve tabelalar
    [[HW + 1.2, -4], [-HW - 1.2, -66], [HW + 1.2, -140]].forEach(([x, z]) => {
        scene.add(box(0.1, 1.1, 0.1, '#5b3a1e', x, 0.55, z));
        scene.add(box(0.3, 0.3, 0.55, '#1f2937', x, 1.25, z)); scene.add(box(0.05, 0.25, 0.04, '#dc2626', x + 0.17, 1.4, z + 0.15, false));
    });
    const road = signBoard('SAYLORSBURG, PA', '#f8fafc', '#166534', 3.6, 0.8); road.position.set(-HW - 2, 2.2, -20); road.rotation.y = Math.PI / 2 * 0.7; scene.add(road);
    scene.add(box(0.12, 2, 0.12, '#9ca3af', -HW - 2, 1, -20));
    [[0.08, 0], [-0.08, Math.PI]].forEach(([dz, r]) => { const b = signBoard('PENSİLVANYA', '#f8fafc', '#14532d', 6, 1.3); b.position.set(0, 6.2, -5 + dz); b.rotation.y = r; scene.add(b); });
    scene.add(box(HW * 2 + 1.4, 0.2, 0.2, '#f8fafc', 0, 7, -5)); [-1, 1].forEach(q => scene.add(box(0.24, 7, 0.24, '#f8fafc', q * (HW + 0.55), 3.5, -5)));
}

// Piknik: kareli örtü, semaver, sepet; ailece oturanlar, top oynayan çocuk
function picnic(scene, W, x, z) {
    const b = new Batch(), M = mat4(0, 0, 0);
    const cloth = canvasTex(512, 416, (c, w, h) => { c.fillStyle = '#f4efe6'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(190,30,34,.5)'; for (let i = 0; i < 16; i += 2) { c.fillRect(i * 32, 0, 32, h); c.fillRect(0, i * 32, w, 32); } });
    const cm = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.6), new THREE.MeshLambertMaterial({ map: cloth })); cm.rotation.x = -Math.PI / 2; cm.position.set(x, 0.04, z); scene.add(cm);
    b.box(M, 0.3, 0.5, 0.3, '#d4d4d8', x + 0.6, 0.29, z - 0.3); b.box(M, 0.16, 0.12, 0.16, '#a1a1aa', x + 0.6, 0.6, z - 0.3);   // semaver
    b.box(M, 0.5, 0.3, 0.35, '#a16207', x - 0.8, 0.19, z + 0.6);                                                                   // sepet
    for (let i = 0; i < 5; i++) b.box(M, 0.06, 0.1, 0.06, '#b45309', x - 0.4 + i * 0.2, 0.09, z - 0.2);                              // çay bardakları
    b.box(M, 0.6, 0.06, 0.4, '#fde68a', x + 0.1, 0.07, z + 0.4);                                                                   // börek tepsisi
    scene.add(b.mesh());
    const ppl = [
        { ...looks.man(), pose: 'sit', x: x - 1.9, z: z - 0.3, yaw: Math.PI / 2, hold: HOLD.cup },
        { ...looks.woman(), pose: 'sit', x: x + 1.9, z: z + 0.2, yaw: -Math.PI / 2, hold: HOLD.cup },
        { ...looks.woman(), pose: 'sit', x: x - 0.3, z: z + 1.7, yaw: Math.PI },
        { ...looks.man(), pose: 'sit', x: x + 0.4, z: z - 1.7, yaw: 0, hold: HOLD.phone }
    ];
    poseCycle(scene, W, ppl, ['sit', o => o.hold === HOLD.cup ? 'kneel' : 'sit', 'sit'], [3, 1.4, 2.2], { offset: rand(0, 3) });
    // top oynayan çocuk (zıplar)
    const kid = crowd(scene, [{ ...looks.man(), s: 0.6, x: x + 2.8, z: z + 2, yaw: -2.4, pose: 'cheer', beard: null, mustache: null }]);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mat('#f97316')); scene.add(ball);
    const ph = rand(0, 6);
    W.movers.push((dt, t) => { kid.position.y = Math.abs(Math.sin(t * 3 + ph)) * 0.3; ball.position.set(x + 2.2, 0.16 + Math.abs(Math.sin(t * 3 + ph + 1.5)) * 1.4, z + 1.4); });
}
// Cemaatle namaz: seccadeler, imam önde; kıyam → rükû → kıyam → secde → oturuş → secde → oturuş
function namaz(scene, W, x, z, cols, rows) {
    const b = new Batch(), M = mat4(0, 0, 0), qibla = x > 0 ? -Math.PI / 2 : Math.PI / 2, dir = x > 0 ? -1 : 1;
    const list = [];
    for (let r = 0; r <= rows; r++) {
        const n = r === 0 ? 1 : cols;
        for (let c = 0; c < n; c++) {
            const px = x + dir * (r === 0 ? 1.6 : -r * 1.5 + 1.6), pz = z + (n === 1 ? 0 : (c - (n - 1) / 2) * 0.95);
            b.box(M, 1.3, 0.03, 0.75, r === 0 ? '#7f1d1d' : ['#166534', '#1e3a8a', '#7c2d12', '#065f46'][(r + c) % 4], px + dir * 0.35, 0.02, pz);
            list.push({ ...looks.cemaat(), x: px, z: pz, yaw: qibla });
        }
    }
    scene.add(b.mesh());
    poseCycle(scene, W, list, ['stand', 'ruku', 'stand', 'secde', 'kneel', 'secde', 'kneel'], [4, 2.2, 1.2, 2, 1.2, 2, 3], { offset: rand(0, 5) });
    bubbleTalk(scene, W, [[{ x: list[0].x, y: 2.5, z: list[0].z }, 'ALLAHU EKBER', 2.4]], { gap: 3.2, near: 30 });
}
// Vaaz: küçük kürsüde vaiz, karşısında yere oturmuş dinleyenler; sözleri balonlarda
function vaaz(scene, W, x, z) {
    const b = new Batch(), M = mat4(0, 0, 0), dir = x > 0 ? -1 : 1;
    b.box(M, 1.6, 0.5, 1.6, '#78350f', x, 0.25, z);                      // kürsü platformu
    b.box(M, 3.8, 0.03, 4.6, '#7f1d1d', x + dir * 2.8, 0.02, z);         // halı
    scene.add(b.mesh());
    const yaw = x > 0 ? -Math.PI / 2 : Math.PI / 2;
    const vaiz = { ...looks.cemaat(), jacket: '#1f2937', shirt: '#f8fafc', cap: '#f8fafc', beard: '#d6d3d1', x, z, yaw, s: 1.05 };
    poseCycle(scene, W, [vaiz].map(o => ({ ...o, y: 0.5 })), ['open', 'point', 'stand', 'open'], [1.8, 1.2, 1.4, 1.6]);
    const lst = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) lst.push({ ...(Math.random() < 0.4 ? looks.abla() : looks.cemaat()), pose: 'sit', x: x + dir * (1.8 + r * 1.1), z: z + (c - 1.5) * 1.05, yaw: yaw + Math.PI });
    poseCycle(scene, W, lst, ['sit', o => Math.random() < 0.3 ? 'kneel' : 'sit'], [3, 1.6]);
    bubbleTalk(scene, W, [
        [{ x, y: 3.1, z }, 'KARDEŞLERİM...', 2.2], [{ x, y: 3.1, z }, 'ALTIN NESİL YETİŞECEK!', 2.6],
        [{ x, y: 3.1, z }, 'HİZMETE BAĞIŞ YAPIN!', 2.4], [{ x, y: 3.1, z }, 'HOCAEFENDİ RÜYAMDA...', 2.6],
        [{ x, y: 3.1, z }, 'SABIR, SADAKAT, İTAAT!', 2.4]
    ], { gap: 0.7, near: 34 });
}
// Başörtülü ablalar: yol kenarında seyirci
function ablalar(scene, W, s, z, seed, off = HW + 2.2, n = 6) {
    const list = [];
    for (let i = 0; i < n; i++) list.push({ ...looks.abla(), x: s * (off + rand(0, 1.6)), z: z + (i - (n - 1) / 2) * 0.95 + rand(-0.2, 0.2), yaw: s > 0 ? -Math.PI / 2 + rand(-0.3, 0.3) : Math.PI / 2 + rand(-0.3, 0.3), hold: Math.random() < 0.3 ? HOLD.tesbih : Math.random() < 0.3 ? HOLD.phone : null });
    poseCycle(scene, W, list, ['stand', 'clap', 'stand', o => o.hold === HOLD.phone ? 'phone' : 'cheer'], [2.4, 1.4, 1.8, 1.2], { offset: seed * 1.3 });
    const a = list[Math.floor(n / 2)];
    bubbleTalk(scene, W, [[{ x: a.x, y: 2.5, z: a.z }, pick(['MAŞALLAH!', 'HOCAM NEREDE?', 'ABİLER, DİKKAT!', 'AMAN YA RABBİ!']), 2.2]], { gap: 4 + seed % 3, start: seed, near: 28 });
}
