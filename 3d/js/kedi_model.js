// HIRHIZ 3D: TRAFO KEDİSİ'nin modeli (boss_kedi.js devini, outro.js yavrusunu kullanır): kahverengi tekir sokak kedisi; krem göğüs, patiler ve ağız çevresi. Şarjlıyken gözleri elektrik mavisi, boşalınca kehribar.
// Uzuv başına tek ağ. Tüy dokusu, cereyan parıltısı (uAura) ve kurum (uSoot) gölgelendiricide; sırttaki tüyler şarjla dikilir.
// poseKedi: durumlardan gelen istekleri (çömelme, sallanma, pençe, serilme, oturma…) yumuşatarak eklemlere dağıtır.
import * as THREE from '../vendor/three.module.min.js';
import { patchLook } from './look.js?v=1.49';
import { damp, clamp } from './util.js?v=1.49';

const FUR = '#7d5c38', DARK = '#2a1a0e', LIGHT = '#a4845a', WHITE = '#d2bf9c', PINK = '#c4766c';
const BALL = new THREE.SphereGeometry(1, 26, 18), CONE = new THREE.ConeGeometry(1, 1, 12), CYL = new THREE.CylinderGeometry(1, 1, 1, 8), TUFT = new THREE.ConeGeometry(1, 1, 5, 1);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Matrix3(), _v = new THREE.Vector3(), _c = new THREE.Color();
class Fur {   // köşe renkli parça biriktirici; k: tüy dokusunun gücü (0: düz)
    constructor() { this.p = []; this.n = []; this.c = []; this.k = []; this.i = []; }
    add(g, col, s, at, rot = [0, 0, 0], k = 1) {
        _m.compose(_p.fromArray(at), _q.setFromEuler(_e.set(...rot)), _s.fromArray(s)); _n.getNormalMatrix(_m); _c.set(col); const o = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal;
        for (let i = 0; i < P.count; i++) { _v.fromBufferAttribute(P, i).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z); _v.fromBufferAttribute(N, i).applyMatrix3(_n).normalize(); this.n.push(_v.x, _v.y, _v.z); this.c.push(_c.r, _c.g, _c.b); this.k.push(k); }
        for (const q of g.index.array) this.i.push(o + q); return this;
    }
    ball(col, s, at, rot, k) { return this.add(BALL, col, s.map(v => v / 2), at, rot, k); }   // s: tam boy
    stick(col, a, b, r) { _v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = _v.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), _v.normalize()), e = new THREE.Euler().setFromQuaternion(q); return this.add(CYL, col, [r, l, r], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [e.x, e.y, e.z], 0); }   // bıyık
    // Elipsoidin yüzeyine yapışan, uçları incelen çizgi. c: orta, r: yarıçaplar, ax: çizginin dizildiği eksen ('z' gövde, 'y' bacak), z0: yeri, w: yarı kalınlık, a0..a1: açı (0: üst / ön)
    band(col, c, r, ax, z0, w, a0, a1, slant = 0, lift = 1.012) {
        _c.set(col); const n = 18, o = this.p.length / 3, [rx, ry, rz] = r;
        for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + (a1 - a0) * t, h = w * Math.pow(Math.sin(Math.PI * clamp(t, 0.02, 0.98)), 0.55); for (const s of [-1, 0, 1]) {
            const z = z0 + h * s + slant * Math.abs(Math.sin(a)), L = ax === 'z' ? rz : ry, k = Math.sqrt(Math.max(0.02, 1 - (z / L) * (z / L))), x = rx * k * Math.sin(a) * lift; if (ax === 'z') _v.set(x, ry * k * Math.cos(a) * lift, z); else _v.set(x, z, rz * k * Math.cos(a) * lift);
            this.p.push(c[0] + _v.x, c[1] + _v.y, c[2] + _v.z); _v.set(_v.x / (rx * rx), _v.y / (ry * ry), _v.z / (rz * rz)).normalize(); this.n.push(_v.x, _v.y, _v.z); this.c.push(_c.r, _c.g, _c.b); this.k.push(1); } }
        const flip = (a1 > a0) === (ax === 'z'); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = o + i * 3 + j, b = a + 1, d = a + 3, e = a + 4; if (flip) this.i.push(a, b, d, b, e, d); else this.i.push(a, d, b, b, d, e); }
        return this;
    }
    geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(this.k, 1)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}
let GEO = null;
function geos() {
    if (GEO) return GEO; const o = {}, F = () => new Fur(), D = DARK;
    {   // gövde: göğüs, sırt, sağrı, beyaz karın ve önlük, sırt çizgileri
        const f = F(), C = [0, 0, -0.08], r = [0.62, 0.6, 1.3]; f.ball(FUR, [1.24, 1.2, 2.6], C).ball(FUR, [1.22, 1.3, 1.3], [0, 0.04, 0.68]).ball(FUR, [1.34, 1.24, 1.25], [0, 0.0, -0.78]).ball(LIGHT, [1.02, 0.9, 2.1], [0, -0.21, 0.02]).ball(WHITE, [0.88, 1.12, 0.86], [0, -0.06, 0.98]).ball(FUR, [0.98, 1.02, 0.95], [0, 0.4, 1.0], [0.5, 0, 0]);
        [[-0.95, 0.05], [-0.62, 0.06], [-0.28, 0.062]].forEach(([z, w]) => f.band(D, [0, 0, -0.78], [0.67, 0.62, 0.625], 'z', z + 0.78, w, -1.75, 1.75, 0.10)); [[0.02, 0.06], [0.33, 0.06], [0.62, 0.06], [0.9, 0.05]].forEach(([z, w]) => f.band(D, [0, 0.04, 0.68], [0.62, 0.655, 0.66], 'z', z - 0.68, w, -1.55, 1.55, 0.09)); [-0.1].forEach(z => f.band(D, C, r, 'z', z, 0.06, -1.6, 1.6, 0.1));
        f.ball(D, [0.2, 0.12, 2.0], [0, 0.6, -0.1]); o.torso = f.geo();
    }
    {   // dikilen tüyler: sırt, yanlar, ense; dipleri gövdenin içinde, şarj azalınca içeri çekilir
        const f = F(); let q = 5; const R = () => (q = (q * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 170; i++) { const z = -1.3 + R() * 2.5, a = (R() + R() + R() - 1.5) * 1.75, big = 1 - Math.abs(a) / 2.6, w = z > 0.05 ? [0.61, 0.65, 0.65, 0.68] : [0.66, 0.61, 0.625, -0.78], k = Math.sqrt(Math.max(0.05, 1 - Math.pow(clamp((z - w[3]) / (w[2] * 1.12), -1, 1), 2))), h = (0.2 + 0.26 * R()) * big + 0.1, x = Math.sin(a), y = Math.cos(a); f.add(TUFT, R() < 0.3 ? D : R() < 0.5 ? LIGHT : FUR, [0.05 + 0.03 * R(), h, 0.05], [x * (w[0] * k + h * 0.36), y * (w[1] * k + h * 0.36) + (z > 0.75 ? 0.16 : 0), z], [-0.5 + R() * 0.5, 0, -a + (R() - 0.5) * 0.5]); }
        o.spikes = f.geo();
        const g = F(); for (let i = 0; i < 74; i++) { const s = i % 2 ? 1 : -1, a = 0.25 + R() * 1.95, t = -0.25 + R() * 0.55, h = 0.16 + R() * 0.2, r = Math.sqrt(1 - t * t * 1.6), x = s * Math.sin(a), y = Math.cos(a); g.add(TUFT, R() < 0.25 ? D : R() < 0.4 ? LIGHT : FUR, [0.05, h, 0.05], [x * (0.72 * r + h * 0.3), 0.2 + y * (0.6 * r + h * 0.3), 0.34 + t * 0.6 - 0.05], [-0.55, 0, -s * a]); } o.crown = g.geo();
    }
    {   // baş: yanaklar, ağız çevresi, burun, alında M, yanak çizgileri
        const f = F(), c = [0, 0.2, 0.34], r = [0.72, 0.6, 0.6]; f.ball(FUR, [1.44, 1.2, 1.2], c).ball(FUR, [0.66, 0.58, 0.62], [-0.42, 0.02, 0.5]).ball(FUR, [0.66, 0.58, 0.62], [0.42, 0.02, 0.5]).ball(WHITE, [0.5, 0.38, 0.42], [-0.17, -0.02, 0.86]).ball(WHITE, [0.5, 0.38, 0.42], [0.17, -0.02, 0.86]).ball(WHITE, [0.32, 0.5, 0.3], [0, 0.18, 0.82]).ball(PINK, [0.2, 0.13, 0.14], [0, 0.13, 1.03], [0, 0, 0], 0);
        [-1, 1].forEach(s => { f.band(D, c, r, 'z', 0.32, 0.035, s * 0.12, s * 0.5, 0.02); f.band(D, c, r, 'z', 0.18, 0.045, s * 0.1, s * 0.75, 0.02); f.band(D, c, r, 'z', -0.02, 0.05, s * 0.1, s * 1.1, 0.03); f.band(D, c, r, 'z', 0.12, 0.035, s * 1.35, s * 2.1, -0.02); f.band(D, c, r, 'z', -0.08, 0.04, s * 1.35, s * 2.2, -0.02); f.ball('#6d655b', [0.03, 0.03, 0.02], [s * 0.22, 0.0, 1.06], [0, 0, 0], 0).ball('#6d655b', [0.03, 0.03, 0.02], [s * 0.3, -0.05, 1.03], [0, 0, 0], 0); });
        f.ball('#4a2320', [0.42, 0.16, 0.3], [0, -0.16, 0.74], [0, 0, 0], 0); [-1, 1].forEach(s => { f.add(CONE, '#fbf7ec', [0.035, 0.17, 0.035], [s * 0.13, -0.2, 0.95], [Math.PI, 0, 0], 0); for (let i = 0; i < 4; i++) f.stick('#efe6d2', [s * 0.3, 0.02 - i * 0.045, 1.0], [s * (1.12 - (i % 2) * 0.1), 0.26 - i * 0.2, 0.92 - i * 0.05], 0.009); }); o.head = f.geo();
    }
    o.jaw = F().ball(WHITE, [0.46, 0.2, 0.48], [0, -0.06, 0.26]).ball(PINK, [0.24, 0.07, 0.36], [0, 0.03, 0.26], [0, 0, 0], 0).add(CONE, '#fbf7ec', [0.028, 0.11, 0.028], [-0.12, 0.05, 0.43], [0, 0, 0], 0).add(CONE, '#fbf7ec', [0.028, 0.11, 0.028], [0.12, 0.05, 0.43], [0, 0, 0], 0).geo();
    {   // kulak: geniş tabanlı, hafif kavisli üçgen; içi pembe, dibinde tüy
        const tri = (w, h, d, bow) => { const g = new THREE.BufferGeometry(), P = [], I = [], n = 9; for (let j = 0; j <= n; j++) { const t = j / n, hw = w * Math.pow(1 - t, 0.72) * (1 + 0.12 * Math.sin(t * Math.PI)); for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI * 2; P.push(Math.cos(a) * hw, t * h, Math.sin(a) * d * (1 - t * 0.75) - bow * Math.pow(Math.cos(a), 2) * (1 - t) + t * t * -0.04); } } for (let j = 0; j < n; j++) for (let i = 0; i < 10; i++) { const a = j * 11 + i, b = a + 11; I.push(a, b, a + 1, b, b + 1, a + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
        const f = F().add(tri(0.33, 0.72, 0.13, 0.06), FUR, [1, 1, 1], [0, -0.1, 0]).add(tri(0.22, 0.53, 0.06, 0), PINK, [1, 1, 1], [0, -0.02, 0.09], [0.02, 0, 0], 0); for (let i = 0; i < 7; i++) f.add(TUFT, LIGHT, [0.022, 0.3, 0.02], [-0.12 + i * 0.04, 0.12, 0.15], [0.15, 0, (i - 3) * -0.12]); o.ear = f.geo();
    }
    const ring = (f, c, r, ys) => ys.forEach(y => f.band(D, c, r, 'y', y, 0.04, -2.5, 2.5, 0, 1.02));
    { const f = F(); f.ball(FUR, [0.46, 0.92, 0.52], [0, -0.3, 0]); ring(f, [0, -0.3, 0], [0.23, 0.46, 0.26], [-0.02, -0.2]); o.fUp = f.geo(); }
    { const f = F(); f.ball(FUR, [0.34, 0.68, 0.36], [0, -0.2, 0]); ring(f, [0, -0.2, 0], [0.17, 0.34, 0.18], [0.02]); f.ball(WHITE, [0.33, 0.36, 0.35], [0, -0.36, 0.01]).ball(WHITE, [0.44, 0.25, 0.58], [0, -0.5, 0.1]); [-0.13, 0, 0.13].forEach(x => f.ball(WHITE, [0.15, 0.17, 0.2], [x, -0.52, 0.35])); o.paw = f.geo(); }
    { const f = F(); f.ball(FUR, [0.58, 0.98, 0.86], [0, -0.2, 0.05], [0.25, 0, 0]); ring(f, [0, -0.2, 0.05], [0.29, 0.49, 0.43], [0.02, -0.16]); o.hUp = f.geo(); }
    o.claw = F(); [-0.13, 0, 0.13].forEach(x => o.claw.add(CONE, '#efe9d8', [0.028, 0.22, 0.028], [x, -0.55, 0.5], [1.9, 0, 0], 0)); o.claw = o.claw.geo();
    o.tail = Array.from({ length: 13 }, (_, i) => { const r = 0.175 - i * 0.004, c = i > 10 || i % 3 === 2 ? D : FUR, f = F().ball(c, [r * 2, 0.5, r * 2], [0, 0.11, 0]); for (let k = 0; k < 10; k++) { const a = k * 0.628 + i, h = 0.2; f.add(TUFT, k % 4 ? c : LIGHT, [0.04, h, 0.04], [Math.cos(a) * (r * 0.72), 0.12 + (k % 3) * 0.05, Math.sin(a) * (r * 0.72)], [Math.sin(a) * 1.0, 0, -Math.cos(a) * 1.0]); } return f.geo(); });
    return GEO = o;
}
function furMat() {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true }), u = m.userData = { uAura: { value: new THREE.Vector3() }, uSoot: { value: 0 } };
    m.onBeforeCompile = sh => {
        sh.uniforms.uAura = u.uAura; sh.uniforms.uSoot = u.uSoot;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aK; varying float vK; varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=aK; vO=position;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying float vK; varying vec3 vO; uniform vec3 uAura; uniform float uSoot;
float kh(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float kn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
            .replace('#include <color_fragment>', '#include <color_fragment>\n{ float n=kn(vO*vec3(46.,13.,13.))*.6+kn(vO*vec3(90.,24.,24.))*.4; diffuseColor.rgb*=mix(1.,.72+.56*n,vK); diffuseColor.rgb*=mix(1.,.30+.25*kn(vO*5.),uSoot); }');
        patchLook(sh);
        sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', '{ float rim=1.-abs(dot(normal,normalize(vViewPosition))); outgoingLight+=uAura*(pow(rim,2.4)*1.5+pow(kn(vO*vec3(9.,9.,9.)+uAura*9.),7.)*1.4*rim); }\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => 'kedi'; return m;
}
export function buildKedi() {
    const o = geos(), mat = furMat(), root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const J = (par, x, y, z, g) => { const j = new THREE.Group(); j.position.set(x, y, z); par.add(j); if (g) { const q = new THREE.Mesh(g, mat); q.castShadow = true; q.receiveShadow = true; j.add(q); } return j; };
    const torso = J(body, 0, 1.5, 0, o.torso), spikes = new THREE.Mesh(o.spikes, mat); spikes.castShadow = true; torso.add(spikes); const crown = new THREE.Mesh(o.crown, mat);
    const neck = J(torso, 0, 0.62, 1.2), head = J(neck, 0, 0.05, 0.0, o.head), jaw = J(head, 0, -0.14, 0.58, o.jaw), ears = [-1, 1].map(s => { const e = J(head, s * 0.43, 0.62, 0.28, o.ear); e.rotation.z = -s * 0.3; return e; }); head.add(crown);
    const eyes = [-1, 1].map(s => {
        const g = J(head, s * 0.29, 0.29, 0.83), ball = new THREE.Mesh(BALL, new THREE.MeshBasicMaterial({ color: '#d9ee52', fog: false })), rim = new THREE.Mesh(BALL, new THREE.MeshBasicMaterial({ color: '#1b1a16' })), pup = new THREE.Mesh(BALL, new THREE.MeshBasicMaterial({ color: '#0a0b08' })), shine = new THREE.Mesh(BALL, new THREE.MeshBasicMaterial({ color: '#ffffff' })), lid = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat);
        rim.scale.set(0.215, 0.23, 0.09); rim.position.z = -0.012; ball.scale.set(0.19, 0.205, 0.1); pup.scale.set(0.07, 0.17, 0.04); pup.position.z = 0.072; shine.scale.setScalar(0.035); shine.position.set(0.06, 0.08, 0.105); lid.scale.set(0.225, 0.24, 0.13); lid.rotation.x = -1.2; lid.position.z = -0.02;
        const K = lid.geometry.attributes.position.count; lid.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(K * 3).map((_, i) => new THREE.Color(FUR).toArray()[i % 3]), 3)); lid.geometry.setAttribute('aK', new THREE.Float32BufferAttribute(new Float32Array(K).fill(1), 1)); g.rotation.y = s * 0.32; g.add(rim, ball, pup, shine, lid); return { g, ball, pup, lid, s };
    });
    const legs = {}; [['fl', -0.4, 0.82, 1], ['fr', 0.4, 0.82, 1], ['bl', -0.42, -0.86, 0], ['br', 0.42, -0.86, 0]].forEach(([k, x, z, front]) => { const hip = J(torso, x, front ? -0.3 : -0.24, z, front ? o.fUp : o.hUp), knee = J(hip, 0, front ? -0.62 : -0.62, front ? 0 : -0.1, o.paw); const claw = front ? new THREE.Mesh(o.claw, mat) : null; if (claw) { claw.scale.setScalar(0.01); claw.visible = false; knee.add(claw); } legs[k] = { hip, knee, claw, front, s: Math.sign(x) }; });
    const tail = []; let par = torso; o.tail.forEach((g, i) => { const j = J(par, 0, i ? 0.205 : 0.2, i ? 0 : -1.3, g); tail.push(j); par = j; });
    return { root, body, torso, spikes, crown, neck, head, jaw, ears, eyes, legs, tail, mat, w: { crouch: 0, wiggle: 0, arch: 0, paw: 0, spread: 0, jaw: 0, pupil: 0.5, ears: 0, lie: 0, sit: 0, look: 0, walk: 0, tail: 0 }, ph: 0, t: Math.random() * 9, puff: 0 };
}
const set = (o, x, y, z, k) => { o.rotation.x += (x - o.rotation.x) * k; o.rotation.y += (y - o.rotation.y) * k; o.rotation.z += (z - o.rotation.z) * k; };
// P: istenen poz (hepsi 0..1, paw −1..1: hangi pençe ve kalkık/inik); X: { charge, soot, speed, blink }
export function poseKedi(m, P, dt, X) {
    const w = m.w; m.t += dt; for (const k in w) w[k] = damp(w[k], P[k] || 0, k === 'paw' ? 22 : k === 'spread' ? 16 : 9, dt); const t = m.t, L = m.legs, k = 1 - Math.exp(-18 * dt);
    m.ph += dt * (3 + X.speed * 1.5) * (w.walk > 0.05 ? 1 : 0); const a = w.walk, S = Math.sin(m.ph), C = Math.cos(m.ph), up = 1 - w.sit, br = Math.sin(t * 2.2) * 0.012 * (1 + w.lie * 2);
    // gövde
    const low = w.crouch * 0.46 + w.lie * 1.02, wg = w.wiggle * Math.sin(t * 17) * 0.13; m.torso.position.y = 1.5 - low - w.sit * 0.12 + w.arch * 0.28 + br * 4 + Math.abs(C) * 0.05 * a; set(m.torso, w.sit * -0.72 + w.wiggle * 0.13 + w.arch * 0.05, wg * 0.7, w.lie * 1.12 + S * 0.03 * a, k); m.torso.scale.set(1 + br, 1 + br + w.arch * 0.1, 1 - w.arch * 0.13 + w.spread * 0.1);
    m.puff = damp(m.puff, X.charge, 5, dt); const pf = 0.80 + 0.2 * m.puff + w.arch * 0.1 + (X.charge > 0.6 ? Math.sin(t * 43) * 0.008 : 0); m.spikes.scale.set(pf, pf, 0.97); m.crown.position.set(0, 0.2 * (1 - pf), 0.34 * (1 - pf)); m.crown.scale.setScalar(pf);
    // baş, kulak, çene, göz
    set(m.neck, w.sit * 0.6 - w.crouch * 0.14 + w.lie * 0.35 - w.arch * 0.2 + Math.sin(t * 1.1) * 0.03, w.look * 0.55, 0, k); set(m.head, w.crouch * 0.1 - w.spread * 0.15, w.look * 0.45, Math.sin(t * 0.8) * 0.05 + w.lie * -0.35, k); m.jaw.rotation.x = w.jaw * 0.75;
    m.ears.forEach((e, i) => { const s = i ? 1 : -1, f = Math.max(0, w.ears), d = Math.max(0, -w.ears), tw = Math.sin(t * 1.7 + i * 2) > 0.96 ? 0.25 : 0; set(e, -0.75 * f + 0.1 * d, s * 0.5 * f, -s * (0.3 + 0.75 * f + 0.5 * w.lie + tw), k); });
    const bl = (t * 0.27) % 1 < 0.03 || X.blink ? 1 : 0; m.eyes.forEach(e => { e.pup.scale.x = 0.028 + 0.115 * clamp(w.pupil, 0, 1); e.pup.scale.y = 0.15 + 0.035 * w.pupil; e.lid.rotation.x = -1.35 + 1.15 * Math.max(0, w.ears) * 0.55 + w.lie * 0.85 + bl * 1.6; e.lid.rotation.z = e.s * 0.42 * Math.max(0, w.ears); });
    // bacaklar
    for (const q in L) {
        const l = L[q], f = l.front, sg = q === 'fl' || q === 'br' ? 1 : -1, st = S * sg, lift = Math.max(0, C * sg); let hx = st * 0.55 * a, kx = lift * 0.75 * a, hz = 0;
        if (f) { hx += -w.crouch * 0.75 + w.sit * 0.72 - w.spread * 1.25 - w.lie * 0.9; kx += w.crouch * 1.35 + w.spread * 0.35 + w.lie * 0.5; } else { hx += -w.crouch * 0.72 - w.sit * 1.12 + w.spread * 1.15 + w.lie * 0.75 - w.arch * 0.12; kx += w.crouch * 1.32 + w.sit * 1.75 - w.spread * 0.2 - w.lie * 0.2; }
        if (f && (w.paw > 0.02 || w.paw < -0.02) && l.s === (P.side || 1)) { const v = w.paw; hx += v > 0 ? -1.75 * v : 0.55 * v; kx += v > 0 ? 0.5 * v : 0.1; hz += v > 0 ? l.s * 0.35 * v : l.s * 0.5 * v; }
        set(l.hip, hx, 0, hz + l.s * (0.04 + w.spread * 0.2 + w.lie * 0.1), k); set(l.knee, kx, 0, 0, k); if (l.claw) { const c = Math.max(Math.abs(w.paw), w.spread * 0.8, X.charge > 0.5 ? w.arch * 0.8 : 0); l.claw.visible = c > 0.08; l.claw.scale.setScalar(Math.max(0.01, c)); }
    }
    // kuyruk
    const T = P.tail || 0; m.tail.forEach((j, i) => { const z = Math.sin(t * (T === 1 ? 7 : 2.4) - i * 0.55) * (T === 1 ? 0.16 : 0.12) * (i ? 1 : 1.6) * (1 - w.lie * 0.8); const th = 1 + 0.55 * m.puff + w.arch * 0.3; j.children[0].scale.set(th, 1, th); let x = i ? 0.12 - w.arch * 0.12 : -1.15 + w.arch * 1.05 - w.crouch * 0.35; if (T === 3) x = i ? 0.0 : -1.75; if (w.sit > 0.5) x = i ? 0.07 : -1.7; if (w.lie > 0.5) x = i ? 0.035 : -1.75; set(j, x, 0, T === 3 ? 0.05 : z + (w.sit > 0.5 ? 0.18 : 0), k); });
    const ch = clamp(X.charge * 1.4, 0, 1); m.eyes.forEach(e => e.ball.material.color.setRGB(0.80 - 0.62 * ch, 0.52 + 0.36 * ch, 0.06 + 0.94 * ch));
    const u = m.mat.userData, fl = X.charge * (0.75 + 0.25 * Math.sin(t * 31) * Math.sin(t * 17)); u.uAura.value.set(0.16 * fl, 0.46 * fl, 1.0 * fl); u.uSoot.value = X.soot;
}
