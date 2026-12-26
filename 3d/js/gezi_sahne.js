// HIRHIZ 3D: 1. bölümün yan alanlarındaki iki hikâye (Haziran 2013). Yalnız görüntü: çarpışma, düşman, can yok.
//   Solda KABATAŞ (z -52 … -84): iskele, tramvay durağı, vapur, bekleyen anne; iddiayı anlatan ekran ile kamera kaydı yan yana.
//   Sağda DOLMABAHÇE CAMİİ (z -101 … -128): gazdan kaçanlar camiye sığınır, son cemaat yeri revir olur; iddia ile müezzinin sözü yan yana.
// Gerçek kişilerin adı ve yüzü kullanılmaz. Buradaki insanlar bombayla vurulamaz, cami yıkılmaz (CROWDS ve camBox dışında).
// Yapılar: buildSides (taksim.js make içinden, bir kez). İnsanlar, panolar, balonlar: sideStories (levelscenes.js gezi içinden).
import * as THREE from '../vendor/three.module.min.js';
import { G, toast } from './state.js?v=1.50';
import { canvasTex, fitText } from './util.js?v=1.50';
import { tr } from './i18n.js?v=1.50';
import { mx, CYL, CYL6, SPH, CONE } from './taksim.js?v=1.50';
import { signBoard } from './world.js?v=1.50';
import { Batch, CROWDS, SKINS, crowd, poseCycle, bubbleTalk, looks, HOLD, mat4 } from './decor.js?v=1.50';

const KZ = -67, CZ = -114;   // iki sahnenin ortası (z)
// Ağaç, çadır ve çimen bu alanlara konmaz
export const inSide = (x, z, m = 0) => (x < 0 && x > -46 - m && z < -51 + m && z > -85 - m) || (x > 0 && x < 38 + m && z < -100 + m && z > -129 - m);

// ------------------------------------------------------------------ YAPILAR
const arch = (w, h) => { const s = new THREE.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI, false); s.lineTo(-r, 0); return s; };
export function buildSides(S, M) {
    M.deniz = M.deniz || new THREE.MeshStandardMaterial({ color: '#2b6f8c', roughness: 0.16, metalness: 0.25, envMapIntensity: 0.9 });
    kabatasYapi(S); camiYapi(S);
}
const pave = (S, k, x0, x1, z0, z1, y, t = 4) => S.quad(k, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0], (x1 - x0) / t, (z0 - z1) / t);

function kabatasYapi(S) {
    pave(S, 'granite', -24, -8.9, -51.5, -84.5, 0.03);
    pave(S, 'deniz', -46, -24, -51.5, -84.5, 0.05);
    S.box('ashlar', -24.5, -24, 0, 0.35, -84.5, -51.5, '#d8d0be', 1.6);
    for (let z = -54; z > -84; z -= 5) S.geo('iron', CYL, mx(-23.6, 0.35, z, 0, 0.14, 0.7, 0.14));   // babalar
    // iskele binası: ahşap, kırma çatılı
    { const x = -21.4, z = -56.5; S.box('plain', x - 2.2, x + 2.2, 0, 3.4, z - 3.4, z + 3.4, '#f1e7cf', 2); S.box('wood', x - 2.3, x + 2.3, 0, 0.9, z - 3.5, z + 3.5, '#7b5a3c', 2); S.box('wood', x - 2.7, x + 2.7, 3.4, 3.65, z - 3.9, z + 3.9, '#6b4a30', 2);
      S.geo('tile', CONE, mx(x, 4.35, z, Math.PI / 4, 4.6, 1.4, 4.6)); [-2, 0, 2].forEach(q => S.geo('glass', new THREE.ShapeGeometry(arch(1.2, 1.9)), mx(x + 2.33, 1.1, z + q, Math.PI / 2))); }
    // tramvay yolu, durak ve duran tramvay
    [-19.7, -18.3].forEach(x => S.box('steel', x - 0.04, x + 0.04, 0.03, 0.06, -84.5, -61.5, '#fff', 1));
    { const x = -19, z0 = -83.5, z1 = -69.5, b = (k, a, d, y0, y1, e, f, c) => S.box(k, x + a, x + d, y0, y1, e, f, c, 2);
      b('paint', -1.2, 1.2, 0.35, 1.3, z0, z1, '#e9edf0'); b('paint', -1.22, 1.22, 1.0, 1.16, z0 - 0.02, z1 + 0.02, '#1f5fa8'); b('glass', -1.14, 1.14, 1.3, 2.5, z0 + 0.05, z1 - 0.05, '#fff'); b('paint', -1.2, 1.2, 2.5, 3.05, z0, z1, '#e9edf0'); b('iron', -0.9, 0.9, 0.08, 0.35, z0 + 0.6, z1 - 0.6, '#fff');
      for (let i = 0; i <= 7; i++) b('paint', -1.21, 1.21, 1.3, 2.5, z0 + i * 1.98, z0 + i * 1.98 + 0.14, '#dfe4e8'); [-0.6, 0.6].forEach(a => S.geo('lamp', SPH, mx(x + a, 0.8, z1 + 0.02, 0, 0.13, 0.13, 0.05))); }
    { const x = -15.6, z = -67; S.box('ashlar', x - 1.5, x + 1.2, 0, 0.18, z - 4, z + 4, '#cfc8ba', 1.6); [-3.6, 0, 3.6].forEach(q => S.geo('steel', CYL6, mx(x - 1.1, 1.4, z + q, 0, 0.06, 2.6, 0.06)));
      S.box('paint', x - 1.5, x + 0.9, 2.65, 2.78, z - 4, z + 4, '#1f5fa8', 2); S.box('glass', x - 1.2, x - 1.16, 0.5, 2.3, z - 3.6, z + 3.6, '#fff', 2); S.box('wood', x - 0.95, x - 0.5, 0.55, 0.63, z - 3, z - 0.4, '#a5794c', 2); [-2.8, -0.6].forEach(q => S.box('iron', x - 0.8, x - 0.65, 0.18, 0.55, z + q - 0.04, z + q + 0.04, '#fff', 1)); }
    // güvenlik kamerası direği
    S.geo('steel', CYL6, mx(-11.4, 2.3, -61.5, 0, 0.06, 4.6, 0.06)); S.geo('paint', new THREE.BoxGeometry(0.3, 0.28, 0.6), mx(-11.7, 4.5, -61.8, 0.7, 1, 1, 1, 0.3), '#e5e7eb'); S.geo('iron', CYL, mx(-11.9, 4.42, -62.05, 0.7, 0.1, 0.12, 0.1, Math.PI / 2 + 0.3));
    // vapur
    { const x = -34, z = -68, hull = new THREE.Shape(); hull.moveTo(-10, 1.7); hull.lineTo(-9, 0); hull.lineTo(8.4, 0); hull.lineTo(11, 1.9); hull.lineTo(-10, 1.7);
      const g = new THREE.ExtrudeGeometry(hull, { depth: 4.4, bevelEnabled: false }); g.translate(0, 0, -2.2); S.geo('paint', g, mx(x, 0, z, Math.PI / 2), '#23262b');
      S.box('paint', x - 2.1, x + 2.1, 1.75, 3.9, z - 7.5, z + 8, '#f4f1e8', 2); S.box('glass', x - 2.13, x + 2.13, 2.4, 3.3, z - 7, z + 7.5, '#fff', 2); for (let i = 0; i < 9; i++) S.box('paint', x - 2.15, x + 2.15, 2.4, 3.3, z - 7 + i * 1.78, z - 6.65 + i * 1.78, '#f4f1e8', 2);
      S.box('wood', x - 2.3, x + 2.3, 3.9, 4.05, z - 8, z + 8.5, '#8a6540', 2); S.box('paint', x - 1.4, x + 1.4, 4.05, 5.7, z - 5.5, z - 1.5, '#f4f1e8', 2); S.box('glass', x - 1.43, x + 1.43, 4.7, 5.4, z - 5.53, z - 1.47, '#fff', 2);
      S.geo('paint', CYL, mx(x, 5.6, z + 1.8, 0, 0.75, 3, 0.75), '#e2b23a'); S.geo('paint', CYL, mx(x, 7.0, z + 1.8, 0, 0.78, 0.5, 0.78), '#1b1d20'); }
}

function camiYapi(S) {
    const st = '#efe6d2', tr2 = '#fbf5e6', X0 = 22, X1 = 35, H = 11, z0 = CZ - 6.8, z1 = CZ + 6.8;
    pave(S, 'granite', 8.9, 37, -100.5, -128.5, 0.03);
    // ana mekân: kesme taş küp, köşe kuleleri, her yüzde uzun kemerli pencereler
    S.box('ashlar', X0, X1, 0, H, z0, z1, st, 2.2); S.box('plain', X0 - 0.3, X1 + 0.3, H, H + 0.45, z0 - 0.3, z1 + 0.3, tr2, 2); S.box('plain', X0 - 0.15, X1 + 0.15, 7.2, 7.45, z0 - 0.15, z1 + 0.15, tr2, 2);
    [X0, X1].forEach(x => [z0, z1].forEach(z => { S.geo('ashlar', CYL, mx(x, 6.2, z, 0, 0.8, 12.4, 0.8), tr2); S.geo('lead', SPH, mx(x, 12.4, z, 0, 0.85, 0.95, 0.85), '#7d8a90'); S.geo('steel', CYL6, mx(x, 13.7, z, 0, 0.04, 0.9, 0.04)); }));
    const win = (x, y, z, ry, w, h) => { const o = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry)); S.geo('plain', new THREE.ShapeGeometry(arch(w + 0.5, h + 0.45)), mx(x + o.x * 0.03, y - 0.15, z + o.z * 0.03, ry), tr2); S.geo('glass', new THREE.ShapeGeometry(arch(w, h)), mx(x + o.x * 0.06, y, z + o.z * 0.06, ry)); };
    [-4, 0, 4].forEach(q => { [[(X0 + X1) / 2 + q, z1, 0], [(X0 + X1) / 2 + q, z0, Math.PI]].forEach(([x, z, r]) => { win(x, 1.6, z, r, 1.7, 4.9); win(x, 8, z, r, 1.5, 2.5); }); win(X0, 8, CZ + q, -Math.PI / 2, 1.5, 2.5); });
    // kasnak ve tek büyük kubbe
    const cx = (X0 + X1) / 2; S.geo('ashlar', new THREE.CylinderGeometry(6, 6.2, 2.1, 32), mx(cx, H + 1.4, CZ), st); S.geo('plain', new THREE.CylinderGeometry(6.35, 6.35, 0.3, 32), mx(cx, H + 2.5, CZ), tr2);
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; win(cx + Math.sin(a) * 6.1, H + 0.75, CZ + Math.cos(a) * 6.1, a, 0.75, 1.35); }
    S.geo('lead', new THREE.SphereGeometry(6, 36, 16, 0, 6.2832, 0, Math.PI / 2), mx(cx, H + 2.6, CZ, 0, 1, 0.82, 1), '#7d8a90'); S.geo('steel', CYL6, mx(cx, H + 8.2, CZ, 0, 0.07, 1.9, 0.07)); S.geo('steel', SPH, mx(cx, H + 7.9, CZ, 0, 0.22));
    // son cemaat yeri: basamak, beş kemer, kırmızı halı; içeri açılan büyük kapı
    const P0 = 16.6; S.box('ashlar', P0 - 0.5, X0, 0, 0.2, CZ - 8.4, CZ + 8.4, '#d8d0be', 1.6); S.box('ashlar', P0, X0, 0.2, 0.42, CZ - 8, CZ + 8, '#e2dac8', 1.6); S.box('cloth', P0 + 0.6, X0 - 0.02, 0.42, 0.45, CZ - 7.4, CZ + 7.4, '#9c2430', 2, 'Y');
    { const f = new THREE.Shape(); f.moveTo(-8, 0); f.lineTo(8, 0); f.lineTo(8, 5.6); f.lineTo(-8, 5.6); f.lineTo(-8, 0); for (let i = -2; i <= 2; i++) { const h = new THREE.Path(), r = 1.3, x = i * 3.12; h.moveTo(x - r, 0.01); h.lineTo(x - r, 3.1); h.absarc(x, 3.1, r, Math.PI, 0, true); h.lineTo(x + r, 0.01); h.lineTo(x - r, 0.01); f.holes.push(h); }
      const g = new THREE.ExtrudeGeometry(f, { depth: 0.45, bevelEnabled: false, curveSegments: 10 }); S.geo('plain', g, mx(P0 + 0.45, 0.42, CZ, -Math.PI / 2), st); }
    S.box('lead', P0 - 0.25, X0, 6.0, 6.25, CZ - 8.3, CZ + 8.3, '#7d8a90', 2); S.box('plain', P0 - 0.12, X0, 5.75, 6.0, CZ - 8.15, CZ + 8.15, tr2, 2);
    S.geo('plain', new THREE.ShapeGeometry(arch(3.2, 4.8)), mx(X0 - 0.03, 0.42, CZ, -Math.PI / 2), tr2); S.geo('iron', new THREE.ShapeGeometry(arch(2.5, 4.3)), mx(X0 - 0.06, 0.42, CZ, -Math.PI / 2)); [-3.1, 0, 3.1].forEach(q => S.geo('lamp', SPH, mx(19.3, 4.6, CZ + q, 0, 0.17)));
    // iki ince minare
    [-1, 1].forEach(s => { const x = 19.4, z = CZ + s * 9.9, c = (r0, r1, y0, y1, k, col) => S.geo(k, new THREE.CylinderGeometry(r1, r0, y1 - y0, 18), mx(x, (y0 + y1) / 2, z), col);
        S.box('ashlar', x - 1.05, x + 1.05, 0, 4.2, z - 1.05, z + 1.05, st, 1.6); c(1.05, 0.62, 4.2, 5.2, 'plain', tr2); c(0.62, 0.55, 5.2, 16.5, 'plain', st); c(0.6, 1.08, 16.5, 17.3, 'plain', tr2); c(1.1, 1.1, 17.3, 18.1, 'plain', tr2); c(0.5, 0.47, 18.1, 21, 'plain', st); c(0.62, 0.62, 21, 21.2, 'plain', tr2); S.geo('lead', CONE, mx(x, 23, z, 0, 0.62, 3.6, 0.62), '#7d8a90'); S.geo('steel', CYL6, mx(x, 25.2, z, 0, 0.035, 1, 0.035)); });
}

// ------------------------------------------------------------------ PANO: solda iddia (televizyon), sağda kayıt ya da tanık
function board(scene, x, z, ry, L, R) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    const t = canvasTex(1024, 384, (c, W, H) => {
        c.fillStyle = '#0b0f16'; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle';
        [L, R].forEach((q, i) => {
            const X = 12 + i * 506, w = 494; c.save(); c.beginPath(); c.rect(X, 12, w, H - 24); c.clip(); c.translate(X, 12);
            q.draw(c, w, H - 24);
            c.fillStyle = q.bg; c.fillRect(0, 0, w, 58); c.fillStyle = '#fff'; fitText(c, q.head, w / 2, 32, w - 30, 40);
            c.fillStyle = 'rgba(8,12,20,.88)'; c.fillRect(0, H - 24 - 112, w, 112); c.fillStyle = q.col; q.lines.forEach((l, k) => fitText(c, l, w / 2, H - 24 - 80 + k * 50, w - 28, 42)); c.restore();
        });
    });
    const b = new Batch(), I = mat4(0, 0, 0); [-2.9, 2.9].forEach(a => b.box(I, 0.16, 4.8, 0.16, '#374151', a, 2.4, -0.12)); b.box(I, 7.3, 2.85, 0.16, '#111827', 0, 3.65, -0.1); g.add(b.mesh());
    const s = new THREE.Mesh(new THREE.PlaneGeometry(7.1, 2.66), new THREE.MeshBasicMaterial({ map: t })); s.position.set(0, 3.65, 0.01); g.add(s);
    return g;
}
// anlatılan (hiç görülmeyen) kalabalık: yalnız stüdyo çizimi olarak vardır
const cizimSaldiri = (c, w, h) => {
    const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#7f1d1d'); q.addColorStop(1, '#1f0a0a'); c.fillStyle = q; c.fillRect(0, 0, w, h);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9 - r; i++) { const x = 34 + r * 26 + i * 54, y = 120 + r * 34; c.fillStyle = ['#4a1515', '#33100f', '#1c0909'][r]; c.beginPath(); c.arc(x, y, 14, 0, 7); c.fill(); c.fillRect(x - 17, y + 13, 34, 90); c.fillRect(x + 12, y - 22, 9, 46); }
    c.fillStyle = '#fecaca'; c.font = 'bold 150px Impact, Arial'; c.fillText('?', w / 2, 158);
};
const cizimKamera = (c, w, h) => {
    c.fillStyle = '#5b6662'; c.fillRect(0, 0, w, h); c.fillStyle = '#7f8b86'; c.beginPath(); c.moveTo(0, h); c.lineTo(w * 0.36, 90); c.lineTo(w * 0.72, 90); c.lineTo(w, h); c.fill();
    c.fillStyle = '#39423f'; c.fillRect(56, 104, 150, 10); [62, 128, 194].forEach(x => c.fillRect(x, 112, 6, 92)); c.fillStyle = '#2a312f'; [[250, 150], [318, 132], [400, 168]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill(); c.fillRect(x - 8, y + 8, 16, 38); });   // durak ve sıradan yolcular
    for (let y = 0; y < h; y += 5) { c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(0, y, w, 2); }
    c.textAlign = 'left'; c.fillStyle = '#e5f3ec'; c.font = 'bold 21px monospace'; c.fillText('CAM 1  01.06.2013', 16, 80); c.fillStyle = '#ef4444'; c.beginPath(); c.arc(w - 24, 80, 9, 0, 7); c.fill(); c.textAlign = 'center';
};
const cizimStudyo = (c, w, h) => {
    const q = c.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#7f1d1d'); q.addColorStop(1, '#1e293b'); c.fillStyle = q; c.fillRect(0, 0, w, h);
    c.fillStyle = '#d9a27c'; c.beginPath(); c.arc(w / 2, 122, 30, 0, 7); c.fill(); c.fillStyle = '#111827'; c.fillRect(w / 2 - 52, 152, 104, 100); c.fillStyle = '#292524'; c.fillRect(w / 2 - 31, 90, 62, 16); c.fillStyle = '#e5e7eb'; c.fillRect(w / 2 - 130, 212, 260, 40);
};
const cizimCami = (c, w, h) => {
    c.fillStyle = '#134e4a'; c.fillRect(0, 0, w, h); c.fillStyle = '#5eead4'; c.beginPath(); c.arc(w / 2, 190, 74, Math.PI, 0); c.fill(); c.fillRect(w / 2 - 92, 188, 184, 70); [-128, 116].forEach(a => { c.fillRect(w / 2 + a, 104, 12, 160); c.beginPath(); c.moveTo(w / 2 + a - 3, 106); c.lineTo(w / 2 + a + 6, 74); c.lineTo(w / 2 + a + 15, 106); c.fill(); });
    c.fillStyle = '#134e4a'; c.beginPath(); c.arc(w / 2, 222, 20, Math.PI, 0); c.fill(); c.fillRect(w / 2 - 20, 220, 40, 40);
};

// ------------------------------------------------------------------ İNSANLAR
const COUGH = k => ({ hip: 0.84, tilt: 0.3, thigh: 0, knee: 0, thL: k ? -0.75 : 0.5, thR: k ? 0.5 : -0.75, knL: k ? 0.3 : 0.9, knR: k ? 0.9 : 0.3, armL: [k ? 0.7 : -0.6, 0.1], armR: [-2.1, 0.5] });   // koşar, ağzını kapatır
const CARE = { hip: 0.4, tilt: 0.45, thigh: -1.45, knee: 2.9, armL: [-1.1, 0.1], armR: [-1.1, -0.1] };   // diz çökmüş, eğilmiş

export function sideStories(scene, W) {
    const n0 = CROWDS.length;
    const K = new THREE.Group(), C = new THREE.Group(); scene.add(K, C);
    kabatas(K, W); cami(C, W);
    CROWDS.length = n0;   // bekleyen anne, yaralılar, gönüllüler hedef olmasın (halk.js yalnız CROWDS'takileri vurur)
    (W.cull = W.cull || []).push({ o: K, x: -14, z: KZ, far: 78 }, { o: C, x: 16, z: CZ, far: 78 });
    // yanından ilk geçişte bir kez kısa bilgi (başka bir yazı ekrandaysa bekler)
    const notes = [[KZ + 7, '📺 KABATAŞ, 1 HAZİRAN 2013: Saldırı iddia edildi. İncelenen kayıtlarda iz bulunamadı.'], [CZ + 7, '🕌 DOLMABAHÇE, 2 HAZİRAN 2013: Gazdan kaçanlar camiye sığındı, cami revir oldu.']];
    W.movers.push(() => {
        if (!notes.length || G.state !== 'play' || G.rush || !G.player) return;
        const z = G.player.pos.z, i = notes.findIndex(n => z < n[0] && z > n[0] - 24); if (i < 0) return;
        const el = document.getElementById('toast'); if (el && el.classList.contains('on')) return;
        toast(tr(notes.splice(i, 1)[0][1]), 5200, '#e0f2fe');
    });
}

function kabatas(g, W) {
    const s1 = signBoard('KABATAŞ', '#f8fafc', '#1f5fa8', 3.4, 0.7); s1.position.set(-14.62, 3.2, KZ); s1.rotation.y = Math.PI / 2; g.add(s1);
    const s3 = signBoard('KABATAŞ', '#f8fafc', '#1f5fa8', 2.3, 0.6); s3.position.set(-15.9, 3.15, KZ + 4.05); g.add(s3);
    const s2 = signBoard('KABATAŞ İSKELESİ', '#f8fafc', '#14532d', 4.6, 0.6); s2.position.set(-18.65, 3.0, -56.5); s2.rotation.y = Math.PI / 2; g.add(s2);
    board(g, -13.2, -79.5, 0.62, { head: 'İDDİA', bg: '#b91c1c', col: '#fecaca', lines: ['70-100 KİŞİ SALDIRDI!', 'DERİ PANTOLONLU, ELDİVENLİ'], draw: cizimSaldiri }, { head: 'KAMERA KAYDI', bg: '#0f766e', col: '#bbf7d0', lines: ['KAYITTA SALDIRI', 'GÖRÜLMEDİ'], draw: cizimKamera });
    // bebek arabasıyla sakin sakin bekleyen anne
    const b = new Batch(), M = mat4(-12.9, 0, -64.2, 0.9);
    crowd(g, [{ shirt: '#5b6f8c', skirt: '#374151', scarf: '#a78bba', x: -13.55, z: -64.7, yaw: 0.9, pose: { hip: 0.86, tilt: 0.04, thigh: 0, knee: 0, armL: [-0.95, 0], armR: [-0.95, 0] } }]);
    b.box(M, 0.46, 0.3, 0.74, '#1e3a8a', 0, 0.68, 0); b.box(M, 0.48, 0.34, 0.3, '#1d4ed8', 0, 0.95, 0.22); b.box(M, 0.36, 0.06, 0.4, '#f8fafc', 0, 0.85, -0.12); b.box(M, 0.5, 0.05, 0.05, '#111827', 0, 1.0, -0.5); [-0.22, 0.22].forEach(x => { b.box(M, 0.03, 0.5, 0.03, '#9ca3af', x, 0.85, -0.42, -0.5); [-0.28, 0.28].forEach(z => { b.box(M, 0.03, 0.4, 0.03, '#9ca3af', x, 0.36, z); b.box(M, 0.06, 0.24, 0.24, '#111827', x, 0.13, z); }); }); g.add(b.mesh());
    // sıradan yolcular
    poseCycle(g, W, [[-14.6, -69, 1.6], [-14.4, -70.2, 1.2], [-17.6, -61, 2.6], [-12.2, -58, 0.4], [-20.5, -62.5, -1.2]].map(([x, z, yaw], i) => ({ ...looks.man(), x, z, yaw, hold: i % 2 ? HOLD.phone : null })), [o => o.hold ? 'phone' : 'stand', 'stand'], [3, 1.6]);
    // muhabir, kameraman ve soran biri
    const rep = { ...looks.press(), x: -10.8, z: -73.5, yaw: 0.5, hold: HOLD.mic }, cam = { ...looks.press(), x: -9.9, z: -71.7, yaw: 0.5 + Math.PI, hold: HOLD.camera }, ask = { ...looks.man(), x: -12.6, z: -72.6, yaw: 1.9 };
    poseCycle(g, W, [rep, cam, ask], [o => o === rep ? 'mic' : o === cam ? 'camera' : 'stand', o => o === rep ? 'mic' : o === cam ? 'camera' : 'open'], [3, 2]);
    const r = { x: -10.8, y: 2.5, z: -73.5 }, a = { x: -12.6, y: 2.9, z: -72.6 }, y = { x: -14.5, y: 2.5, z: -69.4 };
    bubbleTalk(g, W, [[r, 'SON DAKİKA: 100 KİŞİ SALDIRDI!', 2.6], [a, 'Görüntüsü nerede?', 2], [r, 'YAKINDA YAYINLAYACAĞIZ!', 2.2], [y, 'Buradaydık, öyle bir şey görmedik.', 2.6]], { gap: 0.5, near: 26 });
    // kameranın kayıt ışığı
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff2a2a' })); led.position.set(-11.5, 4.72, -61.65); g.add(led);
    W.movers.push((dt, t) => { led.visible = t % 1.2 < 0.6; });
}

function cami(g, W) {
    const s1 = signBoard('DOLMABAHÇE CAMİİ', '#f0dca4', '#17402a', 5, 0.62); s1.position.set(16.1, 5.4, CZ); s1.rotation.y = -Math.PI / 2; g.add(s1);
    const s2 = signBoard('✚ REVİR', '#ffffff', '#15803d', 2.4, 0.7); s2.position.set(15.3, 2.55, CZ + 7.2); s2.rotation.y = -0.75; g.add(s2);
    board(g, 13.4, -125.4, -0.62, { head: 'İDDİA', bg: '#b91c1c', col: '#fecaca', lines: ['AYAKKABIYLA GİRDİLER,', 'İÇKİ İÇTİLER!'], draw: cizimStudyo }, { head: 'CAMİNİN MÜEZZİNİ', bg: '#0f766e', col: '#bbf7d0', lines: ['ALKOL ALAN BİRİNİ', 'GÖRMEDİM'], draw: cizimCami });
    const b = new Batch(), I = mat4(0, 0, 0); [-0.9, 0.9].forEach(q => b.box(mat4(15.3, 0, CZ + 7.2, -0.75), 0.07, 2.9, 0.07, '#57534e', q, 1.45, -0.05));
    // yaralılar halının üstünde, battaniyede; yanlarında gönüllü sağlıkçılar
    const beds = [[18.6, -6.2], [18.6, -3.1], [18.6, 3.1], [18.6, 6.2], [13.4, 3.4]], lie = [], care = [];
    beds.forEach(([x, dz], i) => {
        const y = x > 16 ? 0.45 : 0.04, z = CZ + dz; b.box(I, 2.1, 0.07, 0.95, ['#93c5fd', '#fde68a', '#bbf7d0', '#fecaca', '#ddd6fe'][i], x, y + 0.04, z); b.box(I, 0.3, 0.12, 0.6, '#f8fafc', x + 0.85, y + 0.12, z);
        lie.push({ ...looks.man(), beard: null, x: x - 0.85, y: y + 0.2, z, yaw: -Math.PI / 2, pitch: -Math.PI / 2, pose: { hip: 0.86, tilt: 0, thigh: 0, knee: 0, armL: [0, 0.15], armR: [i % 2 ? -0.5 : 0, -0.15] } });
        care.push({ ...(i % 2 ? looks.woman() : looks.man()), jacket: '#f8fafc', x: x + 0.1, y, z: z + 0.95, yaw: Math.PI });
        b.box(I, 0.42, 0.26, 0.28, '#f8fafc', x - 0.75, y + 0.15, z + 0.85); b.box(I, 0.2, 0.05, 0.02, '#16a34a', x - 0.75, y + 0.17, z + 1.0); b.box(I, 0.05, 0.18, 0.02, '#16a34a', x - 0.75, y + 0.17, z + 1.0);
    });
    crowd(g, lie); poseCycle(g, W, care, [CARE, { ...CARE, tilt: 0.25, armR: [-0.7, -0.2] }], [1.6, 1.1]);
    // kapıda çıkarılmış ayakkabılar
    for (let i = 0; i < 18; i++) [-0.07, 0.07].forEach(q => b.box(I, 0.27, 0.1, 0.1, ['#1c1917', '#78350f', '#e5e7eb', '#1e3a8a', '#7f1d1d'][i % 5], 15.75 + (i % 2) * 0.32 - 0.1, 0.09, CZ - 5.6 + Math.floor(i / 2) * 0.52 + q + (i > 9 ? 2.2 : 0)));
    // su ve limon kolisi
    b.box(I, 0.7, 0.4, 0.5, '#a16207', 12.2, 0.2, CZ - 4.4); for (let i = 0; i < 6; i++) b.box(I, 0.09, 0.3, 0.09, '#bae6fd', 12.0 + (i % 3) * 0.2, 0.52, CZ - 4.5 + Math.floor(i / 3) * 0.2);
    g.add(b.mesh());
    // müezzin kapıda yol gösterir
    const mu = { jacket: '#1f2937', shirt: '#f8fafc', skirt: '#1f2937', cap: '#f8fafc', hair: null, x: 14.3, z: CZ - 1.9, yaw: -Math.PI / 2 + 0.5 };
    poseCycle(g, W, [mu], ['open', 'point', 'stand'], [2.4, 1.4, 1.6]);
    poseCycle(g, W, [[12.4, 6.2, 2.4], [11.8, 5.2, 1.4], [12.6, -5.6, 0.6]].map(([x, dz, yaw]) => ({ ...looks.woman(), x, z: CZ + dz, yaw, hold: HOLD.cup })), ['mic', 'stand'], [2, 2]);
    bubbleTalk(g, W, [[{ x: 12, y: 2.5, z: CZ + 11 }, 'Gaz! Camiye, camiye!', 2], [{ x: 14.3, y: 2.6, z: CZ - 1.9 }, 'Gelin, yaralıları içeri alın!', 2.4], [{ x: 13.4, y: 2.2, z: CZ + 3.8 }, 'Su ve limon getirin!', 2], [{ x: 14.3, y: 2.6, z: CZ - 1.9 }, 'Camiye girenlerin arasında alkol alan birini görmedim.', 3.4]], { gap: 0.5, near: 28 });
    // gazdan kaçanlar: bulutun içinden çıkar, basamağı çıkar, kapıdan girer
    const path = [[11.2, -101.2, 0.03], [14.2, -109.5, 0.03], [16.4, -112.6, 0.42], [21.7, CZ, 0.45]], len = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1])), sum = len.reduce((a, q) => a + q, 0);
    for (let k = 0; k < 4; k++) {
        const who = { ...(k === 2 ? looks.woman() : looks.man()), skirt: null, skin: SKINS[k], x: 0, z: 0, yaw: 0 }, o = new THREE.Group(); g.add(o);
        const m = [0, 1].map(j => crowd(o, [{ ...who, pose: COUGH(j) }]));   // giysiler iki pozda aynı kalsın diye önce seçildi
        W.movers.push((dt, t) => {
            let d = ((t * 3.1 + k * 4.6 + (k % 2) * 0.9) % (sum + 5)); o.visible = d < sum; if (!o.visible) return;
            let i = 0; while (i < len.length - 1 && d > len[i]) d -= len[i++]; const f = Math.min(1, d / len[i]), a = path[i], b2 = path[i + 1];
            o.position.set(a[0] + (b2[0] - a[0]) * f, a[2] + (b2[2] - a[2]) * f, a[1] + (b2[1] - a[1]) * f); o.rotation.y = Math.atan2(b2[0] - a[0], b2[1] - a[1]);
            const s = Math.floor(t * 5 + k) % 2; m[0].visible = !s; m[1].visible = !!s;
        });
    }
}
