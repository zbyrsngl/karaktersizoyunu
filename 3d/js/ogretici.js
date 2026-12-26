// HIRHIZ 3D: adım adım öğretici. 1. bölüm ilk kez açılınca üstte küçük bir kart çıkar; her adım yapılınca sıradakine geçer
// (yürü, bak, zıpla, balyoz, çay, kalkan, yuvarlan, bomba). Kart kullanılan araca göre yazar: klavye tuşu, telefon düğmesi ya da kol.
// Öğrenirken sakin başlangıç sürer (main.js updateCalm). Bir kez gösterilir (localStorage hirhiz3dOgren); ayarlardan yeniden açılır.
// Erken yapılan adım sırası gelince atlanır. İki kişilik oyunda ve canavar koşusunda yoktur.
import { G, toast } from './state.js?v=1.47';
import { input, keyLabel, moveKeys, KEYS } from './input.js?v=1.47';
import { tr, tf } from './i18n.js?v=1.47';
import { playSfx } from './audio.js?v=1.47';
import { grenadeMax } from './grenade.js?v=1.47';

const KEY = 'hirhiz3dOgren';
const $ = id => document.getElementById(id);
const COARSE = matchMedia('(pointer: coarse)').matches;
const dev = () => input.pad ? 'pad' : input.touch || (COARSE && !input.pad) ? 'touch' : 'key';

// btn: telefonda yanıp sönen düğme; ghost: ekranda gösterilen el hareketi; badge / text: [klavye, telefon, kol]
const STEPS = [
    { id: 'move', name: 'YÜRÜ', ghost: 'joy', badge: () => [moveKeys(), '🕹️', 'L'],
        text: () => [tf('{0} ya da oklarla yürü, {1} ile hızlı koş.', moveKeys(), keyLabel('sprint')), tr(input.lefty ? 'Parmağını ekranın sağında gezdir.' : 'Parmağını ekranın solunda gezdir.'), tr('Sol çubukla yürü, L3 ile hızlı koş.')] },
    { id: 'look', name: 'ETRAFA BAK', ghost: 'swipe', badge: () => ['🖱️', '👆', 'R'],
        text: () => [tr('Fareyi oynat. Dönmüyorsa önce oyuna tıkla.'), tr(input.lefty ? 'Ekranın solunda parmağını sürükle.' : 'Ekranın sağında parmağını sürükle.'), tr('Sağ çubukla kamerayı çevir.')] },
    { id: 'jump', name: 'ZIPLA', btn: 'b-jump', badge: () => [keyLabel('jump'), '✕', '✕'], text: () => tr('Basılı tutarsan daha yükseğe zıplarsın. Kutulara çık, tuğlalara kafa at.') },
    { id: 'hammer', name: 'BALYOZ', btn: 'b-hammer', badge: () => [keyLabel('hammer'), '○', '○'], text: () => tr('Art arda üç kez vur: üçüncü vuruş çevrendeki herkese değer.') },
    { id: 'throw', name: 'ÇAY AT', btn: 'b-bribe', badge: () => [tr('SOL TIK'), '□', '□'], text: () => [tr('Nişangâhın gösterdiği yere gider, uzaktakini vurur.'), tr('Öndekine kendiliğinden nişan alır, uzaktakini vurur.'), tr('Öndekine kendiliğinden nişan alır, uzaktakini vurur.')] },
    { id: 'shield', name: 'KALKAN (BASILI TUT)', btn: 'b-shield', badge: () => [keyLabel('shield'), '△', '△'], text: () => tr('Önünden ve yukarıdan gelen her şeyi durdurur.') },
    { id: 'roll', name: 'YUVARLAN', btn: 'b-roll', badge: () => [keyLabel('roll'), '🤸', 'R3'], text: () => tr('Yönünü seç ve bas: yuvarlanırken sana hiçbir şey işlemez.') },
    { id: 'grenade', name: 'EL BOMBASI', btn: 'b-grenade', badge: () => [keyLabel('grenade'), '💣', 'L1'], text: () => tr('Kalabalığa at. Bu seferki bizden, geri vereceğiz.') }
];

const S = { on: false, i: 0, done: {}, wait: 0, ok: 0, walk: 0, look: 0, hits: 0, hold: 0, swing: 0, dev: '', thrown: 0, gren: 0 };
let force = false;

export const teachOn = () => S.on;
export const teachPending = () => { try { return !localStorage.getItem(KEY); } catch (e) { return false; } };
export function askTeach() { force = true; }   // ayarlardan "öğreticiyi aç": sıradaki 1. bölümde baştan başlar
const mark = () => { try { localStorage.setItem(KEY, '1'); } catch (e) {} };

// beginLevel çağırır. first: oyuncu hiç bölüm bitirmemiş. Açılırsa true döner (o zaman öteki ipuçları gösterilmez)
export function startTeach(first, allowed = true) {
    const want = allowed && G.level.id === 1 && (force || S.on || (first && teachPending()));   // S.on: yarıda kalmıştı
    if (!want) { stopTeach(); return false; }
    if (force || !S.on) Object.assign(S, { i: 0, done: {}, walk: 0, look: 0, hits: 0, hold: 0 });   // bölüm yeniden başlarsa kaldığı adımdan sürer
    force = false;
    Object.assign(S, { on: true, wait: 1.1, ok: 0, swing: 0, dev: '', thrown: G.thrown || 0, gren: G.grenades });
    G.looked = 0; document.body.classList.add('teach');
    return true;
}
export function stopTeach() {
    if (!S.on) return;
    S.on = false; $('teach').hidden = true; $('teach-ghost').className = ''; document.body.classList.remove('teach');
    document.querySelectorAll('#pad .teach').forEach(b => b.classList.remove('teach'));
}
function finish(skipped) {
    stopTeach(); mark();
    if (!skipped) { toast('HAZIRSIN! GÖSTER KENDİNİ!', 2200, '#86efac'); playSfx('coin', { rate: 1.3, vol: 0.7 }); }
}
export const skipTeach = () => { if (S.on) finish(true); };

// Yapılanları izle: sıradaki olmasa da sayılır
function watch(p, dt) {
    const D = S.done;
    if (Math.hypot(input.mx, input.my) > 0.3) { S.walk += Math.hypot(p.vel.x, p.vel.z) * dt; if (S.walk > 5) D.move = true; }
    if ((G.looked || 0) > 260) D.look = true;
    if (p.vel.y > 8 && !p.grounded && p.jumping) D.jump = true;
    if (p.swing > S.swing) { S.hits++; if (S.hits >= 3) D.hammer = true; }   // süre baştan doldu: yeni vuruş
    S.swing = p.swing;
    if ((G.thrown || 0) > S.thrown) D.throw = true;
    if (p.shield) { S.hold += dt; if (S.hold > 0.6) D.shield = true; }
    if (p.roll > 0) D.roll = true;
    if (G.grenades < S.gren) { D.grenade = true; }
    S.gren = Math.max(S.gren, G.grenades);
}

export function updateTeach(p, dt) {
    if (!S.on) return;
    if (input.skipPressed) { input.skipPressed = false; finish(true); return; }
    if (p.dead) return;
    watch(p, dt);
    if (S.wait > 0) { S.wait -= dt; if (S.wait <= 0) show(); return; }
    if (S.dev !== dev()) show();   // klavyeden kola ya da telefona geçti: yazı ona göre
    if (S.ok > 0) {   // ✓ bir an görünür, sonra sıradaki
        S.ok -= dt; if (S.ok > 0) return;
        S.i++; next(); return;
    }
    const st = STEPS[S.i];
    if (S.done[st.id]) {
        S.ok = 0.75; $('teach').classList.add('ok'); $('teach-badge').textContent = '✓'; unlight();
        playSfx('coin', { rate: 1.1 + S.i * 0.05, vol: 0.55 });
        if (st.id === 'grenade' && G.grenades < grenadeMax()) { G.grenades++; S.gren = G.grenades; G.onGrenadeCount && G.onGrenadeCount(true); }
    }
}
function next() {
    while (S.i < STEPS.length && S.done[STEPS[S.i].id]) S.i++;   // önceden yapılmış adımlar
    if (S.i >= STEPS.length) { finish(false); return; }
    show();
}
function unlight() { document.querySelectorAll('#pad .teach').forEach(b => b.classList.remove('teach')); $('teach-ghost').className = ''; }
function show() {
    S.dev = dev();
    const st = STEPS[S.i], k = { key: 0, touch: 1, pad: 2 }[S.dev], pick = v => Array.isArray(v) ? v[k] : v, el = $('teach'), badge = String(pick(st.badge()));
    el.hidden = false; el.classList.remove('ok');
    $('teach-badge').textContent = badge; $('teach-badge').classList.toggle('long', /[A-Z0-9]/.test(badge) && badge.length > 2);
    $('teach-name').textContent = tr(st.name); $('teach-text').textContent = pick(st.text());
    $('teach-n').textContent = `${S.i + 1}/${STEPS.length}`; $('teach-bar').style.width = `${S.i / STEPS.length * 100}%`;
    $('teach-skip').textContent = S.dev === 'key' ? (Object.values(KEYS).includes('KeyT') ? '' : tf('ATLA ({0})', keyLabel('KeyT'))) : S.dev === 'pad' ? tf('ATLA ({0})', 'SELECT') : tr('ATLA');
    unlight();
    if (S.dev === 'touch') { if (st.btn) $(st.btn).classList.add('teach'); if (st.ghost) $('teach-ghost').className = 'on ' + st.ghost; }
}
$('teach-skip').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); skipTeach(); });
$('teach-skip').addEventListener('click', skipTeach);
