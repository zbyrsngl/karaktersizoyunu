// HIRHIZ 3D — ana döngü, kamera, ışık, bölüm yükleme, oyun akışı, menüler
import * as THREE from '../vendor/three.module.min.js';
import { G, UP, DIFFS, diff, addScore, toast } from './state.js?v=1.49';
import { initInput, pollInput, consumePresses, clearAll, input, releasePointer, keyLabel, moveKeys, isPad, dropPad } from './input.js?v=1.49';
import { buildWorld, updateWorld, ARENA, HW, makeBag, makeItem, START_Z } from './world.js?v=1.49';
import { lookOff, rebakeStatic } from './look.js?v=1.49';
import { updatePowers, applyPower, POWER_MAKERS } from './powerups.js?v=1.49';
import { updateStreets, resetStreets } from './streets.js?v=1.49';
import { createPlayer, resetPlayer, updatePlayer, updateHearts, addCollected, faceCamera, hurtPlayer } from './player.js?v=1.49';
import { spawnEnemies, clearEnemies, updateEnemies, hammerHit, throwAmmo } from './enemies.js?v=1.49';
import { updateHazards, clearHazards } from './hazards.js?v=1.49';
import { updateBoss, removeBoss } from './boss_core.js?v=1.49';
import { updateNeckBombs, clearNeckBombs } from './abiler.js?v=1.49';
import { toggleGorilla, setGorilla, updateGorilla, throwBanana } from './gorilla.js?v=1.49';
import { initFx, updateFx, clearFx, spawnFx, burst, floatText, shake, addTrauma, punch, updateJuiceReal, updateRecoils } from './fx.js?v=1.49';
import { unlockAudio, playSfx, playMusic, stopMusic, isMuted, setMuted, stopShouts } from './audio.js?v=1.49';
import { damp, angDiff, clamp, canvasTex, esc } from './util.js?v=1.49';
import { initGrenades, updateGrenades, clearGrenades, resetGrenadeStock, grenadeMax } from './grenade.js?v=1.49';
import { loadShop, earn, cash, apply as dressMe, closeShop, shopOpen, drawShop, label as shopLabel } from './dukkan.js?v=1.49';
import { clearHalk, resetHalk, updateHalk, halkTargets, halkBoxes } from './halk.js?v=1.49';
import { today, dailyWon, setCard, cardOf, share } from './gunluk.js?v=1.49';
import { placeCats, updateCats, catsIn, loadCats } from './kediler.js?v=1.49';
import { groundAt, segHitsBox } from './physics.js?v=1.49';
import { initMarks, updateMarks } from './isaret.js?v=1.49';
import { warm, warmUp, painted, skyReady } from './yukle.js?v=1.49';
import { playLevelStory, storyOpen } from './story3d.js?v=1.49';
import { initNet, updateNet, netEvent, netOn, netSceneChanged, netBeforeDispose, partnerDead, partnerPos, partnerHere, closeNet, coopNow, hostPlaying, backToGame, hostAt } from './net.js?v=1.49';
import { isGuest } from './enemies.js?v=1.49';
import { achEvent, achList } from './achievements.js?v=1.49';
import { makeRush, rushRecord, mmss, RUSH_LIST } from './bossrush.js?v=1.49';
import { SET, setOpt, settingsOpen, closeSettings } from './settings.js?v=1.49';
import { saveRun, clearRun, savedRun, applyRun, initMove, linkMove, openMove, closeMove, moveOpen } from './kayit.js?v=1.49';
import { startTeach, stopTeach, updateTeach, teachOn, askTeach } from './ogretici.js?v=1.49';
import { menuNav } from './kolmenu.js?v=1.49';
import { lbAfterWon, openRanking, closeRanking, rankingOpen } from './leaderboard.js?v=1.49';
import { tr, tf, lang, LANGS, LANG_NAMES, setLang, translateDom, numFmt } from './i18n.js?v=1.49';
import { LEVEL1 } from './level1.js?v=1.49';
import { LEVEL2 } from './level2.js?v=1.49';
import { LEVEL3 } from './level3.js?v=1.49';
import { LEVEL4 } from './level4.js?v=1.49';
import { LEVEL5 } from './level5.js?v=1.49';
import { LEVEL6 } from './level6.js?v=1.49';
import { LEVEL7 } from './level7.js?v=1.49';
import { LEVEL8 } from './level8.js?v=1.49';
import { LEVEL9 } from './level9.js?v=1.49';
import { LEVEL10 } from './level10.js?v=1.49';
import { LEVEL11 } from './level11.js?v=1.49';
import { LEVEL12 } from './level12.js?v=1.49';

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
const LEVELS = { 1: LEVEL1, 2: LEVEL2, 3: LEVEL3, 4: LEVEL4, 5: LEVEL5, 6: LEVEL6, 7: LEVEL7, 8: LEVEL8, 9: LEVEL9, 10: LEVEL10, 11: LEVEL11, 12: LEVEL12 };
const MAX_LEVEL = 12;
// Duyurulan ama henüz yapılmamış bölüm: menüde ve son bölümün karnesinde kapalı durur, seçilemez. Yapılınca LEVELS'e eklenir, burası null olur.
const SOON = { id: 13, name: 'ENFLASYON CANAVARI' };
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
// Grafik kalitesi (menü: GRAFİK). Antialias renderer kurulurken verildiği için burada değişmez. view: görüş mesafesi (m; 0: sınırsız):
// daha uzaktaki binalar çizilmez, sis oraya kadar kapatır (farCull)
const QUALITY = {
    low: { name: 'DÜŞÜK', ratio: 1, view: 190, shadow: 0, map: 0, fog: [30, 95], far: [36, 40, 45] },
    mid: { name: 'ORTA', ratio: 1.5, shadow: THREE.PCFShadowMap, map: 1024, fog: [40, 130], far: [48, 55, 60] },
    high: { name: 'YÜKSEK', ratio: 2, shadow: THREE.PCFSoftShadowMap, map: 2048, fog: [40, 130], far: [60, 70, 80] }
};
const qualityChosen = () => { try { return !!QUALITY[localStorage.getItem('hirhiz3dQuality')]; } catch (e) { return false; } };
let quality = (() => { try { const q = localStorage.getItem('hirhiz3dQuality'); if (QUALITY[q]) return q; } catch (e) {} return touchDevice ? 'mid' : 'high'; })();
const QL = () => QUALITY[quality];
// Akıcı görüntü: oyun kasarsa çözünürlük, sonra görüş mesafesi basamak basamak iner; rahatlayınca geri çıkar (watchFps). [çözünürlük çarpanı, görüş]
const STEPS = [[1, 0], [0.86, 0], [0.74, 260], [0.62, 190], [0.54, 140]];
const dyn = { i: 0 };
const viewDist = () => { const a = QL().view || 0, b = STEPS[dyn.i][1]; return a && b ? Math.min(a, b) : a || b; };
function fogRange() {   // hq bölümler ufka kadar görünür; görüş kısaysa sis oraya kadar
    const [n, f] = G.level.fogRange || QL().fog, v = G.level.fogRange ? viewDist() : 0;
    return v ? [Math.min(n, v * 0.3), Math.min(f, v * 0.96)] : [n, f];
}
// Piksel oranı, gölge açık/kapalı ve türü; sahne varsa güneşin gölge haritası ve sis de
function applyQuality() {
    const q = QL(), sm = renderer.shadowMap, was = sm.enabled + ':' + sm.type;
    setRatio();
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
    farT = 0;
    if (was !== sm.enabled + ':' + sm.type) {   // gölge açılıp kapanınca / türü değişince shader yeniden derlenmeli
        sm.needsUpdate = true;
        scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); });
    }
}
const setRatio = () => { const r = Math.min(devicePixelRatio, QL().ratio) * STEPS[dyn.i][0]; if (Math.abs(renderer.getPixelRatio() - r) > 0.001) renderer.setPixelRatio(r); };
function setQuality(q, save = true) {
    if (!QUALITY[q]) return;
    quality = q; resetDyn();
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
    [...ghosts.keys()].forEach(unghost); if (G.level && G.level.mode && G.level.mode.leave) G.level.mode.leave();   // arabadan iner (12. bölüm)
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
    initFx(scene); initGrenades(scene); initMarks(scene); scene.add(ghostBox, ...ghostEdges);
    // Özel bölümler (L.mode: 6 uçuş, 7 bulmaca, 12 araba) kendi dünyasını kurar, oyuncuyu, kamerayı ve akışı kendisi yönetir
    G.world = L.mode ? L.mode.build(scene, L) : buildWorld(scene, L);
    placeCats(scene, G.world); farList = farMeshes(); farT = 0;
    if (!player) { player = createPlayer(scene); dressMe(); } else scene.add(player.m.root);
    netSceneChanged(scene);   // çok oyunculu: arkadaşın karakteri de yeni sahneye
    document.body.classList.toggle('mode-flight', !!L.mode && L.mode.kind === 'flight');
    document.body.classList.toggle('mode-puzzle', !!L.mode && L.mode.kind === 'puzzle');
    document.body.classList.toggle('mode-drive', !!L.mode && L.mode.kind === 'drive');
    $('b-jump').querySelector('span').textContent = tr(L.mode && L.mode.kind === 'drive' ? 'ÇAKAR' : 'ZIPLA');
    $('b-bribe').innerHTML = `<b>□</b>${tr(L.ammoName)}`;
    $('collect-ico').textContent = L.collect.icon;
}
// Eski sahnenin ekran kartındaki kopyalarını bırak (oyuncu modeli yeni sahneye taşındığı için ona dokunulmaz). Dünyalar ve dokular
// sayfanın belleğinde saklanır; bölüm yeniden açılınca yukle.js ekran kartına yeniden gönderir. Bırakılmazsa bölümler dolaşıldıkça
// ekran kartı belleği birikir (11 bölümde 130 → 470 MB) ve telefon görüntüyü geri alabilir.
const freeTex = t => { if (t && t.isTexture && !t.isRenderTargetTexture && t.image) t.dispose(); };
function disposeScene(sc) {
    if (player) sc.remove(player.m.root);
    sc.remove(ghostBox, ...ghostEdges);
    netBeforeDispose(sc);
    sc.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
        for (const m of ms) { for (const k in m) freeTex(m[k]); if (m.uniforms) for (const k in m.uniforms) freeTex(m.uniforms[k].value); }
    });
    if (sc.background && sc.background.dispose) sc.background.dispose();
    if (sun) sun.dispose();   // gölge haritası (her bölümün kendi güneşi var)
}

// --- KAMERA: oyuncunun arkasında, sürükleyerek döner; hareket ederken yavaşça arkaya geçer ---
const cam = { yaw: 0, pitch: 0.32, dist: 7.2, target: new THREE.Vector3(), idle: 0 };
const PITCH_MIN = -0.85, PITCH_MAX = 1.35;
function updateCamera(dt) {
    const p = G.player;
    if (G.level.mode) { G.level.mode.camera(camera, dt); if (G.level.mode.yaw !== undefined) cam.yaw = G.level.mode.yaw; input.camDX = input.camDY = 0; applyShake(); return; }
    const sens = (input.pad ? 0.0028 : input.touch ? 0.0045 : 0.0028) * SET.sens;   // kol: sağ çubuk zaten kare başına sabit piksel verir
    if (G.state === 'play' || G.state === 'dead') {
        cam.yaw -= input.camDX * sens;
        cam.pitch = clamp(cam.pitch + input.camDY * sens * (SET.invert ? -0.8 : 0.8), PITCH_MIN, PITCH_MAX);   // yukarıdaki nişancılara, aşağıdaki çukura bakabilsin
    }
    if (input.camDX || input.camDY) { cam.idle = 0; G.looked = (G.looked || 0) + Math.abs(input.camDX) + Math.abs(input.camDY); } else cam.idle += dt;
    input.camDX = input.camDY = 0;
    // Otomatik takip: bir süre kameraya dokunulmazsa, yürürken arkasına geçer (karşıya yürürken dönmez)
    const speed = Math.hypot(p.vel.x, p.vel.z);
    if (SET.follow && G.state === 'play' && cam.idle > 1.0 && speed > 2 && !p.shield) {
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
    updateGhosts();
    applyShake();
    updateMarks(camera, dt, !!QL().shadow);
    // Güneş oyuncuyu izler (gölgeler keskin kalsın)
    const sd = G.level.hq && G.level.hq.sunDir;
    if (sd) sun.position.set(p.pos.x, p.pos.y, p.pos.z - 3).addScaledVector(sd, 28);
    else sun.position.set(p.pos.x + 10, p.pos.y + 24, p.pos.z + 8);
    sun.target.position.set(p.pos.x, p.pos.y, p.pos.z - 3);
}

// Kamerayla karakterin arasına giren tuğla ve raflar saydamlaşır, yalnızca kenar çizgileri kalır: karakter ve önü hep görünsün
// (gölgeleri kalır, çarpışma değişmez). Tek ortak malzeme; loadLevel gizli kutuyu ve çizgileri sahneye koyar ki gölgelendiricileri
// bölüm açılırken derlensin (yukle.js), oyunda takılmasın.
const ghostM = new THREE.MeshBasicMaterial({ color: '#e0b27e', transparent: true, opacity: 0.3, depthWrite: false });
const ghostBox = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), ghostM); ghostBox.visible = false;
const edgeG = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), edgeM = new THREE.LineBasicMaterial({ color: '#fff1d6', transparent: true, opacity: 0.55, depthWrite: false });
const ghostEdges = Array.from({ length: 8 }, () => { const l = new THREE.LineSegments(edgeG, edgeM); l.visible = false; return l; });
const ghosts = new Map(), gHead = new THREE.Vector3(), gBody = new THREE.Vector3();   // çarpışma kutusu → [[mesh, asıl malzemesi], ...]
function unghost(a) { ghosts.get(a).forEach(([o, m]) => { o.material = m; }); ghosts.delete(a); }
function updateGhosts() {
    const c = camera.position, p = G.player.pos;
    gHead.set(p.x, p.y + 1.55, p.z); gBody.set(p.x, p.y + 0.9, p.z);
    for (const a of G.world.solids) {
        if ((a.type !== 'brick' && a.type !== 'shelf') || !a.mesh) continue;
        const was = ghosts.has(a), m = was ? 0.3 : 0.1;   // saydamken pay büyük: sınırda yanıp sönmesin
        const hit = a.active && a.min.z < c.z + 12 && a.max.z > c.z - 12 && (segHitsBox(c, c, a, was ? 1.5 : 1.2) || segHitsBox(c, gHead, a, m) || segHitsBox(c, gBody, a, m));
        if (hit === was) continue;
        if (was) { unghost(a); continue; }
        const list = [], add = o => { if (o.isMesh) { list.push([o, o.material]); o.material = ghostM; } };
        if (a.mesh.isMesh) add(a.mesh); else a.mesh.traverse(add);   // rafın ince ayakları olduğu gibi kalır
        ghosts.set(a, list);
    }
    let n = 0;
    for (const a of ghosts.keys()) { const l = ghostEdges[n]; if (!l) break; n++; l.visible = true; l.position.addVectors(a.min, a.max).multiplyScalar(0.5); l.scale.subVectors(a.max, a.min); }
    while (n < ghostEdges.length) ghostEdges[n++].visible = false;
}

// Sarsıntı (travma karesi kadar)
function applyShake() {
    // FOV darbesi: büyük vuruşta kamera bir an içeri çeker (kolay-dışa yumuşak söner)
    const pv = shake.on ? punch.v * punch.v : 0, fov = (baseFov + (G.level && G.level.mode && G.level.mode.fov || 0)) * (1 - 0.07 * pv);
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
    if (!fromNet) netEvent('hammer', { f: p.facing, c: p.combo, u: p.heavy ? 1 : 0 });
    const B = G.boss, onBoss = B && !B.dead && B.onHammer && (B.hitTest(point.clone().setY(1.2)) || Math.hypot(point.x - B.pos.x, point.z - B.pos.z) < 1.2);
    if (isGuest()) { if (onBoss && !fromNet && B.guestHammer) B.guestHammer(point); return; }   // hasara ev sahibi karar verir; canavarın yalnız vuranı iten tepkisi burada
    for (const b of G.world.bricks) {   // tuğlalar
        if (b.broken) continue;
        const c = b.mesh.position;
        const r = p.power && p.power.hammer > 0 ? 1.8 : p.combo === 2 ? 1.5 : 1.1;   // dev balyoz ve serinin son vuruşu daha geniş alanı kırar
        if (Math.abs(c.x - point.x) < r && Math.abs(c.z - point.z) < r && point.y + 1.2 > b.aabb.min.y && point.y - 0.6 < b.aabb.max.y) breakBrick(b);
    }
    if (onBoss) B.onHammer(point);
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
const toE = new THREE.Vector3(), locked = { pt: null, e: null };   // locked: kilitlenen hedef (isaret.js çerçevesi)
function assistTarget(p, cone) {
    let best = null, bs = cone; locked.e = null;
    const consider = (pt, maxD, who) => {
        toE.copy(pt).sub(camera.position);
        const d = toE.length(); if (d > maxD || d < 1) return;
        const a = toE.angleTo(camDir);
        if (a < bs) { bs = a; best = pt; locked.e = who; }
    };
    for (const e of G.enemies) {
        if (e.dead || e.kind === 'duran' || !e.m.root.visible || (e.lit < 0.12 && Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) > 5)) continue;   // 11. bölüm: karanlıkta kalana kilitlenmez
        consider(e.pos.clone().setY(e.pos.y + (e.T.height || 1.9) * 0.6), 40, e);
    }
    const B = G.boss;
    if (B && !B.dead) consider(B.pos.clone().setY(B.pos.y + 1.3), 45, B);
    return locked.pt = best;
}
const assistCone = () => input.touch || input.pad ? 0.23 : 0.07;   // çubukla nişan zor: dokunmatik kadar yardım
G.aimAssist = () => { camera.getWorldDirection(camDir); assistTarget(G.player, assistCone()); return locked; };
G.aimTarget = (p, bomb) => {
    camera.getWorldDirection(camDir);
    const assisted = assistTarget(p, assistCone());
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
    deadT = 1.5;
};
// "YAKALANDIN" paneli 1,5 sn sonra, oyun saatiyle: duraklatınca bekler, bu arada bölüm yeniden başlarsa hiç açılmaz
let deadT = 0;
function updateDead(dt) {
    if (deadT <= 0 || G.state !== 'play') return;
    if (!player.dead) { deadT = 0; return; }
    if ((deadT -= dt) > 0) return;
    G.state = 'dead'; $('dead').querySelector('.desc').textContent = tr('Canın bitti.'); showPanel('dead'); releasePointer();
}
const key = (k) => `hirhiz3d${k}${G.level.id}`;
const getNum = k => { try { return +localStorage.getItem(k) || 0; } catch (e) { return 0; } };
const setNum = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
// Canavar haber verdiğinde oyuncu ölmüşse ya da oyun duraklatılmışsa haber saklanır (G.bossPending), oyun sürünce step() yeniden çağırır.
// Canavar bunu yalnızca bir kez bildirir: kaybolursa bölüm hiç bitmez.
G.onBossDefeated = (fromNet) => {
    if (isGuest() && !fromNet && coopNow()) return;   // misafir: ev sahibinin bildirmesini bekler
    if (G.state !== 'play' || (player.dead && !coopNow() && !G.rush)) { G.bossPending = !isGuest() && G.state !== 'won'; return; }
    G.bossPending = false;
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
    G.state = 'won'; releasePointer(); stopMusic(); stopTeach(); clearRun(G.level.id);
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
        allThree: Object.keys(LEVELS).every(i => getNumRaw(`hirhiz3dStars${i}`) >= 3), coop: netOn(), collect: G.collect, time: G.time - G.startT });
    $('won-unlock').hidden = !opened; $('won-unlock').textContent = opened ? tf('🔓 {0}. BÖLÜM AÇILDI!', L.id + 1) : '';
    const next = LEVELS[L.id + 1];
    $('next').hidden = !next; if (next) $('next').textContent = tf('{0}. BÖLÜME GEÇ', L.id + 1);
    $('won-soon').hidden = !!next;
    $('won-teaser').hidden = !SOON || !!next; if (SOON) { $('tz-no').textContent = tf('{0}. BÖLÜM', SOON.id); $('tz-name').textContent = tr(SOON.name); $('tz-tag').textContent = tr('PEK YAKINDA'); }   // sıradaki bölümün duyurusu
    $('won-soon').textContent = tr(L.id === MAX_LEVEL ? "TEBRİKLER! 3D'deki bütün bölümleri bitirdin." : "Sonraki bölüm 3D'de yakında.");
    if (isGuest()) { $('next').hidden = true; $('again').hidden = true; $('won-soon').hidden = false; $('won-soon').textContent = tr('Ev sahibi sonraki bölümü seçecek.'); }
    else $('again').hidden = false;
    { const d = dailyWon(isUnlocked); $('won-daily').hidden = !d; if (d) { $('won-daily').textContent = d.text; $('won-daily').classList.toggle('bad', !d.ok); } }   // günlük görev
    setCard(cardOf(L, stars)); $('won-share').hidden = false;
    { const got = earn(G.score); $('won-cash').hidden = !got; $('won-cash').textContent = tf('🛒 Kasana {0} eklendi. Kasada: {1}', numFmt(got), numFmt(cash())); }
    lbAfterWon($('won-lb'), lbProgress(), L.id);   // dünya sıralaması: isim sorulur ya da rekor gönderilir, bu bölümdeki yer yazılır (misafir de kendi cihazından)
    showPanel('won');
};

// --- TOPLANANLAR, KONTROL NOKTASI, CANAVAR ---
// Mıknatıs (dükkân): aynı kattaki yakın eşya oyuncuya süzülür; raftaki eşya yerdekine gelmez. Bölüm yeniden başlayınca yerine döner (it.home)
function pull(it, p, dt) {
    const dx = p.pos.x - it.pos.x, dz = p.pos.z - it.pos.z, d = Math.hypot(dx, dz), dy = it.baseY - p.pos.y;
    if (d > UP.magnet || d < 0.05 || dy > 1.4 || dy < -1.2) return;
    if (!it.home) it.home = [it.pos.x, it.baseY, it.pos.z];
    const s = Math.min(d, (4 + 9 * (1 - d / UP.magnet)) * dt);
    it.pos.x += dx / d * s; it.pos.z += dz / d * s; it.baseY += (p.pos.y - it.baseY) * Math.min(1, dt * 6);
}
function updateLevel(dt) {
    const p = G.player, W = G.world, L = G.level;
    for (const it of W.items) {
        if (it.taken) continue;
        if (UP.magnet && !p.dead) pull(it, p, dt);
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
    for (const cp of W.checkpoints) if (!cp.reached && p.pos.z < cp.z && !p.dead) {
        cp.mark(true); saveRun(true);
        toast('KONTROL NOKTASI!', 1600, '#86efac');
        spawnFx('collect', new THREE.Vector3(7, 3.5, cp.z), 2);
        playSfx('coin', { rate: 0.8 });
    }
    updateOutro(dt);
    const pp = coopNow() && partnerHere() ? partnerPos() : null;
    if (!isGuest() && W.barricade.open && !G.boss && !G.bossDone && ((p.pos.z < ARENA.z0 - 3 && !p.dead) || (pp && pp.z < ARENA.z0 - 3))) { spawnBoss(); netEvent('boss'); }
    updateRespawn(dt); updateJoin(dt);
}

// --- ÇOK OYUNCULU YARDIMCILARI (net.js) ---
// Ölünce 4 sn sonra arkadaşın yanında doğ (uçuşta: uçağı arkadaşın yanında); ikiniz de öldüyseniz ev sahibi bölümü yeniden başlatır
let respawnT = 0;
function updateRespawn(dt) {
    const p = G.player;
    if (!p.dead || respawnT <= 0) return;
    if (!coopNow()) { respawnT = 0; deadT = 0.8; return; }   // beklerken arkadaş oyundan çıktı ya da bağlantı koptu: tek kişilik gibi devam
    respawnT -= dt;
    if (respawnT > 0) return;
    if (!partnerDead() && partnerHere()) { if (G.level.mode) G.level.mode.respawn(); else respawnAt(partnerPos()); }
    else if (!isGuest()) allDead();
    else respawnT = 0.5;
}
function respawnAt(pos) {
    const p = G.player;
    deadT = 0;
    p.dead = false; p.deadT = 0; p.hp = p.maxHp; p.invuln = 2.5; p.vel.set(0, 0, 0);
    p.m.body.rotation.set(0, 0, 0); p.m.root.visible = true;
    p.pos.set(pos.x + 1.2, pos.y + 0.5, pos.z); p.safe.copy(p.pos);
    updateHearts(); toast('ARKADAŞININ YANINDA DOĞDUN!', 1600, '#86efac');
}
// Misafir oyuna sonradan girdi (menüden döndü ya da ev sahibi çoktan ilerlemişti): başa değil, ev sahibinin yanına
let joinT = 0;
function updateJoin(dt) {
    if (joinT <= 0) return;
    joinT -= dt;
    const at = coopNow() && isGuest() && !G.level.mode ? hostAt() : null;
    if (!at) return;
    joinT = 0;
    if (at.distanceTo(player.pos) > 25) respawnAt(at);
}
function allDead(fromNet) {
    if (G.state !== 'play') return;
    if (!isGuest()) netEvent('alldead');
    G.state = 'dead'; showPanel('dead'); releasePointer();
    const g = isGuest();
    $('retry').hidden = g; $('dead-restart').hidden = g;
    $('dead').querySelector('.desc').textContent = tr(g ? 'İkiniz de yakalandınız. Ev sahibi yeniden başlatacak.' : partnerHere() ? 'İkiniz de yakalandınız!' : 'Canın bitti.');
}
function spawnBoss() {
    if (G.boss || G.bossDone) return;
    G.level.boss(scene);
    if (G.level.bossMusic) playMusic(G.level.bossMusic);   // 9. bölüm: SELO'nun türküsü
    G.bossDone = true;
    $('battery').hidden = true;   // canavar dövüşünde şarj azalmaz (üstteki çubuk canavarın)
    addTrauma(0.3); saveRun(true);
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
    const back = g && hostPlaying();   // misafir menüde, ev sahibi oynuyor: geri dönebilir
    $('start').disabled = g && !back; $('start').textContent = tr(back ? 'OYUNA DÖN' : g ? 'EV SAHİBİ BAŞLATACAK' : 'OYUNU BAŞLAT');
    $('levels').classList.toggle('locked', g);
    $('net-btn').classList.toggle('on', on);
    $('partner').hidden = true;
    renderRush();
    $('retry').hidden = false; $('dead-restart').hidden = false;
}
const reveal = el => { if (!el.hidden) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); };   // yan tutulan telefonda açılan bölüm BAŞLAT düğmesinin altında kalmasın
$('net-btn').onclick = () => { const el = $('net'); el.hidden = !el.hidden; reveal(el); };

// --- CANAVAR KOŞUSU (bossrush.js) ---
// 10. bölüm bitirildiyse menüde görünür; iki kişilik oyunda şimdilik kapalı
function renderRush() {
    const b = $('rush-btn'), r = rushRecord();
    b.hidden = netOn() || !(levelDone(10) || levelDone(MAX_LEVEL) || URLQ.get('kosu') === '1');
    b.textContent = tr('👹 CANAVAR KOŞUSU') + (r.best ? ' · ⏱ ' + mmss(r.best) : r.max ? ` · ${r.max}/${RUSH_LIST.length}` : '');
}
function startRush() {
    if (netOn()) return;
    unlockAudio(); releasePointer(); stopTeach();
    rush.start();
}
// Ayarlardaki "öğreticiyi oyna": 1. bölüm öğreticiyle baştan (yalnız menüde ve tek kişilikte)
G.canTeach = () => G.state === 'menu' && !netOn();
G.playTeach = () => { askTeach(); selected = 1; setNum('hirhiz3dLevel', 1); renderLevels(); startGame(1); };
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
        $('won-daily').hidden = $('won-share').hidden = true;
        { const got = earn(r.beaten * 10000); $('won-cash').hidden = !got; $('won-cash').textContent = tf('🛒 Kasana {0} eklendi. Kasada: {1}', numFmt(got), numFmt(cash())); }   // yenilen her canavar 10.000
        $('won-unlock').hidden = true; $('won-soon').hidden = $('won-teaser').hidden = true; $('next').hidden = true; $('again').hidden = false;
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
function updateGrenadeHud() { const n = G.grenades || 0; $('grenades').textContent = '💣'.repeat(n) + '·'.repeat(Math.max(0, grenadeMax() - n)); $('b-grenade').classList.toggle('empty', !n); }
// Bomba atılınca / yenisi gelince sayaç; yenisi gelince kısa parlama
G.onGrenadeCount = (gained) => {
    updateGrenadeHud();
    if (gained) { const r = $('gren-row'); r.classList.remove('pulse'); void r.offsetWidth; r.classList.add('pulse'); }
};

// --- OYUN AKIŞI ---
function resetLevel() {
    clearEnemies(scene); removeBoss(scene); clearFx(); clearHazards(); clearGrenades(); resetGrenadeStock(); clearNeckBombs(); setGorilla(player, false);
    if (G.outro) { G.outro.remove(); G.outro = null; }
    deadT = respawnT = 0; G.bossPending = false; G.stats = { dodge: 0, slam: 0, blast: 0 };   // günlük görev sayaçları
    G.startT = G.time;   // G.time hiç sıfırlanmaz: "en son ne zaman" diye saklanan anlar (ses, atış araları) bozulmasın; bölüm süresi = G.time - G.startT
    const W = G.world, L = G.level;
    if (L.mode) {
        G.score = 0; G.kills = 0; G.collect = 0; G.livesLost = 0; G.thrown = 0; G.bossDone = false; G.target = L.target;
        $('battery').hidden = true;
        resetPlayer(player, START);
        L.mode.reset();
        updateHud(); updateHearts();
        return;
    }
    W.items = W.items.filter(it => { if (it.temp) { scene.remove(it.mesh); return false; } return true; });
    W.items.forEach((it, i) => { it.taken = false; it.mesh.visible = true; it.id = it.id || 'i' + i; if (it.home) { it.pos.x = it.home[0]; it.baseY = it.home[1]; it.pos.z = it.home[2]; it.pos.y = it.baseY; it.home = null; } });
    W.bricks.forEach(b => { b.broken = false; b.mesh.visible = true; b.aabb.active = true; });
    resetHalk();
    W.barricade.open = false; W.barricade.t = 0; W.barricade.group.position.y = 0; W.barricade.aabb.active = true;
    W.checkpoints.forEach(c => c.mark(false));
    G.score = 0; G.kills = 0; G.collect = 0; G.livesLost = 0; G.thrown = 0; G.bossDone = false; G.target = L.target;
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
function startGame(id = selected, run = null) {   // run: yarım kalan bölümün kaydı (kayit.js)
    unlockAudio();
    if (netOn() && !isGuest()) { G.run = (G.run || 0) + 1; netEvent('level', { id, diff: G.difficulty, r: G.run }); }
    const fresh = !G.level || G.level.id !== id, story = !storyDoneFor[id];   // menünün arkasındaki dünya hâlâ kuruluyorsa openLevel yeniden bakar
    if (T || (!fresh && !story && warm.done)) { openTok++; showLoading(0); beginLevel(id, run); return; }   // aynı bölüm baştan: beklemeden
    openLevel(id, fresh, story && !run, run);
}
// Bölümü donmadan aç: yükleme ekranı → dünya kurulur → hikâye oynarken gölgelendiriciler arkada derlenir → oyun
let openTok = 0;
async function openLevel(id, fresh, story, run) {
    const tok = ++openTok, live = () => tok === openTok;   // bu sırada başka bölüm başlatılırsa (ev sahibi) bu açılış bırakılır
    endRush(); hidePanels(); stopMusic(); releasePointer(); clearAll(); G.state = 'story';
    if (fresh) { showLoading(id); await painted(); await skyReady(renderer); if (!live()) return; if (!G.level || G.level.id !== id) { loadLevel(id); resetLevel(); prepare(); } }
    if (story) { storyDoneFor[id] = true; showLoading(0); await new Promise(r => playLevelStory(id, r)); if (!live()) return; }
    if (!warm.done) { showLoading(id); await warm.p; if (!live()) return; }
    showLoading(0); beginLevel(id, run);
}
const prepare = () => warmUp(renderer, scene, camera, () => { updateCamera(0); renderer.render(scene, camera); });
function showLoading(id) {
    $('loading').hidden = !id;
    if (id) { $('load-name').textContent = tr(LEVELS[id].name); $('load-text').textContent = tr('BÖLÜM HAZIRLANIYOR…'); }
}
const storyDoneFor = {};
function beginLevel(id, run) {
    endRush();
    if (!G.level || G.level.id !== id) loadLevel(id);
    resetLevel();
    const cont = !!run && applyRun(run);
    if (cont) {   // kaldığı yerden: düşmanlar birkaç saniye bekler
        const at = backAt(run.b); player.pos.copy(at); player.safe.copy(at); cam.target.copy(at).setY(1.6); G.calm = 4; G.calmStart = at.clone(); updateHud(); updateHearts(); if (G.level.battery) updateBattery();
    } else if (run) { clearRun(); toast('KAYIT BU SÜRÜME UYMUYOR: BÖLÜM BAŞTAN', 3000, '#fca5a5'); }
    joinT = isGuest() ? 6 : 0;
    hidePanels();
    G.state = 'play'; dyn.t = Math.min(dyn.t, -1.5); dyn.n = 0;
    clearAll();
    playMusic(G.level.music);
    if (!run || cont) toast(cont ? 'KALDIĞIN YERDEN DEVAM!' : G.level.mission, cont ? 1800 : 3000, cont ? '#86efac' : undefined);
    if (cont) { stopTeach(); showHint(); }
    else if (!startTeach(!T && topDone() === 0, !netOn())) {   // ilk oyunda öğretici; o yoksa kısa ipucu
        const d = !netOn() && !T && today(isUnlocked), daily = d && !d.done && d.lv === id ? '📅 ' + d.text : null;   // bugünün görevi bu bölümdeyse hatırlat
        if (!G.level.mode) setTimeout(() => { if (G.state === 'play' && (G.calm > 0 || daily)) toast(daily || 'ETRAFI TANI: DÜŞMANLAR BİRAZDAN HAREKETE GEÇECEK', 3200, '#93c5fd'); }, 3400);
        showHint();
    }
}
let lastThrowCry = -99;   // bomba atarken üstünde çıkan yazı sık tekrarlanmasın
G.onGrenadeThrown = (from, to) => {
    achEvent('grenade');   // başarım: toplam el bombası (yalnızca bu cihazın oyuncusu)
    const p = G.player;
    if (p && G.time - lastThrowCry > 6) { lastThrowCry = G.time; floatText('AL BAKALIM!', p.pos.clone().setY(p.pos.y + 2.6), '#fef3c7', 0.36, 1.2); }
    if (from) netEvent('gren', { from: from.toArray(), to: to.toArray() });
};
// Ölünce: kontrol noktasından (ya da canavar meydanının girişinden) devam
// Sakin başlangıç: süre dolunca, oyuncu ilerleyince ya da ilk vuruşta biter (enemies.js c.canStart)
const CALM_T = 14;
function updateCalm(dt) {
    if (!(G.calm > 0)) return;
    G.calm -= dt;
    const p = G.player, far = p && G.calmStart && Math.hypot(p.pos.x - G.calmStart.x, p.pos.z - G.calmStart.z) > 28;
    if (teachOn()) G.calm = Math.max(G.calm, 3);   // öğretici sürerken düşmanlar bekler (uzaklaşırsa beklemez)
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
// Devam yeri: canavar meydanının girişi, yoksa geçilen son kontrol noktası, o da yoksa baş (çukur kenarındaysa sağlam yere kayar: 8, 9, 10. bölümler)
function backAt(boss) {
    const cp = G.world.checkpoints.filter(c => c.reached).pop();
    return safeSpawn(boss ? new THREE.Vector3(0, 0, ARENA.z0 - 2) : cp ? new THREE.Vector3(0, 0, cp.z - 1) : START.clone());
}
function retry(fromNet) {
    if (!isGuest()) netEvent('retry');
    respawnT = deadT = 0;
    hidePanels(); clearAll();
    const p = G.player, W = G.world;
    if (G.level.mode) { G.level.mode.retry(); G.state = 'play'; updateHearts(); playMusic(G.level.music); return; }
    if (G.boss && !G.boss.dead && G.boss.reset) G.boss.reset();   // birlikte öldüyseniz canavar yenilmiş sayılır: bölüm sonu gelir
    const at = backAt(!!G.boss);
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
    G.state = 'pause'; stopShouts(); showPanel('pause'); releasePointer(); $('pause-note').hidden = !!(G.level.mode || G.rush || G.net);
}
function resume() { if (G.state !== 'pause') return; hidePanels(); G.state = 'play'; clearAll(); }
function toMenu(fromNet) {
    if (fromNet !== true) netEvent('menu');   // iki kişilik: arkadaşın bilsin
    saveRun();   // yarım kalan bölüm: menüde DEVAM ET
    openTok++; showLoading(0); endRush(); hidePanels(); G.state = 'menu'; stopShouts(); renderLevels(); renderAch(); renderNet(); showPanel('menu'); stopMusic(); releasePointer();
}
// Misafir: ev sahibi ana menüye döndü. Düşmanlara o karar verdiği için oyun onsuz sürmez: misafir de menüye, yeni bölümü birlikte beklesin
function hostLeft() {
    if (G.state === 'menu') return;
    if (storyOpen()) window.endStory();
    toMenu(true); toast('EV SAHİBİ MENÜYE DÖNDÜ', 3000, '#fca5a5');
}

function showPanel(id) { hidePanels(); $(id).hidden = false; document.body.classList.toggle('in-menu', true); }
function hidePanels() { ['menu', 'pause', 'dead', 'won'].forEach(k => $(k).hidden = true); closeSettings(); closeRanking(); closeShop(); closeMove(); document.body.classList.remove('in-menu'); if (document.activeElement) document.activeElement.blur(); }   // iki kişilikte ev sahibi başlatınca misafirin açık paneli oyunun üstünde kalmasın

function showHint() {
    const h = $('hint'), A = tr(G.level.ammoName).toLocaleLowerCase(lang), K = a => esc(keyLabel(a));
    h.innerHTML = G.level.hint ? tr(G.level.hint(input.touch || touchDevice, input.pad, input.lefty))
        : input.pad
        ? tf('Sol çubuk yürü · Sağ çubuk kamera · ✕ zıpla · ○ balyoz · □ {0} · △ kalkan · R3 yuvarlan<br>L1 el bombası · R1 goril · L3 hızlı koş', A)
        : input.touch || touchDevice
        ? tf(input.lefty ? 'Sağ: yürü · Solda sürükle: kamera<br>✕ zıpla · ○ balyoz · △ kalkan (basılı tut) · □ {0} · 🤸 yuvarlan · 💣 el bombası · 🦍 goril (canavarda)'
            : 'Sol: yürü · Sağda sürükle: kamera<br>✕ zıpla · ○ balyoz · △ kalkan (basılı tut) · □ {0} · 🤸 yuvarlan · 💣 el bombası · 🦍 goril (canavarda)', A)
        : tf('{0} yürü · {1} hızlı koş · Fare: kamera ve nişan (önce oyuna tıkla) · {2} zıpla · {3} yuvarlan<br>Sol tık {4} · {5} balyoz · {6} el bombası · {7} / sağ tık kalkan · {8} goril modu (canavarda) · {9} duraklat',
            esc(moveKeys()), K('sprint'), K('jump'), K('roll'), A, K('hammer'), K('grenade'), K('shield'), K('gorilla'), K('pause'));
    h.classList.add('on'); setTimeout(() => h.classList.remove('on'), 7000);
}

// Menü: bölüm seçimi, zorluk, ses
function renderLevels() {
    if (!isUnlocked(selected)) selected = topUnlocked();   // kayıtlı seçim kilitliyse açık olan en yüksek bölüm
    $('levels').innerHTML = Object.values(LEVELS).map(L => {
        const st = getNumRaw(`hirhiz3dStars${L.id}`), lock = !isUnlocked(L.id);
        return `<button class="chip lvl${L.id === selected ? ' on' : ''}${lock ? ' lock' : ''}" data-l="${L.id}">${lock ? '🔒 ' : ''}${tr(L.menuTitle)}${st ? ` <span class="st">${'⭐'.repeat(st)}</span>` : ''}</button>`;
    }).join('') + (SOON ? `<button class="chip soon" type="button">🔒 ${SOON.id} · ${tr(SOON.name)} <span class="soon-tag">${tr('PEK YAKINDA')}</span></button>` : '');
    $('levels').querySelectorAll('button').forEach(b => b.onclick = () => {
        if (b.classList.contains('soon')) { toast(tf('{0}. BÖLÜM PEK YAKINDA!', SOON.id)); return; }
        if (isGuest()) return;
        const n = +b.dataset.l;
        if (!isUnlocked(n)) { toast(tf('Önce {0}. bölümü bitir!', n - 1)); return; }
        selected = n; setNum('hirhiz3dLevel', selected); renderLevels();
    });
    const T3 = campaignTotals();
    $('menu-total').textContent = tf('⭐ {0} / {1} · 💰 Toplam en iyi: {2}', T3.stars, T3.max, numFmt(T3.best)) + (T3.stars >= T3.max ? ' 🏆' : '');
    const L = LEVELS[selected], best = getNumRaw(`hirhiz3dBest${L.id}`);
    const cats = catsIn(L.id);   // gizli kediler (kediler.js)
    $('menu-sub').textContent = tf('{0}. BÖLÜM · {1}', L.id, tr(L.name)) + (cats < 0 ? '' : ` · 🐱 ${cats}/3`);
    $('menu-desc').textContent = tr(L.desc);
    const s = !netOn() && savedRun();   // yarım kalan bölüm (kayit.js)
    $('cont').hidden = !s; if (s) $('cont').textContent = `▶ ${tr('DEVAM ET')} · ${tf('{0}. BÖLÜM', s.lv)} · ${s.b ? '👹' : `✊ ${Math.min(s.k, LEVELS[s.lv].target)}/${LEVELS[s.lv].target}`} · 💰 ${numFmt(s.sc)}`;
    renderDaily();
    $('menu-best').textContent = best ? tf('{0}. bölüm en iyi: {1}', L.id, numFmt(best)) : '';
}
// Günlük görev satırı: basınca o bölüm başlar (gunluk.js)
function renderDaily() {
    const d = today(isUnlocked), b = $('daily'); b.hidden = netOn(); b.classList.toggle('done', d.done); b.dataset.l = d.done ? '' : d.lv;
    const fire = d.streak ? ` · 🔥 ${d.streak}` : '';
    b.innerHTML = d.done ? tr('📅 Bugünün görevi tamam. Yarın yenisi var.') + fire : `📅 ${tr('GÜNLÜK GÖREV')}: ${d.text} <b>+${numFmt(d.pay)} 💰${fire}</b>`;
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
$('ach-btn').onclick = () => { renderAch(); $('ach').hidden = !$('ach').hidden; $('ach-btn').classList.toggle('open', !$('ach').hidden); reveal($('ach')); };
function renderSound() { document.querySelectorAll('.snd').forEach(b => b.textContent = tr(isMuted() ? '🔇 SES KAPALI' : '🔊 SES AÇIK')); }
loadShop(campaignTotals().best);   // dükkân: kasa ve alınanlar (ilk kez açılıyorsa eski rekorlar kasaya girer)
// Menünün altındaki bilgisayar tuşları: seçilen tuşlarla ve klavyenin kendi harfleriyle
const keyHelp = () => { const K = keyLabel; $('key-help').textContent = tf('Bilgisayar: {0} yürü · {1} hızlı koş · fare kamera ve nişan · sol tık ateş (çay / rüşvet) · {2} balyoz · {3} el bombası · {4} / sağ tık kalkan · {5} yuvarlan · {6} zıpla', moveKeys(), K('sprint'), K('hammer'), K('grenade'), K('shield'), K('roll'), K('jump')); };
G.onKeys = keyHelp; setTimeout(keyHelp, 800);   // Chrome klavye düzenini biraz sonra söyler
translateDom(); keyHelp(); shopLabel(); renderLevels(); renderDiff(); renderQuality(); renderSound(); renderLangs(); renderAch();
initNet({
    get version() { return VER; }, startGame: (id) => { selected = id; startGame(id); }, retry: () => retry(true), showWon: () => showWon(true), allDead: () => allDead(true), hostLeft,
    bossDefeated: () => G.onBossDefeated(true), spawnBoss, takeItem, breakBrickIdx: (i) => { const b = G.world.bricks && G.world.bricks[i]; if (b) breakBrick(b, true); },
    updateHud: () => updateHud(), onKillSync: () => G.level.mode ? G.level.mode.hud() : G.onKill && G.onKill(), onNetChange: () => { renderNet(); renderLevels(); }
});
renderNet();
document.querySelectorAll('.snd').forEach(b => b.onclick = () => { unlockAudio(); setMuted(!isMuted()); if (isMuted()) stopShouts(); renderSound(); });
$('start').onclick = () => { goFullscreenLandscape(); if (isGuest()) backToGame(); else if (isUnlocked(selected)) startGame(selected); };
$('daily').onclick = () => { const n = +$('daily').dataset.l; if (!n || netOn() || !isUnlocked(n)) return; goFullscreenLandscape(); selected = n; setNum('hirhiz3dLevel', n); renderLevels(); startGame(n); };
$('won-share').onclick = e => share(e.currentTarget);
$('cont').onclick = () => {
    const s = savedRun(); if (!s || netOn()) return;
    goFullscreenLandscape(); G.difficulty = s.d; setNum('hirhizDiff', s.d); renderDiff(); selected = s.lv; setNum('hirhiz3dLevel', s.lv); renderLevels(); startGame(s.lv, s);
};
G.openMove = () => openMove();
initMove(() => { loadCats(); loadShop(0); renderLevels(); renderAch(); renderNet(); toast('İLERLEME EKLENDİ!', 2600, '#86efac'); });
$('resume').onclick = () => { goFullscreenLandscape(); resume(); };
const restartNow = () => G.rush ? startRush() : startGame(G.level.id);   // canavar koşusunda koşu baştan
$('restart').onclick = restartNow;
$('retry').onclick = retry;
$('dead-restart').onclick = restartNow;
$('again').onclick = restartNow;
$('next').onclick = () => { selected = G.level.id + 1; setNum('hirhiz3dLevel', selected); startGame(selected); };
document.querySelectorAll('.to-menu').forEach(b => b.onclick = () => toMenu());
$('pause-btn').onclick = () => G.state === 'play' ? pause() : resume();
document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement && G.state === 'play' && !input.touch) pause();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
// Oyun kolu: bağlanınca haber ver, kopunca duraklat
addEventListener('gamepadconnected', e => { if (isPad(e.gamepad)) toast('🎮 OYUN KOLU BAĞLANDI', 1600); });   // direksiyon, pedal gibi aygıtlar sayılmaz (input.js)
addEventListener('gamepaddisconnected', e => { if (dropPad(e.gamepad) && G.state === 'play') pause(); });
// Panellerde kol ve klavye okları: gezinme kolmenu.js; ○ üstteki paneli kapatır, Start hikâyeyi atlar (duraklatma frame() içinde)
let padWas = false;
function padMenu() {
    if (input.pad && !padWas && G.state === 'play' && !teachOn()) showHint();   // kol oyunda ilk kez kullanıldı: kol ipucu
    padWas = input.pad;
    const ok = input.padOk, st = input.padStart, back = input.padBack, nav = input.nav;
    input.padOk = input.padStart = input.padBack = false; input.nav = '';
    if (storyOpen()) {
        input.pausePressed = false;
        if (ok) window.storyNext(); else if (st) window.endStory();
        return;
    }
    if (menuNav(nav, ok) || !back) return;
    if (moveOpen()) closeMove(); else if (settingsOpen()) closeSettings(); else if (shopOpen()) closeShop(); else if (rankingOpen()) closeRanking(); else if (!$('pause').hidden) resume();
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
    farCull(c);
    if (G.world.cull) for (const k of G.world.cull) k.o.visible = (!k.brick || !k.brick.broken) && Math.hypot(k.x - c.x, k.z - c.z) < (k.far || FAR_PROP);
}

// Görüş mesafesi kısaysa (DÜŞÜK grafik ya da akıcı görüntü) uzaktaki binalar çizilmez. visible'ı başka yerler de değiştirdiği için katman
// (layers) kullanılır; saniyede birkaç kez bakılır. Liste sahne kurulunca çıkar: gök kubbesi (çok büyük) ve kalabalık (toplu çizim) hariç
let farT = 0, farList = [], farOn = false;
const farC = new THREE.Vector3();
function farMeshes() {
    const L = []; scene.traverse(o => {
        if (!o.isMesh || !o.frustumCulled || o.isInstancedMesh || o.isSkinnedMesh || !o.geometry.attributes.position) return;
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const r = o.geometry.boundingSphere.radius;
        if (r > 0.6 && r < 260) { L.push(o); o.layers.enable(0); }   // dünyalar bellekte saklanıyor: önceki açılışta gizlenen parça açılsın
    }); return L;
}
function farCull(c) {
    const now = performance.now(), v = G.level.mode ? 0 : viewDist();
    if (!v && !farOn || now < farT) return;
    farT = now + 180; farOn = !!v;
    for (const o of farList) {
        farC.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld);
        const s = o.matrixWorld.elements, r = o.geometry.boundingSphere.radius * Math.max(Math.hypot(s[0], s[1], s[2]), Math.hypot(s[8], s[9], s[10]));
        if (v && Math.hypot(farC.x - c.x, farC.z - c.z) - r > v) o.layers.disable(0); else o.layers.enable(0);
    }
}
// Telefon dik tutuluyorsa oyun durur ve "yan çevir" ekranı çıkar; dik oynamak isteyen bir kez söyler (settings.js portrait). Tabletlerde yok.
let turnT = 0;
function turnCheck(dt) {
    const dik = touchDevice && !SET.portrait && innerHeight > innerWidth && innerWidth < 560 && (!T || T === 'cevir');
    if (!dik) turnT = 0; else if (G.state === 'play' && (turnT += dt) > 0.9) pause();
    const show = dik && G.state === 'pause';
    if (show === $('turn').hidden) $('turn').hidden = !show;
}
$('turn-ok').onclick = () => { setOpt('portrait', true); $('turn').hidden = true; resume(); };

// --- ANA DÖNGÜ (sabit adım 1/60 s) ---
const STEP = 1 / 60, hudAt = { s: -1, c: -1 };
let last = performance.now(), acc = 0, fpsEl = null, fpsN = 0, fpsT = 0;
if (/fps=1/.test(location.search)) { fpsEl = $('fps'); fpsEl.hidden = false; }
function step(dt) {
    pollInput();
    G.time += dt;
    if (G.bossPending && G.state === 'play' && !player.dead) G.onBossDefeated();
    if (G.level.mode) {
        updateNet(dt);
        G.level.mode.update(dt);
        if (G.state === 'play') { updateOutro(dt); updateRespawn(dt); updateDead(dt); }
        if (G.score !== hudAt.s || G.collect !== hudAt.c) { hudAt.s = G.score; hudAt.c = G.collect; updateHud(); }   // özel bölümler puanı kendileri ekler
        updateFx(dt); consumePresses();
        return;
    }
    if (input.gorillaPressed && G.state === 'play') toggleGorilla(player);
    updatePlayer(player, dt, cam.yaw);
    updateGorilla(player, dt);
    updatePowers(dt);
    updateNet(dt);
    if (G.state === 'play') { updateCalm(dt); updateTeach(player, dt); }
    updateEnemies(dt);
    updateRecoils(dt);
    updateBoss(dt);
    updateHazards(dt);
    updateNeckBombs(dt);
    updateGrenades(dt);
    if (G.state === 'play') { updateLevel(dt); updateStreets(dt); updateDead(dt); }
    updateCats(dt);
    if (G.rush) rush.update(dt);
    updateWorld(G.world, dt, G.time);
    updateHalk(dt, G.time);
    updateFx(dt);
    consumePresses();
}
// Akıcı görüntü (ayarlardan kapanır): oyun sürerken 1,5 saniyelik ölçümler. İki ölçüm üst üste 42'nin altındaysa bir basamak in; uzun süre
// 57'nin üstündeyse bir basamak çık, çıkınca yine düşerse bir daha deneme. İnmek işe yaramıyorsa (yavaşlık çizimden değil) netliğe geri dön
// ve bir kez GRAFİK: DÜŞÜK öner. Seçilen grafik kalitesini kendisi değiştirmez.
function resetDyn() { Object.assign(dyn, { i: 0, t: -1.5, n: 0, bad: 0, good: 0, top: 0, f0: 0, up: false, off: false }); }
resetDyn();
let hinted = false;
function setStep(i) { dyn.i = i; dyn.bad = dyn.good = 0; dyn.t = -0.6; dyn.n = 0; setRatio(); if (!G.level.mode && scene.fog) [scene.fog.near, scene.fog.far] = fogRange(); farT = 0; }
function watchFps(dt) {
    if (T && T !== 'akici') return;
    dyn.t += dt; if (dyn.t < 0) return;   // bölüm başı ve basamak değişimi sayılmaz
    dyn.n++; if (dyn.t < 1.5) return;
    const fps = dyn.n / dyn.t; dyn.t = 0; dyn.n = 0; G.fps = fps;
    if (fps < 42) { dyn.bad++; dyn.good = 0; } else { dyn.bad = 0; dyn.good = fps > 57 ? dyn.good + 1 : 0; }
    if (!SET.dyn || dyn.off) { if (dyn.i) setStep(0); if (dyn.bad >= 5) hintLow(); return; }
    if (dyn.bad >= 2) {
        if (!dyn.i) dyn.f0 = fps;
        if (dyn.up) { dyn.top = dyn.i + 1; dyn.up = false; }   // az önce çıkmıştı: bu basamak ağır geliyor
        if (dyn.i >= 2 && fps < dyn.f0 * 1.08) { dyn.off = true; setStep(0); hintLow(); }
        else if (dyn.i < STEPS.length - 1) setStep(dyn.i + 1);
        else hintLow();
    } else if (dyn.good >= 5 && dyn.i > dyn.top) { setStep(dyn.i - 1); dyn.up = true; }
    else if (dyn.good >= 3) dyn.up = false;
}
function hintLow() { if (hinted || quality === 'low' || qualityChosen()) return; hinted = true; toast('Oyun kasıyorsa menüden GRAFİK: DÜŞÜK seç', 3500); }
function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (G.freeze) { faceCamera(player, cam.yaw); renderer.render(scene, camera); return; }   // test sürerken döngüyü test yönetir
    if (!warm.done || G.state === 'story') {   // bölüm hazırlanıyor ya da hikâye ekranı önde: 3D çizilmez
        if (storyOpen()) { pollInput(); padMenu(); }   // oyun kolu hikâyeyi yine ilerletir / atlar
        else if (shopOpen()) drawShop(renderer, dt, true);
        acc = 0; return;
    }
    updateJuiceReal(dt);   // sarsıntı/parlama/FOV darbesi donmada da gerçek zamanla söner
    const stepping = G.state === 'play' || G.state === 'dead' || G.state === 'won' || (G.state === 'pause' && netOn());
    if (!stepping) pollInput();   // menü, duraklatma, hikâye: oyun kolu yine okunsun
    padMenu();
    if (input.pausePressed) { input.pausePressed = false; if (settingsOpen()) closeSettings(); else if (moveOpen()) closeMove(); else if (shopOpen()) closeShop(); else if (G.state === 'play') pause(); else if (G.state === 'pause') resume(); }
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
    if (touchDevice) turnCheck(dt);
    updateCamera(dt);
    cullFar(); faceCamera(player, cam.yaw);
    drawShop(renderer, dt);
    renderer.render(scene, camera);
    if (fpsEl) { fpsN++; fpsT += dt; if (fpsT > 0.5) { fpsEl.textContent = `${Math.round(fpsN / fpsT)} fps · ${renderer.info.render.calls} çizim`; fpsN = 0; fpsT = 0; } }
}
// Test: ?test=<senaryo>&bolum=2 (3d/js/test.js)
const Q = new URLSearchParams(location.search), T = Q.get('test');
// Telefon index.html'i ~10 dk önbellekte tutar; yeni sürüm yayındaysa sayfayı yeni adresle bir kez yeniden aç.
// Dosyalar değişince buradaki VER, version.txt ve bütün ?v= numaraları birlikte artırılır.
const VER = '1.49';
$('ver').textContent = tf('Sürüm {0}', VER);   // ana menüde: telefonda yeni sürümün yüklendiği buradan görülür
if (!T) fetch('version.txt?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(v => {
    v = v.trim();
    if (/^\d+(\.\d+)*$/.test(v) && v !== VER && Q.get('r') !== v) { Q.set('r', v); location.replace(location.pathname + '?' + Q); }
}).catch(() => {});
showPanel('menu'); linkMove();
if (T) { loadLevel(+Q.get('bolum') || 1); resetLevel(); requestAnimationFrame(frame); }
else (async () => {   // menü hemen kullanılır; arkasındaki dünya hazır olunca görünür
    await painted(); await skyReady(renderer);
    if (!G.level && !openTok) { loadLevel(selected); resetLevel(); prepare(); }   // oyuncu beklemeden OYUNU BAŞLAT'a bastıysa openLevel yükler (dünya iki kez kurulmasın)
    requestAnimationFrame(frame);
})();
window.bootReady = true;   // boot.js: açılış tamam
if (T) import('./test.js?v=1.49').then(m => m.runTest(T, window.__H = { G, input, camera, startGame: (n) => startGame(n || G.level.id), loadLevel, retry, step, STEP, cam, updateCamera,
    render: () => renderer.render(scene, camera),
    watch: (fpsOf, sec) => { for (let t = 0; t < sec;) { const d = 1 / fpsOf(dyn.i); watchFps(d); t += d; } return `${dyn.i}. basamak ×${(renderer.getPixelRatio() / Math.min(devicePixelRatio, QL().ratio)).toFixed(2)} görüş=${viewDist() || '∞'} sis=${scene.fog ? Math.round(scene.fog.far) : '-'}${dyn.off ? ' kapandı' : ''}`; },
    setQuality: (q) => setQuality(q, false), startRush, toMenu, renderLevels, selected: () => selected, quality: () => ({ q: quality, shadow: renderer.shadowMap.enabled, type: renderer.shadowMap.type, ratio: renderer.getPixelRatio(), fog: scene.fog && [scene.fog.near, scene.fog.far], map: sun && sun.shadow.mapSize.x }),
    callsAll: () => { cullFar(); const I = renderer.info; I.autoReset = false; I.reset(); renderer.render(scene, camera); I.autoReset = true; return I.render.calls; },   // gölge geçişi dahil
    calls: () => { cullFar(); renderer.render(scene, camera); return renderer.info.render.calls + ' çizim ' + renderer.info.render.triangles + ' üçgen'; } }));
