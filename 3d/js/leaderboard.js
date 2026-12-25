// HIRHIZ 3D dünya sıralaması: her bölümün kendi sıralaması ve bir de TOPLAM sıralaması vardır.
// Sunucu: Firebase Realtime Database (REST): adres ../js/lb_url.js (window.LB_URL); boşsa sıralama kapalıdır.
// Yolu: scores3d/{pid} = { n: isim, s: hazine toplamı (hirhiz3dBest1..10), l: bitirilen en yüksek bölüm, b: { L1: 1. bölümün rekoru, ... L10 }, t: zaman }.
// Bölüm rekorları (b) aynı satırda durur, o yüzden Firebase kuralı değişmez.
// prog (main.js lbProgress): { total, level, best: { 1: hazine, ... }, names: { 1: bölüm adı, ... } }
// Oyuncu kimliği (hirhizPid) ve adı (hirhizName) tarayıcıda saklanır. Sunucu kuralı skoru yalnızca büyütmeye izin verir.
// Test modunda (?test=...) hiçbir şey gönderilmez ve okunmaz; test sahte sunucuyu window.__lbMock ile verir.
// Ağ hatası oyunu asla durdurmaz: her çağrı try/catch içinde ve 5 sn zaman aşımlı.
import { tr, tf, numFmt } from './i18n.js?v=1.45';

const TOP = 50, FETCH = 500, TIMEOUT = 5000;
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

// İsim: boşluklar sadeleşir, kontrol karakterleri ve < > silinir, en çok 16 harf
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
// Satırdaki bölüm rekorları: { L1: 100 } → { 1: 100 }
function readLevels(b) {
    const o = {};
    for (const [k, v] of Object.entries(b || {})) { const m = /^L(\d+)$/.exec(k); if (m && +v > 0) o[+m[1]] = +v; }
    return o;
}
async function fetchRows() {
    const data = (await call(`scores3d.json?orderBy=%22s%22&limitToLast=${FETCH}`, {})) || {};
    return Object.entries(data).map(([id, v]) => ({ id, n: cleanName(v && v.n) || '?', s: +(v && v.s) || 0, l: +(v && v.l) || 0, b: readLevels(v && v.b) }));
}
// Bir bölümün (n) ya da toplamın (n = 0) sıralı listesi
const points = (r, n) => n ? r.b[n] || 0 : r.s;
const table = (rows, n) => rows.filter(r => points(r, n) > 0).sort((a, b) => points(b, n) - points(a, n));
// Kendi satırım eksik ya da eskiyse (yeni rekor, yeni bölüm, yeni isim) gönderir; dönüş: gönderildi mi
async function sync(rows, prog) {
    const n = myName(); if (!n) return false;
    const me = pid(), old = rows.find(r => r.id === me), O = old || { s: 0, l: 0, b: {} };
    const s = Math.max(prog.total, sentBest(), O.s), l = Math.max(prog.level, sentLevel(), O.l), b = { ...O.b };
    let changed = !old || s > O.s || l > O.l || O.n !== n;
    for (const [i, v] of Object.entries(prog.best)) if (v > (b[i] || 0)) { b[i] = v; changed = true; }
    if (!changed || s <= 0) return false;
    await call(`scores3d/${me}.json`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ n, s, l, b: Object.fromEntries(Object.entries(b).map(([i, v]) => ['L' + i, v])), t: { '.sv': 'timestamp' } })
    });
    lsSet('hirhiz3dLbBest', String(s)); lsSet('hirhiz3dLbLevel', String(l));
    if (old) rows.splice(rows.indexOf(old), 1);
    rows.push({ id: me, n, s, l, b });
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
        lsSet('hirhizName', n);
        input.blur();
        onSaved();   // ardından sync çalışır: sunucudaki satırın adı da değişir
    };
}

// --- bölüm sonu: karnenin altında isim sorulur ya da rekor gönderilip bu bölümdeki yer yazılır ---
// box: karnedeki kutu, prog: oyuncunun rekorları, n: biten bölüm
export function lbAfterWon(box, prog, n) {
    box.hidden = true; box.innerHTML = '';
    if (!lbOn()) return;
    box.hidden = false;
    if (!myName()) { nameForm(box, () => afterSend(box, prog, n)); return; }
    afterSend(box, prog, n);
}
async function afterSend(box, prog, n) {
    box.textContent = '🌍 ' + tr('Yükleniyor...');
    try {
        const rows = await fetchRows(), sent = await sync(rows, prog), me = pid();
        const i = table(rows, n).findIndex(r => r.id === me);
        box.textContent = '🌍 ' + (sent ? tr('Skorun gönderildi!') + ' ' : '') + tf('{0}. BÖLÜM', n) + ' · '
            + (i >= 0 ? tf('Sıralamadaki yerin: #{0}', i + 1) : tf('Senin rekorun: {0}', numFmt(prog.best[n] || 0)));
    } catch (e) { box.textContent = '🌍 ' + tr('Sıralamaya ulaşılamadı. İnternet bağlantını kontrol et.'); }
}

// --- SIRALAMA paneli (#ranks): her bölümün kendi tablosu (1..10) ve TOPLAM (0); ilk 50, oyuncunun kendi satırı vurgulu ---
const $ = id => document.getElementById(id);
export const rankingOpen = () => !!$('ranks') && !$('ranks').hidden;
export function closeRanking() { if ($('ranks')) $('ranks').hidden = true; }
// n: ilk açılan sekme. Panel açılırken eksik gönderim de yapılır (ör. isim sonradan yazıldıysa)
export function openRanking(prog, n) { P0 = prog; tab = n; $('ranks').hidden = false; renderRanking(); }
let seq = 0, tab = 1, P0 = null, rowsNow = null;
async function renderRanking() {
    const my = ++seq;
    rowsNow = null;
    $('ranks-card').innerHTML = `<h2>${esc(tr('DÜNYA SIRALAMASI'))}</h2><div id="lb-tabs" class="lb-tabs"></div><div id="lb-me"></div><div id="lb-list"></div>
        <button id="ranks-close" class="mid" type="button">${esc(tr('KAPAT'))}</button>`;
    $('ranks-close').onclick = closeRanking;
    const list = $('lb-list');
    if (!lbOn()) { list.innerHTML = `<p class="lb-msg">${esc(tr('Dünya sıralaması henüz açılmadı.'))}</p>`; return; }
    renderTab();
    try {
        const rows = await fetchRows();
        await sync(rows, P0).catch(() => {});
        if (!rankingOpen() || my !== seq) return;
        rowsNow = rows;
        renderTab();
    } catch (e) { if (my === seq) list.innerHTML = `<p class="lb-msg">${esc(tr('Sıralamaya ulaşılamadı. İnternet bağlantını kontrol et.'))}</p>`; }
}
// Sekmeler ve seçili tablo; satırlar bir kez okunur, sekme değişince sunucuya yeniden gidilmez
function renderTab() {
    const n = tab, tabs = $('lb-tabs'), list = $('lb-list');
    tabs.innerHTML = [...Object.keys(P0.names), 0].map(i => `<button type="button" class="lb-tab${+i === n ? ' on' : ''}" data-n="${i}">${+i || esc(tr('TOPLAM'))}</button>`).join('');
    tabs.querySelectorAll('button').forEach(b => b.onclick = () => { tab = +b.dataset.n; if (rowsNow) renderTab(); else renderRanking(); });
    renderMe();
    const head = `<div class="lb-head">${esc(n ? tf('{0}. BÖLÜM · {1}', n, P0.names[n]) : tr('TOPLAM'))}</div>`;
    if (!rowsNow) { list.innerHTML = head + `<p class="lb-msg">${esc(tr('Yükleniyor...'))}</p>`; return; }
    const top = table(rowsNow, n).slice(0, TOP);
    if (!top.length) { list.innerHTML = head + `<p class="lb-msg">${esc(tr('Henüz kimse yok, ilk sen ol!'))}</p>`; return; }
    const me = pid(), medal = i => ['🥇', '🥈', '🥉'][i] || (i + 1);
    list.innerHTML = head + `<table class="lb-table"><thead><tr><th>#</th><th>${esc(tr('İsim'))}</th><th>${esc(tr('Hazine'))}</th>${n ? '' : `<th>${esc(tr('Bölüm'))}</th>`}</tr></thead><tbody>${
        top.map((r, i) => `<tr class="${r.id === me ? 'me' : ''}"><td>${medal(i)}</td><td>${esc(r.n)}${r.id === me ? ` <small>(${esc(tr('sen'))})</small>` : ''}</td>`
            + `<td>${numFmt(points(r, n))}</td>${n ? '' : `<td>${r.l || '-'}</td>`}</tr>`).join('')}</tbody></table>`;
}
// Panelin üstünde: adın (değiştirilebilir) ve seçili sekmedeki rekorun
function renderMe() {
    const me = $('lb-me'); if (!me) return;
    if (!myName()) { if (!me.querySelector('form')) nameForm(me, renderRanking); return; }   // yazılan isim sekme değişince silinmesin
    const best = tab ? P0.best[tab] || 0 : Math.max(P0.total, sentBest());
    me.innerHTML = `<div class="lb-ask">${esc(tr('Adın'))}: <b>${esc(myName())}</b>${best ? ` · ${esc(tf('Senin rekorun: {0}', numFmt(best)))}` : ''}
        <button class="chip lb-change" type="button">${esc(tr('DEĞİŞTİR'))}</button></div>`;
    me.querySelector('.lb-change').onclick = () => nameForm(me, renderRanking);
}
