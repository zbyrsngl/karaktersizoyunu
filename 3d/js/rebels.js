// HIRHIZ 3D — 9. bölüm düşmanlarının modelleri: eklemli (diz, dirsek), kamuflaj dokulu, teçhizatlı.
//   keles: yüzü poşulu, göğsünde şarjör yeleği, iki elle tutulan kalaşnikof · bombaci: bereli, bomba kuşağı, sırt çantası
//   canli: kar maskeli, patlayıcı yelekli (çubuklar, kablolar, yanıp sönen lambalar)
// Uzuv başına tek ağ (sculpt.js); geometri türe göre bir kez kurulur, bütün düşmanlar paylaşır.
import * as THREE from '../vendor/three.module.min.js';
import { Sculpt, kitMesh } from './sculpt.js?v=1.43';

const SKIN = '#b97f50', SKIN_D = '#9c6840', BLACK = '#1d1d1f', STRAP = '#4a4128', LEATHER = '#3b2a1c', STEEL = '#33363b', WOOD = '#8f5426';
const TONE = { keles: '#ffffff', bombaci: '#d8cfae', canli: '#b9b9a4' };
const GEO = {};
function build(kind) {
    if (GEO[kind]) return GEO[kind];
    const T = TONE[kind], c = { tex: 'camo' }, S = () => new Sculpt(), o = {};
    // bacak: uyluk (kalçadan) ve baldır + bot (dizden)
    o.thigh = S().add('softer', T, [0.2, 0.46, 0.23], [0, -0.19, 0], c).add('softBox', T, [0.05, 0.15, 0.14], [0.1, -0.24, 0.01], c).geometry();
    o.shin = S().add('softer', T, [0.17, 0.36, 0.19], [0, -0.14, -0.005], c).add('softer', STRAP, [0.13, 0.12, 0.07], [0, 0, 0.085])
        .add('cone2', LEATHER, [0.17, 0.17, 0.18], [0, -0.29, 0]).add('softBox', LEATHER, [0.15, 0.12, 0.29], [0, -0.345, 0.055]).add('box', '#141210', [0.16, 0.03, 0.3], [0, -0.395, 0.055])
        .add('box', '#8a7a5a', [0.07, 0.012, 0.01], [0, -0.27, 0.093]).add('box', '#8a7a5a', [0.07, 0.012, 0.01], [0, -0.235, 0.09]).geometry();
    // kol: pazı ve önkol + el
    o.upper = S().add('softer', T, [0.17, 0.36, 0.18], [0, -0.13, 0], c).add('softer', T, [0.18, 0.15, 0.19], [0, -0.01, 0], c).geometry();
    o.fore = S().add('softer', T, [0.14, 0.23, 0.15], [0, -0.08, 0], c).add('cyl', T, [0.135, 0.04, 0.14], [0, -0.175, 0], c).add('softer', SKIN, [0.09, 0.13, 0.1], [0, -0.24, 0.005]).add('softer', SKIN, [0.035, 0.08, 0.04], [0.045, -0.225, 0.03], { rot: [0, 0, 0.4] })
        .add('cyl', BLACK, [0.142, 0.025, 0.146], [0, -0.15, 0]).geometry();
    // gövde
    const t = S();
    t.add('softer', T, [0.5, 0.5, 0.31], [0, 0.37, 0], c).add('softer', T, [0.41, 0.32, 0.28], [0, 0.12, 0], c).add('softer', T, [0.56, 0.17, 0.26], [0, 0.54, -0.01], c);
    t.add('cyl', LEATHER, [0.4, 0.06, 0.29], [0, 0.03, 0]).add('box', '#a8a29e', [0.07, 0.055, 0.02], [0, 0.03, 0.145]);
    t.add('cone2', SKIN_D, [0.15, 0.12, 0.15], [0, 0.63, 0]);
    if (kind === 'keles') {   // göğüs yeleği: dört şarjör cebi, askılar, telsiz
        t.add('softBox', '#565b34', [0.5, 0.24, 0.35], [0, 0.29, 0], { tex: 'burlap' });
        for (let i = 0; i < 4; i++) { const x = -0.165 + i * 0.11; t.add('softBox', '#666b3f', [0.1, 0.2, 0.085], [x, 0.3, 0.18], { tex: 'burlap' }).add('box', '#444827', [0.102, 0.06, 0.09], [x, 0.38, 0.182]).add('ball', '#c9b169', [0.02, 0.02, 0.02], [x, 0.36, 0.23]); }
        [-1, 1].forEach(s => t.add('box', STRAP, [0.055, 0.3, 0.02], [s * 0.14, 0.5, 0.135], { rot: [-0.25, 0, s * 0.12] }).add('box', STRAP, [0.055, 0.34, 0.02], [s * 0.13, 0.46, -0.16], { rot: [0.1, 0, -s * 0.2] }));
        t.add('softBox', BLACK, [0.07, 0.14, 0.05], [-0.2, 0.5, 0.13]).add('cyl', BLACK, [0.012, 0.2, 0.012], [-0.22, 0.65, 0.12]);
        t.add('softBox', '#4d522e', [0.34, 0.34, 0.15], [0, 0.38, -0.2], { tex: 'burlap' }).add('cyl', '#7c7448', [0.12, 0.4, 0.12], [0, 0.59, -0.2], { rot: [0, 0, Math.PI / 2], tex: 'burlap' });
    } else if (kind === 'bombaci') {   // çapraz bomba kuşağı, büyük sırt çantası, matara
        t.add('box', LEATHER, [0.085, 0.66, 0.02], [0, 0.36, 0.158], { rot: [-0.05, 0, 0.72] }).add('box', LEATHER, [0.085, 0.66, 0.02], [0, 0.36, -0.158], { rot: [0.05, 0, -0.72] });
        for (let i = 0; i < 5; i++) { const x = 0.17 - i * 0.085, y = 0.52 - i * 0.092; t.add('softer', '#47602a', [0.085, 0.1, 0.085], [x, y, 0.205]).add('box', '#a8a29e', [0.03, 0.035, 0.03], [x, y + 0.06, 0.205]).add('ring', '#d6d3d1', [0.045, 0.045, 0.06], [x + 0.03, y + 0.065, 0.215]); }
        t.add('softBox', '#5a4c2e', [0.44, 0.5, 0.25], [0, 0.36, -0.25], { tex: 'burlap' }).add('softBox', '#6b5b38', [0.36, 0.2, 0.09], [0, 0.26, -0.39], { tex: 'burlap' }).add('cyl', '#7c7448', [0.15, 0.5, 0.15], [0, 0.66, -0.25], { rot: [0, 0, Math.PI / 2], tex: 'burlap' });
        t.add('softer', '#4b5563', [0.12, 0.16, 0.08], [0.22, 0.02, 0.05]).add('cyl', BLACK, [0.04, 0.03, 0.04], [0.22, 0.105, 0.05]);
    } else {   // patlayıcı yelek
        t.add('softBox', '#33302b', [0.53, 0.42, 0.37], [0, 0.3, 0], { tex: 'burlap' });
        for (const z of [1, -1]) for (let i = 0; i < 5; i++) { const x = -0.18 + i * 0.09; t.add('cyl', '#c0261f', [0.074, 0.27, 0.074], [x, 0.29, z * 0.205]).add('cyl', '#e9d9b0', [0.076, 0.03, 0.076], [x, 0.41, z * 0.205]).add('cyl', '#e9d9b0', [0.076, 0.03, 0.076], [x, 0.17, z * 0.205]); }
        [0.24, 0.34].forEach(y => t.add('box', '#20201f', [0.48, 0.028, 0.47], [0, y, 0]));
        [['#facc15', 0], ['#3b82f6', 0.02], ['#22c55e', -0.02]].forEach(([k, d], i) => t.add('ring', k, [0.3 - i * 0.05, 0.16, 0.12], [d * 2, 0.43, 0.215 + i * 0.008], { rot: [0.1, 0, 0] }));
        t.add('softBox', '#16181b', [0.17, 0.1, 0.05], [0.02, 0.5, 0.19]).add('box', '#7f1d1d', [0.1, 0.045, 0.01], [0.02, 0.505, 0.218]);
        [-1, 1].forEach(s => t.add('box', STRAP, [0.07, 0.16, 0.3], [s * 0.15, 0.55, 0]));
    }
    o.torso = t.geometry();
    // baş: yüz, burun, gözler, kaşlar + türün başlığı
    const h = S(), sc = { tex: 'scarf' };
    h.add('softer', SKIN, [0.27, 0.33, 0.29], [0, 0.2, 0]).add('softer', SKIN_D, [0.05, 0.08, 0.06], [0, 0.19, 0.155]);
    [-1, 1].forEach(s => h.add('ball', '#f5f2ea', [0.058, 0.036, 0.03], [s * 0.062, 0.235, 0.134]).add('ball', '#1c120b', [0.027, 0.03, 0.02], [s * 0.06, 0.234, 0.147]).add('softBox', '#1f1712', [0.09, 0.024, 0.035], [s * 0.066, 0.272, 0.138], { rot: [0, s * 0.2, s * 0.28] }));
    if (kind === 'keles') {   // poşu: alın sargısı, ağzı örten bez, boyunda dökümlü kısım ve arkada uç
        h.add('softer', '#ffffff', [0.33, 0.2, 0.35], [0, 0.35, -0.01], sc).add('softer', '#ffffff', [0.35, 0.1, 0.37], [0, 0.305, -0.005], { ...sc, rot: [0.08, 0, 0.1] }).add('softer', '#ffffff', [0.31, 0.19, 0.33], [0, 0.115, 0.012], sc);
        h.add('softer', '#ffffff', [0.4, 0.14, 0.38], [0, 0.005, 0.01], { ...sc, rot: [0.15, 0, 0.06] }).add('softBox', '#ffffff', [0.22, 0.34, 0.05], [0.03, 0.1, -0.19], { ...sc, rot: [0.18, 0, 0.08] }).add('cone', '#ffffff', [0.24, 0.2, 0.06], [0, -0.09, 0.19], { ...sc, rot: [Math.PI - 0.15, 0, 0] });
    } else if (kind === 'bombaci') {   // bere, gür sakal, boyunda poşu
        h.add('softer', '#4b5230', [0.35, 0.13, 0.36], [0.025, 0.37, -0.01], { rot: [0, 0, -0.2], tex: 'burlap' }).add('cyl', '#363c22', [0.295, 0.05, 0.31], [0, 0.32, 0]).add('ball', '#4b5230', [0.03, 0.05, 0.03], [0.03, 0.44, 0]);
        h.add('softer', '#1f1712', [0.275, 0.17, 0.27], [0, 0.095, 0.022]).add('softBox', '#1f1712', [0.15, 0.035, 0.05], [0, 0.152, 0.15]).add('box', '#7c3a2c', [0.075, 0.014, 0.02], [0, 0.128, 0.158]);
        [-1, 1].forEach(s => h.add('softer', SKIN_D, [0.04, 0.08, 0.06], [s * 0.137, 0.2, 0]).add('box', '#1f1712', [0.02, 0.12, 0.07], [s * 0.133, 0.23, 0.03]));
        h.add('softer', '#ffffff', [0.33, 0.12, 0.33], [0, -0.005, 0.01], sc);
    } else {   // kar maskesi: yalnız göz bölgesi açık; kırmızı alın bandı
        h.add('softer', '#232326', [0.31, 0.2, 0.33], [0, 0.345, -0.005], { tex: 'burlap' }).add('softer', '#232326', [0.305, 0.22, 0.325], [0, 0.11, 0.002], { tex: 'burlap' }).add('softer', '#232326', [0.3, 0.32, 0.24], [0, 0.22, -0.055], { tex: 'burlap' });
        h.add('cyl', '#b91c1c', [0.315, 0.045, 0.335], [0, 0.315, 0]).add('box', '#b91c1c', [0.05, 0.2, 0.015], [0.04, 0.24, -0.19], { rot: [0.25, 0, 0.2] }).add('box', '#991b1b', [0.05, 0.17, 0.015], [-0.03, 0.25, -0.19], { rot: [0.3, 0, -0.25] });
    }
    o.head = h.geometry();
    // kalaşnikof: namlu +Z, kabza (0,0,0)
    const w = { tex: 'wood' };
    o.gun = S().add('box', STEEL, [0.045, 0.075, 0.27], [0, 0.055, 0.09]).add('softBox', '#41454b', [0.043, 0.035, 0.25], [0, 0.1, 0.085])
        .add('box', WOOD, [0.036, 0.09, 0.045], [0, -0.02, -0.005], { ...w, rot: [0.3, 0, 0] }).add('softBox', WOOD, [0.042, 0.105, 0.25], [0, 0.025, -0.165], { ...w, rot: [0.12, 0, 0] }).add('box', BLACK, [0.044, 0.12, 0.015], [0, 0.01, -0.29], { rot: [0.12, 0, 0] })
        .add('softBox', WOOD, [0.052, 0.055, 0.17], [0, 0.05, 0.31], w).add('softBox', WOOD, [0.04, 0.035, 0.15], [0, 0.098, 0.3], w)
        .add('cyl', STEEL, [0.02, 0.32, 0.02], [0, 0.062, 0.52], { rot: [Math.PI / 2, 0, 0] }).add('cyl', STEEL, [0.02, 0.2, 0.02], [0, 0.098, 0.42], { rot: [Math.PI / 2, 0, 0] }).add('cyl', BLACK, [0.03, 0.06, 0.03], [0, 0.062, 0.69], { rot: [Math.PI / 2, 0, 0] })
        .add('box', STEEL, [0.01, 0.06, 0.02], [0, 0.1, 0.63]).add('box', STEEL, [0.022, 0.022, 0.03], [0, 0.125, 0.2])
        .add('box', '#24262a', [0.03, 0.1, 0.066], [0, -0.03, 0.155], { rot: [-0.1, 0, 0] }).add('box', '#24262a', [0.03, 0.09, 0.066], [0, -0.112, 0.178], { rot: [-0.38, 0, 0] }).add('box', '#24262a', [0.03, 0.06, 0.066], [0, -0.17, 0.212], { rot: [-0.65, 0, 0] }).geometry();
    return (GEO[kind] = o);
}
export function buildTerror(kind) {
    const o = build(kind), root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const joint = (par, x, y, z, geo) => { const g = new THREE.Group(); g.position.set(x, y, z); par.add(g); g.add(kitMesh(geo)); return g; };
    const legL = joint(body, -0.115, 0.81, 0, o.thigh), legR = joint(body, 0.115, 0.81, 0, o.thigh), kneeL = joint(legL, 0, -0.4, 0, o.shin), kneeR = joint(legR, 0, -0.4, 0, o.shin);
    const torso = joint(body, 0, 0.79, 0, o.torso), head = joint(torso, 0, 0.66, 0, o.head);
    const armL = joint(torso, -0.3, 0.53, 0, o.upper), armR = joint(torso, 0.3, 0.53, 0, o.upper), elbL = joint(armL, 0, -0.27, 0, o.fore), elbR = joint(armR, 0, -0.27, 0, o.fore);
    const m = { root, body, legL, legR, kneeL, kneeR, armL, armR, elbL, elbR, torso, head, gun: null, weapon: null, vest: null, lights: [] };
    if (kind === 'keles') { m.gun = m.weapon = joint(torso, 0.12, 0.3, 0.24, o.gun); aimPose(m, 0); }
    if (kind === 'canli') {
        const LG = new THREE.SphereGeometry(0.026, 8, 6);
        for (let i = 0; i < 2; i++) { const l = new THREE.Mesh(LG, new THREE.MeshBasicMaterial({ color: i ? '#4ade80' : '#ff3b30' })); l.position.set(-0.035 + i * 0.11, 0.535, 0.222); torso.add(l); m.lights.push(l); }
    }
    return m;
}
// Diz büküşü: yürürken arkaya giden bacak bükülür (walkPose yalnızca kalçayı döndürür)
export function bendKnees(m) { m.kneeL.rotation.x = 0.1 + Math.max(0, m.legL.rotation.x) * 1.3; m.kneeR.rotation.x = 0.1 + Math.max(0, m.legR.rotation.x) * 1.3; }

// --- İKİ ELLE SİLAH: kollar kabzaya ve el kundağına uzanır (iki kemikli çözüm) ---
const A = 0.27, B = 0.245, _t = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Vector3(), _e = new THREE.Vector3(), _f = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _M = new THREE.Matrix4();
function reach(arm, elbow, target, pole) {
    _t.copy(target).sub(arm.position); const d = Math.min(A + B - 0.004, Math.max(0.06, _t.length())); _d.copy(_t).normalize();
    const ca = Math.max(-1, Math.min(1, (A * A + d * d - B * B) / (2 * A * d)));
    _q.copy(pole).addScaledVector(_d, -pole.dot(_d)).normalize();
    _e.copy(_d).multiplyScalar(ca * A).addScaledVector(_q, Math.sqrt(1 - ca * ca) * A);
    _f.copy(_d).multiplyScalar(d).sub(_e).normalize();
    _y.copy(_e).normalize().negate(); _x.crossVectors(_y, _f).normalize(); _z.crossVectors(_x, _y);
    arm.quaternion.setFromRotationMatrix(_M.makeBasis(_x, _y, _z));
    elbow.rotation.set(Math.atan2(-_f.dot(_z), -_f.dot(_y)), 0, 0);
}
const G0 = new THREE.Vector3(0.1, 0.24, 0.27), G1 = new THREE.Vector3(0.13, 0.555, 0.25), PR = new THREE.Vector3(0.8, -1, -0.3), PL = new THREE.Vector3(-0.7, -1, 0), _h = new THREE.Vector3();
// k: 0 silah göğüste çapraz, 1 omuzda nişan; kick: geri tepme
export function aimPose(m, k, kick = 0) {
    const g = m.gun; if (!g) return;
    g.position.lerpVectors(G0, G1, k); g.position.z -= kick * 0.05; g.rotation.set(0.45 * (1 - k) - kick * 0.09, -0.75 * (1 - k), 0);
    g.updateMatrix();
    reach(m.armR, m.elbR, _h.set(0.01, -0.03, -0.02).applyMatrix4(g.matrix), PR); reach(m.armL, m.elbL, _h.set(-0.02, 0.01, 0.27).applyMatrix4(g.matrix), PL);
    m.head.rotation.set(0.1 * k, 0, -0.14 * k);
}
export function relax(m) { m.elbL.rotation.set(0, 0, 0); m.elbR.rotation.set(0, 0, 0); m.armL.rotation.set(0, 0, 0); m.armR.rotation.set(0, 0, 0); m.head.rotation.set(0, 0, 0); }
