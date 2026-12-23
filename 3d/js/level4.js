// HIRHIZ 3D — 4. BÖLÜM: 15 TEMMUZ (2016)
// Gece, Boğaz Köprüsü'nün tabliyesi: dev kuleler, sarkan halatlar, köprü lambaları; çok aşağıda deniz ve kıyı ışıkları.
// Köprü kesilmiş (çukurlar: düşen denize düşer), yolda tanklar (üstlerine çıkılır; kulelerinde nişancılar), alçak uçan F-16'lar,
// bayraklı kalabalık. Darbeci askerler (soldiers.js) kelepçe atılarak tutuklanır. Tank barikatı açılınca canavar FETÖ (boss_feto.js);
// yenilince HIRHIZ konuşur, ardından "son peygamber" adamı gelir (outro.js).
import * as THREE from '../vendor/three.module.min.js';
import { tr } from './i18n.js?v=54';
import { G } from './state.js?v=54';
import { rbox as box, mat, canvasTex, fitText } from './util.js?v=54';
import { T1, T2, HW, signBoard } from './world.js?v=54';
import { spawnFeto } from './boss_feto.js?v=54';
import { peygamberOutro } from './outro.js?v=54';
import { KOPRU, makeTank } from './kopru.js?v=54';
import { limb, walkPose } from './models.js?v=54';
import './soldiers.js?v=54';

const TANKS = [[3.5, -46], [-3.5, -84], [3.5, -120], [-3.5, -158]];   // yoldaki tanklar (kulelerine çıkılır)
const HULL = 1.5, TURRET = 2.3;
const NEWS = ['BOĞAZ KÖPRÜSÜ ASKERLER TARAFINDAN KAPATILDI', "F-16'LAR ANKARA'DA ALÇAK UÇUŞ YAPIYOR", 'TBMM BOMBALANDI'];

export const LEVEL4 = {
    id: 4, name: '15 TEMMUZ', menuTitle: '4 · 15 TEMMUZ',
    desc: 'Darbeci askerleri ve askeri öğrencileri kelepçele: hepsi tutuklanıp götürülür! Sonunda FETÖ\'yle hasret giderilecek...',
    mission: "11 DARBECİYİ TUTUKLA, FETÖ'YÜ YAKALA!",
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
        [-11, T1, -200, 5, 3], [11, T1, -222, 5, 3]
    ],
    // tank gövdesi ve kulesi (katı: üstüne çıkılır, düşmanlar içinden geçmez)
    solids: TANKS.flatMap(([x, z]) => [[x - 1.5, 0, z - 3, x + 1.5, HULL, z + 3, 'solid'], [x - 1, HULL, z - 1.4, x + 1, TURRET, z + 0.6, 'solid']]),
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
    gateWho: 'DARBECİ', gateColor: '#7f1d1d', gateOpen: "11 DARBECİ TUTUKLANDI! TANKLAR ÇEKİLDİ — FETÖ'YE GİT!",
    boss: (scene) => spawnFeto(scene, new THREE.Vector3(0, 0, -218)),
    outro: (scene) => peygamberOutro(scene),
    wonTitle: 'BÖLÜM 4 TAMAM!', wonNote: 'Darbe bastırıldı, darbeciler tutuklandı! Ama Reis o gece neredeydi?',
    buildGate(g) {   // iki tank yolu kapatmış
        [-4, 4].forEach(x => { const t = makeTank(); t.position.set(x, 0, -0.5); t.rotation.y = Math.PI * 0.02 * Math.sign(x); g.add(t); });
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

// --- KÖPRÜNÜN YAYA YOLLARINDAKİ SAHNELER (oyun alanının dışında, arka plan) ---
// Köprünün iki yanında halatların dışında yaya yolu ve dış korkuluk. Sağda öfkeli kalabalık bir askeri öğrenciyi
// omuzlarında taşıyıp korkuluktan aşağı atar; solda başka bir kalabalık yere düşmüş askeri öğrenciyi sopalarla döver.
// İkisi de döngüyle tekrarlanır; kodla çizilmiş blok figürler.
const WALK0 = HW + 2.3, WALK1 = HW + 7.6;   // yaya yolunun iç ve dış kenarı (|x|)
function person(shirt, pants, skin = '#e0ac69', hair = '#1c1917') {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const legL = limb(body, -0.11, 0.7, 0, 0.16, 0.68, 0.18, pants, '#111827');
    const legR = limb(body, 0.11, 0.7, 0, 0.16, 0.68, 0.18, pants, '#111827');
    const torso = new THREE.Group(); torso.position.y = 0.7; body.add(torso);
    torso.add(box(0.48, 0.6, 0.28, shirt, 0, 0.3, 0));
    const head = new THREE.Group(); head.position.y = 0.62; torso.add(head);
    head.add(box(0.32, 0.36, 0.3, skin, 0, 0.22, 0));
    head.add(box(0.34, 0.1, 0.32, hair, 0, 0.42, -0.01, false));
    head.add(box(0.2, 0.04, 0.02, '#7f1d1d', 0, 0.1, 0.155, false));   // bağıran ağız
    const armL = limb(torso, -0.31, 0.56, 0, 0.12, 0.5, 0.13, shirt);
    const armR = limb(torso, 0.31, 0.56, 0, 0.12, 0.5, 0.13, shirt);
    armL.add(box(0.1, 0.1, 0.1, skin, 0, -0.53, 0, false)); armR.add(box(0.1, 0.1, 0.1, skin, 0, -0.53, 0, false));
    return { root, body, legL, legR, armL, armR, torso, head };
}
function cadet() {   // askeri öğrenci: kamuflaj tonlarında üniforma, bordo bere
    const m = person('#4d5b2a', '#3a4520', '#e8b48f', '#3f2a1d');
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2.4), mat('#7f1d1d'));
    b.scale.set(1.05, 0.5, 1); b.position.set(-0.02, 0.44, 0); m.head.add(b);
    return m;
}
const MOB = [['#1e40af', '#1f2937'], ['#f8fafc', '#374151'], ['#dc2626', '#111827'], ['#374151', '#1e3a8a'], ['#16a34a', '#292524'], ['#f59e0b', '#1f2937']];
function bridgeScenes(scene, W) {
    const reg = (g) => { scene.add(g); if (W.cull) W.cull.push({ o: g, x: g.position.x, z: g.position.z }); return g; };

    // SAĞ: askeri öğrenciyi köprüden atan kalabalık
    {
        const S = 1, base = new THREE.Group(); base.position.set(0, 0, 52); reg(base);
        base.position.x = S * (WALK0 + 1.6);
        const carriers = [0, 1, 2, 3].map(i => { const m = person(...MOB[i]); base.add(m.root); return m; });
        const watchers = [4, 5].map(i => { const m = person(...MOB[i]); base.add(m.root); m.root.position.set(-0.3 + i * 0.4, 0, (i - 4.5) * 2.6); return m; });
        const c = cadet(); base.add(c.root);
        const slots = [[-0.35, -0.55], [0.35, -0.55], [-0.35, 0.55], [0.35, 0.55]];
        const T = 10.5, run = WALK1 - WALK0 - 2.4;   // döngü süresi, kalabalığın korkuluğa yürüyeceği mesafe
        W.movers.push((dt, t) => {
            const k = t % T;
            let gx = 0, lift = 1.95, cx = 0, cy = 0, cRot = 0, fall = false;
            if (k < 3.2) { gx = run * k / 3.2; }                                        // taşıyarak korkuluğa
            else if (k < 3.9) { gx = run; lift = 1.95 + (k - 3.2) / 0.7 * 0.9; }        // havaya kaldır
            else if (k < 7) { gx = run; fall = true; }                                   // at, bağırarak izle
            else { gx = run * (1 - (k - 7) / 3.5); }                                     // geri dön
            carriers.forEach((m, i) => {
                m.root.position.set(gx + slots[i][0], 0, slots[i][1]); m.root.rotation.y = S * Math.PI / 2;
                const walking = k < 3.2 || k >= 7;
                walkPose(m, t * 9 + i, walking ? 1 : 0);
                const up = k < 3.9 ? -2.9 : -3.0 + Math.sin(t * 10 + i) * 0.35;           // eller yukarıda: taşır / bağırır
                m.armL.rotation.x = up; m.armR.rotation.x = up + (k >= 3.9 && k < 7 ? Math.sin(t * 12 + i) * 0.4 : 0);
                if (k >= 7) { m.root.rotation.y = -S * Math.PI / 2; m.armL.rotation.x = m.armR.rotation.x = 0; }
            });
            watchers.forEach((m, i) => { m.root.rotation.y = S * Math.PI / 2 - 0.4 + i * 0.8; m.armR.rotation.x = -2.8 + Math.sin(t * 8 + i) * 0.3; m.armL.rotation.x = -2.6 + Math.cos(t * 8 + i) * 0.3; });
            if (!fall) {
                c.root.visible = k < 7 || k > 10;
                c.root.position.set(gx, lift - 0.25, 0); c.root.rotation.set(0, S * Math.PI / 2, S * Math.PI / 2); c.body.rotation.x = 0;
                c.legL.rotation.x = Math.sin(t * 14) * 0.6; c.legR.rotation.x = -Math.sin(t * 14) * 0.6;   // çırpınır
                c.armL.rotation.x = Math.sin(t * 13) * 0.8; c.armR.rotation.x = -Math.sin(t * 13) * 0.8;
                if (k >= 10) c.root.visible = false;
            } else {
                const ft = k - 3.9, edge = (WALK1 - WALK0 - 1.6) + 0.6;
                cx = Math.min(run + 2.6 * ft, edge + 2.6 * ft); cy = lift - 0.25 + 3 * ft - 0.5 * 18 * ft * ft;
                c.root.visible = cy > -36;
                c.root.position.set(Math.max(gx, cx), cy, 0); cRot = ft * 5;
                c.root.rotation.set(cRot, S * Math.PI / 2, S * Math.PI / 2);
                c.armL.rotation.x = -2.8; c.armR.rotation.x = -2.6; c.legL.rotation.x = 0.4; c.legR.rotation.x = -0.4;
            }
        });
    }
    // SOL: yerdeki askeri öğrenciyi sopalarla döven kalabalık
    {
        const S = -1, base = new THREE.Group(); base.position.set(S * ((WALK0 + WALK1) / 2), 0, 30); reg(base);
        const c = cadet(); base.add(c.root);
        c.root.position.set(0, 0.25, 0); c.body.rotation.x = -Math.PI / 2 + 0.15; c.root.rotation.y = 0.4;
        c.armL.rotation.x = -2.6; c.armR.rotation.x = -2.9;   // kollarıyla başını korur
        const ring = [0, 1, 2, 4, 5].map((mi, i) => {
            const m = person(...MOB[mi]); base.add(m.root);
            const a = i / 5 * Math.PI * 2 + 0.3, r = 1.25;
            m.root.position.set(Math.cos(a) * r * 0.9, 0, Math.sin(a) * r * 1.4);
            m.root.rotation.y = Math.atan2(-m.root.position.x, -m.root.position.z);
            const stick = new THREE.Group(); stick.position.y = -0.52; m.armR.add(stick);
            const st = box(0.06, 1.1, 0.06, '#78350f', 0, -0.05, 0.45); st.rotation.x = Math.PI / 2 - 0.2; stick.add(st);
            return m;
        });
        W.movers.push((dt, t) => {
            ring.forEach((m, i) => {
                const ph = (t * 2.6 + i * 0.37) % 1;   // sopayı kaldır (yavaş) - indir (hızlı)
                m.armR.rotation.x = ph < 0.7 ? -0.3 - 2.6 * (ph / 0.7) : -2.9 + 2.6 * ((ph - 0.7) / 0.3);
                m.armL.rotation.x = -0.6 + Math.sin(t * 6 + i) * 0.4;
                m.body.rotation.x = ph >= 0.7 ? 0.25 : 0.05;
                m.body.position.y = Math.abs(Math.sin(t * 5 + i)) * 0.04;
            });
            c.body.position.y = Math.abs(Math.sin(t * 16)) * 0.04; c.legL.rotation.x = 0.8 + Math.sin(t * 7) * 0.2; c.legR.rotation.x = 1.0;
        });
    }
}

function decorate(scene, W) {   // köprü, deniz, kalabalık, helikopter ve jetler: kopru.js
    // Yoldaki tanklar (katı kutuları level verisinde)
    TANKS.forEach(([x, z]) => { const t = makeTank(); t.position.set(x, 0, z); scene.add(t); });
    bridgeScenes(scene, W);
    // Son dakika ekranları, giriş tabelası (iki yüzü de okunur)
    [[1, -12], [-1, -70], [1, -134]].forEach(([s, z], i) => newsBoard(scene, s * (HW + 2.9), z, -s * Math.PI / 2 * 0.7, NEWS[i % NEWS.length]));
    [[0.08, 0], [-0.08, Math.PI]].forEach(([dz, r]) => { const b = signBoard('15 TEMMUZ ŞEHİTLER KÖPRÜSÜ', '#f8fafc', '#14532d', 8.6, 1.4); b.position.set(0, 7.2, -5 + dz); b.rotation.y = r; scene.add(b); });
    [6.6, 7.8].forEach(y => scene.add(box(HW * 2 + 1.2, 0.16, 0.16, '#8a929b', 0, y, -5))); [-1, 1].forEach(q => scene.add(box(0.28, 8, 0.28, '#8a929b', q * (HW + 0.55), 4, -5)));
}
