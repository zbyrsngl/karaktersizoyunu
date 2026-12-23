// HIRHIZ 3D dünya sıralaması: oyuncular isimleriyle 3D hazine toplamlarını paylaşır.
// Sunucu 2D ile aynı (Firebase Realtime Database, REST): adres ../js/lb_url.js (window.LB_URL); boşsa sıralama kapalıdır.
// 3D'nin kendi yolu: scores3d/{pid} = { n: isim, s: hazine toplamı (hirhiz3dBest1..10), l: bitirilen en yüksek bölüm, t: zaman }.
// Oyuncu kimliği (hirhizPid) ve adı (hirhizName) 2D ile ortak. Sunucu kuralı skoru yalnızca büyütmeye izin verir.
// Test modunda (?test=...) hiçbir şey gönderilmez ve okunmaz; test sahte sunucuyu window.__lbMock ile verir.
// Ağ hatası oyunu asla durdurmaz: her çağrı try/catch içinde ve 5 sn zaman aşımlı.
import { tr, tf, numFmt } from './i18n.js?v=1.41';

const TOP = 50, TIMEOUT = 5000;
const TEST = new URLSearchParams(location.search).has('test');
const URL0 = () => String(window.LB_URL || '').replace(/\/+$/, '');
const net = () => window.__lbMock || fetch;
export const lbOn = () => !!URL0() && (!TEST || !!window.__lbMock);

// --- yerel bilgiler ---
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
function pid() {
    let p = lsGet('hirhizPid');
    if (!p) { p = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); lsSet('hirhizPid', p); }
    return p;
}
const myName = () => cleanName(lsGet('hirhizName') || '');
const sentBest = () => +(lsGet('hirhiz3dLbBest') || 0);      // sunucuya gönderilen en yüksek toplam
const sentLevel = () => +(lsGet('hirhiz3dLbLevel') || 0);

// İsim: boşluklar sadeleşir, kontrol karakterleri ve < > silinir, en çok 16 harf (2D ile aynı)
function cleanName(s) {
    return Array.from(String(s || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim()).slice(0, 16).join('');
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// --- sunucu ---
async function call(path, opt) {
    const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const tm = setTimeout(() => ac && ac.abort(), TIMEOUT);
    try {
        const r = await Promise.race([
            net()(`${URL0()}/${path}`, { ...opt, ...(ac ? { signal: ac.signal } : {}) }),
            new Promise((_, no) => setTimeout(() => no(new Error('lb zaman aşımı')), TIMEOUT + 100))
        ]);
        if (!r.ok) throw new Error('lb ' + r.status);
        return await r.json();
    } finally { clearTimeout(tm); }
}
const put = (s, l) => call(`scores3d/${pid()}.json`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ n: myName(), s, l, t: { '.sv': 'timestamp' } })
});
async function fetchTop() {
    const data = (await call(`scores3d.json?orderBy=%22s%22&limitToLast=${TOP}`, {})) || {};
    return Object.entries(data).map(([id, v]) => ({ id, n: cleanName(v && v.n) || '?', s: +(v && v.s) || 0, l: +(v && v.l) || 0 }))
        .sort((a, b) => b.s - a.s);
}
// Toplam büyüdüyse (ya da daha ileri bir bölüm bittiyse) gönderir; dönüş: gönderildi mi
async function submit(total, level) {
    if (!lbOn() || !myName() || total <= 0) return false;
    const l = Math.max(sentLevel(), level);
    if (total < sentBest() || (total === sentBest() && l === sentLevel())) return false;
    await put(total, l);
    lsSet('hirhiz3dLbBest', String(total)); lsSet('hirhiz3dLbLevel', String(l));
    return true;
}

// --- isim formu (karnede ve panelde) ---
function nameForm(box, onSaved) {
    box.innerHTML = `<div class="lb-ask">🌍 ${esc(tr('Dünya sıralamasına girmek için adını yaz:'))}</div>
        <form class="lb-form"><input class="lb-input" maxlength="16" autocomplete="nickname" placeholder="${esc(tr('Adın'))}" value="${esc(myName())}">
        <button class="chip" type="submit">${esc(tr('KAYDET'))}</button></form>`;
    const input = box.querySelector('input');
    box.querySelector('form').onsubmit = e => {
        e.preventDefault();
        const n = cleanName(input.value);
        if (!n) { input.focus(); return; }
        const changed = n !== myName();
        lsSet('hirhizName', n);
        if (changed && sentBest() > 0) put(sentBest(), sentLevel()).catch(() => {});   // sunucudaki satırın adı da değişsin
        input.blur();
        onSaved();
    };
}

// --- bölüm sonu: karnenin altında isim sorulur ya da toplam gönderilip sıradaki yer yazılır ---
// box: karnedeki kutu, total: bütün bölümlerin en iyi hazinelerinin toplamı, level: bitirilen en yüksek bölüm
export function lbAfterWon(box, total, level) {
    box.hidden = true; box.innerHTML = '';
    if (!lbOn()) return;
    box.hidden = false;
    if (!myName()) { nameForm(box, () => afterSend(box, total, level)); return; }
    afterSend(box, total, level);
}
async function afterSend(box, total, level) {
    box.textContent = '🌍 ' + tr('Yükleniyor...');
    try {
        const sent = await submit(total, level);
        const top = await fetchTop(), me = pid(), i = top.findIndex(r => r.id === me);
        box.textContent = '🌍 ' + (sent ? tr('Skorun gönderildi!') + ' ' : '') + (i >= 0 ? tf('Sıralamadaki yerin: #{0}', i + 1) : tf('Senin rekorun: {0}', numFmt(sentBest())));
    } catch (e) { box.textContent = '🌍 ' + tr('Sıralamaya ulaşılamadı. İnternet bağlantını kontrol et.'); }
}

// --- SIRALAMA paneli (#ranks): ilk 50, oyuncunun kendi satırı vurgulu ---
const $ = id => document.getElementById(id);
export const rankingOpen = () => !!$('ranks') && !$('ranks').hidden;
export function closeRanking() { if ($('ranks')) $('ranks').hidden = true; }
// total/level verilirse panel açılırken eksik gönderim de yapılır (ör. isim sonradan yazıldıysa)
export function openRanking(total = 0, level = 0) { $('ranks').hidden = false; renderRanking(total, level); }
let seq = 0;
async function renderRanking(total, level) {
    const P = $('ranks-card'), my = ++seq;
    P.innerHTML = `<h2>${esc(tr('DÜNYA SIRALAMASI'))}</h2><div id="lb-me"></div><div id="lb-list"></div>
        <button id="ranks-close" class="mid" type="button">${esc(tr('KAPAT'))}</button>`;
    $('ranks-close').onclick = closeRanking;
    const list = $('lb-list');
    if (!lbOn()) { list.innerHTML = `<p class="lb-msg">${esc(tr('Dünya sıralaması henüz açılmadı.'))}</p>`; return; }
    renderMe(total, level);
    list.innerHTML = `<p class="lb-msg">${esc(tr('Yükleniyor...'))}</p>`;
    try {
        await submit(total, level).catch(() => {});
        const top = await fetchTop();
        if (!rankingOpen() || my !== seq) return;
        if (!top.length) { list.innerHTML = `<p class="lb-msg">${esc(tr('Henüz kimse yok, ilk sen ol!'))}</p>`; return; }
        const me = pid(), medal = i => ['🥇', '🥈', '🥉'][i] || (i + 1);
        list.innerHTML = `<table class="lb-table"><thead><tr><th>#</th><th>${esc(tr('İsim'))}</th><th>${esc(tr('Hazine'))}</th><th>${esc(tr('Bölüm'))}</th></tr></thead><tbody>${
            top.map((r, i) => `<tr class="${r.id === me ? 'me' : ''}"><td>${medal(i)}</td><td>${esc(r.n)}${r.id === me ? ` <small>(${esc(tr('sen'))})</small>` : ''}</td>`
                + `<td>${numFmt(r.s)}</td><td>${r.l || '-'}</td></tr>`).join('')}</tbody></table>`;
        const row = list.querySelector('tr.me'); if (row && row.scrollIntoView) row.scrollIntoView({ block: 'nearest' });
    } catch (e) { if (my === seq) list.innerHTML = `<p class="lb-msg">${esc(tr('Sıralamaya ulaşılamadı. İnternet bağlantını kontrol et.'))}</p>`; }
}
// Panelin üstünde: adın (değiştirilebilir) ve rekorun
function renderMe(total, level) {
    const me = $('lb-me'); if (!me) return;
    const again = () => renderRanking(total, level);
    if (!myName()) { nameForm(me, again); return; }
    const best = sentBest();
    me.innerHTML = `<div class="lb-ask">${esc(tr('Adın'))}: <b>${esc(myName())}</b>${best ? ` · ${esc(tf('Senin rekorun: {0}', numFmt(best)))}` : ''}
        <button class="chip lb-change" type="button">${esc(tr('DEĞİŞTİR'))}</button></div>`;
    me.querySelector('.lb-change').onclick = () => nameForm(me, again);
}
