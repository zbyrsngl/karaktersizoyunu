// HIRHIZ 3D: kayıt. İki iş yapar:
//  1. Yarım kalan bölüm: kontrol noktasında, canavar gelince, menüye dönünce ve sayfa kapanırken bölümün durumu saklanır (hirhiz3dYarim);
//     menüdeki ▶ DEVAM ET kaldığı yerden açar. Tek kişilik yürünen bölümlerde; bölüm bitince silinir. Yenilen düşmanlar, alınan eşyalar ve
//     kırılan tuğlalar sıra numarasıyla tutulur (dünya her açılışta aynı kurulur). Dünya değişmişse (yeni sürüm) kayıt atılır.
//  2. İlerleme kodu: yıldızlar, rekorlar, başarımlar, kasa ve kıyafetler tek satır yazı olur; başka cihazda yapıştırılınca ya da bağlantıyla
//     açılınca oradakiyle birleşir (büyük olan kalır, hiçbir şey silinmez). Panel: #move (ayarlardan 💾).
import { G, DIFFS } from './state.js?v=1.50';
import { tr, tf, numFmt } from './i18n.js?v=1.50';
import { grenadeMax } from './grenade.js?v=1.50';

const Q = new URLSearchParams(location.search), TEST = Q.get('test');
const $ = id => document.getElementById(id);
const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
const json = (k, d = {}) => { try { return JSON.parse(get(k)) || d; } catch (e) { return d; } };

// --- 1. YARIM KALAN BÖLÜM ---
const RUN = 'hirhiz3dYarim';
const canSave = () => G.level && !G.level.mode && !G.rush && !G.net && !G.outro && (!TEST || TEST === 'devam') && G.world && G.world.bricks;
const count = () => { const W = G.world; return [G.enemies.length, W.items.filter(i => !i.temp).length, W.bricks.length]; };
// force: kontrol noktası / canavar; değilse (menü, sayfa kapanması) yalnız kayda değer ilerleme varsa
export function saveRun(force) {
    if (!canSave() || !['play', 'pause', 'dead'].includes(G.state)) return;
    const W = G.world, p = G.player, cp = W.checkpoints.filter(c => c.reached).length;
    if (!force && !cp && G.kills < 2) return;
    if (G.boss && G.boss.dead) return;   // bölüm bitiyor
    put(RUN, JSON.stringify({
        lv: G.level.id, d: G.difficulty, n: count(), cp, b: G.bossDone ? 1 : 0, sc: G.score, k: G.kills, c: G.collect, ll: G.livesLost, th: G.thrown || 0,
        hp: p.dead ? p.maxHp : Math.max(1, p.hp), gr: p.dead ? grenadeMax() : G.grenades || 0,   // ölmüşse "tekrar dene" gibi dolu başlar
        bat: Math.round(G.battery || 100), m: p.mask, s: G.stats, t: Math.round(G.time - G.startT), at: Date.now(),
        e: G.enemies.map((e, i) => e.dead ? i : -1).filter(i => i >= 0), it: W.items.filter(i => i.taken && !i.temp).map(i => i.id),
        br: W.bricks.map((b, i) => b.broken && !W.items.some(x => x.temp && x.id === 'b' + i && !x.taken) ? i : -1).filter(i => i >= 0)   // içinden çıkan alınmadıysa tuğla yerinde kalsın
    }));
}
export const clearRun = lv => { if ((!TEST || TEST === 'devam') && (!lv || json(RUN).lv === lv)) put(RUN, null); };
export function savedRun() {
    const s = json(RUN, null); if (s) for (const k of ['lv', 'k', 'sc', 'cp', 'b']) s[k] = Math.max(0, Math.floor(+s[k]) || 0);
    return s && s.lv >= 1 && s.lv <= 12 && DIFFS[s.d] && Array.isArray(s.n) && Array.isArray(s.e) && Array.isArray(s.it) && Array.isArray(s.br) ? s : null;
}
// Bölüm yeni kurulmuşken (resetLevel sonrası) kaydı uygular; uymuyorsa false. Oyuncunun yerini main.js seçer (retry ile aynı kural)
export function applyRun(s) {
    const W = G.world, p = G.player;
    if (!s || s.lv !== G.level.id || String(count()) !== String(s.n)) return false;
    for (const i of s.e) {
        const e = G.enemies[i]; if (!e) continue;
        e.dead = e.settled = true; e.m.root.visible = false; if (e.m.root.parent) e.m.root.parent.remove(e.m.root); if (e.aabb) e.aabb.active = false;
    }
    for (const it of W.items) if (s.it.includes(it.id)) { it.taken = true; it.mesh.visible = false; }
    for (const i of s.br) { const b = W.bricks[i]; if (b) { b.broken = true; b.mesh.visible = false; b.aabb.active = false; } }
    W.checkpoints.forEach((c, i) => { if (i < s.cp) c.mark(true); });
    Object.assign(G, { score: +s.sc || 0, kills: +s.k || 0, collect: +s.c || 0, livesLost: +s.ll || 0, thrown: +s.th || 0, battery: +s.bat || 100, grenades: Math.min(grenadeMax(), +s.gr || 0) });
    G.startT = G.time - (+s.t || 0); if (s.s && typeof s.s === 'object') for (const k in G.stats) G.stats[k] = +s.s[k] || 0;
    p.hp = Math.min(p.maxHp, Math.max(1, +s.hp || 1)); p.mask = +s.m || 0; p.m.helmet.visible = p.mask > 0; p.collected = G.collect; p.m.sack.scale.setScalar(1 + Math.min(1, p.collected / 12) * 0.7);
    const left = Math.max(0, G.target - G.kills), bar = W.barricade; bar.setCount(left);
    if (!left) { bar.open = true; bar.aabb.active = false; }
    return true;
}

// --- 2. İLERLEME KODU ---
const N = 12, num = k => Math.max(0, Math.floor(+get(k) || 0));
const sum = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (h % 1679616).toString(36).padStart(4, '0'); };   // kopyalarken eksik kalan kodu yakalar
export function exportCode() {
    const lv = [...Array(N)].map((_, i) => i + 1), d = {
        s: lv.map(i => num('hirhiz3dStars' + i)), b: lv.map(i => num('hirhiz3dBest' + i)), r: [num('hirhiz3dRushBest'), num('hirhiz3dRushMax'), num('hirhiz3dRushN')], a: Object.keys(json('hirhiz3dAch')), n: json('hirhiz3dAchN'),
        e: num('hirhiz3dKasa'), o: json('hirhiz3dDukkan').own || {}, w: json('hirhiz3dDukkan').wear || {}, c: json('hirhiz3dKedi', []), g: json('hirhiz3dGunluk'), p: get('hirhizPid') || '', m: get('hirhizName') || '', l: [num('hirhiz3dLbBest'), num('hirhiz3dLbLevel')]
    };
    const t = btoa(unescape(encodeURIComponent(JSON.stringify(d)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return 'HZ1-' + sum(t) + t;
}
// Yazının içindeki kodu bul ve çöz (bağlantı, boşluk ya da satır sonu karışmış olabilir); bozuksa null
export function readCode(txt) {
    const m = /HZ1-([0-9a-z]{4})([A-Za-z0-9_-]{20,})/.exec(String(txt || '').replace(/\s+/g, ''));
    if (!m || sum(m[2]) !== m[1]) return null;
    try { const d = JSON.parse(decodeURIComponent(escape(atob(m[2].replace(/-/g, '+').replace(/_/g, '/'))))); return Array.isArray(d.s) && Array.isArray(d.b) ? d : null; } catch (e) { return null; }
}
const int = v => Math.max(0, Math.floor(+v || 0));
export function importCode(d) {
    for (let i = 1; i <= N; i++) {
        const s = Math.min(3, int(d.s[i - 1])), b = int(d.b[i - 1]);
        if (s > num('hirhiz3dStars' + i)) put('hirhiz3dStars' + i, String(s)); if (b > num('hirhiz3dBest' + i)) put('hirhiz3dBest' + i, String(b));
    }
    const [rb, rm, rn = 8] = (d.r || []).map(int), own = num('hirhiz3dRushBest'), on = num('hirhiz3dRushN') || 8; if (rb && (!own || rn > on || (rn === on && rb < own))) { put('hirhiz3dRushBest', String(rb)); put('hirhiz3dRushN', String(rn)); } if (rm > num('hirhiz3dRushMax')) put('hirhiz3dRushMax', String(rm));
    const ach = json('hirhiz3dAch'); (d.a || []).forEach(id => { if (typeof id === 'string' && !ach[id]) ach[id] = Date.now(); }); put('hirhiz3dAch', JSON.stringify(ach));
    const cnt = json('hirhiz3dAchN'); for (const k in d.n || {}) cnt[k] = Math.max(int(cnt[k]), int(d.n[k])); put('hirhiz3dAchN', JSON.stringify(cnt));
    if (int(d.e) > num('hirhiz3dKasa')) put('hirhiz3dKasa', String(int(d.e)));
    const sh = json('hirhiz3dDukkan'); sh.own = sh.own || {}; for (const k in d.o || {}) sh.own[k] = Math.max(int(sh.own[k]), int(d.o[k])); if (!Object.keys(sh.wear || {}).length) sh.wear = d.w || {}; put('hirhiz3dDukkan', JSON.stringify(sh));
    if (Array.isArray(d.c)) put('hirhiz3dKedi', JSON.stringify([...new Set([...json('hirhiz3dKedi', []), ...d.c.map(String)])].slice(0, 60)));
    const g = json('hirhiz3dGunluk'); if (d.g && String(d.g.day || '') > String(g.day || '')) put('hirhiz3dGunluk', JSON.stringify(d.g));
    if (!get('hirhizName') && d.m && /^p[a-z0-9]{8,30}$/.test(d.p)) {   // dünya sıralamasında aynı kişi olarak sürsün (bu cihaz henüz isim almamışsa)
        put('hirhizPid', d.p); put('hirhizName', String(d.m).slice(0, 20)); if (d.l) { put('hirhiz3dLbBest', String(int(d.l[0]))); put('hirhiz3dLbLevel', String(int(d.l[1]))); }
    }
}
const summary = d => `⭐ ${d.s.reduce((a, b) => a + Math.min(3, int(b)), 0)} / ${N * 3} · 💰 ${numFmt(d.b.reduce((a, b) => a + int(b), 0))} · 🏅 ${(d.a || []).length}`;

// --- PANEL (#move) ---
let after = () => {}, ready = null;   // ready: yüklenmeyi bekleyen çözülmüş kod
export const moveOpen = () => !$('move').hidden;
export function closeMove() { $('move').hidden = true; ready = null; }
const link = () => location.origin + location.pathname + '#ilerleme=' + exportCode();
async function copy(text, btn) {
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { const t = $('move-in'); t.value = text; t.focus(); t.select(); try { ok = document.execCommand('copy'); } catch (x) {} }
    const old = btn.dataset.t; btn.textContent = tr(ok ? '✓ KOPYALANDI' : 'KOPYALANAMADI: ELLE SEÇ'); setTimeout(() => { btn.textContent = tr(old); }, 1800);
}
function check(txt, quiet) {
    ready = readCode(txt); const m = $('move-msg');
    m.classList.toggle('bad', !ready); m.textContent = ready ? tf('Bulunan ilerleme: {0}', summary(ready)) : quiet || !txt.trim() ? '' : tr('Bu kod eksik ya da hatalı. Hepsini kopyaladığından emin ol.');
    $('move-load').disabled = !ready;
}
export function openMove(code) {
    $('move').hidden = false; $('move-in').value = code || ''; check(code || '', true);
    $('move-out').hidden = !!code; $('move-share').hidden = !navigator.share;
}
export function initMove(onLoaded) {   // main.js: yükleme bitince menü ve dükkân yenilensin
    after = onLoaded;
    $('move-link').onclick = e => copy(link(), e.currentTarget);
    $('move-code').onclick = e => copy(exportCode(), e.currentTarget);
    $('move-share').onclick = () => { navigator.share({ title: 'HIRHIZ 3D', url: link() }).catch(() => {}); };
    $('move-in').addEventListener('input', e => check(e.target.value));
    $('move-load').onclick = () => { if (!ready) return; importCode(ready); closeMove(); after(); };
    $('move-close').onclick = closeMove;
}
// Sayfa bağlantıyla açıldıysa (menü çizildikten sonra çağrılır): kendiliğinden yükleme, sor
export function linkMove() {
    const h = /^#ilerleme=(.+)$/.exec(location.hash);
    if (h) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} if (readCode(h[1])) openMove(h[1]); }
}
addEventListener('pagehide', () => saveRun());
document.addEventListener('visibilitychange', () => { if (document.hidden) saveRun(); });
