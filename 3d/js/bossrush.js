// HIRHIZ 3D: CANAVAR KOŞUSU — canavarı olan bölümlerin canavarlarıyla arka arkaya, süre tutularak dövüşülür.
// Akış burada; bölümü kurmak, panelleri göstermek main.js'te (makeRush'a verilen H).
// G.rush = { i, list, t, livesLost, beaten, hp, intro, wait, deadT, over }
// Kayıt: hirhiz3dRushBest (hepsini yenince en iyi süre, sn), hirhiz3dRushN (o süre kaç canavarlık koşuda yapıldı: yeni canavar eklenince eski süre sayılmaz),
// hirhiz3dRushMax (en çok yenilen canavar). Test modunda kaydedilmez.
import { G, toast } from './state.js?v=1.50';
import { tf } from './i18n.js?v=1.50';

export const RUSH_LIST = [1, 2, 3, 4, 5, 8, 9, 10, 11];   // L.boss tanımlı bölümler
const TEST = new URLSearchParams(location.search).has('test');
const getN = k => { try { return +localStorage.getItem(k) || 0; } catch (e) { return 0; } };
const setN = (k, v) => { if (TEST) return; try { localStorage.setItem(k, v); } catch (e) {} };
export const rushRecord = () => ({ best: (getN('hirhiz3dRushN') || 8) === RUSH_LIST.length ? getN('hirhiz3dRushBest') : 0, max: getN('hirhiz3dRushMax') });
export const mmss = s => { s = Math.max(0, Math.floor(s)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };

// H: { arena(id, hp)  bölümü kur, düşmanları temizle, barikatı aç, oyuncuyu meydanın girişine koy (hp: önceki can, null = tam can)
//      spawnBoss()     sıradaki canavarı çağır
//      showEnd(sonuç)  bitiş paneli  { win, beaten, total, t, livesLost, record, newBest } }
export function makeRush(H) {
    function start() {
        G.rush = { i: 0, list: RUSH_LIST.slice(), t: 0, livesLost: 0, beaten: 0, hp: null, intro: 0, wait: 0, deadT: 0, over: false };
        go();
    }
    function go() {
        const R = G.rush, id = R.list[R.i];
        H.arena(id, R.hp);
        R.intro = 1.4; R.wait = 0; R.deadT = 0;
        toast(tf('CANAVAR {0} / {1}', R.i + 1, R.list.length), 1600, '#fca5a5');
        showTime();
    }
    // Sabit adımda (main.js step): süre, canavarın gelişi, sıradakine geçiş, ölüm
    function update(dt) {
        const R = G.rush; if (!R || R.over) return;
        if (G.state === 'play') R.t += dt;
        if (R.intro > 0 && (R.intro -= dt) <= 0) H.spawnBoss();
        if (R.wait > 0 && (R.wait -= dt) <= 0) {
            R.livesLost += G.livesLost; R.hp = G.player.hp; R.i++;
            if (R.i >= R.list.length) end(true); else go();
            return;
        }
        if (R.deadT > 0 && (R.deadT -= dt) <= 0) { R.livesLost += G.livesLost; end(false); return; }
        showTime();
    }
    function onBossDefeated() {
        const R = G.rush; if (!R || R.over || R.wait > 0 || R.deadT > 0) return;
        R.beaten++; R.wait = 1.5;   // outro ve karne yok: kısa bekleyip sıradaki
        toast(R.beaten < R.list.length ? 'CANAVAR YENİLDİ!' : 'HEPSİ YENİLDİ!', 1400, '#86efac');
    }
    function onPlayerDead() {
        const R = G.rush; if (!R || R.over || R.deadT > 0) return;
        R.deadT = 1.5;   // can bitince koşu biter
    }
    function end(win) {
        const R = G.rush; R.over = true;
        const rec = rushRecord();
        let newBest = false;
        if (R.beaten > rec.max) setN('hirhiz3dRushMax', R.beaten);
        if (win && (!rec.best || R.t < rec.best)) { setN('hirhiz3dRushBest', Math.round(R.t)); setN('hirhiz3dRushN', R.list.length); newBest = true; }
        H.showEnd({ win, beaten: R.beaten, total: R.list.length, t: R.t, livesLost: R.livesLost, record: rushRecord(), newBest });
    }
    let shown = '';
    function showTime() {
        const el = document.getElementById('rush-time'); if (!el || !G.rush) return;
        const s = '⏱ ' + mmss(G.rush.t);
        if (s !== shown) { shown = s; el.textContent = s; }
    }
    return { start, update, onBossDefeated, onPlayerDead };
}
