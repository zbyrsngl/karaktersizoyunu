// HIRHIZ 3D: 11. bölüm düşmanları: KAÇAK ELEKTRİK ÇETESİ (hepsi uydurma). Saldırmadan önce başlarında kırmızı ! çıkar, elindeki eşya karanlıkta da parlar.
//   KABLO HIRSIZI: ucu cereyanlı kabloyu kırbaç gibi savurur (zıplayan, yuvarlanan, kalkan tutan kurtulur). Fener yüzüne vurunca gözünü kapatıp
//                  kaçar, birkaç saniye saldıramaz; ışığa alışınca üstüne gelir. Karanlıkta arkadan sokulur.
//   KAÇAK ELEKTRİKÇİ: canlı priz fırlatır; düştüğü yer cereyanlanır (elektrik.js makeVolt). Dibindekini kontrol kalemiyle çarpar.
//   FATURACI: üç fatura birden savurur; yakındaysa dev damgayı yere vurur
//   KEDAŞ BEKÇİSİ: feneriyle etrafı tarar; görünce düdük çalar (yakındakiler uyanır), "KİMLİK!" diye üstüne koşup cop savurur; siperlere çarparsa sersemler
// Sigorta takılınca o sokaktaki herkesin gözü kamaşır (G.onPower). Rüşvet işler: her birinin kendi teslim sözü var.
import * as THREE from '../vendor/three.module.min.js';
import { Sculpt, kitMesh } from './sculpt.js?v=1.48';
import { walkPose } from './models.js?v=1.48';
import { bendKnees } from './rebels.js?v=1.48';
import { G, diff, toast } from './state.js?v=1.48';
import { tr, tf } from './i18n.js?v=1.48';
import { hurtPlayer, blockFx } from './player.js?v=1.48';
import { addTrauma, groundRing } from './fx.js?v=1.48';
import { playSfx, beep, zap, whistle } from './audio.js?v=1.48';
import { addHazard } from './hazards.js?v=1.48';
import { canvasTex, fitText, angDiff, dampAngle, damp, rand } from './util.js?v=1.48';
import { TYPES, patrol, keepRange, stepToward, go, finish, stun, shieldFacing, midPoint, handPos, shootStraight, throwLob, setBubble } from './enemies.js?v=1.48';
import { arc, flash, makeVolt, nearVol, BLUE } from './elektrik.js?v=1.48';
import { litAt, beamAt, beamMesh } from './fener.js?v=1.48';
import { halkCall } from './halk.js?v=1.48';

// ------------------------------------------------------------------ MODELLER: uzuv başına tek ağ, türe göre bir kez kurulur
const SKIN = { kablocu: '#c58c60', kacak: '#d49a6e', faturaci: '#e6b68c', bekci: '#c68b5d' }, INK = '#17181b';
const GEO = {}, bz = { tex: 'burlap' };
function build(kind) {
    if (GEO[kind]) return GEO[kind];
    const S = () => new Sculpt(), sk = SKIN[kind], o = {};
    const C = { kablocu: ['#23272e', '#30353d', '#d9a514', '#4a4d52'], kacak: ['#2c5682', '#a8462b', sk, '#6b4a2a'], faturaci: ['#3f4651', '#c9c3b2', sk, '#1d1a18'], bekci: ['#33291f', '#4d3b29', sk, '#151313'] }[kind], [pants, sleeve, hand, shoe] = C;
    o.thigh = S().add('softer', pants, [0.2, 0.46, 0.23], [0, -0.19, 0], bz).geometry();
    o.shin = S().add('softer', pants, [0.17, 0.36, 0.19], [0, -0.14, -0.005], bz).add('cone2', shoe, [0.17, 0.12, 0.18], [0, -0.3, 0]).add('softBox', shoe, [0.15, 0.12, 0.29], [0, -0.345, 0.055]).add('box', '#0f0e0d', [0.16, 0.03, 0.3], [0, -0.395, 0.055]).geometry();
    const u = S().add('softer', sleeve, [0.175, 0.36, 0.185], [0, -0.13, 0], bz); if (kind === 'bekci') u.add('softBox', '#d8b13c', [0.2, 0.05, 0.2], [0, 0.03, 0]); o.upper = u.geometry();
    const f = S(), bare = kind === 'faturaci'; f.add('softer', bare ? sk : sleeve, [0.14, 0.25, 0.15], [0, -0.08, 0], bare ? {} : bz).add('softer', hand, [0.1, 0.14, 0.11], [0, -0.24, 0.005]).add('softer', hand, [0.038, 0.085, 0.045], [0.045, -0.225, 0.03], { rot: [0, 0, 0.4] }); if (kind === 'kablocu') f.add('cyl', '#b88a0c', [0.15, 0.05, 0.16], [0, -0.17, 0]); o.fore = f.geometry();
    const t = S(), h = S(); h.add('cone2', sk, [0.15, 0.12, 0.15], [0, 0.0, 0]);
    const face = (dx = 0) => { h.add('softer', sk, [0.27, 0.33, 0.29], [dx, 0.2, 0]).add('softer', sk, [0.05, 0.08, 0.07], [0, 0.19, 0.155]); [-1, 1].forEach(s => h.add('ball', '#f5f2ea', [0.058, 0.04, 0.03], [s * 0.062, 0.235, 0.134]).add('ball', '#1c120b', [0.027, 0.032, 0.02], [s * 0.06, 0.234, 0.147]).add('softBox', '#241a13', [0.09, 0.024, 0.035], [s * 0.066, 0.275, 0.138], { rot: [0, s * 0.2, s * (kind === 'faturaci' ? -0.12 : 0.26)] }).add('softer', sk, [0.04, 0.08, 0.06], [s * 0.137, 0.2, 0])); };
    if (kind === 'kablocu') {   // kapüşonlu üst, omuzdan çapraz sarılı bakır kablo, belde kablo makası
        t.add('softer', sleeve, [0.5, 0.52, 0.32], [0, 0.36, 0], bz).add('softer', sleeve, [0.43, 0.32, 0.3], [0, 0.1, 0], bz).add('softer', sleeve, [0.55, 0.17, 0.27], [0, 0.54, -0.01], bz).add('box', '#8b9097', [0.018, 0.5, 0.01], [0, 0.32, 0.162]).add('softBox', '#292e35', [0.34, 0.15, 0.05], [0, 0.14, 0.14], bz).add('softer', '#262a31', [0.4, 0.16, 0.3], [0, 0.6, -0.06], bz);
        [['#c46a2a', 0, 1.15], ['#b55c20', 0.055, 1.12], ['#d07b36', -0.05, 1.1], [INK, 0.1, 1.08]].forEach(([c, y, k]) => t.add('ring', c, [0.66 * k, 0.5 * k, 0.75], [0.01, 0.33 + y, 0.01], { rot: [Math.PI / 2, -0.78, 0] }));
        t.add('cyl', '#3a2a1c', [0.45, 0.06, 0.31], [0, 0.02, 0]).add('box', '#c0261f', [0.035, 0.26, 0.035], [-0.24, -0.05, 0.06], { rot: [0.1, 0, 0.12] }).add('box', '#c0261f', [0.035, 0.26, 0.035], [-0.2, -0.05, 0.06], { rot: [0.1, 0, -0.1] }).add('softBox', '#9aa1a8', [0.09, 0.09, 0.03], [-0.22, 0.12, 0.06]);
        face(); h.add('softer', '#8f1d1d', [0.285, 0.17, 0.3], [0, 0.1, 0.012], { tex: 'scarf' }).add('cone', '#8f1d1d', [0.24, 0.17, 0.06], [0, -0.03, 0.14], { rot: [Math.PI - 0.15, 0, 0], tex: 'scarf' });   // ağzını örten bez
        h.add('softer', '#2a2f37', [0.36, 0.34, 0.33], [0, 0.27, -0.055], bz).add('softer', '#2a2f37', [0.34, 0.12, 0.36], [0, 0.365, 0.005], { ...bz, rot: [0.14, 0, 0] }).add('softer', '#262a31', [0.3, 0.22, 0.2], [0, 0.08, -0.13], bz); [-1, 1].forEach(s => h.add('softer', '#2a2f37', [0.08, 0.34, 0.2], [s * 0.155, 0.22, 0.03], bz));
    } else if (kind === 'kacak') {   // askılı tulum, ekose gömlek, alet kemeri, ters şapka, pala bıyık
        t.add('softer', '#b34e30', [0.49, 0.5, 0.31], [0, 0.37, 0], { tex: 'scarf' }).add('softer', pants, [0.44, 0.34, 0.31], [0, 0.1, 0], bz).add('softBox', pants, [0.3, 0.3, 0.06], [0, 0.35, 0.145], bz).add('softBox', '#234a72', [0.17, 0.12, 0.04], [0, 0.38, 0.175], bz);
        [-1, 1].forEach(s => t.add('box', '#2c5682', [0.055, 0.34, 0.02], [s * 0.13, 0.5, 0.13], { rot: [-0.25, 0, 0] }).add('box', '#2c5682', [0.055, 0.42, 0.02], [s * 0.12, 0.42, -0.155], { rot: [0.05, 0, -s * 0.2] }).add('ball', '#d9b64a', [0.04, 0.04, 0.02], [s * 0.12, 0.47, 0.18]));
        t.add('cyl', '#5b3a1e', [0.47, 0.08, 0.34], [0, 0.02, 0]); [['#e0b21c', -0.18], ['#c0261f', -0.09], ['#2f7d3a', 0.12]].forEach(([c, x]) => t.add('cyl', c, [0.03, 0.12, 0.03], [x, 0.04, 0.19]).add('cyl', '#b9bec4', [0.012, 0.12, 0.012], [x, -0.05, 0.19])); t.add('softBox', '#4a2f18', [0.13, 0.15, 0.07], [0.21, -0.03, 0.1]);
        t.add('ring', INK, [0.36, 0.4, 1.3], [-0.26, 0.44, 0.0], { rot: [0, Math.PI / 2, 0.1] }).add('ring', '#26282c', [0.33, 0.37, 1.2], [-0.29, 0.43, 0.02], { rot: [0, Math.PI / 2, -0.1] });   // omzunda kablo kangalı
        face(); h.add('softer', '#e8a90c', [0.32, 0.19, 0.33], [0, 0.35, -0.01]).add('softBox', '#c98f06', [0.2, 0.03, 0.15], [0, 0.31, -0.2], { rot: [0.2, 0, 0] }).add('softer', '#241a13', [0.19, 0.05, 0.07], [0, 0.14, 0.145]); [-1, 1].forEach(s => h.add('softer', '#241a13', [0.05, 0.09, 0.05], [s * 0.095, 0.115, 0.135], { rot: [0, 0, s * 0.35] })); h.add('cyl', '#e0b21c', [0.018, 0.15, 0.018], [0.15, 0.27, 0.03], { rot: [1.3, 0, 0] }).add('softer', '#8d6a4e', [0.24, 0.09, 0.2], [0, 0.07, 0.03]);
    } else if (kind === 'faturaci') {   // göbekli, lacivert KEDAŞ yeleği, kravat, yaka kartı, fatura dolu çanta, gözlük
        t.add('softer', sleeve, [0.52, 0.5, 0.36], [0, 0.36, 0]).add('softer', sleeve, [0.55, 0.42, 0.45], [0, 0.17, 0.04]).add('softer', sleeve, [0.55, 0.16, 0.27], [0, 0.54, -0.01]);
        [-1, 1].forEach(s => t.add('softer', '#1f4e79', [0.24, 0.54, 0.47], [s * 0.165, 0.3, 0.02], bz)); t.add('softer', '#1f4e79', [0.52, 0.5, 0.2], [0, 0.32, -0.12], bz).add('softBox', '#b3141b', [0.075, 0.36, 0.03], [0, 0.33, 0.245], { rot: [-0.18, 0, 0] }).add('softBox', '#b3141b', [0.07, 0.06, 0.05], [0, 0.54, 0.16]);
        t.add('box', '#f5f5f0', [0.12, 0.09, 0.012], [0.16, 0.38, 0.255], { rot: [-0.1, 0, 0] }).add('box', '#1f4e79', [0.1, 0.02, 0.014], [0.16, 0.405, 0.256], { rot: [-0.1, 0, 0] }).add('cyl', '#241a13', [0.5, 0.06, 0.42], [0, -0.02, 0.02]);
        t.add('box', '#5a3a1c', [0.05, 0.72, 0.02], [0.02, 0.36, 0.235], { rot: [-0.12, 0, -0.62] }).add('softBox', '#6b4423', [0.13, 0.27, 0.32], [0.33, 0.02, 0.02], bz); for (let i = 0; i < 4; i++) t.add('box', i % 2 ? '#fdfbf4' : '#f3e6c4', [0.014, 0.16, 0.2], [0.3 + i * 0.02, 0.17, 0.0 + i * 0.01], { rot: [0, 0, (i - 1.5) * 0.12] });
        face(); h.add('softer', '#d9a57c', [0.25, 0.1, 0.24], [0, 0.07, 0.02]); [-1, 1].forEach(s => h.add('ring', '#26282c', [0.1, 0.1, 0.25], [s * 0.066, 0.232, 0.166]).add('softer', '#4b3a2c', [0.03, 0.12, 0.16], [s * 0.137, 0.27, -0.05])); h.add('box', '#26282c', [0.04, 0.012, 0.012], [0, 0.24, 0.175]).add('softBox', '#3a2c20', [0.13, 0.022, 0.04], [0, 0.145, 0.15]);
        h.add('softer', '#1f4e79', [0.32, 0.14, 0.33], [0, 0.365, -0.01], bz).add('softBox', '#163a5b', [0.22, 0.03, 0.15], [0, 0.325, 0.19], { rot: [0.18, 0, 0] });
    } else {   // bekçi: kahverengi üniforma, palaska, apolet, kasket, burma bıyık, boynunda düdük
        t.add('softer', sleeve, [0.52, 0.52, 0.33], [0, 0.36, 0], bz).add('softer', sleeve, [0.46, 0.34, 0.31], [0, 0.08, 0], bz).add('softer', sleeve, [0.57, 0.17, 0.28], [0, 0.54, -0.01], bz).add('box', '#352718', [0.02, 0.5, 0.012], [0, 0.33, 0.168]); for (let i = 0; i < 4; i++) t.add('ball', '#e0bd55', [0.035, 0.035, 0.025], [0.045, 0.5 - i * 0.11, 0.17]);
        t.add('cyl', '#1a1412', [0.5, 0.075, 0.34], [0, 0.03, 0]).add('box', '#e0bd55', [0.09, 0.065, 0.02], [0, 0.03, 0.17]).add('box', '#1a1412', [0.045, 0.66, 0.02], [0, 0.34, 0.172], { rot: [-0.03, 0, 0.62] }); [-1, 1].forEach(s => t.add('softBox', '#3b2c1c', [0.13, 0.11, 0.04], [s * 0.13, 0.42, 0.155], bz).add('box', '#d8b13c', [0.12, 0.025, 0.17], [s * 0.21, 0.625, 0]));
        t.add('cyl', '#d9dde0', [0.012, 0.2, 0.012], [-0.05, 0.5, 0.17], { rot: [0.1, 0, 0.3] }).add('softer', '#d9dde0', [0.06, 0.045, 0.04], [-0.08, 0.4, 0.185]);
        face(); [-1, 1].forEach(s => h.add('softer', '#1f1712', [0.1, 0.045, 0.06], [s * 0.05, 0.142, 0.15]).add('softer', '#1f1712', [0.045, 0.07, 0.045], [s * 0.115, 0.16, 0.135], { rot: [0, 0, -s * 0.7] })); h.add('softer', '#1f1712', [0.28, 0.12, 0.28], [0, 0.29, -0.045]);
        h.add('cyl', '#3d2e1e', [0.3, 0.09, 0.31], [0, 0.34, 0]).add('softer', '#4d3b29', [0.4, 0.12, 0.42], [0, 0.42, 0.005], { ...bz, rot: [0.1, 0, 0] }).add('cyl', '#d8b13c', [0.306, 0.02, 0.316], [0, 0.312, 0]).add('softBox', '#0f0d0c', [0.24, 0.025, 0.13], [0, 0.295, 0.19], { rot: [0.35, 0, 0] }).add('ball', '#e0bd55', [0.05, 0.055, 0.02], [0, 0.37, 0.16]);
    }
    o.torso = t.geometry(); o.head = h.geometry();
    o.priz = o.priz || S().add('softBox', '#f1efe8', [0.36, 0.1, 0.13], [0, 0, 0]).add('cyl', INK, [0.02, 0.36, 0.02], [0.3, -0.02, 0], { rot: [0, 0, 1.3] }).geometry();
    return GEO[kind] = o;
}
// Üstündeki yazı: ışıktan etkilenir, karanlıkta parlamaz
const TAG = {};
function tag(par, txt, fg, bg, w, h, x, y, z, ry = 0, rx = 0) { const k = txt + bg; TAG[k] = TAG[k] || canvasTex(256, Math.round(256 * h / w), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, tr(txt), W / 2, H / 2 + 2, W - 18, H * 0.8, 'Arial Black, Arial'); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: TAG[k] })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); par.add(m); return m; }
const LED = c => new THREE.MeshBasicMaterial({ color: c, fog: false }), dotG = new THREE.SphereGeometry(0.02, 8, 6);
let P = null;
function props() {   // elde tutulanlar
    if (P) return P; const S = () => new Sculpt(); P = {};
    P.sap = S().add('cyl', '#d0541c', [0.05, 0.24, 0.05], [0, 0, 0]).add('cyl', INK, [0.055, 0.05, 0.055], [0, 0.1, 0]).add('ring', INK, [0.3, 0.3, 0.5], [0, -0.12, 0.05], { rot: [0.2, 0.3, 0] }).add('ring', '#2a2c30', [0.26, 0.28, 0.5], [0.01, -0.13, 0.04], { rot: [-0.1, 0.5, 0] }).geometry();
    P.kablo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.18, 0.4, 0.62, 0.82, 1].map((k, i) => new THREE.Vector3(Math.sin(i * 2.1) * 0.16 * k, Math.sin(k * Math.PI) * 0.35 - k * 0.35, k * 3.3))), 26, 0.022, 5);
    P.kalem = S().add('cyl', '#e0b21c', [0.035, 0.12, 0.035], [0, 0, 0]).add('cyl', '#cfd4d8', [0.012, 0.14, 0.012], [0, 0.12, 0]).geometry();
    P.damga = S().add('cyl', '#7a4a22', [0.05, 0.2, 0.05], [0, 0.08, 0]).add('ball', '#8f5a2c', [0.11, 0.1, 0.11], [0, 0.2, 0]).add('softBox', '#5a3517', [0.3, 0.1, 0.2], [0, -0.05, 0]).add('box', '#b3141b', [0.28, 0.03, 0.18], [0, -0.11, 0]).geometry();
    P.cihaz = S().add('softBox', '#22262b', [0.12, 0.22, 0.05], [0, 0, 0]).add('box', '#3a4048', [0.09, 0.07, 0.01], [0, -0.055, 0.026]).geometry();
    P.cop = S().add('cyl', '#141416', [0.045, 0.62, 0.045], [0, 0.22, 0]).add('cyl', '#2a2a2e', [0.055, 0.03, 0.055], [0, -0.02, 0]).geometry();
    P.fener = S().add('cyl', '#1c1e21', [0.05, 0.24, 0.05], [0, 0, 0], { rot: [Math.PI / 2, 0, 0] }).add('cone2', '#2a2d31', [0.1, 0.08, 0.1], [0, 0, 0.14], { rot: [-Math.PI / 2, 0, 0] }).geometry();
    return P;
}
export function buildKacak(kind) {
    const o = build(kind), Q = props(), root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const joint = (par, x, y, z, geo) => { const g = new THREE.Group(); g.position.set(x, y, z); par.add(g); if (geo) g.add(kitMesh(geo)); return g; };
    const legL = joint(body, -0.115, 0.81, 0, o.thigh), legR = joint(body, 0.115, 0.81, 0, o.thigh), kneeL = joint(legL, 0, -0.4, 0, o.shin), kneeR = joint(legR, 0, -0.4, 0, o.shin);
    const torso = joint(body, 0, 0.79, 0, o.torso), head = joint(torso, 0, 0.66, 0, o.head), wd = kind === 'faturaci' ? 0.33 : 0.3;
    const armL = joint(torso, -wd, 0.53, 0, o.upper), armR = joint(torso, wd, 0.53, 0, o.upper), elbL = joint(armL, 0, -0.27, 0, o.fore), elbR = joint(armR, 0, -0.27, 0, o.fore);
    const m = { root, body, legL, legR, kneeL, kneeR, armL, armR, elbL, elbR, torso, head, weapon: null, eL: -0.3, eR: -0.3 };
    if (kind === 'kablocu') {
        m.weapon = joint(elbR, 0, -0.27, 0.03, Q.sap); m.lash = new THREE.Mesh(Q.kablo, new THREE.MeshLambertMaterial({ color: '#16171a' })); m.lash.visible = false; m.lash.position.set(0.3, 1.25, 0.3); body.add(m.lash);
    } else if (kind === 'kacak') {
        m.weapon = joint(elbR, 0, -0.3, 0.05, o.priz); m.led = new THREE.Mesh(dotG, LED('#ff3524')); m.led.position.set(-0.15, 0.055, 0.03); m.weapon.add(m.led); for (let i = 0; i < 3; i++) { const q = new THREE.Mesh(new THREE.CircleGeometry(0.036, 14), new THREE.MeshLambertMaterial({ color: '#55585e' })); q.rotation.x = -Math.PI / 2; q.position.set(-0.07 + i * 0.1, 0.052, 0); m.weapon.add(q); }
        m.pen = joint(elbL, 0, -0.27, 0.05, Q.kalem); m.pen.rotation.x = 1.5; m.tip = new THREE.Mesh(dotG, LED('#ff7a1a')); m.tip.position.y = 0.2; m.tip.scale.setScalar(0.8); m.pen.add(m.tip); tag(torso, 'KAÇAK SERVİS', '#fff3c4', '#1d3f63', 0.34, 0.1, 0, 0.44, -0.176, Math.PI);
    } else if (kind === 'faturaci') {
        m.weapon = joint(elbR, 0, -0.33, 0.04, Q.damga); m.box = joint(elbL, 0, -0.29, 0.06, Q.cihaz); m.box.rotation.x = -1.2; const s = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.075), new THREE.MeshBasicMaterial({ color: '#7dff9a', fog: false })); s.position.set(0, 0.045, 0.027); m.box.add(s); m.scr = s;
        tag(torso, 'KEDAŞ', '#ffd23f', '#163a5b', 0.36, 0.12, 0, 0.42, -0.226, Math.PI);
    } else {
        m.weapon = joint(elbR, 0, -0.27, 0.03, Q.cop); m.weapon.rotation.x = 1.2; m.lamp = joint(elbL, 0, -0.27, 0.05, Q.fener); const lens = new THREE.Mesh(new THREE.CircleGeometry(0.045, 14), LED('#fff0c4')); lens.position.z = 0.182; m.lamp.add(lens);
        m.beam = new THREE.Group(); m.beam.position.set(-0.28, 1.12, 0.45); root.add(m.beam); m.cone = beamMesh({ L: 9.5, open: 0.2, col: '1.,.82,.5', a: 0.13 }); m.cone.rotation.x = 0.1; m.beam.add(m.cone);
        m.pool = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: poolTex(), color: '#ffcf80', transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.pool.scale.set(1.35, 1, 2.9); m.pool.position.set(0, -1.08, 6.1); m.beam.add(m.pool);
        tag(torso, 'BEKÇİ', '#ffe08a', '#241a10', 0.34, 0.11, 0, 0.44, -0.178, Math.PI);
    }
    return m;
}
let poolT = null; const poolTex = () => poolT || (poolT = canvasTex(64, 64, (g, W) => { const r = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, W, W); }));

// Fatura: beyaz kâğıt, kırmızı başlık, SON ÖDEME
let billT = null; const BILL = new THREE.PlaneGeometry(0.42, 0.56);
function billMesh() {
    billT = billT || new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: canvasTex(144, 192, (g, W, H) => { g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, W, H); g.fillStyle = '#c3161c'; g.fillRect(0, 0, W, 38); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, tr('FATURA'), W / 2, 20, W - 16, 28, 'Arial Black, Arial'); g.fillStyle = '#6b7280'; for (let i = 0; i < 5; i++) g.fillRect(14, 54 + i * 15, W - 28 - (i % 3) * 22, 6); g.fillStyle = '#c3161c'; fitText(g, '₺ 9.999', W / 2, 148, W - 20, 32, 'Arial Black, Arial'); g.strokeStyle = '#c3161c'; g.lineWidth = 4; g.strokeRect(10, 128, W - 20, 40); }) });
    return new THREE.Mesh(BILL, billT);
}
function prizMesh() { const m = kitMesh(build('kacak').priz); m.scale.setScalar(1.25); const l = new THREE.Mesh(dotG, LED('#ff3524')); l.position.set(-0.15, 0.055, 0.03); l.scale.setScalar(1.6); m.add(l); return m; }

// ------------------------------------------------------------------ ORTAK
const inFront = (e, c, r, a, dy = 1.15) => c.d < r && Math.abs(angDiff(e.facing, c.toP)) < a && Math.abs(c.dy) < dy;
function strike(e, c, knock = 8) { if (shieldFacing(c)) { blockFx(midPoint(e)); return false; } return hurtPlayer(e.pos, { knock }); }
function rest(e, dt, cd) { e.t -= dt; if (e.t <= 0) finish(e, cd); }
// Her karede: diz ve dirsekler (enemies.js yalnız omuz ve kalçayı bilir)
function limbs(e, dt) { const m = e.m; bendKnees(m); m.elbL.rotation.x = damp(m.elbL.rotation.x, m.eL, 14, dt); m.elbR.rotation.x = damp(m.elbR.rotation.x, m.eR, 14, dt); m.head.rotation.x = damp(m.head.rotation.x, e.st === 'stun' ? 0.3 : 0, 8, dt); }
const V = new THREE.Vector3(), W = new THREE.Vector3();
const talk = (e, list, p = 0.35) => { if (!e.bubble && Math.random() < p) setBubble(e, list[Math.floor(Math.random() * list.length)], 1.9); };

// --- KABLO HIRSIZI ---
const WHIP = 3.5;
function kablocu(e, dt, c) {
    const S = diff(), m = e.m, dark = litAt(e.pos.z) < 0.5, beam = dark && !(e.brave > 0) ? beamAt(e.pos) : 0;
    if (e.brave > 0) e.brave -= dt;
    if (e.st === 'idle') {
        m.armR.rotation.x = damp(m.armR.rotation.x, 0, 10, dt); m.eR = -0.35;
        if (!c.alert) { m.armL.rotation.x = damp(m.armL.rotation.x, 0, 8, dt); m.eL = -0.3; patrol(e, dt, 1.2 * S.speed); return; }
        if (beam > 0.45 && c.d < 16) {   // ışık gözünde: kolunu siper eder, hüzmeden yana kaçar
            e.shy = (e.shy || 0) + dt; if (!e.said || G.time - e.said > 6) { e.said = G.time; setBubble(e, 'GÖZÜM! KAPAT ŞUNU!', 1.8); }
            m.armL.rotation.x = damp(m.armL.rotation.x, -2.1, 14, dt); m.eL = -1.5; e.facing = dampAngle(e.facing, c.toP, 6, dt);
            const side = e.alt ? 1 : -1; if (stepToward(e, c.toP + Math.PI + side * 1.25, 2.1 * S.speed, dt)) { e.phase += dt * 8; walkPose(m, e.phase, 0.6); } else e.alt ^= 1;
            e.cd = Math.max(e.cd, 0.35); if (e.shy > 2.2) { e.shy = 0; e.brave = 5; e.cd = 0.1; setBubble(e, 'ALIŞTIM ARTIK!', 1.5); } return;
        }
        e.shy = Math.max(0, (e.shy || 0) - dt * 0.4); m.armL.rotation.x = damp(m.armL.rotation.x, 0, 10, dt); m.eL = -0.4;
        keepRange(e, dt, c, 1.9, 2.8, (dark ? 3.2 : 2.3) * S.speed);
        if (c.canStart && c.d < WHIP && Math.abs(c.dy) < 1.4) { go(e, 'wind', 0.62, '!'); zap(0.5 * nearVol(e.pos), 0.5); }
    } else if (e.st === 'wind') {   // kabloyu başının üstünde çevirir, ucu kıvılcım saçar
        e.t -= dt; e.facing = dampAngle(e.facing, c.toP, 8, dt); const k = 1 - e.t / 0.62;
        m.armR.rotation.set(-2.6, 0, Math.sin(G.time * 22) * 0.35); m.eR = -0.5; m.armL.rotation.x = damp(m.armL.rotation.x, 0, 10, dt);
        if ((e.sp = (e.sp || 0) - dt) <= 0) { e.sp = 0.05; const a = G.time * 13, h = V.set(e.pos.x + Math.sin(e.facing + 1.3) * 0.25, e.pos.y + 2.25, e.pos.z + Math.cos(e.facing + 1.3) * 0.25); arc(h, W.set(h.x + Math.cos(a) * (0.5 + k * 0.6), h.y + 0.15, h.z + Math.sin(a) * (0.5 + k * 0.6)), { life: 0.09, w: 0.045, amp: 0.22 }); if (k > 0.3) flash(h, BLUE, 26, 0.12); }
        if (e.t <= 0) {
            m.armR.rotation.set(-1.35, 0, 0); m.eR = -0.05; m.lash.visible = true; e.lashT = 0.16;
            const h = V.set(e.pos.x + Math.sin(e.facing) * 0.6, e.pos.y + 1.3, e.pos.z + Math.cos(e.facing) * 0.6); for (let i = -1; i < 2; i++) { const a = e.facing + i * 0.42; arc(h, W.set(e.pos.x + Math.sin(a) * WHIP, e.pos.y + 0.25 + Math.abs(i) * 0.3, e.pos.z + Math.cos(a) * WHIP), { life: 0.24, w: 0.075, amp: 0.45, fork: true }); }
            flash(h, BLUE, 85, 0.25); beep('swing'); zap(0.9 * nearVol(e.pos), 0.3);
            if (inFront(e, c, WHIP + 0.1, 0.8, 1.0)) strike(e, c);
            go(e, 'rest', 0.6, null);
        }
    } else if (e.st === 'rest') { m.armR.rotation.x = damp(m.armR.rotation.x, -0.3, 6, dt); rest(e, dt, 1.7); }
}
function kabloTick(e, dt) { limbs(e, dt); if (e.lashT > 0 && (e.lashT -= dt) <= 0) e.m.lash.visible = false; }

// --- KAÇAK ELEKTRİKÇİ ---
function throwPriz(e) {
    playSfx('hit', { rate: 1.6, vol: 0.3 });
    throwLob(handPos(e, 1.85), prizMesh(), { type: 'lob', lead: 0.45, trail: ['#7cc4ff', '#dff1ff'], onLand: at => {
        const h = makeVolt(at, { r: 1.4, t: 1.6, warn: 0.8 }), m = prizMesh(), rm = h.remove; m.position.copy(at).setY(at.y + 0.08); m.rotation.y = rand(0, 6); G.scene.add(m); h.remove = () => { rm(); G.scene.remove(m); };
    } });
}
function kacak(e, dt, c) {
    const S = diff(), m = e.m, still = e.T.still;
    if (e.st === 'idle') {
        m.armR.rotation.x = damp(m.armR.rotation.x, 0, 8, dt); m.eR = -0.9; m.eL = -0.7;
        if (!c.alert) { if (still) e.facing = dampAngle(e.facing, c.toP, 3, dt); else patrol(e, dt, 1.2 * S.speed); return; }
        if (still) e.facing = dampAngle(e.facing, c.toP, 6, dt); else keepRange(e, dt, c, 5.5, 10, 1.6 * S.speed);
        if (!c.canStart) return;
        if (c.d < 2.3 && Math.abs(c.dy) < 1.3) go(e, 'bang', 0.42, '!'); else if (c.d < (e.T.alert ? e.T.alert - 4 : 14)) { go(e, 'wind', 0.75, '!'); talk(e, ['BEDAVA ELEKTRİK!', 'AL SANA PRİZ!']); }
    } else if (e.st === 'wind') {
        e.t -= dt; e.facing = dampAngle(e.facing, c.toP, 8, dt); const k = 1 - e.t / 0.75; m.armR.rotation.x = -2.8 * Math.min(1, k * 1.8); m.eR = -0.5; m.led.scale.setScalar(1 + 1.8 * Math.abs(Math.sin(G.time * 24)));
        if (e.t <= 0) { throwPriz(e); m.weapon.visible = false; m.led.scale.setScalar(1); m.armR.rotation.x = -1.1; m.eR = -0.1; go(e, 'rest', 0.8, null); }
    } else if (e.st === 'bang') {   // kontrol kalemiyle dürter
        e.t -= dt; e.facing = dampAngle(e.facing, c.toP, 10, dt); m.armL.rotation.x = 0.5 * Math.min(1, (0.42 - e.t) * 6); m.eL = -1.2;
        if (e.t <= 0) {
            m.armL.rotation.x = -1.5; m.eL = 0; const a = V.set(e.pos.x + Math.sin(e.facing) * 0.7, e.pos.y + 1.25, e.pos.z + Math.cos(e.facing) * 0.7); arc(a, W.set(e.pos.x + Math.sin(e.facing) * 2, e.pos.y + 1.1, e.pos.z + Math.cos(e.facing) * 2), { life: 0.18, w: 0.06, amp: 0.3, fork: true }); flash(a, BLUE, 50, 0.18); zap(0.8 * nearVol(e.pos), 0.25);
            if (inFront(e, c, 2.35, 0.85)) strike(e, c, 7); go(e, 'rest', 0.6, null);
        }
    } else if (e.st === 'rest') { e.t -= dt; m.armL.rotation.x = damp(m.armL.rotation.x, 0, 6, dt); if (e.t <= 0) { m.weapon.visible = true; finish(e, still ? 3.4 : 2.5); } }
}
function kacakTick(e, dt) { limbs(e, dt); if (e.st === 'idle') { const b = (G.time * 1.3 + e.idx * 0.3) % 1 < 0.6; e.m.led.visible = b; e.m.tip.visible = !b || e.st === 'bang'; } else e.m.led.visible = e.m.tip.visible = true; }

// --- FATURACI ---
const flutter = base => (p, dt) => { p.mesh.rotation.z += dt * 9; p.mesh.rotation.x += dt * 5; base(p, dt); };
let stampT = null;
function stampMark(at, yaw) {   // yere basılan damga izi (süs)
    stampT = stampT || canvasTex(256, 128, (g, W, H) => { g.strokeStyle = g.fillStyle = '#d3171f'; g.lineWidth = 9; g.strokeRect(10, 10, W - 20, H - 20); g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, tr('KESİLDİ'), W / 2, H / 2 + 3, W - 44, 80, 'Arial Black, Arial'); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.95).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: stampT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.position.copy(at).setY(at.y + 0.04); m.rotation.y = yaw; G.scene.add(m);
    addHazard({ kind: 'mark', pos: m.position, t: 3, update(dt) { this.t -= dt; m.material.opacity = Math.min(1, this.t); }, remove() { G.scene.remove(m); m.geometry.dispose(); m.material.dispose(); } });
}
function faturaci(e, dt, c) {
    const S = diff(), m = e.m;
    if (e.st === 'idle') {
        m.armR.rotation.x = damp(m.armR.rotation.x, 0, 8, dt); m.armL.rotation.x = damp(m.armL.rotation.x, -0.5, 8, dt); m.eL = -1.2; m.eR = -0.4;
        if (!c.alert) { patrol(e, dt, 1.1 * S.speed); return; }
        keepRange(e, dt, c, 5, 10, 1.5 * S.speed); if (!c.canStart) return;
        if (c.d < 2.6 && Math.abs(c.dy) < 1.3) { go(e, 'bang', 0.55, '!'); talk(e, ['KESİLDİ!'], 0.5); } else if (c.d < 14.5) { go(e, 'wind', 0.65, '!'); talk(e, ['SON ÖDEME GÜNÜ DÜNDÜ!', 'ÖDE, YOKSA KESERİM!', 'KAYIP KAÇAK BEDELİ!']); }
    } else if (e.st === 'wind') {   // çantadan bir deste fatura çeker
        e.t -= dt; e.facing = dampAngle(e.facing, c.toP, 8, dt); const k = 1 - e.t / 0.65; m.armL.rotation.set(0.5 * Math.min(1, k * 2.5), 0, -0.2); m.eL = -0.4; m.body.rotation.y = -0.35 * k;
        if (e.t <= 0) {
            const from = handPos(e, 1.45); for (let i = -1; i < 2; i++) shootStraight(billMesh(), from.clone(), 10 * (0.9 + 0.1 * S.speed), { spread: i * 0.2, type: 'book', life: 2.2 }); G.projectiles.slice(-3).forEach(p => { p.update = flutter(p.update); });
            beep('swing'); playSfx('hit', { rate: 2.1, vol: 0.22 }); m.armL.rotation.set(-1.6, 0, 0.2); m.eL = 0; m.body.rotation.y = 0.3; go(e, 'rest', 0.6, null);
        }
    } else if (e.st === 'bang') {   // damgayı kaldırır, yere vurur
        e.t -= dt; e.facing = dampAngle(e.facing, c.toP, 9, dt); const k = Math.min(1, (0.55 - e.t) / 0.3); m.armR.rotation.x = -2.9 * k; m.eR = -0.2; m.body.rotation.x = -0.15 * k;
        if (e.t <= 0) {
            m.armR.rotation.x = -0.7; m.eR = 0; m.body.rotation.x = 0.35; const at = V.set(e.pos.x + Math.sin(e.facing) * 1.35, e.pos.y, e.pos.z + Math.cos(e.facing) * 1.35); stampMark(at.clone(), e.facing); groundRing(at, { r: 2, color: '#f87171', life: 0.3 }); playSfx('hit', { rate: 0.55, vol: 0.6 }); addTrauma(0.2 * nearVol(e.pos));
            if (c.d < 2.7 && Math.abs(c.dy) < 1 && (Math.abs(angDiff(e.facing, c.toP)) < 1.1 || c.d < 1.2)) strike(e, c); go(e, 'rest', 0.7, null);
        }
    } else if (e.st === 'rest') { m.body.rotation.x = damp(m.body.rotation.x, 0, 7, dt); m.body.rotation.y = damp(m.body.rotation.y, 0, 7, dt); rest(e, dt, 2.2); }
}
function faturaTick(e, dt) { limbs(e, dt); e.m.scr.material.color.setHSL(0.37, 1, 0.68 + 0.06 * Math.sin(G.time * 5 + e.idx)); }

// --- KEDAŞ BEKÇİSİ ---
function bekci(e, dt, c) {
    const S = diff(), m = e.m; e.look = e.look || 0;
    if (e.st === 'idle') {
        m.armL.rotation.x = damp(m.armL.rotation.x, -0.75, 8, dt); m.eL = -0.75; m.armR.rotation.x = damp(m.armR.rotation.x, 0, 8, dt); m.eR = -0.5;
        const sees = c.d < 13 && Math.abs(angDiff(e.facing + e.look, c.toP)) < 0.3 && Math.abs(c.dy) < 2.6 && !G.player.dead;
        if (!e.awake && !(e.angry > 0) && !sees && c.d > 6.5) { patrol(e, dt, 1.1 * S.speed); e.look = Math.sin(G.time * 0.9 + e.idx) * 0.85; return; }   // etrafı tarar: hüzmesine girmeyeni 6,5 m'ye kadar fark etmez
        if (c.d > 24) { e.awake = false; return; }
        e.awake = true; e.look = damp(e.look, 0, 8, dt); keepRange(e, dt, c, 3.2, 6.5, 2.0 * S.speed);
        if (c.canStart && c.d < 12) { go(e, 'whistle', 0.62, '!!'); whistle(nearVol(e.pos), 0.5); setBubble(e, 'KİMLİK!', 1.6); for (const o of G.enemies) if (o !== e && !o.dead && Math.hypot(o.pos.x - e.pos.x, o.pos.z - e.pos.z) < 15) { o.angry = Math.max(o.angry, 3.5); } }
    } else if (e.st === 'whistle') {   // düdük, sonra hücum
        e.t -= dt; e.facing = dampAngle(e.facing, c.toP, 9, dt); m.armR.rotation.x = damp(m.armR.rotation.x, -2.2, 12, dt); m.eR = -1.0; if (e.t <= 0) go(e, 'run', 1.35, '!');
    } else if (e.st === 'run') {
        e.t -= dt; e.facing = dampAngle(e.facing, c.toP, 2.6, dt); const x = e.pos.x, z = e.pos.z, ok = stepToward(e, e.facing, 6.6 * (0.8 + 0.2 * S.speed), dt); e.phase += dt * 15; walkPose(m, e.phase, 1.25); m.body.rotation.x = 0.16; m.armR.rotation.x = -2.5; m.eR = -0.4;
        if (!ok && Math.hypot(e.pos.x - x, e.pos.z - z) < 0.001) { m.body.rotation.x = 0; if (blockedBy(e)) { playSfx('hit', { rate: 0.8, vol: 0.5 }); setBubble(e, 'KÜT!', 1.2); stun(e, 1.5); return; } e.t = Math.min(e.t, 0); }   // sipere çarptı: sersemler; çukur kenarı: durur
        if (c.d < 2.0 || e.t <= 0) { m.body.rotation.x = 0; go(e, 'bang', 0.24, '!'); }
    } else if (e.st === 'bang') {   // cop
        e.t -= dt; e.facing = dampAngle(e.facing, c.toP, 7, dt); m.armR.rotation.x = -2.9; m.eR = -0.2;
        if (e.t <= 0) { m.armR.rotation.x = -0.6; m.eR = 0; beep('swing'); if (inFront(e, c, 2.5, 1.15)) strike(e, c, 9); go(e, 'rest', 0.95, null); }
    } else if (e.st === 'rest') { m.body.position.y = 0.02 + Math.sin(G.time * 9) * 0.012; m.armR.rotation.x = damp(m.armR.rotation.x, 0, 5, dt); rest(e, dt, 2.0); }
}
function blockedBy(e) { const x = e.pos.x + Math.sin(e.facing) * 0.7, z = e.pos.z + Math.cos(e.facing) * 0.7; return G.world.solids.some(a => a.active && a.type === 'solid' && a.min.y < 1 && x > a.min.x - 0.35 && x < a.max.x + 0.35 && z > a.min.z - 0.35 && z < a.max.z + 0.35); }
function bekciTick(e, dt) {
    limbs(e, dt); const m = e.m, k = (1 - 0.75 * litAt(e.pos.z)) * (e.st === 'stun' ? 0.3 : 1); m.beam.rotation.y = damp(m.beam.rotation.y, e.look || 0, 10, dt); m.cone.material.uniforms.k.value = k; m.pool.material.opacity = 0.42 * k; m.pool.visible = e.pos.y < 0.2;
}
function bekciDead(e) { e.m.beam.visible = false; }

// Sigorta takıldı: o sokaktakilerin gözü kamaşır (main.js değil fener.js çağırır)
G.onPower = (i, z1, z0) => {
    const n = G.collect; let k = 0; for (const e of G.enemies) if (!e.dead && e.kind === 'kacak' && e.pos.z < z1 && e.pos.z > z0) { if (e.T.reset) e.T.reset(e); stun(e, 2.6); if (k++ < 2) setBubble(e, 'IŞIK! GÖZÜM!', 1.6); }
    setTimeout(() => G.state === 'play' && halkCall('Elektrik geldi!'), 450);   // balkondan sevinen biri
    toast(n >= 10 ? 'BÜTÜN SOKAKLAR AYDINLANDI!' : tf('ELEKTRİK GELDİ! SOKAK {0}/10', Math.min(10, n)), 1700, '#fde68a');
};
const tidy = e => { const m = e.m; if (m.lash) m.lash.visible = false; if (m.weapon) m.weapon.visible = true; if (m.led) m.led.scale.setScalar(1); m.eL = m.eR = -0.3; };

const uye = (kind, name, update, tick, deathText, extra = {}) => ({ kind: 'kacak', name, hp: 4, score: 3500, bribable: true, deathText, eyeY: 1.685, build: () => buildKacak(kind), update, tick, reset: tidy, onDeath: tidy, ...extra });
Object.assign(TYPES, {
    kablocu: uye('kablocu', 'KABLO HIRSIZI', kablocu, kabloTick, 'KABLOYU BIRAKTI!'),
    kacak: uye('kacak', 'KAÇAK ELEKTRİKÇİ', kacak, kacakTick, 'FİŞİ ÇEKİLDİ!', { score: 4000 }),
    kacak_direk: uye('kacak', 'KAÇAK ELEKTRİKÇİ', kacak, kacakTick, 'FİŞİ ÇEKİLDİ!', { score: 4000, still: true, alert: 26 }),   // yüksek rafta durur, yerinden kıpırdamaz
    faturaci: uye('faturaci', 'FATURACI', faturaci, faturaTick, 'FATURA SİLİNDİ!'),
    bekci: uye('bekci', 'KEDAŞ BEKÇİSİ', bekci, bekciTick, 'UYUYAKALDI!', { score: 4500, onDeath: e => { tidy(e); bekciDead(e); } })
});

