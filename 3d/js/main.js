// HIRHIZ 3D — ana döngü, kamera, ışık, bölüm yükleme, oyun akışı, menüler
import * as THREE from '../vendor/three.module.min.js';
import { G, DIFFS, diff, addScore, toast } from './state.js?v=1.43';
import { initInput, pollInput, consumePresses, clearAll, input, releasePointer } from './input.js?v=1.43';
import { buildWorld, updateWorld, ARENA, HW, makeBag, makeItem, START_Z } from './world.js?v=1.43';
import { lookOff, rebakeStatic } from './look.js?v=1.43';
import { updatePowers, applyPower, POWER_MAKERS } from './powerups.js?v=1.43';
import { updateStreets, resetStreets } from './streets.js?v=1.43';
import { createPlayer, resetPlayer, updatePlayer, updateHearts, addCollected, faceCamera, hurtPlayer } from './player.js?v=1.43';
import { spawnEnemies, clearEnemies, updateEnemies, hammerHit, throwAmmo } from './enemies.js?v=1.43';
import { updateHazards, clearHazards } from './hazards.js?v=1.43';
import { updateBoss, removeBoss } from './boss_core.js?v=1.43';
import { updateNeckBombs, clearNeckBombs } from './abiler.js?v=1.43';
import { toggleGorilla, setGorilla, updateGorilla, throwBanana } from './gorilla.js?v=1.43';
import { initFx, updateFx, clearFx, spawnFx, burst, floatText, shake, addTrauma, punch, updateJuiceReal, updateRecoils } from './fx.js?v=1.43';
import { unlockAudio, playSfx, playMusic, stopMusic, isMuted, setMuted, stopShouts } from './audio.js?v=1.43';
import { damp, angDiff, clamp, canvasTex } from './util.js?v=1.43';
import { initGrenades, updateGrenades, clearGrenades, resetGrenadeStock } from './grenade.js?v=1.43';
import { clearHalk, resetHalk, updateHalk, halkTargets, halkBoxes } from './halk.js?v=1.43';
import { groundAt } from './physics.js?v=1.43';
import { warm, warmUp, painted, skyReady } from './yukle.js?v=1.43';
import { playLevelStory, storyOpen } from './story3d.js?v=1.43';
import { initNet, updateNet, netEvent, netOn, netSceneChanged, netBeforeDispose, partnerDead, partnerPos, partnerHere, closeNet, coopNow } from './net.js?v=1.43';
import { isGuest } from './enemies.js?v=1.43';
import { achEvent, achList } from './achievements.js?v=1.43';
import { makeRush, rushRecord, mmss } from './bossrush.js?v=1.43';
import { lbAfterWon, openRanking, closeRanking, rankingOpen } from './leaderboard.js?v=1.43';
import { tr, tf, lang, LANGS, LANG_NAMES, setLang, translateDom, numFmt } from './i18n.js?v=1.43';
import { LEVEL1 } from './level1.js?v=1.43';
import { LEVEL2 } from './level2.js?v=1.43';
import { LEVEL3 } from './level3.js?v=1.43';
import { LEVEL4 } from './level4.js?v=1.43';
import { LEVEL5 } from './level5.js?v=1.43';
import { LEVEL6 } from './level6.js?v=1.43';
import { LEVEL7 } from './level7.js?v=1.43';
import { LEVEL8 } from './level8.js?v=1.43';
import { LEVEL9 } from './level9.js?v=1.43';
import { LEVEL10 } from './level10.js?v=1.43';

// 1.41: 4. ve 5. bölüm yer değiştirdi; eski yıldız ve rekorlar bir kez yer değiştirir
try {
    if (!localStorage.getItem('hirhiz3dSwap45')) {
        for (const k of ['Stars', 'Best']) { const a = localStorage.getItem(`hirhiz3d${k}4`), b = localStorage.getItem(`hirhiz3d${k}5`), put = (n, v) => v === null ? localStorage.removeItem(`hirhiz3d${k}${n}`) : localStorage.setItem(`hirhiz3d${k}${n}`, v); put(4, b); put(5, a); }
        localStorage.setItem('hirhiz3dSwap45', '1');
    }
} catch (e) {}
// 1.42: 7. bölüm artık tahmin ve süreye göre puanlanır; eski sabit puan (50.000 × zorluk) bir kez yeni taban puana (20.000 × zorluk) çevrilir
try {
    if (!localStorage.getItem('hirhiz3dPuan7')) {
        const b = +localStorage.getItem('hirhiz3dBest7') || 0;
        if (b > 0) localStorage.setItem('hirhiz3dBest7', String(Math.round(b * 0.4)));
        localStorage.setItem('hirhiz3dPuan7', '1');
    }
} catch (e) {}
const LEVELS = { 1: LEVEL1, 2: LEVEL2, 3: LEVEL3, 4: LEVEL4, 5: LEVEL5, 6: LEVEL6, 7: LEVEL7, 8: LEVEL8, 9: LEVEL9, 10: LEVEL10 };
const MAX_LEVEL = 10;
// Bölüm kilidi: bir bölüm, öncekisi herhangi bir zorlukta bitirilince açılır (hirhiz3dStars{N} > 0). false: hepsi açık.
const KILIT = true;
const URLQ = new URLSearchParams(location.search);
// ?hepsi=1, test modu (?test=..., kilidi denemek için &kilit=1) ve misafir (seçimi ev sahibi yapar) için kilit yok
const lockOff = () => !KILIT || URLQ.get('hepsi') === '1' || (!!URLQ.get('test') && URLQ.get('kilit') !== '1') || isGuest();
const levelDone = id => getNumRaw(`hirhiz3dStars${id}`) > 0;
const isUnlocked = id => id === 1 || lockOff() || levelDone(id - 1) || levelDone(id);
const topDone = () => { let n = 0; for (let i = 1; i <= MAX_LEVEL; i++) if (levelDone(i)) n = i; return n; };   // bitirilen en yüksek bölüm (sıralama)
const topUnlocked = () => { let n = 1; while (n < MAX_LEVEL && isUnlocked(n + 1)) n++; return n; };
// Menüdeki toplam: yıldızlar ve bölümlerin en iyi hazinelerinin toplamı (dünya sıralaması da bunu kullanır)
function campaignTotals() {
    let stars = 0, best = 0;
    for (let i = 1; i <= MAX_LEVEL; i++) { stars += Math.min(3, getNumRaw(`hirhiz3dStars${i}`)); best += getNumRaw(`hirhiz3dBest${i}`); }
    return { stars, max: MAX_LEVEL * 3, best };
}
// Dünya sıralamasına giden bilgiler: toplam ve her bölümün kendi rekoru (leaderboard.js)
function lbProgress() {
    const best = {}, names = {};
    for (let i = 1; i <= MAX_LEVEL; i++) { best[i] = getNumRaw(`hirhiz3dBest${i}`); names[i] = tr(LEVELS[i].name); }
    return { total: campaignTotals().best, level: topDone(), best, names };
}
const $ = id => document.getElementById(id);
const START = new THREE.Vector3(0, 0, START_Z);   // mahallenin başı (world.js EXT_Z0)
const touchDevice = matchMedia('(pointer: coarse)').matches;

// --- GÖRÜNTÜ ---
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: devicePixelRatio < 2, powerPreference: 'high-performance' });
// Grafik kalitesi (menü: GRAFİK). Antialias renderer kurulurken verildiği için burada değişmez.
const QUALITY = {
    low: { name: 'DÜŞÜK', ratio: 1, shadow: 0, map: 0, fog: [30, 95], far: [36, 40, 45] },
    mid: { name: 'ORTA', ratio: 1.5, shadow: THREE.PCFShadowMap, map: 1024, fog: [40, 130], far: [48, 55, 60] },
    high: { name: 'YÜKSEK', ratio: 2, shadow: THREE.PCFSoftShadowMap, map: 2048, fog: [40, 130], far: [60, 70, 80] }
};
const qualityChosen = () => { try { return !!QUALITY[localStorage.getItem('hirhiz3dQuality')]; } catch (e) { return false; } };
let quality = (() => { try { const q = localStorage.getItem('hirhiz3dQuality'); if (QUALITY[q]) return q; } catch (e) {} return touchDevice ? 'mid' : 'high'; })();
const QL = () => QUALITY[quality];
const fogRange = () => G.level.fogRange || QL().fog;   // hq bölümler ufka kadar görünür
// Piksel oranı, gölge açık/kapalı ve türü; sahne varsa güneşin gölge haritası ve sis de
function applyQuality() {
    const q = QL(), sm = renderer.shadowMap, was = sm.enabled + ':' + sm.type;
    renderer.setPixelRatio(Math.min(devicePixelRatio, q.ratio));
    sm.enabled = !!q.shadow;
    if (q.shadow) sm.type = q.shadow;
    if (!scene) return;
    if (sun) {
        sun.castShadow = !!q.shadow;
        if (q.map && sun.shadow.mapSize.x !== q.map) {
            sun.shadow.mapSize.set(q.map, q.map);
            if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }   // yeni boyutta yeniden kurulur
        }
    }
    if (!G.level.mode && scene.fog) [scene.fog.near, scene.fog.far] = fogRange();   // uçuşun sisi kendine göre
    if (was !== sm.enabled + ':' + sm.type) {   // gölge açılıp kapanınca / türü değişince shader yeniden derlenmeli
        sm.needsUpdate = true;
        scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); });
    }
}
function setQuality(q, save = true) {
    if (!QUALITY[q]) return;
    quality = q;
    if (save) try { localStorage.setItem('hirhiz3dQuality', q); } catch (e) {}
    applyQuality();
}
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 150);
G.camera = camera; G.renderer = renderer;   // renderer: uçuş bölümü göğü dokuya çizer (canyon.js)
let scene = null, sun = null;
applyQuality();

let baseFov = 60;
function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    baseFov = w < h ? 75 : 60;   // dik tutulan telefonda biraz geniş açı
    camera.fov = baseFov;
    camera.updateProjectionMatrix();
}
addEventListener("resize", resize); resize();
addEventListener('orientationchange', () => setTimeout(resize, 350));   // iPhone yeni ölçüyü dönüş bitince verir
canvas.addEventListener('webglcontextlost', () => pause());
canvas.addEventListener('webglcontextrestored', () => setTimeout(rebakeStatic, 0));   // telefon grafik belleğini geri aldı: oyun görünmeden sürmesin
// Telefonda tam ekran ve yatay (2D'deki gibi). iPhone desteklemez: orada ana ekrana eklenince tam ekran açılır
function goFullscreenLandscape() {
    const el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!touchDevice || !req || document.fullscreenElement || document.webkitFullscreenElement) return;
    const lock = () => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} };
    try { const p = req.call(el, { navigationUI: 'hide' }); if (p && p.then) p.then(lock).catch(() => {}); else lock(); } catch (e) {}
}
initInput(canvas, () => G.state === "play");

// --- BÖLÜM YÜKLEME: her bölüm kendi sahnesini kurar (gökyüzü, ışık, dünya) ---
let player = null;
function loadLevel(id) {
    const L = LEVELS[id];
    if (scene) { clearEnemies(scene); removeBoss(scene); clearFx(); clearHazards(); clearGrenades(); if (G.outro) { G.outro.remove(); G.outro = null; } clearHalk(); disposeScene(scene); }
    G.bakes = T ? null : [];   // testte ön çizimler hemen yapılır; oyunda yukle.js derleme bitince yapar
    scene = new THREE.Scene();
    G.scene = scene; G.level = L;
    camera.clearViewOffset();   // 7. bölüm görüntüyü yana kaydırır (puzzle.js)
    camera.far = L.far || 150; camera.updateProjectionMatrix();
    lookOff();
    scene.background = canvasTex(4, 256, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, L.sky[0]); gr.addColorStop(0.55, L.sky[1]); gr.addColorStop(1, L.sky[2]);
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    scene.fog = new THREE.Fog(L.fog, ...fogRange());
    scene.add(new THREE.HemisphereLight(L.hemi[0], L.hemi[1], L.hemi[2]));
    sun = new THREE.DirectionalLight(L.sun[0], L.sun[1]);
    sun.castShadow = !!QL().shadow;
    const shMap = QL().map || 1024;
    sun.shadow.mapSize.set(shMap, shMap);
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70 });
    sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
    scene.add(sun, sun.target);
    initFx(scene); initGrenades(scene);
    // Özel bölümler (L.mode: 6 uçuş, 7 bulmaca) kendi dünyasını kurar, oyuncuyu, kamerayı ve akışı kendisi yönetir
    G.world = L.mode ? L.mode.build(scene, L) : buildWorld(scene, L);
    if (!player) player = createPlayer(scene); else scene.add(player.m.root);
    netSceneChanged(scene);   // çok oyunculu: arkadaşın karakteri de yeni sahneye
    document.body.classList.toggle('mode-flight', !!L.mode && L.mode.kind === 'flight');
    document.body.classList.toggle('mode-puzzle', !!L.mode && L.mode.kind === 'puzzle');
    $('b-bribe').innerHTML = `<b>□</b>${tr(L.ammoName)}`;
    $('collect-ico').textContent = L.collect.icon;
}
// Eski sahnenin GPU kaynaklarını bırak (oyuncu modeli yeni sahneye taşındığı için ona dokunulmaz)
function disposeScene(sc) {
    if (player) sc.remove(player.m.root);
    netBeforeDispose(sc);
    sc.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
        ms.forEach(m => { if (m.map && m.map.isCanvasTexture) m.map.dispose(); });
    });
    if (sc.background && sc.background.dispose) sc.background.dispose();
}

// --- KAMERA: oyuncunun arkasında, sürükleyerek döner; hareket ederken yavaşça arkaya geçer ---
const cam = { yaw: 0, pitch: 0.32, dist: 7.2, target: new THREE.Vector3(), idle: 0 };
const PITCH_MIN = -0.85, PITCH_MAX = 1.35;
function updateCamera(dt) {
    const p = G.player;
    if (G.level.mode) { G.level.mode.camera(camera, dt); input.camDX = input.camDY = 0; applyShake(); return; }
    const sens = input.pad ? 0.0028 : input.touch ? 0.0045 : 0.0028;   // kol: sağ çubuk zaten kare başına sabit piksel verir
    if (G.state === 'play' || G.state === 'dead') {
        cam.yaw -= input.camDX * sens;
        cam.pitch = clamp(cam.pitch + input.camDY * sens * 0.8, PITCH_MIN, PITCH_MAX);   // yukarıdaki nişancılara, aşağıdaki çukura bakabilsin
    }
    if (input.camDX || input.camDY) cam.idle = 0; else cam.idle += dt;
    input.camDX = input.camDY = 0;
    // Otomatik takip: bir süre kameraya dokunulmazsa, yürürken arkasına geçer (karşıya yürürken dönmez)
    const speed = Math.hypot(p.vel.x, p.vel.z);
    if (G.state === 'play' && cam.idle > 1.0 && speed > 2 && !p.shield) {
        const behind = p.facing + Math.PI, d = angDiff(cam.yaw, behind);
        if (Math.abs(d) < 2.3) cam.yaw += d * (1 - Math.exp(-1.4 * dt));
    }
    if (G.state === 'menu') cam.yaw += dt * 0.15;
    const want = G.boss && !G.boss.dead ? 9.5 : 7.2;
    cam.dist = damp(cam.dist, want * (cam.pitch < 0 ? 1 + cam.pitch * 0.45 : 1), 4, dt);   // yukarı bakarken kamera yaklaşır
    const tx = p.pos.x, ty = Math.max(p.pos.y, -2) + 1.6, tz = p.pos.z;
    cam.target.x = damp(cam.target.x, tx, 14, dt);
    cam.target.z = damp(cam.target.z, tz, 14, dt);
    cam.target.y = damp(cam.target.y, ty, 6, dt);
    const cp = Math.cos(cam.pitch);
    // Bilgisayarda omuz üstü kamera (karakter biraz solda, ortadaki nişangâh boş kalsın)
    cam.shoulder = damp(cam.shoulder || 0, input.touch ? 0.6 : 0.75, 6, dt);
    const sx = Math.cos(cam.yaw) * cam.shoulder, sz = -Math.sin(cam.yaw) * cam.shoulder;
    camera.position.set(
        cam.target.x + sx + Math.sin(cam.yaw) * cp * cam.dist,
        cam.target.y + Math.sin(cam.pitch) * cam.dist,
        cam.target.z + sz + Math.cos(cam.yaw) * cp * cam.dist);
    // Dağlık alanda yamaç araya girerse kamera karaktere yaklaşır
    if (G.world.terrain) {
        const c0 = cam.target, px = c0.x + sx, pz = c0.z + sz, dx = camera.position.x - px, dy = camera.position.y - c0.y, dz = camera.position.z - pz;
        let k = 0.2; while (k < 1 && c0.y + dy * (k + 0.05) > G.world.terrain(px + dx * (k + 0.05), pz + dz * (k + 0.05)) + 0.5) k += 0.05;
        k = Math.min(1, k); cam.near = k < (cam.near ?? 1) ? k : damp(cam.near ?? 1, k, 5, dt);
        camera.position.set(px + dx * cam.near, c0.y + dy * cam.near, pz + dz * cam.near);
    }
    // Binalar: araya duvar girerse kamera duvarın önünde durur (binanın içi görünmesin)
    if (G.world.camBoxes) {
        const c0 = cam.target, dx = camera.position.x - c0.x, dy = camera.position.y - c0.y, dz = camera.position.z - c0.z, m = 0.4; let k = 1;
        for (const b of G.world.camBoxes) {
            if (b.down) continue;   // yıkıldı
            let a = 0, e = 1, hit = true;
            for (const [o, d, lo, hi] of [[c0.x, dx, b.x0 - m, b.x1 + m], [c0.y, dy, b.y - m, b.h + m], [c0.z, dz, b.z0 - m, b.z1 + m]]) {
                if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) { hit = false; break; } continue; }
                let t0 = (lo - o) / d, t1 = (hi - o) / d; if (t0 > t1) [t0, t1] = [t1, t0];
                a = Math.max(a, t0); e = Math.min(e, t1); if (a > e) { hit = false; break; }
            }
            if (hit && a > 0 && a < k) k = a;
        }
        cam.wall = k < (cam.wall ?? 1) ? k : damp(cam.wall ?? 1, k, 5, dt);
        camera.position.set(c0.x + dx * cam.wall, c0.y + dy * cam.wall + (1 - cam.wall) * 0.5, c0.z + dz * cam.wall);
    }
    // Zeminin altına inmesin: zemin karakterin başı hizasından aşağı doğru aranır (kamera yerin altına düşmüş olsa da bulunur);
    // yolun dışındaki çimen/kum/kar düzlemi katı kutu değildir, orada zemin y = 0 sayılır (köprü bölümünde yolun dışı boşluk)
    const cx = camera.position.x, cz = camera.position.z;
    let gy = groundAt(G.world.solids, cx, cz, cam.target.y + 0.5, 0.3);
    if (!G.level.noOuter && Math.abs(cx) > HW - 0.2) gy = Math.max(gy, 0);
    if (gy === -Infinity) gy = G.level.noOuter ? -30 : -2.9;   // çukurun içi (dibi -3.2)
    if (camera.position.y < gy + 0.45) {
        camera.position.y = gy + 0.45;
        // yere yaslanınca kamerayı biraz karaktere yaklaştır: yukarı bakış yine çalışsın, görüntü yere gömülmesin
        const k = 0.25;
        camera.position.x += (cam.target.x + sx - camera.position.x) * k;
        camera.position.z += (cam.target.z + sz - camera.position.z) * k;
    }
    camera.lookAt(cam.target.x + sx, cam.target.y, cam.target.z + sz);
    applyShake();
    // Güneş oyuncuyu izler (gölgeler keskin kalsın)
    const sd = G.level.hq && G.level.hq.sunDir;
    if (sd) sun.position.set(p.pos.x, p.pos.y, p.pos.z - 3).addScaledVector(sd, 28);
    else sun.position.set(p.pos.x + 10, p.pos.y + 24, p.pos.z + 8);
    sun.target.position.set(p.pos.x, p.pos.y, p.pos.z - 3);
}

// Sarsıntı (travma karesi kadar)
function applyShake() {
    // FOV darbesi: büyük vuruşta kamera bir an içeri çeker (kolay-dışa yumuşak söner)
    const pv = shake.on ? punch.v * punch.v : 0, fov = baseFov * (1 - 0.07 * pv);
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    const s = shake.trauma * shake.trauma;
    if (s > 0) {
        const t = performance.now() / 1000;
        camera.rotation.z += Math.sin(t * 37) * 0.04 * s;
        camera.position.x += Math.sin(t * 53) * 0.25 * s; camera.position.y += Math.sin(t * 61 + 1) * 0.2 * s;
    }
}

// --- OLAYLAR ---
// fromNet: arkadaşın vuruşu (net.js); misafirde tuğla ve canavar hasarına ev sahibi karar verir
G.onHammer = (point, p, fromNet) => {
    hammerHit(point, p);
    if (!fromNet) netEvent('hammer', { f: p.facing });
    if (isGuest()) return;
    for (const b of G.world.bricks) {   // tuğlalar
        if (b.broken) continue;
        const c = b.mesh.position;
        const r = p.power && p.power.hammer > 0 ? 1.8 : 1.1;   // dev balyoz daha geniş alanı kırar
        if (Math.abs(c.x - point.x) < r && Math.abs(c.z - point.z) < r && point.y + 1.2 > b.aabb.min.y && point.y - 0.6 < b.aabb.max.y) breakBrick(b);
    }
    const B = G.boss;
    if (B && !B.dead && B.onHammer && (B.hitTest(point.clone().setY(1.2)) || Math.hypot(point.x - B.pos.x, point.z - B.pos.z) < 1.2)) B.onHammer(point);
};
// El bombası patlaması: yarıçaptaki tuğlalar kırılır, canavar hasar alır (onBlast yoksa balyoz darbesi gibi)
G.onBlast = (pos, R) => {
    if (isGuest()) return;   // misafir: patlamanın sonucu ev sahibinden gelir
    for (const b of G.world.bricks) if (!b.broken && b.mesh.position.distanceTo(pos) < R * 0.8) breakBrick(b);
    const B = G.boss;
    if (B && !B.dead && Math.hypot(pos.x - B.pos.x, pos.z - B.pos.z) < R + 1.5 && Math.abs(pos.y - B.pos.y) < R + 2) {
        const pt = B.pos.clone().setY(B.pos.y + 1.2);
        if (B.onBlast) B.onBlast(pt); else if (B.onHammer) B.onHammer(pt);
    }
};
G.onBrickHit = (aabb, how) => {
    if (isGuest() && how !== 'head') return;   // misafirde mermiyle kırılanı ev sahibi kırar (kafayla vurduğunu kendisi kırar ve bildirir)
    const b = G.world.bricks.find(b => b.aabb === aabb); if (b) breakBrick(b);
};
function breakBrick(b, fromNet) {
    if (b.broken) return;
    const idx = G.world.bricks.indexOf(b);
    if (!fromNet) netEvent('brick', { i: idx });
    b.broken = true; b.mesh.visible = false; b.aabb.active = false;
    burst(b.mesh.position, { n: 12, color: b.gold ? ['#facc15', '#ca8a04'] : ['#b45309', '#9a3412', '#7c2d12'], speed: 4, up: 5, size: 0.22, life: 0.9 });
    playSfx('hit', { rate: 0.9, vol: 0.5 }); addTrauma(0.12);
    addScore(500); updateHud();
    if (b.power) {   // güç tuğlası: içinden güç çıkar, zemine iner
        burst(b.mesh.position, { n: 10, color: ['#3b82f6', '#f8fafc', '#fde047'], speed: 3, up: 5, size: 0.16, life: 0.8 });
        const g = (POWER_MAKERS[b.power] ? POWER_MAKERS[b.power] : () => makeItem(b.power))();
        const floor = Math.max(0, groundAt(G.world.solids, b.mesh.position.x, b.mesh.position.z, b.aabb.min.y - 0.1));
        g.position.copy(b.mesh.position).setY(floor); scene.add(g);
        G.world.items.push({ id: 'b' + idx, kind: b.power, mesh: g, pos: g.position, baseY: floor, taken: false, temp: true, pop: 0 });
        playSfx('coin', { rate: 1.6, vol: 0.5 });
    }
    if (b.gold) {   // içinden kul hakkı torbası çıkar
        const g = makeBag(); g.position.copy(b.mesh.position).setY(b.aabb.min.y - 0.2); scene.add(g);
        G.world.items.push({ id: 'b' + idx, kind: 'bag', mesh: g, pos: g.position, baseY: g.position.y, taken: false, temp: true });
    }
}
G.onBanana = (from, dir, fromNet) => { throwBanana(from, dir); if (!fromNet) netEvent('banana', { from: from.toArray(), dir: dir.toArray() }); };   // çok oyunculu: arkadaşın ekranında da (hasara ev sahibi karar verir)
G.onThrow = (from, dir, fromNet) => { throwAmmo(from, dir); if (!fromNet) G.thrown = (G.thrown || 0) + 1; if (!fromNet) netEvent('throw', { from: from.toArray(), dir: dir.toArray() }); };
// Nişan: bilgisayarda ekranın ortasındaki nişangâhtan çıkan ışının ilk çarptığı yer;
// telefonda karakterin önündeki (±40°, 26 m) en yakın düşman, yoksa düz ileri
const ray = new THREE.Ray(), box3 = new THREE.Box3(), hitV = new THREE.Vector3(), camDir = new THREE.Vector3();
// Nişan her yöne: kamera nereye bakıyorsa (yukarıdaki balkon nişancısı, aşağıdaki çukur, arkadaki düşman) oraya.
// Nişan yardımı: nişangâhın çevresindeki (telefonda ±13°, bilgisayarda ±4°) en yakın hedefe kilitlenir.
const toE = new THREE.Vector3();
function assistTarget(p, cone) {
    let best = null, bs = cone;
    const consider = (pt, maxD) => {
        toE.copy(pt).sub(camera.position);
        const d = toE.length(); if (d > maxD || d < 1) return;
        const a = toE.angleTo(camDir);
        if (a < bs) { bs = a; best = pt; }
    };
    for (const e of G.enemies) {
        if (e.dead || e.kind === 'duran' || !e.m.root.visible) continue;
        consider(e.pos.clone().setY(e.pos.y + (e.T.height || 1.9) * 0.6), 40);
    }
    const B = G.boss;
    if (B && !B.dead) consider(B.pos.clone().setY(B.pos.y + 1.3), 45);
    return best;
}
G.aimTarget = (p, bomb) => {
    camera.getWorldDirection(camDir);
    const assisted = assistTarget(p, input.touch || input.pad ? 0.23 : 0.07);   // çubukla nişan zor: dokunmatik kadar yardım
    if (assisted) return assisted;
    if (bomb) {   // bomba: balkondaki ve yol kenarındaki insanlara da kilitlenir
        let q = null, qs = input.touch || input.pad ? 0.16 : 0.06;
        halkTargets(pt => { toE.copy(pt).sub(camera.position); const d = toE.length(); if (d > 30 || d < 2) return; const a = toE.angleTo(camDir); if (a < qs) { qs = a; q = pt; } });
        if (q) return q;
    }
    ray.set(camera.position, camDir);
    const minD = camera.position.distanceTo(p.pos) * 0.8;
    let best = 80, pt = null;
    const test = () => {
        if (ray.intersectBox(box3, hitV)) { const d = hitV.distanceTo(camera.position); if (d > minD && d < best) { best = d; pt = hitV.clone(); } }
    };
    for (const e of G.enemies) {
        if (e.dead || !e.m.root.visible) continue;
        box3.min.set(e.pos.x - 0.45, e.pos.y, e.pos.z - 0.45); box3.max.set(e.pos.x + 0.45, e.pos.y + (e.T.height || 1.95), e.pos.z + 0.45); test();
    }
    for (const a of G.world.solids) { if (!a.active || a.type === 'wall') continue; box3.min.copy(a.min); box3.max.copy(a.max); test(); }
    if (G.boss && !G.boss.dead) { box3.setFromObject(G.boss.root); test(); }
    if (bomb) halkBoxes((x0, x1, h, z0, z1) => { box3.min.set(x0, 0, z0); box3.max.set(x1, h, z1); test(); });   // bina
    return pt || camera.position.clone().addScaledVector(camDir, 60);
};
// Mermi isabet edince nişangâh bir an kızarır
let crossTimer = null;
G.onAmmoHit = (real) => {
    const c = $('cross'); c.classList.add(real ? 'hit' : 'tink');
    clearTimeout(crossTimer); crossTimer = setTimeout(() => c.classList.remove('hit', 'tink'), 140);
};
G.onKill = () => {
    updateHud();
    const left = Math.max(0, G.target - G.kills), bar = G.world.barricade;
    bar.setCount(left);
    if (left === 0 && !bar.open) {
        bar.open = true; bar.aabb.active = false;
        toast(G.level.gateOpen, 3200, '#86efac');
    }
};
G.onPlayerDead = () => {
    playSfx('cry', { rate: 0.8 });
    if (G.rush) { rush.onPlayerDead(); return; }   // canavar koşusu: can bitince koşu biter
    if (coopNow()) { respawnT = 4; toast('YAKALANDIN! ARKADAŞININ YANINDA DOĞACAKSIN...', 3000, '#fca5a5'); return; }
    setTimeout(() => { if (G.state === 'play') { G.state = 'dead'; $('dead').querySelector('.desc').textContent = tr('Canın bitti.'); showPanel('dead'); releasePointer(); } }, 1500);
};
const key = (k) => `hirhiz3d${k}${G.level.id}`;
const getNum = k => { try { return +localStorage.getItem(k) || 0; } catch (e) { return 0; } };
const setNum = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
G.onBossDefeated = (fromNet) => {
    if (G.state !== 'play') return;
    if (isGuest() && !fromNet && coopNow()) return;   // misafir: ev sahibinin bildirmesini bekler
    if (player && player.gorilla) achEvent('gorillaBoss');   // başarım: KRAL GORİL
    if (G.rush) { rush.onBossDefeated(); return; }   // canavar koşusu: outro ve karne yok (Cengiz, Selo/Ekrem hücresi de)
    if (!isGuest()) netEvent('outro');
    if (G.level.outro && !G.outro) {
        // canavarın güncellemesi sırasında G.player geçici olarak canavara en yakın oyuncu (arkadaşın kuklası) olabilir:
        // sahne her cihazda o cihazın kendi oyuncusunun yanında kurulmalı
        const was = G.player; G.player = player;
        try { $('boss-bar').hidden = true; G.outro = G.level.outro(scene); } finally { G.player = was; }
        return;
    }   // ör. 3. bölüm: Cengiz gelir, sonra karne
    showWon();
};
G.showWon = () => { if (G.state === 'play') showWon(); };
function showWon(fromNet) {
    if (G.state === 'won') return;
    if (isGuest() && !fromNet && coopNow()) return;   // misafir: ev sahibi bitirince (uçuş/bulmaca dahil)
    if (!isGuest()) netEvent('won');
    G.state = 'won'; releasePointer(); stopMusic();
    $('won-score').parentElement.hidden = false;   // canavar koşusu gizler
    const L = G.level, stars = L.stars ? L.stars() : G.livesLost === 0 ? 3 : G.livesLost <= 1 ? 2 : 1;
    const best = getNum(key('Best')), bestStars = getNum(key('Stars'));
    const nextWasOpen = !LEVELS[L.id + 1] || isUnlocked(L.id + 1);
    if (G.score > best) setNum(key('Best'), G.score);
    if (stars > bestStars) setNum(key('Stars'), stars);
    $('won-title').textContent = tr(L.wonTitle); $('won-note').textContent = tr(L.wonNote);
    $('won-stars').textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
    $('won-score').textContent = numFmt(G.score);
    $('won-detail').textContent = L.wonDetail ? L.wonDetail() : tf('Yenilen: {0} · {1}: {2}/10 · Kaybedilen can: {3} · {4}', G.kills, tr(L.collect.name), G.collect, G.livesLost, tr(diff().name));
    $('won-best').textContent = G.score > best ? tr('YENİ REKOR!') : tf('En iyi: {0}', numFmt(Math.max(best, G.score)));
    const opened = !nextWasOpen && isUnlocked(L.id + 1);   // bu bitişle ilk kez açıldı
    achEvent('won', { id: L.id, normal: !L.mode, livesLost: G.livesLost, thrown: G.thrown || 0, hard: G.difficulty === 'hard', stars,
        allThree: Object.keys(LEVELS).every(i => getNumRaw(`hirhiz3dStars${i}`) >= 3), coop: netOn(), collect: G.collect, time: G.time });
    $('won-unlock').hidden = !opened; $('won-unlock').textContent = opened ? tf('🔓 {0}. BÖLÜM AÇILDI!', L.id + 1) : '';
    const next = LEVELS[L.id + 1];
    $('next').hidden = !next; if (next) $('next').textContent = tf('{0}. BÖLÜME GEÇ', L.id + 1);
    $('won-soon').hidden = !!next;
    $('won-soon').textContent = tr(L.id === MAX_LEVEL ? "TEBRİKLER! 3D'deki bütün bölümleri bitirdin." : "Sonraki bölüm 3D'de yakında.");
    if (isGuest()) { $('next').hidden = true; $('again').hidden = true; $('won-soon').hidden = false; $('won-soon').textContent = tr('Ev sahibi sonraki bölümü seçecek.'); }
    else $('again').hidden = false;
    lbAfterWon($('won-lb'), lbProgress(), L.id);   // dünya sıralaması: isim sorulur ya da rekor gönderilir, bu bölümdeki yer yazılır (misafir de kendi cihazından)
    showPanel('won');
};

// --- TOPLANANLAR, KONTROL NOKTASI, CANAVAR ---
function updateLevel(dt) {
    const p = G.player, W = G.world, L = G.level;
    for (const it of W.items) {
        if (it.taken) continue;
        const dx = it.pos.x - p.pos.x, dz = it.pos.z - p.pos.z, dy = it.pos.y - p.pos.y;
        if (Math.hypot(dx, dz) < 0.85 && dy > -1.0 && dy < 1.9 && !p.dead) {
            it.taken = true; it.mesh.visible = false;
            netEvent('item', { id: it.id });
            spawnFx('collect', it.pos.clone(), 1.4);
            playSfx('coin', { vol: 0.6 });
            const at = it.pos.clone().setY(it.pos.y + 1.4);
            if (it.kind === L.collect.kind) { G.collect++; addScore(5000); addCollected(p); floatText(L.collect.word, at, '#86efac'); if (L.collect.sfx) playSfx(L.collect.sfx, { vol: 0.6 }); }
            else if (it.kind === 'mask') { p.mask = 3; p.m.helmet.visible = true; addScore(1000); floatText('BARET + MASKE!', at, '#fde047'); toast('BARET + MASKE: 3 VURUŞ KORUR, BİBER GAZI İŞLEMEZ', 2400); }
            else if (it.kind === 'heart') { if (p.hp < p.maxHp) { p.hp++; floatText('+1 CAN', at, '#fca5a5'); } else { addScore(5000); floatText('CAN DOLU: +5000', at, '#fde047'); } }
            else if (it.kind === 'bag') { addScore(5000); addCollected(p); floatText('KUL HAKKI!', at, '#fde047'); }
            else if (POWER_MAKERS[it.kind]) applyPower(it.kind, at);
            else if (it.kind === 'charger') { G.battery = Math.min(100, G.battery + 60); addScore(1000); floatText('ŞARJ!', at, '#4ade80'); }
            updateHud(); updateHearts();
        }
    }
    // 4. bölüm: telefonun şarjı azalır (dolu şarj ~55 sn); biterse 1 can gider, %55'ten devam
    if (L.battery && !G.boss && !p.dead) {
        if (!(G.calm > 0)) G.battery -= 0.8 * dt;   // ~2 dakikada biter (eskiden 55 sn); sakin başlangıçta azalmaz
        if (G.battery <= 0) {
            G.battery = 55;
            floatText('ŞARJ BİTTİ!', p.pos.clone().setY(p.pos.y + 2.4), '#ef4444', 0.6, 1.6);
            hurtPlayer(null, { force: true });
        }
        updateBattery();
    }
    const cp = W.checkpoint;
    if (!cp.reached && p.pos.z < cp.z && !p.dead) {
        cp.reached = true; cp.cloth.material.color.set('#16a34a');
        toast('KONTROL NOKTASI!', 1600, '#86efac');
        spawnFx('collect', new THREE.Vector3(7, 3.5, cp.z), 2);
        playSfx('coin', { rate: 0.8 });
    }
    updateOutro(dt);
    const pp = coopNow() && partnerHere() ? partnerPos() : null;
    if (!isGuest() && W.barricade.open && !G.boss && !G.bossDone && ((p.pos.z < ARENA.z0 - 3 && !p.dead) || (pp && pp.z < ARENA.z0 - 3))) { spawnBoss(); netEvent('boss'); }
    updateRespawn(dt);
}

// --- ÇOK OYUNCULU YARDIMCILARI (net.js) ---
// Ölünce 4 sn sonra arkadaşın yanında doğ (uçuşta: uçağı arkadaşın yanında); ikiniz de öldüyseniz ev sahibi bölümü yeniden başlatır
let respawnT = 0;
function updateRespawn(dt) {
    const p = G.player;
    if (!p.dead || !coopNow() || respawnT <= 0) return;
    respawnT -= dt;
    if (respawnT > 0) return;
    if (!partnerDead() && partnerHere()) { if (G.level.mode) G.level.mode.respawn(); else respawnAt(partnerPos()); }
    else if (!isGuest()) allDead();
    else respawnT = 0.5;
}
function respawnAt(pos) {
    const p = G.player;
    p.dead = false; p.deadT = 0; p.hp = p.maxHp; p.invuln = 2.5; p.vel.set(0, 0, 0);
    p.m.body.rotation.set(0, 0, 0); p.m.root.visible = true;
    p.pos.set(pos.x + 1.2, pos.y + 0.5, pos.z); p.safe.copy(p.pos);
    updateHearts(); toast('ARKADAŞININ YANINDA DOĞDUN!', 1600, '#86efac');
}
function allDead(fromNet) {
    if (G.state !== 'play') return;
    if (!isGuest()) netEvent('alldead');
    G.state = 'dead'; showPanel('dead'); releasePointer();
    const g = isGuest();
    $('retry').hidden = g; $('dead-restart').hidden = g;
    $('dead').querySelector('.desc').textContent = tr(g ? 'İkiniz de yakalandınız. Ev sahibi yeniden başlatacak.' : 'İkiniz de yakalandınız!');
}
function spawnBoss() {
    if (G.boss || G.bossDone) return;
    G.level.boss(scene);
    if (G.level.bossMusic) playMusic(G.level.bossMusic);   // 9. bölüm: SELO'nun türküsü
    G.bossDone = true;
    $('battery').hidden = true;   // canavar dövüşünde şarj azalmaz (üstteki çubuk canavarın)
    addTrauma(0.3);
}
// Arkadaşın aldığı eşya: burada da alınmış say; ev sahibi puanı ve toplananı işler
function takeItem(id) {
    const it = G.world.items.find(i => i.id === id); if (!it || it.taken) return;
    it.taken = true; it.mesh.visible = false;
    spawnFx('collect', it.pos.clone(), 1.2);
    if (it.kind === G.level.collect.kind) { G.collect++; addScore(5000); }
    else if (it.kind === 'bag') addScore(5000);
    else addScore(1000);
    updateHud();
}
// Lobi ve menü: misafir bölüm seçemez, oyunu ev sahibi başlatır
function renderNet() {
    const on = netOn(), g = on && isGuest();
    $('net-host').hidden = on; $('net-join-row').hidden = on; $('net-leave').hidden = !G.net;
    $('start').disabled = g; $('start').textContent = tr(g ? 'EV SAHİBİ BAŞLATACAK' : 'OYUNU BAŞLAT');
    $('levels').classList.toggle('locked', g);
    $('net-btn').classList.toggle('on', on);
    $('partner').hidden = true;
    renderRush();
    $('retry').hidden = false; $('dead-restart').hidden = false;
}
$('net-btn').onclick = () => { const el = $('net'); el.hidden = !el.hidden; };

// --- CANAVAR KOŞUSU (bossrush.js) ---
// 10. bölüm bitirildiyse menüde görünür; iki kişilik oyunda şimdilik kapalı
function renderRush() {
    const b = $('rush-btn'), r = rushRecord();
    b.hidden = netOn() || !(levelDone(MAX_LEVEL) || URLQ.get('kosu') === '1');
    b.textContent = tr('👹 CANAVAR KOŞUSU') + (r.best ? ' · ⏱ ' + mmss(r.best) : r.max ? ` · ${r.max}/8` : '');
}
function startRush() {
    if (netOn()) return;
    unlockAudio(); releasePointer();
    rush.start();
}
function endRush() { G.rush = null; document.body.classList.remove('rush'); }
const rush = makeRush({
    arena(id, hp) {   // bölümü kur, düşmansız, barikat açık, oyuncu canavar meydanının girişinde
        loadLevel(id); resetLevel();
        clearEnemies(scene);
        const W = G.world;
        W.barricade.open = true; W.barricade.aabb.active = false; W.barricade.setCount(0);
        G.calm = 0; G.battery = 100; $('battery').hidden = true;
        const at = safeSpawn(new THREE.Vector3(0, 0, ARENA.z0 - 2));
        resetPlayer(player, at);
        if (hp !== null) player.hp = Math.min(player.maxHp, hp + 1);   // can sıfırlanmaz: her canavarda yalnızca +1
        cam.yaw = 0; cam.target.copy(at).setY(1.6);
        hidePanels(); clearAll();
        document.body.classList.add('rush');
        updateHud(); updateHearts();
        const tok = ++openTok, play = () => { if (tok !== openTok) return; showLoading(0); G.state = 'play'; playMusic(G.level.music); };
        if (T) play(); else { G.state = 'story'; showLoading(id); prepare().then(play); }   // hazırlanırken süre işlemez
    },
    spawnBoss: () => { if (G.state === 'play') spawnBoss(); },
    showEnd(r) {
        G.state = 'won'; releasePointer(); stopMusic(); $('boss-bar').hidden = true;
        $('won-title').textContent = tr(r.win ? 'CANAVAR KOŞUSU BİTTİ!' : 'KOŞU BİTTİ');
        $('won-note').textContent = tf('Yenilen canavar: {0} / {1}', r.beaten, r.total);
        $('won-stars').textContent = '👹'.repeat(r.beaten);
        $('won-score').parentElement.hidden = true;
        $('won-detail').textContent = tf('Süre: {0} · Kaybedilen can: {1} · {2}', mmss(r.t), r.livesLost, tr(diff().name));
        $('won-best').textContent = r.newBest ? tr('YENİ REKOR!')
            : r.record.best ? tf('En iyi süre: {0} · En çok canavar: {1}', mmss(r.record.best), r.record.max) : tf('En çok canavar: {0}', r.record.max);
        $('won-unlock').hidden = true; $('won-soon').hidden = true; $('next').hidden = true; $('again').hidden = false;
        showPanel('won');
    }
});
$('rush-btn').onclick = () => startRush();

function updateOutro(dt) { if (G.outro && !G.outro.finished && G.outro.update(dt)) { G.outro.finished = true; showWon(); } }

// --- HUD ---
let batShown = -1;
function updateBattery() {
    const v = Math.max(0, Math.ceil(G.battery));
    if (v === batShown) return;
    batShown = v;
    const fill = $('bat-fill');
    fill.style.width = v + '%';
    fill.style.background = v < 25 ? '#ef4444' : v < 50 ? '#facc15' : '#4ade80';
    $('bat-text').textContent = '%' + v;
    $('battery').classList.toggle('low', v < 25);
}
function updateHud() {
    if (G.level.mode && G.level.mode.hud) { G.level.mode.hud(); }
    $('score').textContent = numFmt(G.score);
    $('kills').textContent = `${Math.min(G.kills, G.target)} / ${G.target}`;
    $('fidans').textContent = `${G.collect} / 10`;
    updateGrenadeHud();
}
function updateGrenadeHud() { const n = G.grenades || 0; $('grenades').textContent = '💣'.repeat(n) + '·'.repeat(Math.max(0, 3 - n)); $('b-grenade').classList.toggle('empty', !n); }
// Bomba atılınca / yenisi gelince sayaç; yenisi gelince kısa parlama
G.onGrenadeCount = (gained) => {
    updateGrenadeHud();
    if (gained) { const r = $('gren-row'); r.classList.remove('pulse'); void r.offsetWidth; r.classList.add('pulse'); }
};

// --- OYUN AKIŞI ---
function resetLevel() {
    clearEnemies(scene); removeBoss(scene); clearFx(); clearHazards(); clearGrenades(); resetGrenadeStock(); clearNeckBombs(); setGorilla(player, false);
    if (G.outro) { G.outro.remove(); G.outro = null; }
    const W = G.world, L = G.level;
    if (L.mode) {
        G.score = 0; G.kills = 0; G.collect = 0; G.livesLost = 0; G.thrown = 0; G.bossDone = false; G.time = 0; G.target = L.target;
        $('battery').hidden = true;
        resetPlayer(player, START);
        L.mode.reset();
        updateHud(); updateHearts();
        return;
    }
    W.items = W.items.filter(it => { if (it.temp) { scene.remove(it.mesh); return false; } return true; });
    W.items.forEach((it, i) => { it.taken = false; it.mesh.visible = true; it.id = it.id || 'i' + i; });
    W.bricks.forEach(b => { b.broken = false; b.mesh.visible = true; b.aabb.active = true; });
    resetHalk();
    W.barricade.open = false; W.barricade.t = 0; W.barricade.group.position.y = 0; W.barricade.aabb.active = true;
    W.checkpoint.reached = false; W.checkpoint.cloth.material.color.set('#6b7280');
    G.score = 0; G.kills = 0; G.collect = 0; G.livesLost = 0; G.thrown = 0; G.bossDone = false; G.time = 0; G.target = L.target;
    G.battery = 100; batShown = -1; $('battery').hidden = !L.battery; if (L.battery) updateBattery();
    W.barricade.setCount(G.target);
    spawnEnemies(scene, W.spawns || L.spawns); resetStreets();
    resetPlayer(player, START);
    G.calm = CALM_T; G.calmStart = START.clone();   // bölüm başında düşmanlar bir süre saldırmaz: oyuncu mekânı tanısın
    cam.yaw = 0; cam.pitch = 0.32; cam.target.copy(START).setY(1.6);
    updateHud(); updateHearts();
}
let selected = Math.min(MAX_LEVEL, Math.max(1, getNumRaw('hirhiz3dLevel') || 1));
function getNumRaw(k) { try { return +localStorage.getItem(k) || 0; } catch (e) { return 0; } }
// Önce bölümün hikâyesi (oturumda bir kez, 2D'deki gibi), sonra oyun
function startGame(id = selected) {
    unlockAudio();
    if (netOn() && !isGuest()) { G.run = (G.run || 0) + 1; netEvent('level', { id, diff: G.difficulty, r: G.run }); }
    const fresh = !G.level || G.level.id !== id, story = !storyDoneFor[id];
    if (T || (!fresh && !story && warm.done)) { openTok++; showLoading(0); beginLevel(id); return; }   // aynı bölüm baştan: beklemeden
    openLevel(id, fresh, story);
}
// Bölümü donmadan aç: yükleme ekranı → dünya kurulur → hikâye oynarken gölgelendiriciler arkada derlenir → oyun
let openTok = 0;
async function openLevel(id, fresh, story) {
    const tok = ++openTok, live = () => tok === openTok;   // bu sırada başka bölüm başlatılırsa (ev sahibi) bu açılış bırakılır
    endRush(); hidePanels(); stopMusic(); releasePointer(); clearAll(); G.state = 'story';
    if (fresh) { showLoading(id); await painted(); await skyReady(renderer); if (!live()) return; loadLevel(id); resetLevel(); prepare(); }
    if (story) { storyDoneFor[id] = true; showLoading(0); await new Promise(r => playLevelStory(id, r)); if (!live()) return; }
    if (!warm.done) { showLoading(id); await warm.p; if (!live()) return; }
    showLoading(0); beginLevel(id);
}
const prepare = () => warmUp(renderer, scene, camera, () => { updateCamera(0); renderer.render(scene, camera); });
function showLoading(id) {
    $('loading').hidden = !id;
    if (id) { $('load-name').textContent = tr(LEVELS[id].name); $('load-text').textContent = tr('BÖLÜM HAZIRLANIYOR…'); }
}
const storyDoneFor = {};
function beginLevel(id) {
    endRush();
    if (!G.level || G.level.id !== id) loadLevel(id);
    resetLevel();
    hidePanels();
    G.state = 'play';
    clearAll();
    playMusic(G.level.music);
    toast(G.level.mission, 3000);
    if (!G.level.mode) setTimeout(() => { if (G.state === 'play' && G.calm > 0) toast('ETRAFI TANI: DÜŞMANLAR BİRAZDAN HAREKETE GEÇECEK', 3200, '#93c5fd'); }, 3400);
    showHint();
    if (!G.level.mode) setTimeout(() => { if (G.state === 'play') sayBismillah(); }, 600);
}
// HIRHIZ: "Ya Allah, bismillah!" (bölüm başında ve el bombası atarken; sık tekrarlanmasın)
let lastBismillah = -99;
function sayBismillah() {
    if (G.time - lastBismillah < 8 && lastBismillah > 0) return;
    lastBismillah = G.time;
    playSfx('bismillah', { vol: 1 });
    const p = G.player; if (p) floatText('Ya Allah, bismillah!', p.pos.clone().setY(p.pos.y + 2.6), '#fef3c7', 0.36, 2);
}
G.onGrenadeThrown = (from, to) => {
    achEvent('grenade');   // başarım: toplam el bombası (yalnızca bu cihazın oyuncusu)
    if (G.time - lastBismillah > 8 && Math.random() < 0.6) sayBismillah();
    if (from) netEvent('gren', { from: from.toArray(), to: to.toArray() });
};
// Ölünce: kontrol noktasından (ya da canavar meydanının girişinden) devam
// Sakin başlangıç: süre dolunca, oyuncu ilerleyince ya da ilk vuruşta biter (enemies.js c.canStart)
const CALM_T = 14;
function updateCalm(dt) {
    if (!(G.calm > 0)) return;
    G.calm -= dt;
    const p = G.player, far = p && G.calmStart && Math.hypot(p.pos.x - G.calmStart.x, p.pos.z - G.calmStart.z) > 28;
    if (G.calm <= 0 || far) { G.calm = 0; toast('DİKKAT! DÜŞMANLAR HAREKETE GEÇTİ!', 2200, '#fca5a5'); }
}
// Doğuş yeri: altı sağlam zemin olan en yakın nokta (önce ileri-geri, sonra yanlara bakar)
function safeSpawn(at) {
    const S = G.world.solids, ok = (x, z) => [[0, 0], [0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]].every(([dx, dz]) => { const g = groundAt(S, x + dx, z + dz, 0.5); return g > -0.05 && g < 0.05; });
    for (let d = 0; d <= 10; d += 0.5) for (const sz of d ? [1, -1] : [1]) for (const x of [at.x, 0, -3, 3]) {
        const z = at.z + sz * d;
        if (ok(x, z)) return new THREE.Vector3(x, 0, z);
    }
    return at;
}
function retry(fromNet) {
    if (!isGuest()) netEvent('retry');
    respawnT = 0;
    hidePanels(); clearAll();
    const p = G.player, W = G.world;
    if (G.level.mode) { G.level.mode.retry(); G.state = 'play'; updateHearts(); playMusic(G.level.music); return; }
    let at = START.clone();
    if (W.checkpoint.reached) at.set(0, 0, W.checkpoint.z - 1);
    if (G.boss) { at.set(0, 0, ARENA.z0 - 2); G.boss.reset && G.boss.reset(); }
    at = safeSpawn(at);   // kontrol noktası çukur kenarındaysa çukurda doğma (8, 9, 10. bölümler)
    G.projectiles.forEach(pr => pr.life = 0); clearHazards(); clearGrenades(); clearNeckBombs(); resetGrenadeStock(); updateGrenadeHud();
    resetPlayer(p, at);
    p.collected = Math.min(p.collected, G.collect);
    cam.yaw = 0; cam.target.copy(at).setY(1.6);
    G.state = 'play';
    updateHearts();
    playMusic(G.boss && G.level.bossMusic || G.level.music);
}
function pause() {
    if (G.state !== 'play') return;
    G.state = 'pause'; stopShouts(); showPanel('pause'); releasePointer();
}
function resume() { if (G.state !== 'pause') return; hidePanels(); G.state = 'play'; clearAll(); }
function toMenu() { openTok++; showLoading(0); endRush(); hidePanels(); G.state = 'menu'; stopShouts(); renderLevels(); renderAch(); renderRush(); showPanel('menu'); stopMusic(); releasePointer(); }

function showPanel(id) { hidePanels(); $(id).hidden = false; document.body.classList.toggle('in-menu', true); }
function hidePanels() { ['menu', 'pause', 'dead', 'won'].forEach(k => $(k).hidden = true); document.body.classList.remove('in-menu'); }

function showHint() {
    const h = $('hint'), A = tr(G.level.ammoName).toLocaleLowerCase(lang);
    h.innerHTML = G.level.hint ? tr(G.level.hint(input.touch || touchDevice, input.pad))
        : input.pad
        ? tf('Sol çubuk yürü · Sağ çubuk kamera · ✕ zıpla · ○ balyoz · □ {0} · △ kalkan · L1 el bombası · R1 goril · L3 hızlı koş', A)
        : input.touch || touchDevice
        ? tf('Sol: yürü · Sağda sürükle: kamera<br>✕ zıpla · ○ balyoz · △ kalkan (basılı tut) · □ {0} (öndekine nişan alır) · 💣 el bombası · 🦍 goril (canavarda)', A)
        : tf('WASD yürü · Shift hızlı koş · Fare: kamera ve nişan (önce oyuna tıkla) · Boşluk zıpla<br>Sol tık {0} · F balyoz · R el bombası · E / sağ tık kalkan · G goril modu (canavarda) · P duraklat', A);
    h.classList.add('on'); setTimeout(() => h.classList.remove('on'), 7000);
}

// Menü: bölüm seçimi, zorluk, ses
function renderLevels() {
    if (!isUnlocked(selected)) selected = topUnlocked();   // kayıtlı seçim kilitliyse açık olan en yüksek bölüm
    $('levels').innerHTML = Object.values(LEVELS).map(L => {
        const st = getNumRaw(`hirhiz3dStars${L.id}`), lock = !isUnlocked(L.id);
        return `<button class="chip lvl${L.id === selected ? ' on' : ''}${lock ? ' lock' : ''}" data-l="${L.id}">${lock ? '🔒 ' : ''}${tr(L.menuTitle)}${st ? ' ' + '⭐'.repeat(st) : ''}</button>`;
    }).join('');
    $('levels').querySelectorAll('button').forEach(b => b.onclick = () => {
        if (isGuest()) return;
        const n = +b.dataset.l;
        if (!isUnlocked(n)) { toast(tf('Önce {0}. bölümü bitir!', n - 1)); return; }
        selected = n; setNum('hirhiz3dLevel', selected); renderLevels();
    });
    const T3 = campaignTotals();
    $('menu-total').textContent = tf('⭐ {0} / {1} · 💰 Toplam en iyi: {2}', T3.stars, T3.max, numFmt(T3.best)) + (T3.stars >= T3.max ? ' 🏆' : '');
    const L = LEVELS[selected], best = getNumRaw(`hirhiz3dBest${L.id}`);
    $('menu-sub').textContent = tf('{0}. BÖLÜM · {1}', L.id, tr(L.name));
    $('menu-desc').textContent = tr(L.desc);
    $('menu-best').textContent = best ? tf('{0}. bölüm en iyi: {1}', L.id, numFmt(best)) : '';
}
// Dil seçimi (2D ile ortak): değişince sayfa yeniden açılır (dokulardaki yazılar da yeni dilde çizilsin)
function renderLangs() {
    $('langs').innerHTML = LANGS.map(l => `<button class="chip${l === lang ? ' on' : ''}" data-g="${l}">${LANG_NAMES[l]}</button>`).join('');
    $('langs').querySelectorAll('button').forEach(b => b.onclick = () => { if (b.dataset.g === lang) return; setLang(b.dataset.g); location.reload(); });
}
function renderDiff() {
    $('diff').innerHTML = Object.keys(DIFFS).map(k => `<button class="chip${k === G.difficulty ? ' on' : ''}" data-d="${k}">${tr(DIFFS[k].name)}</button>`).join('');
    $('diff').querySelectorAll('button').forEach(b => b.onclick = () => {
        G.difficulty = b.dataset.d; setNum('hirhizDiff', G.difficulty);
        renderDiff();
    });
}
function renderQuality() {
    $('quality').innerHTML = `<span class="row-lbl">${tr('GRAFİK:')}</span>` + Object.keys(QUALITY).map(k => `<button class="chip${k === quality ? ' on' : ''}" data-q="${k}">${tr(QUALITY[k].name)}</button>`).join('');
    $('quality').querySelectorAll('button').forEach(b => b.onclick = () => { setQuality(b.dataset.q); renderQuality(); });
}
// Başarımlar paneli (menüde açılır kapanır): açılanlar renkli, kilitliler gri ve açıklamalı
function renderAch() {
    const list = achList(), n = list.filter(a => a.got).length;
    $('ach-btn').textContent = tf('🏅 BAŞARIMLAR ({0}/{1})', n, list.length);
    $('ach').innerHTML = list.map(a => `<div class="ach-item${a.got ? ' got' : ''}"><span class="ach-ico">${a.got ? a.icon : '🔒'}</span>`
        + `<span class="ach-txt"><b>${tr(a.name)}</b><small>${tr(a.desc)}${a.progress !== null && !a.got ? ` (${a.progress}/${a.goal})` : ''}</small></span></div>`).join('');
}
$('rank-btn').onclick = () => openRanking(lbProgress(), selected);   // dünya sıralaması (leaderboard.js)
$('ach-btn').onclick = () => { renderAch(); $('ach').hidden = !$('ach').hidden; $('ach-btn').classList.toggle('open', !$('ach').hidden); };
function renderSound() { document.querySelectorAll('.snd').forEach(b => b.textContent = tr(isMuted() ? '🔇 SES KAPALI' : '🔊 SES AÇIK')); }
translateDom(); renderLevels(); renderDiff(); renderQuality(); renderSound(); renderLangs(); renderAch();
initNet({
    get version() { return VER; }, startGame: (id) => { selected = id; startGame(id); }, retry: () => retry(true), showWon: () => showWon(true), allDead: () => allDead(true),
    bossDefeated: () => G.onBossDefeated(true), spawnBoss, takeItem, breakBrickIdx: (i) => { const b = G.world.bricks && G.world.bricks[i]; if (b) breakBrick(b, true); },
    updateHud: () => updateHud(), onKillSync: () => G.level.mode ? G.level.mode.hud() : G.onKill && G.onKill(), onNetChange: () => { renderNet(); renderLevels(); }
});
renderNet();
document.querySelectorAll('.snd').forEach(b => b.onclick = () => { unlockAudio(); setMuted(!isMuted()); if (isMuted()) stopShouts(); renderSound(); });
$('start').onclick = () => { goFullscreenLandscape(); if (!isGuest() && isUnlocked(selected)) startGame(selected); };
$('resume').onclick = () => { goFullscreenLandscape(); resume(); };
const restartNow = () => G.rush ? startRush() : startGame(G.level.id);   // canavar koşusunda koşu baştan
$('restart').onclick = restartNow;
$('retry').onclick = retry;
$('dead-restart').onclick = restartNow;
$('again').onclick = restartNow;
$('next').onclick = () => { selected = G.level.id + 1; setNum('hirhiz3dLevel', selected); startGame(selected); };
document.querySelectorAll('.to-menu').forEach(b => b.onclick = toMenu);
$('pause-btn').onclick = () => G.state === 'play' ? pause() : resume();
document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement && G.state === 'play' && !input.touch) pause();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
// Oyun kolu: bağlanınca haber ver, kopunca duraklat
addEventListener('gamepadconnected', () => toast('🎮 OYUN KOLU BAĞLANDI', 1600));
addEventListener('gamepaddisconnected', () => { if (G.state === 'play') pause(); });
// Panellerde kol: ✕ ana düğmeye basar, Start hikâyeyi atlar (duraklatma frame() içinde)
let padWas = false;
function padMenu() {
    if (input.pad && !padWas && G.state === 'play') showHint();   // kol oyunda ilk kez kullanıldı: kol ipucu
    padWas = input.pad;
    const ok = input.padOk, st = input.padStart;
    input.padOk = input.padStart = false;
    if (storyOpen()) {
        input.pausePressed = false;
        if (ok) window.storyNext(); else if (st) window.endStory();
        return;
    }
    if (!ok) return;
    if (rankingOpen()) { closeRanking(); return; }
    if (!$('menu').hidden) $('start').click();
    else if (!$('pause').hidden) resume();
    else if (!$('dead').hidden) retry();
    else if (!$('won').hidden) { if (!$('next').hidden) $('next').click(); else if (!$('again').hidden) $('again').click(); }
}

// Telefon performansı: uzaktaki karakterler ve eşyalar çizilmez (sis zaten örter). Mesafeler grafik kalitesinden:
// [düşman, eşya, siper ve tuğla (streets.js W.cull)]
function cullFar() {
    const c = camera.position, [FAR_ENEMY, FAR_ITEM, FAR_PROP] = QL().far;
    for (const e of G.enemies) {
        if (!e.m.root.parent) continue;
        e.m.root.visible = Math.hypot(e.pos.x - c.x, e.pos.z - c.z) < FAR_ENEMY;
    }
    for (const it of G.world.items) if (!it.taken) it.mesh.visible = Math.hypot(it.pos.x - c.x, it.pos.z - c.z) < FAR_ITEM;
    if (G.world.cull) for (const k of G.world.cull) k.o.visible = (!k.brick || !k.brick.broken) && Math.hypot(k.x - c.x, k.z - c.z) < (k.far || FAR_PROP);
}

// --- ANA DÖNGÜ (sabit adım 1/60 s) ---
const STEP = 1 / 60;
let last = performance.now(), acc = 0, fpsEl = null, fpsN = 0, fpsT = 0;
if (/fps=1/.test(location.search)) { fpsEl = $('fps'); fpsEl.hidden = false; }
function step(dt) {
    pollInput();
    G.time += dt;
    if (G.level.mode) {
        updateNet(dt);
        G.level.mode.update(dt);
        if (G.state === 'play') { updateOutro(dt); updateRespawn(dt); }
        updateFx(dt); consumePresses();
        return;
    }
    if (input.gorillaPressed && G.state === 'play') toggleGorilla(player);
    updatePlayer(player, dt, cam.yaw);
    updateGorilla(player, dt);
    updatePowers(dt);
    updateNet(dt);
    if (G.state === 'play') updateCalm(dt);
    updateEnemies(dt);
    updateRecoils(dt);
    updateBoss(dt);
    updateHazards(dt);
    updateNeckBombs(dt);
    updateGrenades(dt);
    if (G.state === 'play') { updateLevel(dt); updateStreets(dt); }
    if (G.rush) rush.update(dt);
    updateWorld(G.world, dt, G.time);
    updateHalk(dt, G.time);
    updateFx(dt);
    consumePresses();
}
// Oyunun ilk 10 saniyesinde ortalama FPS 35'in altındaysa (ayar elle seçilmediyse) bir kez öner; ayarı kendiliğinden değiştirmez
const fpsWatch = { t: 0, n: 0, done: false };
function watchFps(dt) {
    if (fpsWatch.done || T) return;
    fpsWatch.t += dt;
    if (fpsWatch.t < 1.5) return;   // ilk kareler (shader derleme) sayılmaz
    fpsWatch.n++;
    if (fpsWatch.t < 10) return;
    fpsWatch.done = true;
    if (fpsWatch.n / (fpsWatch.t - 1.5) < 35 && quality !== 'low' && !qualityChosen()) toast('Oyun kasıyorsa menüden GRAFİK: DÜŞÜK seç', 3500);
}
function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (G.freeze) { faceCamera(player, cam.yaw); renderer.render(scene, camera); return; }   // test sürerken döngüyü test yönetir
    if (!warm.done || G.state === 'story') { acc = 0; return; }   // bölüm hazırlanıyor ya da hikâye ekranı önde: 3D çizilmez
    updateJuiceReal(dt);   // sarsıntı/parlama/FOV darbesi donmada da gerçek zamanla söner
    const stepping = G.state === 'play' || G.state === 'dead' || G.state === 'won' || (G.state === 'pause' && netOn());
    if (!stepping) pollInput();   // menü, duraklatma, hikâye: oyun kolu yine okunsun
    padMenu();
    if (input.pausePressed) { input.pausePressed = false; if (G.state === 'play') pause(); else if (G.state === 'pause') resume(); }
    if (input.restartPressed) { input.restartPressed = false; if (G.state === 'pause' || G.state === 'dead') restartNow(); }
    if (stepping) {   // çok oyunculuda duraklatınca oyun durmaz
        if (G.hitStop > 0) { G.hitStop -= dt; }
        else {
            acc += dt;
            let n = 0;
            while (acc >= STEP && n < 6) { step(STEP); acc -= STEP; n++; }
            if (n === 6) acc = 0;
        }
    } else if (G.state === 'menu') { if (G.level.mode) G.level.mode.idle && G.level.mode.idle(dt); else { updateWorld(G.world, dt, G.time += dt); updateHalk(dt, G.time); } }
    if (G.state === 'play') watchFps(dt);
    updateCamera(dt);
    cullFar(); faceCamera(player, cam.yaw);
    renderer.render(scene, camera);
    if (fpsEl) { fpsN++; fpsT += dt; if (fpsT > 0.5) { fpsEl.textContent = `${Math.round(fpsN / fpsT)} fps · ${renderer.info.render.calls} çizim`; fpsN = 0; fpsT = 0; } }
}
// Test: ?test=<senaryo>&bolum=2 (3d/js/test.js)
const Q = new URLSearchParams(location.search), T = Q.get('test');
// Telefon index.html'i ~10 dk önbellekte tutar; yeni sürüm yayındaysa sayfayı yeni adresle bir kez yeniden aç.
// Dosyalar değişince buradaki VER, version.txt ve bütün ?v= numaraları birlikte artırılır.
const VER = '1.43';
$('ver').textContent = tf('Sürüm {0}', VER);   // ana menüde: telefonda yeni sürümün yüklendiği buradan görülür
if (!T) fetch('version.txt?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(v => {
    v = v.trim();
    if (/^\d+(\.\d+)*$/.test(v) && v !== VER && Q.get('r') !== v) { Q.set('r', v); location.replace(location.pathname + '?' + Q); }
}).catch(() => {});
showPanel('menu');
if (T) { loadLevel(+Q.get('bolum') || 1); resetLevel(); requestAnimationFrame(frame); }
else (async () => {   // menü hemen kullanılır; arkasındaki dünya hazır olunca görünür
    await painted(); await skyReady(renderer);
    if (!G.level) { loadLevel(selected); resetLevel(); prepare(); }   // oyuncu beklemeden OYUNU BAŞLAT'a bastıysa openLevel yükler
    requestAnimationFrame(frame);
})();
window.bootReady = true;   // boot.js: açılış tamam
if (T) import('./test.js?v=1.43').then(m => m.runTest(T, window.__H = { G, input, camera, startGame: (n) => startGame(n || G.level.id), loadLevel, retry, step, STEP, cam, updateCamera,
    render: () => renderer.render(scene, camera),
    setQuality: (q) => setQuality(q, false), startRush, toMenu, renderLevels, selected: () => selected, quality: () => ({ q: quality, shadow: renderer.shadowMap.enabled, type: renderer.shadowMap.type, ratio: renderer.getPixelRatio(), fog: scene.fog && [scene.fog.near, scene.fog.far], map: sun && sun.shadow.mapSize.x }),
    callsAll: () => { cullFar(); const I = renderer.info; I.autoReset = false; I.reset(); renderer.render(scene, camera); I.autoReset = true; return I.render.calls; },   // gölge geçişi dahil
    calls: () => { cullFar(); renderer.render(scene, camera); return renderer.info.render.calls + ' çizim ' + renderer.info.render.triangles + ' üçgen'; } }));
