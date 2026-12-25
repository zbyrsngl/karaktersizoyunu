// HIRHIZ 3D: menülerde oyun kolu ve klavye okları. Yön tuşları / sol çubuk (input.nav) açık paneldeki düğmeler arasında gezer, ✕ basar,
// ○ üstteki paneli kapatır; klavyede Enter tarayıcının kendi basışıdır (seçili öğe odaktadır). Kaydırma çubuğunda sol-sağ değeri değiştirir.
// Seçili öğe .nav-on sınıfıyla parlar; fare ya da parmak oynayınca kaybolur. main.js padMenu her karede çağırır.
import { input } from './input.js?v=1.45';

const $ = id => document.getElementById(id);
const ORDER = ['turn', 'move', 'settings', 'shop', 'ranks', 'menu', 'pause', 'dead', 'won'];   // üstte duran önce
const MAIN = { menu: ['cont', 'start'], pause: ['resume'], dead: ['retry'], won: ['next', 'again'], settings: ['set-close'], move: ['move-close'] };   // panel açılınca seçili duran
let cur = null, panel = null, at = null, used = false;   // at: seçilinin son yeri (liste yeniden çizilince en yakındaki seçilir)

export const topPanel = () => ORDER.find(id => !$(id).hidden) || null;
const seen = e => !e.disabled && e.offsetParent !== null && e.getClientRects().length > 0;
const list = id => [...$(id).querySelectorAll('button, a.chip, input[type=range]')].filter(e => seen(e) && !e.closest('#levels.locked'));
const mid = e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; };
function pick(e, quiet) {
    if (cur && cur !== e) cur.classList.remove('nav-on');
    cur = e; if (!e) return;
    at = mid(e);
    if (quiet) return;
    e.classList.add('nav-on'); e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); at = mid(e);
}
const first = id => { const L = list(id); return (MAIN[id] || []).map($).find(e => e && L.includes(e)) || $(id).querySelector('[data-tab].on') || L[0] || null; };
function move(dir) {
    if (cur.type === 'range' && (dir === 'left' || dir === 'right')) {
        cur.value = +cur.value + (dir === 'right' ? 2 : -2) * (+cur.step || 1);
        cur.dispatchEvent(new Event('input', { bubbles: true })); cur.dispatchEvent(new Event('change', { bubbles: true })); return;
    }
    const a = mid(cur), hor = dir === 'left' || dir === 'right', sg = dir === 'right' || dir === 'down' ? 1 : -1; let best = null, bs = Infinity;
    for (const e of list(panel)) {
        if (e === cur) continue;
        const b = mid(e), along = (hor ? b.x - a.x : b.y - a.y) * sg, side = Math.abs(hor ? b.y - a.y : b.x - a.x);
        if (along < (hor ? 8 : 6) || (hor && side > Math.max(a.h, b.h) * 0.9)) continue;   // sol-sağ aynı satırda kalır
        const over = hor ? 0 : Math.max(0, side - (a.w + b.w) / 2), s = along + over * 2 + side * 0.15;
        if (s < bs) { bs = s; best = e; }
    }
    if (best) pick(best);
}
// ok: ✕ basıldı mı. Döner: true → basış burada kullanıldı
export function menuNav(nav, ok) {
    const id = topPanel();
    if (id !== panel) { panel = id; pick(null); if (id && (used || input.pad)) pick(first(id), !input.pad && !used); }
    if (!id) { used = used && input.pad; return false; }
    if (cur && (!cur.isConnected || !seen(cur))) {   // liste yeniden çizildi (dükkân, ayarlar): aynı yerdekini seç
        const L = list(id); let best = null, bd = Infinity; for (const e of L) { const b = mid(e), d = at ? Math.hypot(b.x - at.x, b.y - at.y) : 0; if (d < bd) { bd = d; best = e; } }
        pick(best);
    }
    if (nav) { const was = cur && used; used = true; if (!was) pick(cur && seen(cur) ? cur : first(id)); else move(nav); }
    if (ok) { const e = cur && seen(cur) ? cur : first(id); if (e) { used = true; pick(e); e.click(); } return true; }
    return false;
}
const off = () => { if (!used && !cur) return; used = false; if (cur) cur.classList.remove('nav-on'); cur = null; };
addEventListener('pointerdown', off, true);
addEventListener('mousemove', e => { if (e.movementX || e.movementY) off(); }, true);
