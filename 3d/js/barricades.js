// HIRHIZ 3D — 9. bölümün barikatları: kum torbası mevzileri, taş-kütük-lastik barikatları, cephane sandıkları, dikenli tel.
// Her barikat tek ağdır (sculpt.js). DAG_PROPS: streets.js'in yola dağıttığı siperler; bags/barrier: terrorists.js siperleri.
import * as THREE from '../vendor/three.module.min.js';
import { Sculpt } from './sculpt.js?v=1.42';

const SAND = ['#b39b6b', '#a48c5e', '#c2ac7c', '#95805a'], WOOD = ['#8f7454', '#7b6247', '#a2865f'], STONE = ['#8d877f', '#79736c', '#a09a91', '#6b655f'];
const TAU = Math.PI * 2;
// Biçim için sabit tohumlu rastgele (oyunun yerleşim rastgelesini bozmaz)
function rng(seed) { let s = seed; return () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }
const M = (x, y, z, yaw = 0) => new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);

// Kum torbası: ezilmiş yastık + büzülmüş ağız
export function bag(S, x, y, z, yaw, r, w = 0.64) {
    const c = SAND[Math.floor(r() * SAND.length)];
    S.add('bag', c, [w, 0.27, 0.44], [x, y, z], { rot: [(r() - 0.5) * 0.1, yaw + (r() - 0.5) * 0.12, (r() - 0.5) * 0.1], tex: 'burlap' });
    const e = r() < 0.5 ? 1 : -1; S.add('cone2', '#7d6a47', [0.12, 0.09, 0.12], [x + Math.cos(yaw) * e * w * 0.5, y, z - Math.sin(yaw) * e * w * 0.5], { rot: [0, yaw, Math.PI / 2] });
}
// Torba duvarı: şaşırtmalı sıralar, yukarı doğru hafif daralır
export function bagWall(S, w, rows, r, z = 0) {
    for (let k = 0; k < rows; k++) {
        const n = Math.floor((w - (k % 2) * 0.3) / 0.6), x0 = -(n - 1) * 0.3;
        for (let i = 0; i < n; i++) bag(S, x0 + i * 0.6, 0.12 + k * 0.235, z + (r() - 0.5) * 0.05, 0, r);
    }
}
export function log(S, x, y, z, len, rad, rot, r) {
    S.add('cyl', WOOD[Math.floor(r() * 3)], [rad * 2, len, rad * 2], [x, y, z], { rot, tex: 'wood' });
}
export function tyre(S, x, y, z, rot) { S.add('tyre', '#26262a', [1, 1, 1], [x, y, z], { rot }); S.add('ring', '#4b4b50', [0.5, 0.5, 0.8], [x, y, z], { rot }); }
export function wire(S, w, y, z, r) {   // dikenli tel makarası ve kazıkları
    const n = Math.round(w / 0.2);
    for (let i = 0; i <= n; i++) S.add('ring', '#5f5a55', [0.34, 0.34, 0.16], [-w / 2 + i * w / n, y + 0.14, z], { rot: [0.25 * (i % 2 ? 1 : -1), Math.PI / 2 - 0.35, r() * 0.4] });
    [-1, 1].forEach(s => S.add('box', '#5b3a1e', [0.07, 0.5, 0.07], [s * w / 2, y + 0.1, z], { rot: [0, 0, s * 0.12], tex: 'wood' }));
}
export function crate(S, x, y, z, yaw, w = 0.95, h = 0.5, d = 0.6) {   // haki cephane sandığı: çıtalar, demir köşeler, kulp
    const b = S.base; S.base = (b ? b.clone() : new THREE.Matrix4()).multiply(M(x, y, z, yaw));
    S.add('box', '#5d6a38', [w, h, d], [0, h / 2, 0], { tex: 'wood' });
    [-1, 1].forEach(s => { S.add('box', '#46512a', [0.09, h + 0.03, d + 0.05], [s * w * 0.32, h / 2, 0], { tex: 'wood' }); S.add('box', '#2b2b2b', [0.05, 0.06, d * 0.5], [s * (w / 2 + 0.02), h * 0.62, 0]); });
    S.add('box', '#46512a', [w + 0.03, 0.05, d + 0.05], [0, h * 0.8, 0], { tex: 'wood' });
    S.add('box', '#d6b13a', [w * 0.3, h * 0.2, 0.01], [0, h * 0.4, d / 2 + 0.006]); S.add('box', '#9ca3af', [0.1, 0.1, 0.03], [0, h * 0.8, d / 2 + 0.03]);
    S.base = b;
}
const stone = (S, x, y, z, s, r) => S.add('softBox', STONE[Math.floor(r() * 4)], [s[0], s[1], s[2]], [x, y, z], { rot: [(r() - 0.5) * 0.5, r() * 3, (r() - 0.5) * 0.4], tex: 'stone' });

// KELEŞLİ'nin mevzisi (2.6 m, boyu 1.2): torba duvarı, yan kazıklar, üstte tel; yanında sandık ve lastik. Oyuncu tarafı +Z
export function keslCover(seed) {
    const S = new Sculpt(), r = rng(seed * 7919 + 13);
    bagWall(S, 2.6, 5, r);
    bag(S, -1.2, 0.12, 0.42, 0.5, r); bag(S, 1.15, 0.12, 0.42, -0.4, r);                     // önde destek torbaları
    [-1.36, 1.36].forEach((x, i) => log(S, x, 0.62, 0.05, 1.4, 0.07, [0, 0, (i ? -1 : 1) * 0.06], r));
    log(S, 0, 0.34, 0.27, 2.75, 0.06, [0, 0, Math.PI / 2 + 0.03], r);
    wire(S, 2.3, 1.13, 0.02, r);
    if (seed % 2) tyre(S, 1.5, 0.36, 0.42, [0.25, -0.5, 0]); else { stone(S, -1.6, 0.18, 0.35, [0.6, 0.42, 0.5], r); stone(S, -1.25, 0.12, 0.62, [0.4, 0.3, 0.36], r); }
    crate(S, seed % 2 ? -1.0 : 1.0, 0, -0.62, 0.2);
    return S.geometry();
}
// BOMBACI'nın çukuru: toprak yığını, iki sıra torba halkası, kütükler
export function pitCover(seed) {
    const S = new Sculpt(), r = rng(seed * 104729 + 5);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; S.add('softer', i % 2 ? '#6d5236' : '#7b5e3f', [0.75, 0.24, 0.5], [Math.sin(a) * 1.28, 0.04, Math.cos(a) * 1.28], { rot: [0, a, 0], tex: 'burlap' }); }
    for (let k = 0; k < 2; k++) for (let i = 0; i < 10 - k; i++) { const a = (i + k * 0.5) / (10 - k) * TAU; bag(S, Math.sin(a) * (1.0 - k * 0.04), 0.13 + k * 0.22, Math.cos(a) * (1.0 - k * 0.04), a, r, 0.6); }
    S.add('cyl', '#17110c', [1.7, 0.02, 1.7], [0, 0.016, 0]);
    log(S, 1.25, 0.14, -0.7, 1.5, 0.11, [0, 0.8, Math.PI / 2], r);
    return S.geometry();
}

const grp = (fn) => (g, R) => { const S = new Sculpt(); fn(S, rng(1 + Math.floor((g.position.x + 50) * 13 + (g.position.z + 300) * 7))); g.add(S.mesh()); };
export const DAG_PROPS = {
    mevzi: { w: 3.0, d: 0.9, h: 1.0, build: grp((S, r) => {   // kum torbası siper: kazıklı, telli
        bagWall(S, 3.0, 4, r, -0.12); for (let i = 0; i < 4; i++) bag(S, -1.05 + i * 0.7, 0.12, 0.28, 0, r);
        [-1.4, 0, 1.4].forEach(x => log(S, x, 0.55, -0.4, 1.25, 0.06, [0.08, 0, 0], r)); wire(S, 2.6, 0.93, -0.12, r);
    }) },
    barikat: { w: 3.2, d: 1.1, h: 1.2, build: grp((S, r) => {   // yolu kesen barikat: kayalar, çapraz kütükler, lastikler, eğri levha
        for (let i = 0; i < 6; i++) stone(S, -1.35 + i * 0.54, 0.28, (r() - 0.5) * 0.35, [0.68, 0.58 + r() * 0.15, 0.66], r);
        for (let i = 0; i < 4; i++) stone(S, -0.95 + i * 0.6, 0.78, (r() - 0.5) * 0.2, [0.56, 0.44, 0.5], r);
        log(S, 0, 0.98, 0.16, 3.3, 0.12, [0, 0.05, Math.PI / 2 + 0.05], r); log(S, 0.1, 0.72, 0.4, 3.0, 0.1, [0, -0.08, Math.PI / 2 - 0.16], r);
        [-1.1, 1.05].forEach((x, i) => { log(S, x, 0.75, 0.25, 1.7, 0.07, [0.5, 0, 0.35], r); log(S, x, 0.75, 0.25, 1.7, 0.07, [-0.5, 0, -0.35], r); tyre(S, x * 0.55, 0.36, 0.5, [0.2, i ? 0.3 : -0.2, 0]); });
        S.add('box', '#7f3b26', [1.0, 0.62, 0.03], [0.15, 0.62, 0.52], { rot: [-0.18, 0.05, 0.1], tex: 'burlap' });   // paslı saç
    }) },
    cephane: { w: 2.0, d: 1.0, h: 2.0, cells: [[-0.5, 1], [0.5, 1], [-0.5, 2]], build: grp((S, r) => {   // cephane yığını (basamak gibi tırmanılır)
        [[-0.5, 0], [-0.5, 0.5], [0.5, 0], [0.5, 0.5], [-0.5, 1.0], [-0.5, 1.5]].forEach(([x, y]) => crate(S, x, y, 0, (r() - 0.5) * 0.08, 0.96, 0.49, 0.94));
        for (let i = 0; i < 3; i++) { S.add('cyl', '#3f4a22', [0.13, 0.42, 0.13], [0.3 + i * 0.17, 1.08, 0.1], { rot: [Math.PI / 2, 0, 0] }); S.add('cone', '#b7791f', [0.13, 0.16, 0.13], [0.3 + i * 0.17, 1.08, 0.39], { rot: [Math.PI / 2, 0, 0] }); }
    }) },
    kutuk: { w: 3.2, d: 1.0, h: 0.95, build: grp((S, r) => {   // kütük istifi: kabuk, açık renk kesik uçlar, kazıklar
        [[0.24, -0.3], [0.24, 0.24], [0.66, -0.03]].forEach(([y, z]) => { const len = 3.0 + r() * 0.2; log(S, 0, y, z, len, 0.25, [0, 0, Math.PI / 2], r); [-1, 1].forEach(s => S.add('cyl', '#d8b384', [0.42, 0.02, 0.42], [s * len / 2, y, z], { rot: [0, 0, Math.PI / 2], tex: 'wood' })); });
        [-1.2, 1.2].forEach(x => [-1, 1].forEach(s => log(S, x, 0.45, s * 0.56, 1.0, 0.05, [s * 0.1, 0, 0], r)));
        S.add('ring', '#a08a5c', [1.3, 1.1, 1], [-0.7, 0.45, 0], { rot: [0, Math.PI / 2, 0] }); S.add('ring', '#a08a5c', [1.3, 1.1, 1], [0.7, 0.45, 0], { rot: [0, Math.PI / 2, 0] });
    }) }
};
