// HIRHIZ 3D: efektler
// - pixelfx resim dizileri (../resimler/fx, MIT) kameraya dönük düz levha olarak oynatılır
// - köşeli piksel parçacıklar (küçük küpler), uçan yazılar, kamera sarsıntısı
import * as THREE from '../vendor/three.module.min.js';
import { textSprite, disposeSprite, rand } from './util.js?v=1.46';
import { G } from './state.js?v=1.46';
import { input } from './input.js?v=1.46';

let scene = null;
const SHEETS = window.FX_SHEETS || {};
const TEX = {};
export function initFx(sc) {
    scene = sc;
    const loader = new THREE.TextureLoader();
    for (const name in SHEETS) {
        if (TEX[name]) continue;   // bir kez yüklenir, bütün bölümlerde aynısı
        const t = loader.load(`../resimler/fx/${name}.png?v=42`);
        t.colorSpace = THREE.SRGBColorSpace;
        t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
        TEX[name] = t;
    }
}

// --- RESİM DİZİSİ EFEKTLERİ ---
const sheetFx = [];
const PX = 0.012;   // bir pikselin dünyadaki boyu (metre)
// pos: efektin dayanak noktası (çoğunda ayak/zemin); scale: büyütme
export function spawnFx(name, pos, scale = 1, delay = 0) {
    const S = SHEETS[name]; if (!S || !TEX[name]) return;
    if (sheetFx.length > 20) killSheet(sheetFx[0]);
    const tex = TEX[name].clone();
    tex.repeat.set(1 / S.cols, 1 / Math.ceil(S.n / S.cols));
    tex.needsUpdate = true;
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    const w = S.w * PX * scale, h = S.h * PX * scale;
    m.scale.set(w, h, 1);
    m.center.set(S.px / S.w, 1 - S.py / S.h);
    m.position.copy(pos);
    m.renderOrder = 6;
    m.visible = false;
    scene.add(m);
    sheetFx.push({ m, tex, S, t: -delay });
}
function killSheet(f) {
    scene.remove(f.m); f.tex.dispose(); f.m.material.dispose();
    sheetFx.splice(sheetFx.indexOf(f), 1);
}

// --- KÜP PARÇACIKLAR ---
const CUBE = new THREE.BoxGeometry(1, 1, 1);
const parts = [];
const partMats = new Map();
function partMat(color) {
    if (!partMats.has(color)) partMats.set(color, new THREE.MeshBasicMaterial({ color, transparent: true }));
    return partMats.get(color);
}
export function burst(pos, { n = 8, color = '#e7e5e4', speed = 3, up = 3, size = 0.12, life = 0.6, gravity = 12 } = {}) {
    for (let i = 0; i < n; i++) {
        if (parts.length > 160) { const p = parts.shift(); scene.remove(p.m); }
        const m = new THREE.Mesh(CUBE, partMat(Array.isArray(color) ? color[i % color.length] : color));
        const s = size * rand(0.6, 1.3);
        m.scale.setScalar(s); m.position.copy(pos);
        const a = Math.random() * Math.PI * 2, v = speed * rand(0.4, 1);
        scene.add(m);
        parts.push({ m, vx: Math.cos(a) * v, vy: up * rand(0.5, 1.2), vz: Math.sin(a) * v, life, max: life, g: gravity, s });
    }
}

// --- UÇAN YAZILAR ---
const texts = [];
export function floatText(text, pos, color = '#fde047', size = 0.42, life = 1.1) {
    const s = textSprite(text, { color, bg: null, stroke: '#111827', size: 56, height: size });
    s.position.copy(pos);
    scene.add(s);
    texts.push({ s, life, max: life });
}

// --- KAMERA SARSINTISI (travma: karesi kadar sarsar, hızla söner) ---
export const shake = { trauma: 0, on: true };
try { shake.on = localStorage.getItem('hirhizShake') !== '0'; } catch (e) {}
export function addTrauma(t) { if (shake.on) shake.trauma = Math.min(1, shake.trauma + t); if (t >= 0.12) buzz(t); }
// Titreşim: telefon (navigator.vibrate) ve oyun kolu. Sarsıntıyla aynı anlarda, gücü kadar; ayarlardan kapanır (settings.js)
export const haptic = { on: true };
let buzzT = 0;
export function buzz(t) {
    const now = performance.now(); if (!haptic.on || now - buzzT < 90) return;   // üst üste binip sürekli titremesin
    buzzT = now;
    const ms = Math.round(18 + Math.min(1, t) * 110);
    try {
        if (input.pad) { const g = navigator.getGamepads()[input.padAt]; if (g && g.vibrationActuator && g.vibrationActuator.playEffect) g.vibrationActuator.playEffect('dual-rumble', { duration: ms * 1.6, strongMagnitude: Math.min(1, t), weakMagnitude: Math.min(1, t * 1.3) }).catch(() => {}); }
        else if (input.touch && navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(ms);   // tarayıcı ilk dokunuştan önce izin vermez
    } catch (e) {}
}
// Donma: üst üste gelen vuruşlarda uzun olan kazanır (kısa olan uzunu kesmez)
export function hitStop(t) { G.hitStop = Math.max(G.hitStop || 0, t); }

// --- VURUŞ HİSSİ (juice) ---
// Kamera yakınlaşması (FOV darbesi): main.js uygular, gerçek zamanla söner
export const punch = { v: 0 };
// Beyaz parlama: modelin bütün parçaları bir anlığına beyaz boyanır (malzemeler paylaşımlı, o yüzden geçici olarak değiştirilir)
const WHITE = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const flashes = new Map();   // root → { t, saved: [[mesh, material], ...] }
export function flashModel(root, t = 0.07) {
    if (!root) return;
    const f = flashes.get(root);
    if (f) { f.t = Math.max(f.t, t); return; }
    const saved = [];
    root.traverse(o => { if (o.isMesh && o.visible && o.material && !Array.isArray(o.material) && !o.material.transparent && o.material !== WHITE) { saved.push([o, o.material]); o.material = WHITE; } });
    flashes.set(root, { t, saved });
}
function endFlashes() { for (const f of flashes.values()) f.saved.forEach(([o, m]) => o.material = m); flashes.clear(); }
// Yere yayılan şok halkası (büyük vuruş)
const RING_GEO = new THREE.RingGeometry(0.82, 1, 32).rotateX(-Math.PI / 2);
const rings = [];
export function groundRing(pos, { r = 3, color = '#fde68a', life = 0.35 } = {}) {
    const m = new THREE.Mesh(RING_GEO, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false }));
    m.position.copy(pos); m.position.y += 0.06; m.renderOrder = 5;
    scene.add(m); rings.push({ m, t: 0, life, r });
}
// Vurulanın geri sekmesi: gövdenin üstüne bir ara grup eklenir, vuruş yönünde kayar ve eğilir, yaylanıp geri gelir
const recoils = new Set();
export function recoil(m, fromPos, toPos, amt = 1) {
    if (!m || !m.root || !m.body) return;
    if (!m.recoil) {
        const g = new THREE.Group();
        m.root.remove(m.body); g.add(m.body); m.root.add(g); m.recoil = g;
    }
    const dx = toPos.x - fromPos.x, dz = toPos.z - fromPos.z, d = Math.hypot(dx, dz) || 1;
    const yaw = m.root.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw);
    // dünyadaki itme yönünü modelin yerel eksenine çevir
    m.rcX = (dx * c - dz * s) / d; m.rcZ = (dx * s + dz * c) / d;
    m.rcT = 0; m.rcA = amt;
    recoils.add(m);
}
// Darbe: tek çağrıyla bütün geri bildirim (kademe: small / medium / large)
// opt: { model: vurulanın modeli (parlama + geri sekme), from: vuranın konumu, colors }
const TIERS = {
    small:  { trauma: 0.06, stop: 0,    parts: 4,  flash: 0.05, rec: 0.45, punch: 0 },
    medium: { trauma: 0.22, stop: 0.06, parts: 9,  flash: 0.08, rec: 1,    punch: 0.35 },
    large:  { trauma: 0.5,  stop: 0.12, parts: 24, flash: 0.11, rec: 1.6,  punch: 1 }
};
export function impact(tier, pos, { model = null, from = null, colors = ['#fde047', '#f8fafc', '#fb923c'], ground = null } = {}) {
    const T = TIERS[tier] || TIERS.medium;
    addTrauma(T.trauma);
    if (T.stop) hitStop(T.stop);
    if (T.punch) punch.v = Math.max(punch.v, T.punch);
    burst(pos, { n: T.parts, color: colors, speed: tier === 'large' ? 6 : 3.5, up: tier === 'large' ? 5 : 3.5, size: tier === 'large' ? 0.14 : 0.11 });
    if (tier !== 'small') spawnFx(tier === 'large' ? 'pow' : 'hit', pos, tier === 'large' ? 1.5 : 1.1);
    if (tier === 'large') groundRing(ground || pos.clone().setY(pos.y - 1.1), { r: 3.2 });
    if (model) {
        flashModel(model.root, T.flash);
        if (from) recoil(model, from, pos, T.rec);
    }
}
// Canavar vuruşu: beyaz parlama; ağır vuruşta (balyoz/zıplama) donma + kamera yakınlaşması
export function bossHit(b, heavy = true) {
    flashModel(b && b.m && b.m.root, heavy ? 0.09 : 0.05);
    if (heavy) { hitStop(0.1); punch.v = Math.max(punch.v, 0.6); }
}
// Gerçek zamanlı güncelleme (donma sırasında da çalışır): sarsıntı söner, parlama biter, FOV darbesi söner
export function updateJuiceReal(dt) {
    shake.trauma = Math.max(0, shake.trauma - dt * 1.6);
    punch.v = Math.max(0, punch.v - dt * 5);
    for (const [root, f] of flashes) {
        f.t -= dt;
        if (f.t <= 0) { f.saved.forEach(([o, m]) => o.material = m); flashes.delete(root); }
    }
}
// Oyun zamanıyla: geri sekme (donmada kıpırdamaz → vuruş anı donuk poz olarak görünür)
export function updateRecoils(dt) {
    for (const m of recoils) {
        m.rcT += dt;
        const t = m.rcT, g = m.recoil;
        if (t > 0.5 || !g) { if (g) { g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); } recoils.delete(m); continue; }
        // sönümlü yay: hemen geri savrulur, hafifçe aşar, yerine oturur
        const k = Math.exp(-9 * t) * Math.cos(t * 16) * m.rcA;
        g.position.set(m.rcX * 0.28 * k, 0, m.rcZ * 0.28 * k);
        g.rotation.set(m.rcZ * 0.32 * k, 0, -m.rcX * 0.32 * k);
    }
}

export function updateFx(dt) {
    for (let i = sheetFx.length - 1; i >= 0; i--) {
        const f = sheetFx[i]; f.t += dt;
        if (f.t < 0) continue;
        const k = Math.floor(f.t * f.S.fps);
        if (k >= f.S.n) { killSheet(f); continue; }
        const rows = Math.ceil(f.S.n / f.S.cols);
        f.tex.offset.set((k % f.S.cols) / f.S.cols, 1 - (Math.floor(k / f.S.cols) + 1) / rows);
        f.m.visible = true;
    }
    for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]; p.life -= dt;
        if (p.life <= 0) { scene.remove(p.m); parts.splice(i, 1); continue; }
        p.vy -= p.g * dt;
        p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
        if (p.m.position.y < 0.05 && p.vy < 0 && p.m.position.y > -0.5) { p.m.position.y = 0.05; p.vy *= -0.3; p.vx *= 0.6; p.vz *= 0.6; }
        p.m.scale.setScalar(p.s * Math.min(1, p.life / p.max * 2));
    }
    for (let i = texts.length - 1; i >= 0; i--) {
        const t = texts[i]; t.life -= dt;
        if (t.life <= 0) { scene.remove(t.s); disposeSprite(t.s); texts.splice(i, 1); continue; }
        t.s.position.y += dt * 0.9;
        t.s.material.opacity = Math.min(1, t.life / t.max * 3);
    }
    for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i]; r.t += dt;
        const k = r.t / r.life;
        if (k >= 1) { scene.remove(r.m); r.m.material.dispose(); rings.splice(i, 1); continue; }
        const e = 1 - Math.pow(1 - k, 3);   // hızlı açılır, yavaşlar
        r.m.scale.setScalar(0.3 + e * r.r);
        r.m.material.opacity = 0.85 * (1 - k);
    }
}
export function clearFx() {
    rings.forEach(r => { scene.remove(r.m); r.m.material.dispose(); }); rings.length = 0;
    endFlashes(); punch.v = 0;
    for (const m of recoils) if (m.recoil) { m.recoil.position.set(0, 0, 0); m.recoil.rotation.set(0, 0, 0); }
    recoils.clear();
    while (sheetFx.length) killSheet(sheetFx[0]);
    parts.forEach(p => scene.remove(p.m)); parts.length = 0;
    texts.forEach(t => { scene.remove(t.s); disposeSprite(t.s); }); texts.length = 0;
    shake.trauma = 0;
}
