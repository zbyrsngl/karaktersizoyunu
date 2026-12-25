// HIRHIZ 3D — 7. bölüm: BYLOCK şifre kırma bulmacası (arkada 3D oda).
// Oda (yağmurlu gece, Vatan Emniyet TEM Şube; masada HIRHIZ, ekranlar ve telefon tahtayı gösterir): tem.js. Panel sağda, oda solda görünür.
// 4 farklı rakamlı şifre: yeşil = doğru yer, sarı = var ama yeri yanlış, gri = yok. 8 hak; hak bitince şifre değişir.
// İki kişilik: şifreyi ev sahibi üretir (pz_code), sırayla tahmin edilir (ev sahibi, misafir, ...). Misafirin tahmini ev sahibine
// gider, ev sahibi tahtaya yazıp geri yollar (pz_guess); çözülünce bölümü ev sahibi bitirir. Kaybolan mesajı S durumu (netState) düzeltir.
import { G, diff, addScore, toast } from './state.js?v=1.45';
import { playSfx } from './audio.js?v=1.45';
import { tr, tf, numFmt } from './i18n.js?v=1.45';
import { input } from './input.js?v=1.45';
import { buildRoom } from './tem.js?v=1.45';
import { netEvent, partnerHere } from './net.js?v=1.45';

const PZ_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✔'];   // tuş takımı (3 sütun)
const LEN = 4, TRIES = 8, GOOD = 5;   // GOOD: 3. yıldız için en çok bu kadar tahmin
// PUAN: az tahmin ve kısa süre tek formülde. taban + 100.000 × 0,85^(tahmin-1) × (0,5 + 0,5 × 0,5^(süre/90)); zorluk çarpanı addScore'da.
//  • her fazladan tahmin %15 düşürür (biten turların tahminleri de sayılır)
//  • süre payı 90 saniyede bir yarılanır, en çok yarısını götürür: rastgele hızlı denemek düşünmekten kazançlı olmaz
const BASE = 20000, TOP = 100000, KEEP = 0.85, HALF = 90;
export const puzzlePoints = (guesses, sec) => Math.round(BASE + TOP * KEEP ** (Math.max(1, guesses) - 1) * (0.5 + 0.5 * 0.5 ** (Math.max(0, sec) / HALF)));
const clock = sec => { const s = Math.floor(sec); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); };
const TICKER = "BYLOCK LİSTELERİ AÇIKLANDI • 'MOR BEYİN' UYGULAMASI: 11 BİN 480 KİŞİNİN LİSTEDE YANLIŞLIKLA YER ALDIĞI ORTAYA ÇIKTI • KHK İLE 125 BİNDEN FAZLA KAMU GÖREVLİSİ İHRAÇ EDİLDİ • ÖĞRETMENLER, AKADEMİSYENLER, GAZETECİLER DE LİSTEDE • ";

function newCode() {
    const d = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
    for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    return d.slice(0, LEN).join('');
}
const scoreGuess = (code, guess) => [...guess].map((c, i) => code[i] === c ? 'g' : code.includes(c) ? 'y' : 'x');

export function makePuzzleMode() {
    const mode = { kind: 'puzzle', coop: true };
    let pz = null, el = null, R = null;
    // iki kişilik oyun: açık mı, ben misafir miyim, sıra bende mi (tahmin sayısı çiftse ev sahibinin)
    const NET = () => !!(G.net && G.net.open && G.level && G.level.mode === mode);
    const GUEST = () => NET() && G.net.guest;
    const waiting = () => pz.wait && performance.now() - pz.wait < 3000;   // misafir tahmini yolladı, ev sahibinden dönüş bekliyor
    const alone = () => !G.net.guest && !partnerHere();   // arkadaş menüde / hikâyede: ev sahibi sırayı beklemeden dener
    const myTurn = () => !NET() || alone() || ((pz.guesses % 2 === 0) !== G.net.guest && !waiting());

    // --- 3D ODA ---
    mode.build = (scene, L) => {
        const W = { L, solids: [], items: [], bricks: [], movers: [] };
        R = { t: 0, movers: W.movers, room: buildRoom(scene, W, L), last: scene };
        return W;
    };
    // Panel ekranın sağında (dik telefonda altta) durur; oda kalan boşluğa ortalanır
    const place = (camera) => {
        const w = innerWidth, h = innerHeight, box = el && el.style.display !== 'none' && G.state !== 'menu' && el.firstElementChild, tall = w < h;
        const ox = box && !tall ? Math.round(box.offsetWidth / 2) : 0, oy = box && tall ? Math.round(box.offsetHeight / 2) : 0, k = [w, h, ox, oy].join();
        if (k !== R.view) { R.view = k; if (ox || oy) camera.setViewOffset(w, h, ox, oy, w, h); else camera.clearViewOffset(); R.cam = camera; }
    };
    mode.camera = (camera, dt) => {
        R.t += dt; place(camera);
        camera.position.set(0.4 + Math.sin(R.t * 0.15) * 0.7, 2.02 + Math.sin(R.t * 0.2) * 0.1, 1.75 + Math.sin(R.t * 0.11) * 0.25);
        camera.lookAt(-0.3, 1.55, -3);
        R.room.update(dt, camera);
    };
    mode.idle = (dt) => { W_MOVE(R, dt); };
    mode.update = (dt) => {
        W_MOVE(R, dt);
        mode.padStep(dt); tick(); hold(dt);
        if (pz && NET() && alone() !== pz.alone) { pz.alone = alone(); render(); }   // sıra yazısı ve tuşlar
        if (G.state === 'won' && pz && pz.solved && el.style.display !== 'none') el.style.display = 'none';   // misafir: ev sahibi bitirdi
    };

    // Çözülünce karne, hak bitince yeni şifre: kısa beklemeden sonra. Oyun saatiyle sayılır: bu arada duraklatılırsa bekler,
    // iki kişilikte bağlantı koparsa misafir de kendi bitirir (setTimeout ile bölüm bazen hiç bitmiyordu).
    function hold(dt) {
        if (!pz || !pz.locked || GUEST() || (G.state !== 'play' && G.state !== 'pause')) return;   // misafirde ev sahibi bildirir
        pz.holdT += dt;
        if (pz.solved) { if (pz.holdT > 2.4 && G.state === 'play') { el.style.display = 'none'; G.showWon(); } return; }
        if (pz.holdT < 2.8) return;
        pz.code = newCode(); pz.rows = []; pz.round++; pz.locked = false; pz.msg = '';
        if (NET()) netEvent('pz_code', { c: pz.code, round: pz.round });
        render();
    }

    // --- SÜRE --- gerçek zaman (yavaş telefonda da aynı); duraklatınca, şifre gösterilirken ve çözülünce durur
    function tick() {
        if (!pz) return;
        const now = performance.now(), d = Math.min(0.25, (now - (pz.last || now)) / 1000); pz.last = now;
        if (G.state !== 'play' && G.state !== 'pause' || pz.locked) return;   // 'pause' yalnızca iki kişilikte buraya gelir: orada oyun durmaz
        pz.time += d;
        showClock();
    }
    // Saat ve "şimdi çözersen" puanı
    function showClock() {
        const c = el && el.querySelector('.pz-clock'); if (!c) return;
        const n = pz.solved ? pz.guesses : pz.guesses + 1, s = `⏱ ${clock(pz.time)} · 💰 ${numFmt(Math.round(puzzlePoints(n, pz.time) * diff().score))}`;
        if (c.textContent !== s) c.textContent = s;
    }
    mode.setTime = (sec) => { if (pz) { pz.time = sec; showClock(); } };   // test için

    // --- BULMACA (DOM) ---
    function ensureEl() {
        if (el) return;
        el = document.createElement('div'); el.id = 'puzzle';
        document.body.appendChild(el);
        addEventListener('keydown', e => {
            if (!pz || G.state !== 'play' || G.level.mode !== mode) return;
            if (e.key === 'Backspace') { e.preventDefault(); press('⌫'); }
            else if (e.key === 'Enter') press('✔');
            else if (/^\d$/.test(e.key)) press(e.key);
        });
    }
    mode.reset = () => {
        ensureEl();
        G.player.m.root.visible = false;
        pz = { code: GUEST() ? null : newCode(), rows: [], cur: '', round: 1, guesses: 0, lastRound: 0, locked: false, solved: false, holdT: 0, msg: '', wait: 0, time: 0, last: 0 };
        el.style.display = 'flex';
        if (NET() && !GUEST()) netEvent('pz_code', { c: pz.code, round: 1 });
        render();
    };
    mode.retry = () => mode.reset();
    mode.leave = () => { if (el) el.style.display = 'none'; pz = null; if (R && R.cam) R.cam.clearViewOffset(); if (R) R.view = null; };
    mode.hint = (touch, pad) => tr(pad ? 'Sol çubuk: rakam seç · ✕ bas · ○ sil' : touch ? 'Rakamlara dokun, ✔ ile dene.' : 'Rakam tuşları ile yaz · Enter: dene · Backspace: sil');
    mode.hud = () => {};

    function keyStates() {
        const st = {}, rank = { g: 3, y: 2, x: 1 };
        pz.rows.forEach(r => [...r.guess].forEach((c, i) => { if (!st[c] || rank[r.marks[i]] > rank[st[c]]) st[c] = r.marks[i]; }));
        return st;
    }
    function render() {
        if (!pz) return;
        let rows = '';
        for (let i = 0; i < TRIES; i++) {
            const r = pz.rows[i], active = i === pz.rows.length && !pz.locked;
            let cells = '';
            for (let j = 0; j < LEN; j++) {
                const ch = r ? r.guess[j] : active ? (pz.cur[j] || '') : '';
                const cls = r ? ' ' + r.marks[j] : active && ch ? ' typed' : '';
                cells += `<span class="pz-cell${cls}" style="--d:${j * 0.12}s">${ch}</span>`;
            }
            rows += `<div class="pz-row${active ? ' active' : ''}${active && pz.shake ? ' shake' : ''}">${cells}</div>`;
        }
        const ks = keyStates();
        const keys = PZ_KEYS.map(k => {
            const used = /\d/.test(k) && pz.cur.includes(k);
            return `<button type="button" class="pz-key${ks[k] ? ' ' + ks[k] : ''}${used ? ' used' : ''}${k === '✔' ? ' ok' : ''}${k === '⌫' ? ' del' : ''}" data-k="${k}">${k}</button>`;
        }).join('');
        el.innerHTML = `
          <div class="pz-phone">
            <div class="pz-bar"><span class="pz-lock">🔒</span><b>ByLock</b><span class="pz-clock"></span><span class="pz-round">${tf("Tur {0}", pz.round)}</span></div>
            <div class="pz-body">
              <div class="pz-board">${rows}</div>
              <div class="pz-side">
                <p class="pz-sub">${tr("Şifre 4 farklı rakam. Az tahmin + hızlı çözüm = çok puan!")}</p>
                <div class="pz-legend"><span><i class="g"></i>${tr("doğru yer")}</span><span><i class="y"></i>${tr("var, yeri yanlış")}</span><span><i class="x"></i>${tr("yok")}</span></div>
                <div class="pz-keys${myTurn() ? '' : ' off'}">${keys}</div>
                ${NET() && !pz.locked ? `<div class="pz-turn${myTurn() ? ' me' : ''}">${tr(myTurn() ? 'SIRA SENDE' : 'ARKADAŞININ SIRASI')}</div>` : ''}
                <div class="pz-left">${tr("Kalan hak: ")}<b>${TRIES - pz.rows.length}</b></div>
                <div class="pz-msg${pz.solved ? ' win' : pz.msg ? ' fail' : ''}">${tr(pz.msg)}</div>
              </div>
            </div>
            <div class="pz-ticker"><b>${tr("SON DAKİKA")}</b><div class="pz-tick-wrap"><span>${tr(TICKER)}</span></div></div>
          </div>`;
        el.querySelectorAll('.pz-key').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); press(b.dataset.k); }));
        pz.shake = false;
        markSel(); showClock();
        if (R && R.room) R.room.show({ cur: pz.cur, last: pz.rows[pz.rows.length - 1] || null, used: pz.rows.length, max: TRIES, win: pz.solved, bad: pz.locked && !pz.solved });
    }
    // Oyun kolu: sol çubukla tuş seç (3 sütun, 4 satır), ✕ bas, ○ sil
    let sel = 0, navT = 0;
    function markSel() { if (el) el.querySelectorAll('.pz-key').forEach((b, i) => b.classList.toggle('sel', input.pad && i === sel)); }
    function padNav(dt) {
        navT -= dt;
        const x = input.mx, y = input.my;
        if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5) navT = 0;
        else if (navT <= 0) {
            navT = 0.22;
            let c = sel % 3, r = sel / 3 | 0;
            if (Math.abs(x) > Math.abs(y)) c = (c + (x > 0 ? 1 : 2)) % 3;
            else r = (r + (y > 0 ? 3 : 1)) % 4;   // çubuk yukarı = üst satır
            sel = r * 3 + c; markSel();
        }
        if (input.jumpPressed) press(PZ_KEYS[sel]);
        else if (input.hammerPressed) press('⌫');
    }
    let padShown = false;
    mode.padStep = (dt) => {
        if (!pz) return;
        if (input.pad !== padShown) { padShown = input.pad; markSel(); }
        if (input.pad) padNav(dt);
    };
    function press(k) {
        if (!pz || pz.locked || G.state !== 'play' || !myTurn()) return;
        if (/^\d$/.test(k)) {
            if (pz.cur.length >= LEN || pz.cur.includes(k)) return;   // rakamlar farklı
            pz.cur += k; pz.msg = '';
            playSfx('hit', { rate: 2.2, vol: 0.15 });
        } else if (k === '⌫') pz.cur = pz.cur.slice(0, -1);
        else if (k === '✔') {
            if (pz.cur.length < LEN) { pz.msg = '4 rakam gir'; pz.shake = true; render(); return; }
            if (GUEST()) {   // misafir: tahmini ev sahibine yolla; tahtaya ev sahibi geri yollayınca yazılır
                netEvent('pz_guess', { g: pz.cur, n: pz.guesses, round: pz.round });
                pz.wait = performance.now(); render();
                setTimeout(() => pz && render(), 3100);   // dönüş gelmezse tuşlar yeniden açılsın
                return;
            }
            const g = pz.cur; pz.cur = ''; submit(g); return;
        }
        render();
    }
    mode.press = press;   // test için
    mode.code = () => pz && pz.code;
    function submit(guess) {
        const marks = scoreGuess(pz.code, guess);
        if (NET() && !GUEST()) netEvent('pz_guess', { g: guess, n: pz.guesses, round: pz.round });   // misafirin tahtasına da yazılsın
        pz.rows.push({ guess, marks }); pz.guesses++; pz.msg = '';
        marks.forEach((m, i) => setTimeout(() => playSfx('hit', { rate: m === 'g' ? 1.8 : m === 'y' ? 1.4 : 0.9, vol: 0.3 }), i * 120));
        if (R && R.room) R.room.react(guess === pz.code ? 'win' : pz.rows.length >= TRIES ? 'bad' : marks.filter(m => m !== 'x').length >= 3 ? 'hot' : 'cold');
        if (guess === pz.code) {
            pz.solved = true; pz.locked = true; pz.holdT = 0; pz.lastRound = pz.rows.length;
            pz.msg = 'ŞİFRE ÇÖZÜLDÜ! Liste hazır: herkes ihraç!';
            render(); playSfx('coin', { vol: 0.8 });
            toast('ŞİFRE ÇÖZÜLDÜ!', 2200, '#4ade80');
            if (!GUEST()) addScore(puzzlePoints(pz.guesses, pz.time));   // hemen: karne açılana kadar misafire de ulaşsın
            return;   // karne: hold()
        }
        if (pz.rows.length >= TRIES) {   // hak bitti: şifre gösterilir, değişir, yeni tur
            pz.locked = true; pz.holdT = 0;   // yeni şifre: hold()
            pz.msg = tf('İNDİRDİN Mİ?! Şifre {0} idi, değiştirildi!', pz.code || '????');
            G.livesLost++;
            playSfx('ouch');
            render();
            return;
        }
        render();
    }
    // --- İKİ KİŞİLİK ---
    function newRound(code, round) { pz.code = code; pz.rows = []; pz.round = round; pz.locked = false; pz.msg = ''; render(); }
    mode.onNet = (k, m) => {
        if (!pz || (G.state !== 'play' && G.state !== 'pause')) return;
        if (k === 'pz_code' && GUEST()) {
            if (m.round > pz.round) newRound(m.c, m.round);
            else if (m.round === pz.round) pz.code = m.c;
        } else if (k === 'pz_guess') {
            if (m.n !== pz.guesses || m.round !== pz.round || pz.locked || !/^\d{4}$/.test(m.g)) return;   // eski / sırasız tahmin
            if (GUEST()) {   // ev sahibi tahtaya yazdı: burada da yaz
                if (!pz.code) return;   // şifre henüz gelmedi: S durumu düzeltir
                if (pz.wait) { pz.wait = 0; pz.cur = ''; }
                submit(m.g);
            } else if (pz.guesses % 2 === 1) submit(m.g);   // ev sahibi: misafirin sırasıysa kabul et
        }
    };
    // Ev sahibi her durum mesajında tahtayı da yollar; misafirde tutmuyorsa (mesaj kaybolduysa) tahta buna göre kurulur
    mode.netState = () => pz && { c: pz.code, r: pz.round, g: pz.rows.map(r => r.guess), n: pz.guesses, s: pz.solved ? 1 : 0, t: +pz.time.toFixed(2) };
    mode.netApply = (s) => {
        if (pz && GUEST() && s.t >= 0 && (!pz.solved || s.s)) { pz.time = s.t; showClock(); }   // süreyi ev sahibi tutar
        if (!pz || !GUEST() || pz.solved || (G.state !== 'play' && G.state !== 'pause')) return;
        if (!pz.code && s.r === pz.round) pz.code = s.c;
        if (s.r === pz.round && s.n === pz.guesses) return;
        if (s.r === pz.round && s.g.length > pz.rows.length && s.n - pz.guesses === s.g.length - pz.rows.length && pz.code === s.c) {   // tahmin(ler) kaybolmuş: sırayla ekle
            if (pz.wait) { pz.wait = 0; pz.cur = ''; }
            while (pz.rows.length < s.g.length && !pz.locked) submit(s.g[pz.rows.length]);
            return;
        }
        pz.code = s.c; pz.round = s.r; pz.guesses = s.n; pz.wait = 0; pz.cur = ''; pz.msg = '';
        pz.rows = s.g.map(g => ({ guess: g, marks: scoreGuess(s.c, g) }));
        pz.solved = !!s.s; pz.locked = pz.solved || pz.rows.length >= TRIES;
        if (pz.solved) { pz.lastRound = pz.rows.length; pz.msg = 'ŞİFRE ÇÖZÜLDÜ! Liste hazır: herkes ihraç!'; }
        render();
    };
    mode.state = () => pz && { code: pz.code, rows: pz.rows.map(r => r.guess).join(','), guesses: pz.guesses, round: pz.round, solved: pz.solved, time: pz.time, turn: myTurn() };   // test için

    // Karne: ⭐ çöz, ⭐ ilk turda çöz, ⭐ en çok 5 tahminde çöz
    mode.stars = () => 1 + (pz && pz.round === 1 ? 1 : 0) + (pz && pz.lastRound <= GOOD ? 1 : 0);
    mode.detail = () => tf('Tahmin: {0} · Süre: {1} · Tur: {2} · ⭐ çöz · ⭐ ilk turda · ⭐ en çok {3} tahmin', pz ? pz.guesses : 0, clock(pz ? pz.time : 0), pz ? pz.round : 1, GOOD);
    return mode;
}

// Odadaki canlı şeyler (poz değişen polisler): W.movers burada da işler
function W_MOVE(R, dt) { R.mt = (R.mt || 0) + dt; (R.movers || []).forEach(f => f(dt, R.mt)); }
