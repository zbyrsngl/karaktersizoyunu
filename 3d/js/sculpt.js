// HIRHIZ 3D: yuvarlak hatlı, dokulu modeller için ortak araç (9. bölüm düşmanları, barikatlar, dağ).
// Sculpt parçaları (küre, kapsül, yumuşak kutu…) biriktirir, mesh() hepsini TEK ağ yapar: ayrıntı artar, çizim sayısı artmaz.
// Hepsi tek malzeme ve tek doku atlası kullanır: kamuflaj, poşu (kareli), çuval bezi, ahşap, düz renk.
import * as THREE from '../vendor/three.module.min.js';
import { canvasTex } from './util.js?v=1.42';

// Atlas bölgeleri [u, v, en, boy] (v alttan); kenarlarda pay var ki uzaktan renkler karışmasın
const REG = { camo: [0.01, 0.51, 0.48, 0.48], scarf: [0.51, 0.51, 0.48, 0.48], burlap: [0.01, 0.01, 0.48, 0.48], wood: [0.51, 0.01, 0.23, 0.48], stone: [0.765, 0.01, 0.185, 0.48], plain: [0.985, 0.25, 0, 0] };
let KIT = null;
export function kitMat() {
    if (KIT) return KIT;
    let s = 77; const r = () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; };
    const map = canvasTex(512, 512, (g) => {
        g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512);
        // kamuflaj (sol üst): iri yumuşak lekeler
        g.save(); g.beginPath(); g.rect(0, 0, 256, 256); g.clip();
        g.fillStyle = '#66703f'; g.fillRect(0, 0, 256, 256);
        ['#434d29', '#7c7448', '#2f3620', '#8b8358'].forEach((c, k) => {
            g.fillStyle = c;
            for (let i = 0; i < 26 - k * 4; i++) { let x = r() * 256, y = r() * 256; for (let j = 0; j < 6; j++) { g.beginPath(); g.ellipse(x, y, 7 + r() * 12, 4 + r() * 7, r() * 3, 0, 7); g.fill(); x += (r() - 0.5) * 24; y += (r() - 0.5) * 14; } }
        });
        g.fillStyle = 'rgba(0,0,0,0.10)'; for (let y = 0; y < 256; y += 3) g.fillRect(0, y, 256, 1);   // dokuma
        g.restore();
        // poşu (sağ üst): kirli beyaz üstüne koyu kare örgü
        g.fillStyle = '#e7e2d3'; g.fillRect(256, 0, 256, 256); g.fillStyle = '#26262b';
        for (let y = 0; y < 256; y += 16) for (let x = 256; x < 512; x += 16) { g.beginPath(); g.moveTo(x + 8, y + 1); g.lineTo(x + 14, y + 8); g.lineTo(x + 8, y + 15); g.lineTo(x + 2, y + 8); g.fill(); g.fillRect(x, y + 7, 16, 2); }
        for (let y = 0; y < 256; y += 64) g.fillRect(256, y, 256, 7);
        // çuval bezi (sol alt)
        g.fillStyle = '#f1eadb'; g.fillRect(0, 256, 256, 256);
        for (let i = 0; i < 256; i += 4) { g.fillStyle = `rgba(90,70,40,${0.10 + r() * 0.16})`; g.fillRect(0, 256 + i, 256, 2); g.fillRect(i, 256, 2, 256); }
        for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(80,60,35,${r() * 0.14})`; g.beginPath(); g.ellipse(r() * 256, 256 + r() * 256, 8 + r() * 22, 5 + r() * 12, r() * 3, 0, 7); g.save(); g.fill(); g.restore(); }
        // ahşap (sağ alt, sol yarı)
        g.fillStyle = '#efe3d2'; g.fillRect(256, 256, 128, 256);
        for (let i = 0; i < 44; i++) { const x = 256 + r() * 128; g.strokeStyle = `rgba(70,40,15,${0.15 + r() * 0.35})`; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, 256); g.bezierCurveTo(x + r() * 10 - 5, 340, x + r() * 10 - 5, 430, x, 512); g.stroke(); }
        // kaya: lekeler, benekler, çatlaklar; en sağda düz beyaz şerit
        g.save(); g.beginPath(); g.rect(386, 256, 106, 256); g.clip(); g.fillStyle = '#e6e1da'; g.fillRect(386, 256, 106, 256);
        for (let i = 0; i < 70; i++) { g.fillStyle = i % 2 ? `rgba(60,52,45,${r() * 0.2})` : `rgba(255,255,255,${r() * 0.3})`; g.beginPath(); g.ellipse(386 + r() * 106, 256 + r() * 256, 4 + r() * 20, 3 + r() * 14, r() * 3, 0, 7); g.fill(); }
        for (let i = 0; i < 260; i++) { g.fillStyle = i % 3 ? 'rgba(50,44,38,0.35)' : 'rgba(255,255,255,0.5)'; g.fillRect(386 + r() * 106, 256 + r() * 256, 1 + r() * 2, 1 + r() * 2); }
        for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(40,34,30,0.55)'; g.lineWidth = 0.8 + r() * 1.4; let x = 386 + r() * 106, y = 256 + r() * 256; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 34; y += r() * 20; g.lineTo(x, y); } g.stroke(); }
        g.restore(); g.fillStyle = '#fff'; g.fillRect(492, 256, 20, 256);
    });
    return (KIT = new THREE.MeshLambertMaterial({ map, vertexColors: true }));
}

// Yumuşak kutu (süper elips): k küçüldükçe köşeli. Boy 1x1x1, ortası 0
const pw = (v, k) => Math.sign(v) * Math.pow(Math.abs(v), k);
export function soft(k = 0.45, seg = 12, rings = 8) {
    const g = new THREE.SphereGeometry(0.5, seg, rings), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i) * 2, y = p.getY(i) * 2, z = p.getZ(i) * 2, rr = Math.hypot(x, z) || 1, yy = pw(y, k), ring = pw(Math.min(1, rr), k);
        p.setXYZ(i, pw(x / rr, k) * ring / 2, yy / 2, pw(z / rr, k) * ring / 2);
    }
    g.computeVertexNormals();
    return g;
}
export const GEOS = {
    box: new THREE.BoxGeometry(1, 1, 1), ball: new THREE.SphereGeometry(0.5, 12, 9), softBox: soft(0.35), softer: soft(0.6), bag: soft(0.5, 10, 6),
    cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 10), cone: new THREE.ConeGeometry(0.5, 1, 8), cone2: new THREE.CylinderGeometry(0.38, 0.5, 1, 10),
    ring: new THREE.TorusGeometry(0.5, 0.07, 6, 14), tyre: new THREE.TorusGeometry(0.34, 0.15, 8, 16)
};
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Matrix3(), _v = new THREE.Vector3(), _c = new THREE.Color();
export class Sculpt {
    constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.base = null; }
    at(m) { this.base = m; return this; }   // sonraki parçalar bu matrise göre yerleşir
    // geo: GEOS adı ya da geometri; s: [en, boy, derinlik]; at: [x, y, z]; rot: [x, y, z]
    add(geo, color, s, at, { rot = [0, 0, 0], tex = 'plain', rep = 1 } = {}) {
        let g = typeof geo === 'string' ? GEOS[geo] : geo;
        if (g.index) g = g.userData.flat || (g.userData.flat = g.toNonIndexed());
        _m.compose(_p.fromArray(at), _q.setFromEuler(_e.set(rot[0], rot[1], rot[2])), _s.fromArray(s));
        if (this.base) _m.premultiply(this.base);
        _n.getNormalMatrix(_m); _c.set(color);
        const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, R = REG[tex];
        const f = v => { v = v * rep; return v === rep && rep === 1 ? 1 : v - Math.floor(v); };
        for (let i = 0; i < P.count; i++) {
            _v.fromBufferAttribute(P, i).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z);
            _v.fromBufferAttribute(N, i).applyMatrix3(_n).normalize(); this.n.push(_v.x, _v.y, _v.z);
            this.c.push(_c.r, _c.g, _c.b);
            this.u.push(R[0] + (U ? f(U.getX(i)) : 0) * R[2], R[1] + (U ? f(U.getY(i)) : 0) * R[3]);
        }
        return this;
    }
    geometry() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
        g.computeBoundingSphere();
        return g;
    }
    mesh() { return kitMesh(this.geometry()); }
}
export function kitMesh(geo) { const m = new THREE.Mesh(geo, kitMat()); m.castShadow = true; m.receiveShadow = true; return m; }
