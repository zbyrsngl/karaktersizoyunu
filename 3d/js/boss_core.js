// HIRHIZ 3D: canavarların ortak işleri — can çubuğu, kaldırma, her karede güncelleme.
// Her canavar G.boss'a şunları koyar: { root, pos, hp, maxHp, name, dead, update(dt), hitTest(nokta), onHammer?(nokta), onAmmo?(mermi), reset?() }
import { G } from './state.js?v=1.47';
import { tr } from './i18n.js?v=1.47';
import { nearestPlayer } from './enemies.js?v=1.47';
import { ARENA } from './world.js?v=1.47';
import { clamp } from './util.js?v=1.47';

export function showBossBar(b) {
    document.querySelector('#boss-bar .boss-name').textContent = tr(b.name);
    document.getElementById('boss-bar').hidden = false;
    setBossBar(b);
}
export function setBossBar(b) {
    document.getElementById('boss-fill').style.width = (100 * Math.max(0, b.hp) / b.maxHp) + '%';
}
// Büyük gövdeli canavar (TOMA, kasa, tank) oyuncuyu (ox, oz) kadar dışarı iter. Arkası duvarsa oyuncu duvara girmez, canavar o kadar geri kayar
export function shoveOut(b, ox, oz) {
    const p = G.player, X = Math.max(ARENA.hw - 0.4, Math.abs(p.pos.x)), x = p.pos.x + ox, z = p.pos.z + oz;
    p.pos.x = clamp(x, -X, X); p.pos.z = clamp(z, Math.min(ARENA.z1 + 0.4, p.pos.z), Math.max(ARENA.z0 - 0.4, p.pos.z));
    if (!p.remote) { b.pos.x += p.pos.x - x; b.pos.z += p.pos.z - z; }
}
export function removeBoss(scene) {
    const b = G.boss; if (!b) return;
    scene.remove(b.root);
    b.onRemove && b.onRemove();
    G.boss = null;
    document.getElementById('boss-bar').hidden = true;
}
// Çok oyunculu: canavar kendisine en yakın oyuncuyu hedef alır (enemies.js nearestPlayer)
export function updateBoss(dt) {
    if (!G.boss) return;
    const local = G.player; G.player = nearestPlayer(G.boss.pos);
    try { G.boss.update(dt); } finally { G.player = local; }
}
