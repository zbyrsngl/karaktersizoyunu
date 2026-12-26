import * as THREE from '../vendor/three.module.min.js';
// HIRHIZ 3D test senaryoları (yalnızca ?test=... ile yüklenir). Sonuç sayfa başlığına ve #fps kutusuna yazılır.
const key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }));

export function runTest(name, H) {
    const { G, startGame, step, STEP, cam, updateCamera, render } = H;
    const out = document.getElementById('fps'); out.hidden = false;
    const log = [];
    const say = s => { log.push(s); out.textContent = log.join(' | '); document.title = log.join(' | '); };
    const run = (sec) => { for (let i = 0; i < sec / STEP; i++) { step(STEP); updateCamera(STEP); } render(); };
    window.addEventListener('error', ev => say('HATA: ' + ev.message + ' @ ' + ((ev.error && ev.error.stack) || '').split(String.fromCharCode(10)).slice(1, 3).join(' ')));
    G.freeze = true;
    startGame();
    if (!new URLSearchParams(location.search).get('calm')) G.calm = 0;   // testlerde sakin başlangıç kapalı (&calm=1 ile dene)
    const p = G.player;
    try {
        if (name === 'hikaye') {   // bölümün giriş hikâyesi (2D oynatıcı); &sahne=N: N kez ilerlet
            const Q = new URLSearchParams(location.search), n = +(Q.get('sahne') || 0);
            import('./story3d.js?v=1.50').then(S => {
                S.playLevelStory(G.level.id, () => say('hikaye bitti'));
                for (let i = 0; i < n * 2; i++) window.storyNext();
                setTimeout(() => say('hikaye açık=' + S.storyOpen() + ' kafa=' + !!window.headCanvas), 1500);
            });
        }
        if (name === 'kazan') {   // bölüm sonu yazısı: ev sahibi (2 ve 10. bölüm) ve misafir (G.net sahte, bağlantı kapalı)
            const res = [], soon = document.getElementById('won-soon'), afis = document.getElementById('won-teaser');
            for (const [n, guest] of [[2, false], [12, false], [2, true], [12, true]]) {
                G.net = guest ? { guest: true } : null;
                H.startGame(n); G.state = 'play'; G.showWon();
                res.push(`${guest ? 'misafir' : 'ev'}${n}: ${soon.hidden ? 'gizli' : soon.textContent}${afis.hidden ? '' : ` [duyuru: ${[...afis.querySelectorAll('small, b, i')].map(e => e.textContent).join(' ')}]`}`);
            }
            G.net = null; say(res.join(' · '));
        }
        if (name === 'kol') {   // oyun kolu: sahte kol ile ✕ zıplar mı, sol çubukla ilerler mi, sağ çubuk kamera, △ kalkan, Start, bulmacada seçim
            const btns = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }));
            const gp = { id: 'sahte kol', connected: true, mapping: 'standard', buttons: btns, axes: [0, 0, 0, 0] };
            const setPads = list => Object.defineProperty(navigator, 'getGamepads', { value: () => list, configurable: true });
            const set = (i, v) => { btns[i].pressed = v; btns[i].value = v ? 1 : 0; };
            const res = [];
            setPads([null, null]); run(0.2); res.push('kolsuz=tamam');   // kol yokken hata vermemeli
            setPads([null, gp]); run(0.3);
            const y0 = p.pos.y; let top = y0;
            set(0, true); for (let i = 0; i < 40; i++) { step(STEP); top = Math.max(top, p.pos.y); } set(0, false); run(1);
            res.push(`zıplama=${(top - y0).toFixed(2)}m`);
            const z0 = p.pos.z; gp.axes[1] = -1; run(1); gp.axes[1] = 0; run(0.3);
            res.push(`ileri=${(z0 - p.pos.z).toFixed(1)}m`);
            const yaw0 = cam.yaw; gp.axes[2] = 1; run(0.5); gp.axes[2] = 0; run(0.1);
            res.push(`kamera=${Math.abs(cam.yaw - yaw0).toFixed(2)}rad`);
            set(3, true); run(0.1); res.push(`kalkan=${H.input.shieldHeld}`); set(3, false); run(0.1);
            set(9, true); step(STEP); res.push(`start=${H.input.pausePressed}`); set(9, false); H.input.pausePressed = false; step(STEP);
            res.push(`pad=${H.input.pad} sınıf=${document.body.classList.contains('pad')} touch=${H.input.touch}`);
            H.startGame(7); run(0.3);
            gp.axes[0] = 1; run(0.05); gp.axes[0] = 0; run(0.1);   // 1 → 2
            set(0, true); run(0.05); set(0, false); run(0.05);      // '2' yaz
            set(1, true); run(0.05); set(1, false); run(0.05);      // ○ sil
            set(0, true); run(0.05); set(0, false); run(0.05);      // yine '2'
            const row = document.querySelector('.pz-row.active'), selKey = document.querySelector('.pz-key.sel');
            res.push(`bulmaca=${row ? row.textContent : '?'} seçili=${selKey ? selKey.textContent : '-'}`);
            say(res.join(' · '));
        }
        if (name === 'kolmenu') {   // gerçek döngüde (sanal zaman değil: --virtual-time-budget'te kare kaçar): Start duraklatır, ✕ devam ettirir
            const btns = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }));
            Object.defineProperty(navigator, 'getGamepads', { value: () => [{ connected: true, mapping: 'standard', buttons: btns, axes: [0, 0, 0, 0] }], configurable: true });
            const tap = (i, then) => { btns[i].pressed = true; setTimeout(() => { btns[i].pressed = false; setTimeout(then, 800); }, 800); };
            G.freeze = false; const res = [];
            setTimeout(() => tap(9, () => { res.push('start→' + G.state + (document.getElementById('pause').hidden ? '' : '+panel'));
                tap(0, () => { res.push('✕→' + G.state); say(res.join(' · ')); }); }), 500);
        }
        if (name === 'kalite') {   // grafik kalitesi: üç seviyede çizim çağrısı, gölge, piksel oranı, sis; sonra düşükte yeni bölüm yükle
            const res = [], info = () => { const q = H.quality(); const vis = G.enemies.filter(e => e.m.root.visible).length + '/' + G.enemies.length, it = G.world.items.filter(i => !i.taken && i.mesh.visible).length, pr = (G.world.cull || []).filter(k => k.o.visible).length; return `görünen düşman=${vis} eşya=${it} siper=${pr} gölge=${q.shadow ? (q.type === THREE.PCFSoftShadowMap ? 'yumuşak' : 'pcf') + q.map : 'yok'} oran=${q.ratio} sis=${q.fog.join('-')}`; };
            const Z = +(new URLSearchParams(location.search).get('z') || -20);
            p.pos.set(0, 0, Z); cam.target.set(0, 1.6, Z); run(0.3);
            run(1);   // ısınma: ilk kareler sayılmaz
            // aynı anda (oyun ilerletilmeden) ölç; three.js gölge geçişini calls sayısına katmaz, gölge ayrıca yazılır
            for (const q of ['low', 'mid', 'high']) { H.setQuality(q); H.calls(); res.push(`${q}: ${H.calls()} (gölgeyle ${H.callsAll()}) ${info()}`); }
            H.setQuality('low'); H.startGame(2); run(0.3); res.push(`low→2.bölüm: ${info()}`);
            H.setQuality('high'); run(0.2); res.push(`high: ${info()}`);
            say(res.join(' · '));
        }
        if (name === 'kilit') {   // &kilit=1 ile: boş kayıtla kilitler, toplam satırı, 1. bölüm bitince 2. açılır, kilitli seçimin düşmesi, 🏆
            const ls = (k, v) => { try { v === undefined ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
            for (let i = 1; i <= 12; i++) { ls('hirhiz3dStars' + i); ls('hirhiz3dBest' + i); }
            ls('hirhiz3dLevel', 5);
            const locks = () => document.querySelectorAll('#levels .chip.lock').length, tot = () => document.getElementById('menu-total').textContent;
            const res = [];
            H.toMenu(); res.push(`kilitli=${locks()} seçili=${H.selected()} [${tot()}]`);
            document.querySelector('#levels .chip[data-l="7"]').click(); res.push(`7'ye tık: seçili=${H.selected()} toast=${document.getElementById('toast').textContent}`);
            H.startGame(1); G.state = 'play'; G.score = 12345; G.showWon();
            res.push(`bitiş: [${document.getElementById('won-unlock').hidden ? 'yazı yok' : document.getElementById('won-unlock').textContent}]`);
            H.startGame(1); G.state = 'play'; G.showWon();
            res.push(`ikinci kez: [${document.getElementById('won-unlock').hidden ? 'yazı yok' : document.getElementById('won-unlock').textContent}]`);
            H.toMenu(); res.push(`kilitli=${locks()} [${tot()}]`);
            for (let i = 1; i <= 12; i++) ls('hirhiz3dStars' + i, 3);
            H.renderLevels(); res.push(`hepsi 3: kilitli=${locks()} [${tot()}]`);
            { const s0 = H.selected(); document.querySelector('#levels .chip.soon').click(); res.push(`duyurulan bölüme tık: seçili ${s0}→${H.selected()} kayıtlı=${localStorage.getItem('hirhiz3dLevel')} toast=${document.getElementById('toast').textContent}`); }
            say(res.join(' · '));
        }
        if (name === 'sirala') {   // dünya sıralaması, sahte sunucuyla (window.__lbMock; gerçek Firebase'e hiçbir şey gitmez): isim, gönderim, panel, ağ hatası, testte kapalı
            const ls = (k, v) => { try { v === undefined ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
            for (let i = 1; i <= 12; i++) { ls('hirhiz3dStars' + i); ls('hirhiz3dBest' + i); }
            ['hirhizName', 'hirhiz3dLbBest', 'hirhiz3dLbLevel'].forEach(k => ls(k));
            const db = { a1: { n: 'Ayşe', s: 9000, l: 4, b: { L1: 2000, L2: 7000 } }, b2: { n: 'Bora', s: 7000, l: 3, b: { L1: 6000 } }, c3: { n: '<i>x</i>', s: 100, l: 1 } };
            let puts = 0, mode = 'ok', realFetch = 0;
            const of = window.fetch; window.fetch = (u, o) => { if (String(u).includes('firebasedatabase')) realFetch++; return of(u, o); };
            const mock = (url, opt = {}) => {
                if (mode === 'hang') return new Promise(() => {});   // sunucu hiç cevap vermiyor: 5 sn zaman aşımı
                const m = String(url).match(/scores3d(?:\/([^.]+))?\.json/), res = (o, st = 200) => Promise.resolve({ ok: st < 300, status: st, json: async () => o });
                if (opt.method === 'PUT') {
                    const v = JSON.parse(opt.body), old = db[m[1]];
                    if (!v.n || v.n.length > 16 || (old && v.s < old.s)) return res({ error: 'Permission denied' }, 401);   // Firebase kuralının aynısı
                    puts++; db[m[1]] = v; return res(v);
                }
                return res(db);
            };
            window.__lbMock = mock;
            const wait = (f, ms = 8000) => new Promise(ok => { const t0 = performance.now(); const iv = setInterval(() => { if (f() || performance.now() - t0 > ms) { clearInterval(iv); ok(); } }, 50); });
            const box = () => document.getElementById('won-lb'), pid = () => localStorage.getItem('hirhizPid'), res = [];
            (async () => {
                H.startGame(1); G.state = 'play'; G.score = 5000; G.showWon();
                const form = box().querySelector('form');
                res.push(`1: kutu=${!box().hidden} isim formu=${!!form}`);
                box().querySelector('input').value = '  Hır  <b>hız</b>  ';
                form.requestSubmit();
                await wait(() => /#/.test(box().textContent));
                const me = db[pid()] || {};
                res.push(`kayıt: ad=${me.n} s=${me.s} l=${me.l} kutu="${box().textContent}"`);
                H.startGame(2); G.state = 'play'; G.score = 3000; G.showWon();
                await wait(() => /#/.test(box().textContent));
                res.push(`2: s=${db[pid()].s} l=${db[pid()].l} kutu="${box().textContent}"`);
                const p0 = puts;
                H.startGame(1); G.state = 'play'; G.score = 10; G.showWon();
                await wait(() => /#/.test(box().textContent));
                res.push(`düşük skor: yeni gönderim=${puts - p0} kutu="${box().textContent}"`);
                H.toMenu(); document.getElementById('rank-btn').click();
                await wait(() => document.querySelector('#lb-list table'));
                const rows = [...document.querySelectorAll('#lb-list tbody tr')];
                res.push(`panel: satır=${rows.length} ilk=${rows[0] && rows[0].cells[1].textContent} vurgulu=${(document.querySelector('#lb-list tr.me td:nth-child(2)') || {}).textContent} html kaçışı=${!document.querySelector('#lb-list i')}`);
                for (const n of [1, 2, 3, 0]) {   // her bölümün tablosu ayrı
                    document.querySelector(`#lb-tabs [data-n="${n}"]`).click();
                    res.push(`sekme ${n}: ` + ([...document.querySelectorAll('#lb-list tbody tr')].map(r => r.cells[1].textContent + '=' + r.cells[2].textContent).join(', ') || document.querySelector('#lb-list .lb-msg').textContent));
                }
                document.getElementById('ranks-close').click();
                res.push(`kapandı=${document.getElementById('ranks').hidden}`);
                mode = 'hang'; const t0 = performance.now();
                H.startGame(3); G.state = 'play'; G.score = 4000; G.showWon();
                await wait(() => /ulaşılamadı|reach/.test(box().textContent), 9000);
                res.push(`ağ yok: ${((performance.now() - t0) / 1000).toFixed(1)} sn "${box().textContent}" durum=${G.state} düğme=${!document.getElementById('next').hidden}`);
                delete window.__lbMock; mode = 'ok';
                H.startGame(4); G.state = 'play'; G.score = 4000; G.showWon();
                await new Promise(r => setTimeout(r, 300));
                H.toMenu(); document.getElementById('rank-btn').click();
                res.push(`testte gerçek: kutu gizli=${box().hidden} panel="${document.getElementById('lb-list').textContent.trim()}" gerçek istek=${realFetch}`);
                say(res.join(' · '));
            })().catch(e => say('HATA ' + e.message));
        }
        if (name === 'basarim') {   // başarımlar: bölüm bitişi, 50 el bombası, goril modunda canavar, ByLock 3 yıldız; açılan kutular sırayla, testte kayıt yok
            const res = [], seen = [];
            const watch = setInterval(() => { const el = document.getElementById('ach-pop'); if (el && el.classList.contains('on')) { const t = el.querySelector('b').textContent; if (seen[seen.length - 1] !== t) seen.push(t); } }, 100);
            const got = () => [...document.querySelectorAll('#ach .ach-item.got')].length;
            H.startGame(1); G.state = 'play'; G.livesLost = 0; G.thrown = 0; G.collect = 10; G.time = 100; G.difficulty = 'hard'; G.showWon();
            H.toMenu(); res.push(`1.bölüm sonrası açık=${got()}`);
            H.startGame(2); G.state = 'play'; G.onThrow(p.pos.clone().setY(1.5), new THREE.Vector3(0, 0, -1)); G.livesLost = 2; G.time = 500; G.difficulty = 'normal'; G.collect = 3; G.showWon();
            H.toMenu(); res.push(`çay atılınca açık=${got()}`);
            for (let i = 0; i < 49; i++) G.onGrenadeThrown();
            H.toMenu(); res.push(`49 bomba: ${document.querySelector('#ach .ach-item:not(.got) small') ? [...document.querySelectorAll('#ach small')].find(s => /50/.test(s.textContent)).textContent : '?'}`);
            G.onGrenadeThrown(); H.toMenu(); res.push(`50 bomba açık=${got()}`);
            H.startGame(2); G.state = 'play'; G.player.gorilla = true; G.onBossDefeated(); G.player.gorilla = false;
            H.startGame(7); G.state = 'play'; G.level.stars = () => 3; G.showWon(); delete G.level.stars;
            H.toMenu(); res.push(`son açık=${got()} düğme=${document.getElementById('ach-btn').textContent}`);
            let saved = 'yok'; try { saved = localStorage.getItem('hirhiz3dAch') || 'yok'; } catch (e) {}
            res.push(`kayıt=${saved}`);
            document.getElementById('ach-btn').click();   // paneli aç (ekran görüntüsü için)
            setTimeout(() => { clearInterval(watch); res.push(`kutular(${seen.length}): ${seen.join(' | ')}`); say(res.join(' · ')); }, 40000);
        }
        if (name === 'kosu') {   // canavar koşusu: 9 canavar sırayla (hp 1, öldürülür); can +1 kuralı, sızıntı, bitiş paneli; &olum=1: ilk canavarda ölüm
            const res = [], kill = B => {   // canavarı yenik say (boss_*.js'e dokunmadan: hp 0, ölü; kendi güncellemesi yenilgiyi bildirir)
                B.hp = 1; B.hp = 0; B.dead = true; B.deadT = B.deadT || 0; B.flagT = 99; B.speed = 0;
            };
            H.startRush();
            const R = () => G.rush;
            if (new URLSearchParams(location.search).get('foto')) { run(3.5); H.render(); say(`foto: canavar=${G.boss && G.boss.name} süre=${document.getElementById('rush-time').textContent}`); }   // ekran görüntüsü için
            else if (new URLSearchParams(location.search).get('olum')) {
                run(2); p.dead = true; G.onPlayerDead(); run(2.5);
                const w = document.getElementById('won');
                say(`ölüm: panel=${!w.hidden} [${document.getElementById('won-title').textContent} · ${document.getElementById('won-note').textContent} · ${document.getElementById('won-detail').textContent}]`);
            } else {
                const t0 = performance.now();
                for (let i = 0, cok = R().list.length; i < cok; i++) {
                    const id = R().list[R().i], hpStart = p.hp;
                    p.hp = Math.max(1, p.hp - 2);   // her canavarda iki can kaybet: sonrakinde yalnızca +1 gelmeli (3→1, 2, 1+1=2...)
                    G.livesLost++;
                    run(1.6);   // "CANAVAR i/9", sonra canavar gelir
                    const B = G.boss;
                    if (!B) { res.push(`${id}: canavar yok!`); break; }
                    const hz = G.hazards ? G.hazards.length : '-';
                    p.invuln = 99; kill(B);
                    let n = 0; while (R() && !R().over && R().i === i && n < 20 * 60) { step(STEP); p.invuln = 99; n++; }
                    res.push(`${id}:${B.name ? B.name.slice(0, 10) : '?'} can${hpStart} düşman${G.enemies.length} ${(n / 60).toFixed(1)}sn`);
                }
                const w = document.getElementById('won');
                res.push(`bitti: panel=${!w.hidden} yenilen=${R() && R().beaten} [${document.getElementById('won-title').textContent} · ${document.getElementById('won-detail').textContent}] canavarÇubuğu=${document.getElementById('boss-bar').hidden ? 'gizli' : 'açık'} ${((performance.now() - t0) / 1000).toFixed(0)}sn`);
                H.startGame(2); res.push(`normal oyun: rush=${G.rush} sınıf=${document.body.classList.contains('rush')}`);
                say(res.join(' · '));
            }
        }
        if (name === 'mahalle') {   // her bölümde: güç tuğlaları (bombalar), siper sayısı, düşman sayısı, çizim çağrısı
            const res = [];
            for (const n of [1, 2, 3, 4, 5, 8, 9, 10, 11]) {
                H.startGame(n); run(0.1);
                const W = G.world, pw = W.powerSpots || [];
                res.push(`${n}: bomba${pw.filter(x => x[0] === 'grenade').length} güç${pw.length} siper${W.solids.filter(a => a.type === 'solid').length} düşman${G.enemies.length} ${H.calls()}`);
            }
            say(res.join(' · '));
        }
        if (name === 'lobi') {   // menüde iki kişilik oyun paneli (telefon görünümü kontrolü)
            G.state = 'menu'; document.getElementById('menu').hidden = false; document.body.classList.add('in-menu');
            document.getElementById('net').hidden = false; document.getElementById('net-btn').scrollIntoView();
            import('./net.js?v=1.50').then(N => N.hostRoom('LOBI')); setTimeout(() => say('lobi ' + document.getElementById('net-status').textContent), 6000);
        }
        if (name === 'net') {   // iki kişilik oyun: &rol=host|guest &kod=XXXX — iki iframe'li bir sayfada (biri host, biri guest, aynı kod) gerçek zamanlı aç (sanal zaman WebRTC'yi beklemez). Sonuç başlıkta.
            const Q = new URLSearchParams(location.search), rol = Q.get('rol'), kod = Q.get('kod') || 'TEST', LV = +(Q.get('lv') || 2);
            if (Q.get('drop')) window.__dropEv = LV === 7 ? (rol === 'guest' ? ['pz_code', 'pz_guess', 'won'] : []) : ['level', 'boss', 'outro', 'won', 'brick', 'item'];   // 7: misafire giden bulmaca olayları kaybolur, S durumu düzeltmeli
            const watch = new Set(); setInterval(() => { if (G.boss) watch.add('boss' + (G.boss.root.parent === G.scene ? '' : '?')); if (G.outro) watch.add('o:' + G.outro.st + (G.outro.m ? (G.outro.m.root.parent === G.scene ? '+' : '?') : '')); if (G.outro && G.outro.m) od = Math.min(od, G.outro.m.root.position.distanceTo(p.pos)); }, 100);
            let od = 99;
            window.addEventListener('error', ev => watch.add('ERR ' + ev.message));
            G.freeze = false;   // gerçek döngü çalışsın (ağ mesajları gerçek zamanlı)
            const wait = (f, ms = 15000) => new Promise((ok, no) => { const t0 = performance.now(); const iv = setInterval(() => { if (f()) { clearInterval(iv); ok(); } else if (performance.now() - t0 > ms) { clearInterval(iv); no(new Error('zaman aşımı')); } }, 100); });
            const sleep = ms => new Promise(r => setTimeout(r, ms));
            // 7. bölüm: sırayla tahmin. Ev sahibi yanlış tahmin, misafir yanlış tahmin (ev sahibi sırası değilken basamaz), ev sahibi doğru şifre.
            const puzzleNet = async (NET) => {
                const M = () => G.level.mode, st = () => M().state(), wrong = c => c.slice(1) + c[0];   // farklı rakamlar: kaydırılmışı hiçbir zaman şifre değildir
                const type = g => { [...g, '✔'].forEach(k => M().press(k)); };
                if (rol === 'host') {
                    await NET.hostRoom(kod); await wait(() => G.net && G.net.open, 20000); say('host: misafir bağlandı');
                    H.startGame(LV); await wait(() => G.state === 'play' && G.level.id === LV); await sleep(2500);
                    const code = st().code, sıra1 = st().turn;
                    type(wrong(code));
                    const sıra2 = st().turn;
                    await wait(() => st().guesses >= 2, 20000).catch(() => {});
                    type(code);   // 3. tahmin ev sahibinin: doğru şifre
                    await wait(() => G.state === 'won', 15000).catch(() => {});
                    say(`host: şifre=${code} sıra başta=${sıra1} tahminden sonra=${sıra2} tahta=${st().rows} tahmin=${st().guesses} çözüldü=${st().solved} durum=${G.state}`);
                } else {
                    await sleep(2500); await NET.joinRoom(kod); await wait(() => G.net && G.net.open, 20000); say('guest: bağlandı');
                    await wait(() => G.level.id === LV && G.state === 'play', 20000);
                    const sıra0 = st().turn;
                    ['5', '6'].forEach(k => M().press(k));   // sırası değilken bas: yazılmamalı
                    const yazılan = document.querySelectorAll('#puzzle .pz-row.active .typed').length, yazı = (document.querySelector('#puzzle .pz-turn') || {}).textContent;
                    await wait(() => st().guesses >= 1 && st().code, 15000).catch(() => {});
                    const sıra1 = st().turn, code = st().code;
                    type(code.slice(2) + code.slice(0, 2));
                    await wait(() => st().guesses >= 2, 8000).catch(() => {});
                    const sıra2 = st().turn;
                    await wait(() => G.state === 'won', 20000).catch(() => {}); await sleep(500);
                    say(`guest: şifre=${code} sıra başta=${sıra0} (${yazı}, sırasızken yazılan=${yazılan}) ev sahibinden sonra=${sıra1} kendi tahmininden sonra=${sıra2} tahta=${st().rows} tahmin=${st().guesses} çözüldü=${st().solved} durum=${G.state} bulmaca gizli=${document.getElementById('puzzle').style.display === 'none'}`);
                }
            };
            // 6. bölüm: iki uçak. Misafir kendi uçağını jetin önüne koyup zarf atar (jet ev sahibinde teslim olmalı), bir kez düşüp
            // ev sahibinin yanında yeniden uçar, sonra tankere zarf atar; tanker ev sahibinde düşer, iki tarafta da bölüm biter.
            const flightNet = async (NET) => {
                const F = () => (G.level && G.level.mode && G.level.mode.debug ? G.level.mode.debug() : null);   // bölüm yüklenmeden null
                const keepAlive = () => setInterval(() => { if (G.player && rol === 'host') { G.player.invuln = 99; G.player.hp = 9; } }, 100);
                const aimAt = (o, ms) => new Promise(ok => { const t0 = performance.now(); const iv = setInterval(() => {
                    const f = F(); if (!o() || performance.now() - t0 > ms) { clearInterval(iv); ok(); return; }
                    f.pos.x = Math.max(-11, Math.min(11, o().pos.x)); f.pos.y = Math.max(3, Math.min(17, o().pos.y)); H.input.throwPressed = true; }, 120); });
                const seen = { jets: 0, mis: 0, mate: false, tanker: false };
                setInterval(() => { const f = F(); if (!f) return; seen.jets = Math.max(seen.jets, f.jets.length); seen.mis = Math.max(seen.mis, f.missiles.length); if (f.mate && f.mate.pl.root.visible) seen.mate = true; if (f.tanker) seen.tanker = true; }, 100);
                if (rol === 'host') {
                    await NET.hostRoom(kod); await wait(() => G.net && G.net.open, 20000); say('host: misafir bağlandı');
                    H.startGame(LV); await wait(() => G.state === 'play' && G.level.id === LV); keepAlive();
                    await sleep(4000);
                    const k0 = G.kills;
                    G.kills = G.target - 2;   // misafir iki jet düşürünce tanker gelsin
                    await wait(() => G.kills >= G.target, 30000).catch(() => {});
                    const byGuest = G.kills - (G.target - 2);
                    await wait(() => F().tanker, 5000).catch(() => {});
                    if (F().tanker) F().tanker.hp = 3;
                    await wait(() => G.state === 'won', 45000).catch(() => {});
                    say(`host: misafir uçağı görüldü=${seen.mate} misafirin düşürdüğü jet=${byGuest} (önce ${k0}) tanker=${seen.tanker} durum=${G.state} toplanan=${G.collect}`);
                } else {
                    await sleep(2500); await NET.joinRoom(kod); await wait(() => G.net && G.net.open, 20000); say('guest: bağlandı');
                    await wait(() => G.level.id === LV && G.state === 'play', 20000);
                    await wait(() => F().jets.some(j => !j.dead && j.pos.z > -150), 15000).catch(() => {});
                    // kendini düşür: 4 sn sonra ev sahibinin yanında doğmalı
                    const P = await import('./player.js?v=1.50');
                    G.player.invuln = 0; G.player.hp = 1; P.hurtPlayer(null, { force: true });
                    const öldü = G.player.dead;
                    await sleep(5500);
                    const doğdu = !G.player.dead, yan = F().mate ? Math.abs(F().pos.x - F().mate.pos.x).toFixed(1) : '-';
                    G.player.invuln = 999;
                    // jetlere zarf at (ev sahibinde teslim olmalı)
                    for (let i = 0; i < 12 && !F().tanker; i++) await aimAt(() => F().jets.filter(j => !j.dead && j.pos.z < -20).sort((a, b) => b.pos.z - a.pos.z)[0], 1500);
                    await wait(() => F().tanker, 15000).catch(() => {});
                    const tankerGeldi = !!F().tanker, bar = !document.getElementById('boss-bar').hidden;
                    await sleep(3000);
                    await aimAt(() => F().tanker && !F().tanker.dead ? F().tanker : null, 20000);
                    await wait(() => G.state === 'won', 30000).catch(() => {});
                    say(`guest: ev sahibi uçağı görüldü=${seen.mate} jet görüldü=${seen.jets} füze görüldü=${seen.mis} öldü=${öldü} doğdu=${doğdu} x farkı=${yan} tanker=${tankerGeldi} çubuk=${bar} yenilen=${G.kills} durum=${G.state} outro=${!!G.outro}`);
                }
            };
            import('./net.js?v=1.50').then(async NET => {
                try {
                    if (LV === 7) return await puzzleNet(NET);
                    if (LV === 6) return await flightNet(NET);
                    if (rol === 'host') {
                        await NET.hostRoom(kod); say('host: oda açıldı');
                        await wait(() => G.net && G.net.open, 20000); say('host: misafir bağlandı');
                        H.startGame(LV); await sleep(2500);
                        G.enemies.forEach(e => { e.cd = 99; });
                        // ev sahibi 3 düşmanı yenik sayar (misafirde de ölmeli)
                        const victims = G.enemies.filter(e => !e.dead && e.kind !== 'duran').slice(0, 3);
                        victims.forEach(e => { e.hurtT = 0; import('./enemies.js?v=1.50').then(E => E.damageEnemy(e, 99, 'hammer')); });
                        await sleep(7000);
                        // ev sahibi bütün düşmanları yener ve meydana girer: canavar iki tarafta da gelmeli
                        const E = await import('./enemies.js?v=1.50');
                        G.enemies.forEach(e => { if (!e.dead && e.kind !== 'duran') { e.hurtT = 0; E.damageEnemy(e, 99, 'hammer'); } });
                        const { ARENA } = await import('./world.js?v=1.50');
                        await sleep(2200); p.pos.set(0, 0, ARENA.z0 - 4); p.hp = 99; await sleep(2500);
                        p.pos.set(3, 0, ARENA.z0 - 1); await sleep(1500);   // misafir canavara daha yakın
                        if (G.boss) { G.boss.forceDefeat(); await wait(() => G.state === 'won', 40000).catch(() => {}); }
                        const gb = G.world.bricks.filter(b => b.broken).length;
                        const items = G.world.items.filter(i => i.taken).length;
                        say(`host: [${[...watch].join(',')}] uzaklık=${od.toFixed(1)} durum=${G.state} canavar=${!!G.boss} bölüm=${G.level.id} yenilen=${G.kills} kırık tuğla=${gb} alınan eşya=${items} misafir görünür=${!!(G.players && G.players[1] && G.players[1].m.root.visible)} sahnede=${!!(G.players && G.players[1] && G.players[1].m.root.parent === G.scene)} dokunulmaz=${G.players && G.players[1] ? G.players[1].invuln.toFixed(2) : "-"} ölü=${G.players && G.players[1] ? G.players[1].dead : "-"} misafir z=${G.players && G.players[1] ? G.players[1].pos.z.toFixed(1) : '-'}`);
                    } else {
                        await sleep(2500); await NET.joinRoom(kod); say('guest: bağlanıyor');
                        await wait(() => G.net && G.net.open, 20000); say('guest: bağlandı');
                        await wait(() => G.level.id === LV && G.state === 'play', 15000); say('guest: bölüm başladı');
                        await sleep(1200);
                        // misafir kafasıyla bir tuğla kırar ve bir eşya alır (ev sahibinde de kırılmalı / alınmalı)
                        const b = G.world.bricks.find(b => !b.broken); G.onBrickHit(b.aabb, 'head');
                        const it = G.world.items.find(i => !i.taken && !i.temp); p.pos.set(it.pos.x, it.baseY, it.pos.z);
                        await sleep(2500);
                        // misafir balyozla bir düşmanı vurur (ev sahibinde ölmeli, yenilen 4 olmalı)
                        const k0 = G.kills, tgt = G.enemies.find(e => !e.dead && e.kind !== 'duran');
                        for (let i = 0; i < 3 && !tgt.dead; i++) { p.pos.set(tgt.pos.x, tgt.pos.y, tgt.pos.z + 1.2); p.vel.set(0, 0, 0); p.facing = Math.PI; H.input.hammerPressed = true; await sleep(700); }
                        await sleep(1500);
                        const hammerOk = G.kills > k0 && tgt.dead;
                        await wait(() => !!G.boss, 15000).catch(() => {});
                        if (G.boss) { p.hp = 99; p.pos.copy(G.boss.pos).add(new THREE.Vector3(0, 0, 6)); p.pos.y = 0; }
                        say(`guest: balyoz öldürdü=${hammerOk} canavar geldi=${!!G.boss}`);
                        await wait(() => G.state === 'won', 50000).catch(() => {});
                        say(`guest: [${[...watch].join(',')}] uzaklık=${od.toFixed(1)} durum=${G.state} sonraki düğmesi gizli=${document.getElementById('next').hidden} bölüm=${G.level.id} yenilen=${G.kills} ölü düşman=${G.enemies.filter(e => e.dead).length} ev sahibi görünür=${!!(G.players && G.players[1] && G.players[1].m.root.visible)} ev sahibi z=${G.players && G.players[1] ? G.players[1].pos.z.toFixed(1) : '-'} renk=${G.player.m.torso.children[0].material.color.getHexString()}`);
                    }
                } catch (err) { say(rol + ' HATA: ' + err.message); }
            });
        }
        if (name === 'kamera') {   // nişan en aşağıda (kamera en alçakta), her yöne dönerken kamera yerin altına giriyor mu (bütün yürünen bölümler)
            const Q = new URLSearchParams(location.search), res = [];
            const levels = Q.get('tek') ? [G.level.id] : [1, 2, 3, 4, 5, 8, 9, 10, 11], input = H.input;
            for (const n of levels) {
                if (!Q.get('tek')) { H.startGame(n); run(0.1); }
                G.enemies.forEach(e => { e.cd = 99; e.T.update = () => {}; });
                let worst = 99, where = '';
                for (const [x, z] of [[0, 94], [7.5, 60], [-7.5, 20], [14, 72], [0, -30], [7.6, -120], [0, -200], [16, -220]]) {
                    p.pos.set(x, 0, z); p.vel.set(0, 0, 0); p.safe.copy(p.pos); cam.target.set(x, 1.6, z);
                    for (let a = 0; a < 16; a++) {
                        cam.yaw = a / 16 * Math.PI * 2; cam.pitch = -5; input.camDX = 0; input.camDY = 999;   // en aşağı (kamera en alçakta)
                        input.camDY = -99999; for (let i = 0; i < 40; i++) { input.camDY = -50; updateCamera(STEP); }
                        const c = H.camera.position, overRoad = Math.abs(c.x) < 8 || (c.z < -184 && c.z > -236 && Math.abs(c.x) < 18);
                        const floor = G.level.noOuter && !overRoad ? null : 0;
                        if (floor !== null && G.world.solids.some(s => s.type === 'ground' && c.x > s.min.x && c.x < s.max.x && c.z > s.min.z && c.z < s.max.z) || (floor !== null && !overRoad)) {
                            const d = c.y - floor; if (d < worst) { worst = d; where = `${x},${z} yaw${a}`; }
                        }
                    }
                }
                res.push(`${n}: en alçak ${worst.toFixed(2)}m (${where}) pitch=${cam.pitch.toFixed(2)}`);
            }
            if (Q.get('foto')) { p.pos.set(0, 0, 60); cam.target.set(0, 1.6, 60); cam.yaw = +(Q.get('yaw') || 0); for (let i = 0; i < 60; i++) { input.camDY = -50; updateCamera(STEP); } render(); }
            say(res.join(' · '));
        }
        if (name === 'guc') {   // güç tuğlalarını kır, çıkan güçleri al: bomba sayısı, güç süreleri, kalkan gücüyle hasar almama
            run(0.3); G.enemies.forEach(e => { e.cd = 99; e.T.update = () => {}; });
            const res = [`başlangıç bomba=${G.grenades}`];
            for (const b of G.world.bricks.filter(b => b.power)) {
                G.onBrickHit(b.aabb); run(0.1);
                const it = G.world.items.find(i => i.kind === b.power && !i.taken && i.temp);
                if (!it) { res.push(b.power + ':eşya yok'); continue; }
                p.pos.set(it.pos.x, it.baseY, it.pos.z); p.vel.set(0, 0, 0); run(0.15);
                res.push(`${b.power}:${it.taken ? 'alındı' : 'ALINMADI'}`);
            }
            const P = p.power; res.push(`bomba=${G.grenades} kalkan=${P.shieldUp.toFixed(0)} hız=${P.speed.toFixed(0)} balyoz=${P.hammer.toFixed(0)}`);
            P.shieldUp = 5; const hp0 = p.hp; p.invuln = 0; G.onHammer && 0; const hurt = (await_ => 0);
            import('./player.js?v=1.50').then(M => {
                M.hurtPlayer(p.pos.clone().setX(p.pos.x + 1)); res.push(`kalkanlıyken can ${hp0}->${p.hp}`);
                P.hammer = 10; P.shieldUp = 10; run(0.4);
                cam.yaw = 2.4; cam.pitch = 0.2; cam.dist = 4; updateCamera(0.0001); render();
                say(res.join(' '));
            });
        }
        if (name === 'yanhikaye') {   // 1. bölümün yan hikâyeleri: yanından geçince bilgi bir kez çıkar, insanları hedef listesinde değil, sahneler uzakta gizlenir
            const el = document.getElementById('toast'), res = [], seen = []; G.enemies.forEach(e => e.cd = 999);
            for (const z of [-40, -64, -90, -114, -64, -114]) { p.pos.set(0, 0, z); p.vel.set(0, 0, 0); p.hp = 99; el.classList.remove('on'); el.textContent = ''; for (let i = 0; i < 30; i++) { step(STEP); p.pos.set(0, p.pos.y, z); } seen.push(z + ':' + (/KABATAŞ|DOLMABAHÇE/.exec(el.textContent) || ['-'])[0]); }
            import('./halk.js?v=1.50').then(h => { const n = h.halkDebug().crowds.flatMap(c => c.people).filter(q => (q.x < -9 && q.z < -53 && q.z > -76) || (q.x > 11 && q.z < -103 && q.z > -122)).length; res.push('vurulabilir=' + n); say(seen.join(' ') + ' · ' + res.join(' ')); });
        }
        if (name === 'bak') {   // &t=sn: önce bu kadar oynat. başlangıçtan ya da &z= noktasından ileri bakış: &yaw= &pitch= &z= &x=
            const Q = new URLSearchParams(location.search);
            p.pos.set(+(Q.get('x') || 0), 0, +(Q.get('z') || p.pos.z)); p.vel.set(0, 0, 0);
            G.enemies.forEach(e => { e.cd = 99; });
            cam.yaw = +(Q.get('yaw') || 0); cam.pitch = +(Q.get('pitch') || 0.32);
            run(1.2 + +(Q.get('t') || 0)); cam.yaw = +(Q.get('yaw') || 0); cam.pitch = +(Q.get('pitch') || 0.32); updateCamera(1); render();
            say('bak ' + H.calls());
        }
        if (name === 'poz') {   // yakın çekim: oyuncu (kalkan &kalkan=1), önünde iki düşman (biri sırtı dönük). &yaw= &pitch= &uzak=
            const Q = new URLSearchParams(location.search);
            run(0.3);
            const es = G.enemies.filter(e => !e.dead && e.kind !== 'duran').slice(0, 2);
            es.forEach((e, i) => { e.T.update = () => {}; e.cd = 99; e.pos.set(p.pos.x + (i ? -1.2 : 1.2), 0, p.pos.z - 2.2); e.facing = i ? Math.PI : 0; });
            if (Q.get('kalkan')) { H.input.shieldHeld = true; }
            p.facing = Math.PI;
            cam.yaw = +(Q.get('yaw') || 0.5); cam.pitch = +(Q.get('pitch') || 0.15);
            const orig = H.updateCamera;
            for (let i = 0; i < 30; i++) { if (Q.get('kalkan')) { G.player.shield = true; } step(STEP); orig(STEP); }
            if (Q.get('kalkan')) { p.big.visible = true; p.m.shield.visible = false; p.m.armL.rotation.x = -1.45; }
            cam.dist = +(Q.get('uzak') || 3); H.updateCamera(0.0001); render();
            say('poz ' + es.map(e => e.skin).join(','));
        }
        if (name === 'tuslar') {   // bütün bölümleri sırayla yükle (menüden geçer gibi), dokunmatik tuşlar görünüyor mu
            document.body.classList.add('touch'); const res = [];
            const vis = id => { const el = document.getElementById(id); return el && getComputedStyle(el).display !== 'none' ? 1 : 0; };
            const seq = [1,2,3,4,5,6,7,8,9,10,1,7,2,6,3,10,5];
            for (const n of seq) { H.startGame(n); run(0.2);
                res.push(`${n}:pad${vis('pad')}j${vis('b-jump')}h${vis('b-hammer')}b${vis('b-bribe')}`); }
            say(res.join(' '));
        }
        if (name === 'sonraki') {   // menüden bölüm seç, bitir, "SONRAKİ BÖLÜME GEÇ" düğmesine bas; tuşlar görünüyor mu
            document.body.classList.add('touch'); const res = [];
            const vis = id => { const el = document.getElementById(id); return el && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden' ? 1 : 0; };
            H.loadLevel(+(new URLSearchParams(location.search).get('ilk') || 2)); H.startGame(1); run(0.2);
            for (let n = 1; n <= 10; n++) {
                res.push(`${G.level.id}:pad${vis('pad')}j${vis('b-jump')}`);
                G.showWon(); document.getElementById('next').click(); run(0.2);
            }
            res.push(`${G.level.id}:pad${vis('pad')}`); say(res.join(' '));
        }
        if (name === 'ses') {   // konuşma seslerinin yükseltme katsayıları ve müziğin Web Audio'dan geçmesi
            import('./audio.js?v=1.50').then(A => { A.unlockAudio(); setTimeout(() => {
                const D = A.audioDebug(), r = [];
                for (const k of ['hasret', 'yaallah', 'savci', 'peygamber', 'cengiz', 'selo', 'saygili', 'ekrem']) r.push(k + '=' + (D.gains[k] ? D.gains[k][0].toFixed(2) : '-'));
                say('müzik=' + D.music + ' ' + r.join(' '));
            }, 6000); });
        }
        if (name === 'bomba') {   // el bombası: en yakın düşmana at, patlat; sonra canavara at. &an=sn → patlamadan sn sonra fotoğraf
            const Q = new URLSearchParams(location.search), an = +(Q.get('an') || 0);
            const key2 = (code) => { dispatchEvent(new KeyboardEvent('keydown', { code })); run(1 / 60); dispatchEvent(new KeyboardEvent('keyup', { code })); };
            run(0.5);
            const live = G.enemies.filter(e => !e.dead && e.kind !== 'duran').sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos));
            const e = live[0]; const res = [];
            if (e) {
                e.cd = 99; const near = G.enemies.filter(o => !o.dead && o.kind !== 'duran' && o.pos.distanceTo(e.pos) < 4.8).length;
                p.pos.set(e.pos.x, e.pos.y, e.pos.z + 9); p.vel.set(0, 0, 0); run(0.2);
                G.aimTarget = () => e.pos.clone().setY(e.pos.y + 0.2);
                const g0 = G.grenades; key2('KeyR'); const g1 = G.grenades;
                let t = 0; while (t < 2.5) { run(1 / 60); t += 1 / 60; if (an && e.dead && t > 0) { /* patladı */ } }
                res.push(`dusman=${e.dead ? 'öldü' : 'sağ'}(${e.kind}) yakın=${near} bomba ${g0}->${g1}`);
            }
            // canavar
            const kills = G.kills; G.enemies.forEach(o => { if (o.kind !== 'duran' && !o.dead) { o.dead = true; G.kills++; G.onKill(o); } });
            run(1.8); p.pos.set(0, 0, -192); p.hp = 99; run(1.5);
            const B = G.boss;
            if (B) { for (let i = 0; i < 360 && (B.st === 'talk' || B.st === 'intro'); i++) { run(1 / 60); p.invuln = 1; }
                const hp0 = B.hp; G.grenades = 3; p.pos.set(B.pos.x, 0, B.pos.z + 8); run(0.1);
                G.aimTarget = () => B.pos.clone().setY(0.3);
                key2('KeyR'); let t = 0; const shotAt = an || 99; let shot = false;
                while (t < 2.4) { run(1 / 60); t += 1 / 60; }
                res.push(`canavar ${hp0.toFixed(1)}->${B.hp.toFixed(1)}`);
            }
            // stok: 3 at, 4.de BOMBA YOK, 12 sn sonra 1 gelir
            G.grenades = 3; for (let i = 0; i < 4; i++) { key2('KeyR'); run(0.7); }
            const empty = G.grenades; run(12.2); res.push(`stok bitti=${empty} 12sn sonra=${G.grenades}`);
            say(res.join(' | '));
        }
        if (name === 'bombafoto') {   // patlama anının fotoğrafı (&an=sn)
            const an = +(new URLSearchParams(location.search).get('an') || 0.1);
            run(0.5); G.enemies.forEach(o => o.cd = 99);
            const at = p.pos.clone().add(new THREE.Vector3(0, 0, -6));
            G.aimTarget = () => at.clone();
            dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR' })); run(1 / 60); dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyR' }));
            let t = 0; let boomT = -1;
            const n0 = G.scene.children.length;
            while (t < 4) { run(1 / 60); t += 1 / 60; if (boomT < 0 && G.blasts) boomT = t; if (boomT >= 0 && t - boomT >= an) break; }
            cam.yaw = 0; render(); say(`patlama t=${boomT.toFixed(2)} foto=${an}`);
        }
        if (name === 'kos') {   // 1 sn yürüme ve Shift ile koşma mesafesi; E kalkan, sol tık atışında balyoz savrulmuyor mu
            G.enemies.forEach(e => e.cd = 99); run(0.3);
            const z0 = p.pos.z; key('KeyW', true); run(1); key('KeyW', false); run(0.6);
            const z1 = p.pos.z; key('ShiftLeft', true); key('KeyW', true); run(1); key('KeyW', false); key('ShiftLeft', false); run(0.6);
            const z2 = p.pos.z;
            key('KeyE', true); run(0.1); const sh = p.shield; key('KeyE', false); run(0.1);
            H.input.throwPressed = true; run(0.05); const sw = p.swing > 0;
            say(`yürü=${(z0 - z1).toFixed(2)}m koş=${(z1 - z2).toFixed(2)}m kalkanE=${sh} atışta_balyoz=${sw}`);
        }
        if (name === 'start') { run(1.0); say(`y=${p.pos.y.toFixed(2)} grounded=${p.grounded}`); }
        if (name === 'walk') {
            key('KeyW', true); run(1.5);
            key('Space', true); run(0.1); key('Space', false); run(0.15);
            say(`z=${p.pos.z.toFixed(1)} y=${p.pos.y.toFixed(2)}`);
        }
        if (name === 'jumpheight') {   // tam zıplama yüksekliği
            run(0.3); let top = 0; key('Space', true);
            for (let i = 0; i < 80; i++) { step(STEP); top = Math.max(top, p.pos.y); }
            key('Space', false); run(1); say(`zirve=${top.toFixed(2)}m`);
        }
        if (name === 'enemy') {
            p.pos.set(0, 0, -14); cam.target.set(0, 1.6, -14); run(3.2);
            say(`can=${p.hp} mermi=${G.projectiles.length}`);
        }
        if (name === 'hammer') {
            const e = G.enemies[0]; e.cd = 99; p.pos.set(e.pos.x, 0, e.pos.z + 1.0); p.facing = Math.PI;
            key('KeyF', true); run(0.05); key('KeyF', false); run(0.4);
            say(`öldü=${e.dead} kills=${G.kills} skor=${G.score}`);
        }
        if (name === 'vurus') {   // vuruş hissi: parlama, geri sekme, ezil-uzan, donma, FOV darbesi hepsi yerine dönüyor mu; &an=sn: o anda resim
            import('./fx.js?v=1.50').then(F => {
                const Q = new URLSearchParams(location.search), an = Q.get('an');
                const e = G.enemies.find(x => x.kind !== 'duran'); e.cd = 99; e.hp = 50;
                p.pos.set(e.pos.x, e.pos.y, e.pos.z + 1.0); p.facing = Math.PI; cam.target.set(p.pos.x, 1.6, p.pos.z);
                run(0.1);
                const r = [];
                key('KeyF', true); run(0.05); key('KeyF', false);
                for (let i = 0; i < 40 && e.hurtT <= 0; i++) step(STEP);
                const white = []; e.m.root.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHexString() === 'ffffff' && o.material.isMeshBasicMaterial) white.push(o); });
                r.push(`vurdu=${e.hurtT > 0} beyaz=${white.length} donma=${G.hitStop.toFixed(2)} geri=${!!e.m.recoil}`);
                if (an) { for (let t = 0; t < +an; t += STEP) step(STEP); updateCamera(STEP); render(); say(r.join(' ')); return; }
                // ikinci vuruş 30 ms sonra: donma uzun olanda kalmalı
                F.hitStop(0.03); r.push(`üstüste=${G.hitStop.toFixed(2)}`);
                for (let t = 0; t < 1; t += STEP) { F.updateJuiceReal(STEP); step(STEP); }
                const still = []; e.m.root.traverse(o => { if (o.isMesh && o.material && o.material.isMeshBasicMaterial && o.material.color.getHexString() === 'ffffff' && !o.material.transparent && o.material.map == null && white.includes(o)) still.push(o); });
                const s = e.m.body.scale, g = e.m.recoil;
                r.push(`sonra beyaz=${still.length} ölçek=${s.x.toFixed(3)},${s.y.toFixed(3)} geri=${g.position.length().toFixed(3)}/${g.rotation.x.toFixed(3)} sarsıntı=${F.shake.trauma.toFixed(2)} fov=${F.punch.v.toFixed(2)}`);
                // öldüren vuruş: büyük kademe
                e.hp = 1; e.hurtT = 0; import('./enemies.js?v=1.50').then(E => {
                    E.damageEnemy(e, 2, 'hammer');
                    r.push(`öldü=${e.dead} fovDarbe=${F.punch.v.toFixed(2)} donma=${G.hitStop.toFixed(2)}`);
                    for (let t = 0; t < 1; t += STEP) { F.updateJuiceReal(STEP); step(STEP); }
                    r.push(`son fov=${F.punch.v.toFixed(2)} sarsıntı=${F.shake.trauma.toFixed(2)}`);
                    say(r.join(' '));
                });
            });
        }
        if (name === 'shelves') {   // her rafa yerden ya da alttaki raftan çıkılabiliyor mu
            say('raf testi'); const res = []; G.enemies.forEach(e => { if (e.kind !== 'duran') e.dead = true; });
            const shelves = G.world.solids.filter(a => a.type === 'shelf');
            shelves.forEach((a, i) => {
                const cx = (a.min.x + a.max.x) / 2, cz = (a.min.z + a.max.z) / 2;
                let ok = false;
                const starts = [[cx, 0, a.max.z + 1.2], [cx, 0, a.min.z - 1.2], [a.min.x - 1.2, 0, cz], [a.max.x + 1.2, 0, cz]];
                shelves.forEach(b => { if (b !== a && b.max.y < a.max.y) starts.push([Math.max(b.min.x + 0.4, Math.min(b.max.x - 0.4, cx)), b.max.y, Math.max(b.min.z + 0.4, Math.min(b.max.z - 0.4, cz))]); });
                for (const [sx, sy, sz] of starts) {
                    p.pos.set(sx, sy + 0.01, sz); p.vel.set(0, 0, 0); p.dead = false; p.hp = 9; G.state = 'play';
                    for (let k = 0; k < 10; k++) step(STEP);
                    const dx = cx - sx, dz = cz - sz, ang = Math.atan2(dx, dz);
                    // kamerayı yöne çevir: ileri = hedef
                    cam.yaw = ang + Math.PI;
                    key('KeyW', true); key('Space', true);
                    for (let k = 0; k < 90 && !ok; k++) {
                        step(STEP);
                        if (p.grounded && Math.abs(p.pos.y - a.max.y) < 0.02 && p.pos.x > a.min.x && p.pos.x < a.max.x && p.pos.z > a.min.z && p.pos.z < a.max.z) ok = true;
                    }
                    key('KeyW', false); key('Space', false);
                    if (ok) break;
                }
                res.push(ok ? '✓' : `✗${i}`);
            });
            say(res.join(''));
        }
        if (name === 'boss') {
            G.enemies.forEach(e => { if (e.kind !== 'duran' && !e.dead) { e.dead = true; G.kills++; G.onKill(e); } });
            run(1.8);
            p.pos.set(0, 0, -190); cam.target.set(0, 1.6, -190); run(2.5);
            say(`boss=${!!G.boss} can=${p.hp} mermi=${G.projectiles.length}`);
        }
        if (name === 'stomp') {
            G.enemies.forEach(e => { if (e.kind !== 'duran' && !e.dead) { e.dead = true; G.kills++; G.onKill(e); } });
            run(1.8); p.pos.set(0, 0, -190); run(0.5);
            const b = G.boss; let n = 0;
            while (b && !b.dead && n < 40) {
                p.pos.set(b.pos.x, 4, b.pos.z); p.vel.set(0, -2, 0); p.hp = 9; run(0.7); n++;
            }
            say(`TOMA öldü=${b && b.dead} deneme=${n}`);
            G.freeze = false;
        }
        if (name === 'face' || name === 'mobile') {   // HIRHIZ'a önden bakış, yanında düşmanlar
            if (name === 'mobile') document.body.classList.add('touch');
            G.enemies.slice(0, 4).forEach((e, i) => { e.pos.set(-2.4 + i * 1.6, 0, -16); e.home.copy(e.pos); });
            G.enemies[3].pos.set(2.6, 0, -17); G.enemies[3].home.copy(G.enemies[3].pos);
            p.pos.set(0, 0, -20); p.facing = 0; G.state = 'play';
            run(0.1); cam.yaw = Math.PI * 0.85; cam.pitch = 0.12; cam.dist = 4.2;
            for (let i = 0; i < 6; i++) { step(STEP); updateCamera(STEP); cam.dist = 4.2; cam.yaw = Math.PI * 0.85; }
            p.m.root.rotation.y = Math.PI * 0.85; p.invuln = 0; p.m.root.visible = true; render();
            say('yüz');
        }
        if (name === 'retry') {   // ölüp "Tekrar dene": duruş düzelmeli
            p.hp = 1; G.enemies.forEach(e => e.dead = true);
            import('./player.js?v=1.50').then(() => {});
            p.pos.set(0, 0, -10); run(0.2);
            G.player.dead = false; p.invuln = 0; H.G.onPlayerDead = () => {};
            p.hp = 1; p.invuln = 0;
            // ölüm
            p.dead = true; p.deadT = 0; run(1.5);
            const before = p.m.body.rotation.x.toFixed(2);
            G.state = 'dead'; H.retry(); run(0.6);
            cam.yaw = Math.PI * 0.85; cam.dist = 4.5; for (let i = 0; i < 6; i++) { updateCamera(STEP); cam.yaw = Math.PI * 0.85; cam.dist = 4.5; }
            render();
            say(`önce=${before} sonra=${p.m.body.rotation.x.toFixed(2)} bacak=${p.m.legL.rotation.x.toFixed(2)} durum=${G.state}`);
        }
        if (name === 'attacks') {   // her kahramanın saldırısı: 1 düşman + oyuncu (bol canlı), olan biteni say
            const seen = {};
            for (const skin of ({ 1: ['carsi', 'kirmizi', 'sema', 'capulcu', 'tencere'], 5: ['soldier', 'shieldsoldier', 'gassoldier', 'tanksniper'], 4: ['minitank', 'police', 'sniper'], 8: ['abi_kitap', 'abi_tesbih', 'abi_takke'], 9: ['keles', 'bombaci', 'canli'], 11: ['kablocu', 'kacak', 'faturaci', 'bekci'] }[G.level.id] || ['police', 'riot', 'gas', 'sniper'])) {
                const e = G.enemies.find(x => x.skin === skin && !x.dead);
                G.enemies.forEach(x => { if (x !== e && x.kind !== 'duran') { x.st = 'idle'; x.cd = 99; } });
                p.pos.set(e.pos.x, 0, e.pos.z + (skin === 'minitank' ? 6 : -(skin.includes('sniper') ? 12 : 6))); p.vel.set(0, 0, 0); p.hp = 99; p.maxHp = 99; p.invuln = 0; p.dead = false;
                e.cd = 0; const hp0 = p.hp, st = new Set(), pr = new Set();
                for (let i = 0; i < 60 * 7; i++) { step(STEP); st.add(e.st); G.projectiles.forEach(q => pr.add(q.type)); p.invuln = 0; }
                seen[skin] = [...st].join('/') + (pr.size ? ' [' + [...pr].join(',') + ']' : '') + ' -' + (hp0 - p.hp);
                e.cd = 99;
            }
            say(Object.entries(seen).map(([k, v]) => k + ':' + v).join(' ; '));
        }
        if (name === 'temas') {   // dokunmak can götürmez, saldırı götürür. Her düşman türü ve canavar: yapışıkken kayıp (saldırmazken) · 1 sn sonra aradaki uzaklık · yapışıkken kayıp (saldırırken)
            const res = []; p.maxHp = 99; G.calm = 0;
            const stick = (o, r, sec, quiet) => {   // oyuncuyu gövdeye yapıştır
                const y = () => o.pos.y > 0.3 ? o.pos.y : 0; let lost = 0; p.hp = 90; p.invuln = 0; p.dead = false;
                for (let i = 0; i < sec / STEP; i++) {
                    if (quiet) { o.cd = o.timer = o.fireT = 99; if (o.back) o.back = 0; G.projectiles.forEach(q => { q.life = -1; }); if (i < 60) p.invuln = 1 / 30; }   // ilk saniye: yerde kalan ateş ve gaz sayılmasın
                    const dx = p.pos.x - o.pos.x, dz = p.pos.z - o.pos.z, d = Math.hypot(dx, dz);
                    if (quiet ? i % 60 === 0 : d > r + 0.35 || i === 0) { const a = Math.atan2(dx, dz); p.pos.set(o.pos.x + Math.sin(a) * r, y(), o.pos.z + Math.cos(a) * r); p.vel.set(0, 0, 0); }
                    const h = p.hp; step(STEP); if (p.hp < h) lost += h - p.hp; p.hp = 90; if (o.dead) break;
                }
                return lost;
            };
            for (const skin of [...new Set(G.enemies.filter(e => e.kind !== 'duran').map(e => e.skin))]) {
                const e = G.enemies.find(x => x.skin === skin && !x.dead); if (!e) continue;
                G.enemies.forEach(x => { if (x !== e && x.kind !== 'duran') { x.st = 'idle'; x.cd = 99; } });
                for (let i = 0; i < 60 * 5; i++) { p.invuln = 9; p.hp = 90; e.cd = 99; step(STEP); }   // öncekilerin mermisi, gazı ve ateşi bitsin
                if (e.dead) continue; const q = skin === 'canli' ? '-' : stick(e, 0.3, 3, true), gap = Math.hypot(p.pos.x - e.pos.x, p.pos.z - e.pos.z);
                e.cd = 0; res.push(`${skin}: ${q} · ${gap.toFixed(2)} m · ${stick(e, 0.7, 12, false)}`); e.cd = 99; if (!e.dead) e.st = 'idle';
            }
            G.enemies.forEach(e => { if (e.kind !== 'duran' && !e.dead) { e.dead = true; e.settled = true; G.kills++; G.onKill(e); } });
            p.hp = 90; p.pos.set(0, 0.2, -192); p.vel.set(0, 0, 0); run(1); const b = G.boss;
            if (b) {
                for (let i = 0; i < 60 * 8 && (b.st === 'talk' || b.st === 'leap' || b.st === 'land'); i++) { step(STEP); p.hp = 90; }
                const wide = /TOMA|TANK|KASA/.test(b.name) || !b.st, r = wide ? 1.7 : 0.6; if (b.st) b.st = b.name === 'HOCA' ? 'move' : b.name === 'TRAFO KEDİSİ' ? 'prowl' : 'walk';
                const q = stick(b, r, 4, true); b.cd = b.timer = b.fireT = 0.5; res.push(`${b.name}: ${q} · ${Math.hypot(p.pos.x - b.pos.x, p.pos.z - b.pos.z).toFixed(2)} m · ${stick(b, r, 25, false)}`);
            }
            say(res.join(' ; '));
        }
        if (name === 'tomaflag') {   // TOMA yenilir, enkazın üstüne çıkılır, bayrak sallanır, sonra teyzeler
            G.enemies.forEach(e => { if (e.kind !== 'duran' && !e.dead) { e.dead = true; G.kills++; G.onKill(e); } });
            run(1.8); p.pos.set(0, 0, -190); run(0.5);
            const b = G.boss; let n = 0;
            while (b && !b.dead && n < 40) { p.pos.set(b.pos.x, 4, b.pos.z); p.vel.set(0, -2, 0); p.hp = 9; run(0.7); n++; }
            // yanına in, sonra zıplayarak üstüne çık
            p.pos.set(b.pos.x + 3.2, 0, b.pos.z); p.vel.set(0, 0, 0); run(1.0);
            const ground = p.pos.y.toFixed(2);
            p.pos.set(b.pos.x, 3.5, b.pos.z); p.vel.set(0, 0, 0); run(1.5);
            const top = p.pos.y.toFixed(2), flag = !!(p.m.flag && p.m.flag.visible);
            run(3.5);
            const o = !!G.outro;
            cam.yaw = Math.PI * 0.8; cam.pitch = 0.2; cam.dist = 6; for (let i = 0; i < 60; i++) { updateCamera(STEP); cam.dist = 6; cam.yaw = Math.PI * 0.8; }
            render();
            say(`öldü=${b.dead} enkaz=${b.wreck && b.wreck.length} yan=${ground} üst=${top} bayrak=${flag} flagT=${(b.flagT || 0).toFixed(1)} sahne=${o} çekiç=${p.m.hammer.visible}`);
        }
        if (name === 'gezisaldiri') {   // &tur=skin: saldırı anının görüntüsü (atılan nesne havada, balon kafada)
            const Q = new URLSearchParams(location.search), skin = Q.get('tur') || 'capulcu', at = +(Q.get('an') || 0.8);
            run(0.2);
            const e = G.enemies.find(x => x.skin === skin && !x.dead && x.pos.z < 0);
            G.enemies.forEach(x => { if (x !== e && x.kind !== 'duran') { x.cd = 99; } });
            p.pos.set(e.pos.x + 1.5, 0, e.pos.z + 7); p.hp = 99; p.maxHp = 99; p.facing = Math.PI;
            e.cd = 0; setBubbleT(e); let t = 0, sts = new Set();
            for (let i = 0; i < 60 * 6; i++) { step(STEP); p.invuln = 1; sts.add(e.st); if (e.st !== 'idle') t += STEP; if (t >= at) break; }
            const yw = Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z) + Math.PI + 0.3; p.hp = 3; p.maxHp = 3;
            for (let i = 0; i < 60; i++) { updateCamera(STEP); cam.dist = 5; cam.yaw = yw; cam.pitch = 0.2; }
            render(); say(`e=${e.pos.x.toFixed(1)},${e.pos.z.toFixed(1)} vis=${e.m.root.visible} p=${p.pos.x.toFixed(1)},${p.pos.z.toFixed(1)} yaw=${cam.yaw.toFixed(2)} ${skin} ${[...sts].join('/')} mermi=${G.projectiles.map(q => q.type).join(',')} balon=${!!e.bubble}`);
            function setBubbleT(e) { e.shoutT = 0; }
        }
        if (name === 'cek') {   // serbest çekim: &px,&pz oyuncu (kamera hedefi), &py, &yaw, &pitch, &dist, &t (bekleme sn), &gizle=1 oyuncuyu gizler
            const Q = new URLSearchParams(location.search), num = (k, d) => Q.has(k) ? +Q.get(k) : d;
            G.enemies.forEach(e => e.cd = 99);
            p.pos.set(num('px', 0), num('py', 0), num('pz', 0)); p.vel.set(0, 0, 0); p.hp = 99; p.invuln = 99;
            const yaw = num('yaw', 0), pitch = num('pitch', 0.3), dist = num('dist', 6);
            for (let i = 0; i < num('t', 1) * 60; i++) { step(STEP); p.pos.set(num('px', 0), Math.max(p.pos.y, num('py', 0)), num('pz', 0)); p.vel.set(0, 0, 0); updateCamera(STEP); cam.yaw = yaw; cam.pitch = pitch; cam.dist = dist; }
            for (let i = 0; i < 30; i++) { updateCamera(STEP); cam.yaw = yaw; cam.pitch = pitch; cam.dist = dist; }
            if (Q.get('gizle')) p.m.root.visible = false;
            render(); say(`kamera ${p.pos.x.toFixed(1)},${p.pos.y.toFixed(1)},${p.pos.z.toFixed(1)} ${H.calls ? H.calls() : ''}`);
        }
        if (name === 'dag') {   // 9. bölüm: &v=dusman|barikat|kapi|giris|tepe|poster|kapisma → görüntü; &v=yuru → dağda yürüme, zemin ve kaya denetimi
            const v = new URLSearchParams(location.search).get('v') || 'giris', C = G.camera, W = G.world, H9 = W.terrain;
            const shot = (a, b) => { C.position.set(...a); C.lookAt(...b); H.calls(); };
            document.querySelectorAll('#hud, #hint, #toast').forEach(e => e.style.display = 'none');
            if (v === 'dusman') {
                const es = ['keles', 'bombaci', 'canli', 'keles'].map(k => G.enemies.find(e => e.skin === k && !e.lined && (e.lined = true)));
                p.pos.set(0, 0, 10); p.facing = 0; run(0.1);
                G.enemies.forEach(e => { e.m.root.visible = false; if (e.cover) e.cover.visible = false; }); p.m.root.visible = false;
                import('./rebels.js?v=1.50').then(R => {
                    es.forEach((e, i) => { const m = e.m; m.root.visible = true; m.root.position.set(-2.1 + i * 1.4, 0, 4); m.root.rotation.y = i === 3 ? 2.6 : 0.25; m.body.position.y = 0; [m.legL, m.legR, m.torso].forEach(o => o.rotation.set(0, 0, 0)); R.bendKnees(m); if (i === 0) R.aimPose(m, 1); if (i === 3) R.aimPose(m, 0); if (i === 1) { m.armR.rotation.x = -2.4; m.elbR.rotation.x = -0.6; } });
                    shot([0.2, 1.7, 9], [0, 1.0, 4]); say('düşman ' + H.calls());
                });
            } else if (v === 'yuru') {
                G.enemies.forEach(e => { if (!e.dead) { e.dead = true; G.kills++; G.onKill(e); } }); run(2);
                let worst = 0, air = 0, n = 0, maxY = 0; const stuck = []; let first = '';
                for (const x of [-14, -9, -3, 3, 9, 14]) {
                    p.pos.set(x, H9(x, -188), -188); p.vel.set(0, 0, 0); p.hp = 99; cam.yaw = 0; let far = p.pos.z; key('KeyW', true);
                    for (let i = 0; i < 60 * 9; i++) { step(STEP); if (G.boss) { G.boss.t = 9; } p.invuln = 9; p.hp = 99; if (Math.abs(x) !== 9) { n++; if (!p.grounded) air++; } worst = Math.min(worst, p.pos.y - H9(p.pos.x, p.pos.z)); maxY = Math.max(maxY, p.pos.y); if (!first && p.pos.y < H9(p.pos.x, p.pos.z) - 0.05) first = `x0=${x} i=${i} ${p.pos.toArray().map(q => q.toFixed(2))} v=${p.vel.toArray().map(q => q.toFixed(1))} H=${H9(p.pos.x, p.pos.z).toFixed(2)} ölü=${p.dead} ${G.state} bölüm=${G.level.id} boss=${G.boss && G.boss.st}`; far = Math.min(far, p.pos.z); if (i % 50 === 0 && Math.abs(x) === 9) key('Space', true);   // yalnızca x = ±9'da zıplayarak
                        if (i % 50 === 12) key('Space', false); }
                    key('KeyW', false); stuck.push(x + ':' + far.toFixed(0));
                }
                render(); setTimeout(() => say('türkü yüklendi=' + performance.getEntriesByType('resource').some(r => /selo_turku/.test(r.name))), 1500); say(`yürüyüş: ${first} | en derin=${worst.toFixed(3)} zıplamadan havada=%${(100 * air / n).toFixed(0)} en yüksek=${maxY.toFixed(1)} vardığı z=${stuck.join(' ')} ${H.calls()}`);
            } else {
                run(0.3); if (v !== 'kapi' && v !== 'barikat') { W.barricade.group.visible = false; }
                const at = { barikat: [[1, 3, -15], [0, 0.8, -28]], kapi: [[0, 3.2, -171], [0, 2.2, -184]], giris: [[0, 5, -178], [0, 4.5, -215]], tepe: [[7, 9.5, -210], [-1, 6.5, -240]], poster: [[-12, 7.3, -208.2], [-16.6, 7.6, -210.5]], genis: [[-15, 14, -190], [4, 3, -222]] }[v];
                if (v === 'mevzi') { const e = G.enemies.find(e => e.skin === 'keles'), q = e.pos; p.pos.set(q.x + 1, 0, q.z + 12); run(2.2); shot([q.x + 2.2, 2.2, q.z + 5], [q.x, 0.8, q.z]); }
                else if (v === 'cukur') { const q = G.enemies.find(e => e.skin === 'bombaci').pos; p.pos.set(q.x, 0, q.z + 11); run(1.2); shot([q.x + 1.6, 2.4, q.z + 4], [q.x, 0.6, q.z]); }
                else if (at) { p.m.root.visible = false; p.pos.set(at[0][0], 0, at[0][2]); shot(...at); }
                say('dag ' + v + ' ' + H.calls());
            }
        }
        if (name === 'f16') {   // 6. bölüm: F-16 geçişi (&an= sn: geçişten sonra ne zaman çekilsin)
            const Q = new URLSearchParams(location.search), F = G.level.mode.debug();
            run(0.5); F.life.next = 0.01; F.jets.forEach(j => j.cool = 99);
            let boomAt = -1, n = 0;
            for (let i = 0; i < 60 * 6; i++) { step(STEP); updateCamera(STEP); G.player.invuln = 9; if (boomAt < 0 && F.life.f16.some(j => j.boomed)) boomAt = i; if (boomAt >= 0 && i - boomAt >= +(Q.get('an') || 0.15) * 60) break; }
            n = F.life.f16.length;
            render(); say(`f16=${n} bum=${boomAt} ${H.calls ? H.calls() : ''}`);
        }
        if (name === 'oda') {   // özel bölümün arka planı (bulmaca paneli gizli)
            run(+(new URLSearchParams(location.search).get('t') || 2));
            ['puzzle', 'hint', 'hud'].forEach(id => { const e = document.getElementById(id); if (e) e.style.display = 'none'; });
            render(); say('oda ' + (H.calls ? H.calls() : ''));
        }
        if (name === 'goril') {   // canavarda G: post, muz atışı, göğüs yumruklama; canavarsız açılmaz
            const before = (key('KeyG', true), step(STEP), key('KeyG', false), !!p.gorilla);
            G.enemies.forEach(e => { if (e.kind !== 'duran' && !e.dead) { e.dead = true; G.kills++; G.onKill(e); } });
            run(1.8); p.pos.set(0, 0, -192); run(1.0);
            const B = G.boss; if (B && B.st === 'talk') { B.t = 0; } run(0.5);
            key('KeyG', true); step(STEP); key('KeyG', false);
            const on = !!p.gorilla, hp0 = B.hp; let bananas = 0;
            p.facing = Math.atan2(B.pos.x - p.pos.x, B.pos.z - p.pos.z);
            for (let i = 0; i < 60 * 6; i++) {
                G.aimTarget = () => B.pos.clone().setY(B.pos.y + 1.2);
                if (i % 20 === 0 && !location.search.includes('atma')) { H.input.throwPressed = true; }
                step(STEP); p.invuln = 9; p.hp = 3;
                G.projectiles.forEach(q => { if (q.type === 'banana' && !q.cnt) { q.cnt = 1; bananas++; } });
                if (i === (location.search.includes('atma') ? 20 : 30)) { for (let k = 0; k < 40; k++) { updateCamera(STEP); cam.yaw = p.facing + 0.5; cam.dist = 3.8; cam.pitch = 0.15; } render(); }
            }
            if (location.search.includes('atma')) { p.facing = 0; for (let k = 0; k < 40; k++) { step(STEP); updateCamera(STEP); cam.yaw = p.facing + 0.5; cam.dist = 3.8; cam.pitch = 0.15; } render(); }
            say(`önce=${before} açık=${on} muz=${bananas} can ${hp0.toFixed(1)}→${B.hp.toFixed(1)} post=${p.m.fur && p.m.fur[0].visible} balyoz=${p.m.hammer.visible}`);
        }
        if (name === 'mayin') {   // 9. bölüm mayınları: her açılışta (ve her cihazda) aynı yerde mi
            say('mayın ' + G.world.mines.length + ': ' + G.world.mines.slice(0, 3).map(m => m.x.toFixed(2) + ',' + m.z.toFixed(2)).join(' '));
        }
        if (name === 'cukur') {   // kontrol noktasından sonra öl → yeniden dene: zeminde doğmalı, çukura düşmemeli (8, 9, 10, 11)
            const res = [];
            for (const n of [1, 2, 8, 9, 10, 11]) {
                H.startGame(n); G.calm = 0; run(0.2);
                G.enemies.forEach(e => e.cd = 99);
                G.world.checkpoint.reached = true;
                p.dead = true; G.state = 'dead'; H.retry(); G.enemies.forEach(e => { e.cd = 99; e.dead = true; });
                const hp0 = p.hp; run(2.5);
                res.push(`${n}: z=${p.pos.z.toFixed(1)} y=${p.pos.y.toFixed(2)} can ${hp0}→${p.hp}`);
            }
            say(res.join(' · '));
        }
        if (name === 'canli') {   // canlı bomba: koşar, ne kadar yakında kurar
            const e = G.enemies.find(x => x.skin === 'canli' && x.pos.z < 0);
            G.enemies.forEach(x => { if (x !== e) x.cd = 99; });
            p.pos.set(e.pos.x, 0, e.pos.z + (location.search.includes('arka') ? -16 : 14)); p.hp = 99; p.maxHp = 99;
            let armD = -1, t = 0;
            for (let i = 0; i < 60 * 8 && !e.dead; i++) { step(STEP); p.vel.set(0, 0, 0); t += STEP; if (armD < 0 && e.st === 'arm') armD = Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z); }
            say(`kurdu=${armD.toFixed(1)} m patladı=${e.dead} süre=${t.toFixed(1)} sn can kaybı=${99 - p.hp}`);
        }
        if (name === 'tea') {   // telefonda öndekine nişan: çay paketleri düşmanı yener
            H.input.touch = true;
            const e = G.enemies.find(x => x.skin === 'carsi' || x.skin === 'police' || x.skin === 'soldier');
            G.enemies.forEach(x => { if (x !== e) x.cd = 99; }); e.cd = 99;
            e.pos.set(0, 0, -214); p.pos.set(0.5, 0, -205); p.facing = Math.PI; run(0.6);   // boş meydanda (düşmanın kendi yeri ara sokak olabilir)
            let n = 0;
            while (!e.dead && n < 6) { key('Enter', true); step(STEP); key('Enter', false); run(0.35); n++; }
            for (let i = 0; i < 50; i++) { step(STEP); updateCamera(STEP); } cam.yaw = Math.PI * 0.75; for (let i = 0; i < 20; i++) updateCamera(STEP);
            render(); say(`atış=${n} öldü=${e.dead} tutuklandı=${!!e.arrested} kills=${G.kills}`);
        }
        if (name === 'aim') {   // bilgisayar: nişangâh ışını düşmana çarpıyor mu
            const e = G.enemies.find(x => x.skin === 'kirmizi'); e.cd = 99;
            p.pos.set(e.pos.x - 0.75, 0, e.pos.z + 8); run(0.05);
            cam.yaw = 0; cam.pitch = 0.08; for (let i = 0; i < 90; i++) { updateCamera(STEP); }
            const t = G.aimTarget(p);
            say(`nişan=(${t.x.toFixed(1)},${t.y.toFixed(1)},${t.z.toFixed(1)}) düşman=(${e.pos.x.toFixed(1)},${e.pos.z.toFixed(1)})`);
            render();
        }
        if (name === 'fxshot') {   // ses dalgası ve meşale ateşi görüntüsü
            const tc = G.enemies.find(x => x.skin === 'tencere'), cs = G.enemies.find(x => x.skin === 'carsi');
            G.enemies.forEach(x => { if (x !== tc) x.cd = 99; });
            tc.alt = 1; tc.cd = 0; p.pos.set(tc.pos.x - 2, 0, tc.pos.z + 7); p.hp = 99; p.facing = Math.PI;
            let ringT = -1;
            for (let i = 0; i < 400; i++) { step(STEP); p.invuln = 0; if (tc.st === 'rest' && ringT < 0) ringT = i; if (ringT > 0 && i - ringT > 14) break; }
            cam.yaw = 0.5; cam.pitch = 0.5; cam.dist = 8; for (let i = 0; i < 60; i++) { updateCamera(STEP); cam.dist = 8; }
            render(); say('dalga ' + ringT);
        }
        if (name === 'look') {   // bölümün görüntüsü: başlangıçtan ileriye ve köprü altı
            const z = +(new URLSearchParams(location.search).get('z') || 3);
            p.pos.set(0, 0, z); cam.target.set(0, 1.6, z); cam.yaw = 0.25; cam.pitch = +(new URLSearchParams(location.search).get('pitch') || 0.28); run(0.5);
            G.enemies.forEach(e => e.cd = 99);
            const pt = +(new URLSearchParams(location.search).get('pitch') || 0.28);
            for (let i = 0; i < 40; i++) { updateCamera(STEP); cam.pitch = pt; }
            render(); say('görüntü z=' + z);
        }
        if (name === 'bossshot') {   // canavar meydanı
            G.enemies.forEach(e => { if (e.kind !== 'duran' && !e.dead) { e.dead = true; G.kills++; G.onKill(e); } });
            run(1.8); p.pos.set(0, 0, -190); p.hp = 99; run(4.5); cam.yaw = 0.3;
            for (let i = 0; i < 60; i++) { step(STEP); updateCamera(STEP); p.invuln = 0; }
            render(); say(`canavar=${G.boss && G.boss.name} durum=${G.boss && (G.boss.st || '')} can=${G.boss && G.boss.hp}`);
        }
        if (name === 'soak') {   // gerçek döngü: 8 sn ileri yürü, zıpla, at, balyoz
            G.freeze = false; say('başladı');
            key('KeyW', true);
            const iv = setInterval(() => { key('Space', true); setTimeout(() => key('Space', false), 200); key('KeyE', true); key('KeyE', false); key('KeyF', true); key('KeyF', false); }, 700);
            setTimeout(() => { clearInterval(iv); key('KeyW', false); say(`bitti z=${p.pos.z.toFixed(1)} can=${p.hp} kills=${G.kills} durum=${G.state}`); }, 8000);
        }
        if (name === 'shieldshot') {
            G.enemies.forEach(e => e.cd = 99);
            p.pos.set(0, 0, -5); p.facing = 0; key('ShiftLeft', true); run(0.3);
            cam.yaw = Math.PI * 0.8; cam.pitch = 0.15; for (let i = 0; i < 40; i++) { step(STEP); updateCamera(STEP); cam.dist = 4; cam.yaw = Math.PI * 0.8; p.facing = 0; }
            p.m.root.rotation.y = 0; render(); say('kalkan=' + p.shield + ' big rotY=' + p.big.rotation.y.toFixed(2) + ' q=' + p.big.quaternion.toArray().map(v => v.toFixed(2)));
        }
        if (name === 'outro') {   // canavar yenilince bölüm sonu sahnesi ve karne
            G.enemies.forEach(e => { if (e.kind !== 'duran' && !e.dead) { e.dead = true; G.kills++; G.onKill(e); } });
            run(1.8); p.pos.set(0, 0, -192); p.hp = 99; run(0.5);
            const b = G.boss; b.hp = 1; b.door = 1; b.st = 'exposed'; b.t = 5;
            G.onHammer(b.pos.clone().setY(1.2), p);
            if (!b.dead && b.onAmmo) { b.hp = 0.25; b.onAmmo({ pos: b.pos.clone().setY(1.2), vel: new THREE.Vector3(-Math.sin(b.facing || 0), 0, -Math.cos(b.facing || 0)) }); }
            let t = 0; const seen = new Set();
            const shotAt = +(new URLSearchParams(location.search).get('talk') || 0);
            while (G.state !== 'won' && t < 25) {
                step(STEP); updateCamera(STEP); t += STEP; if (G.outro) seen.add(G.outro.st); p.invuln = 1;
                const party = +(new URLSearchParams(location.search).get('party') || 0);
                if (party && G.outro && G.outro.t > party) { cam.yaw = 0.4; cam.pitch = 0.25; for (let i = 0; i < 40; i++) { updateCamera(STEP); cam.dist = 5.5; } break; }
                if (shotAt && G.outro && G.outro.st === 'talk' && G.outro.t > shotAt) { cam.yaw = Math.atan2(G.outro.m.root.position.x - p.pos.x, G.outro.m.root.position.z - p.pos.z) + Math.PI + 0.6; for (let i = 0; i < 30; i++) { updateCamera(STEP); if (new URLSearchParams(location.search).get('near')) { cam.dist = 3.2; cam.pitch = 0.05; } } break; }
            }
            const yuz = new URLSearchParams(location.search).get('yuz');
            if (yuz && G.outro && G.outro.m) {   // karakterin yüzüne yakın çekim (yuz=açı)
                const r = G.outro.m.root, f = r.rotation.y + (+yuz || 0), hp = r.position.clone().setY(1.55 + (+(new URLSearchParams(location.search).get('yuk')) || 0));
                G.camera.position.set(hp.x + Math.sin(f) * (+(new URLSearchParams(location.search).get('uzak')) || 2.4), 1.75 + (+(new URLSearchParams(location.search).get('yuk')) || 0), hp.z + Math.cos(f) * (+(new URLSearchParams(location.search).get('uzak')) || 2.4)); G.camera.lookAt(hp);
                const R = H.renderer || null; if (R) R.render(G.scene, G.camera); else render();
            } else render();
            say(`kasa öldü=${b.dead} sahne=${[...seen].join('/')} durum=${G.state} süre=${t.toFixed(1)}`);
        }
        if (name === 'kasa') {   // kapak kapalıyken zırhlı, açıkken vurulur
            G.enemies.forEach(e => { if (e.kind !== 'duran' && !e.dead) { e.dead = true; G.kills++; G.onKill(e); } });
            run(1.8); p.pos.set(0, 0, -192); p.hp = 99; run(0.5);
            const b = G.boss, hp0 = b.hp; b.st = 'walk'; b.door = 0;
            G.onHammer(b.pos.clone().setY(1.2), p); const closed = b.hp;
            b.door = 1; b.st = 'exposed'; b.t = 5; b.hurtT = 0;
            G.onHammer(b.pos.clone().setY(1.2), p); const open = b.hp;
            let seenRain = false, seenVolley = false; b.st = 'walk'; b.timer = 0;
            for (let i = 0; i < 60 * 8; i++) { step(STEP); p.invuln = 1; G.projectiles.forEach(q => { if (q.type === 'rain') seenRain = true; if (q.type === 'dollar') seenVolley = true; }); }
            say(`can ${hp0} → kapalı ${closed} → açık ${open} · yelpaze=${seenVolley} yağmur=${seenRain}`);
        }
        if (name === 'kasashot') {
            G.enemies.forEach(e => { if (e.kind !== 'duran' && !e.dead) { e.dead = true; G.kills++; G.onKill(e); } });
            run(1.8); p.pos.set(0, 0, -192); p.hp = 99; run(0.5);
            const b = G.boss; p.pos.set(b.pos.x + 1.5, 0, b.pos.z + 5.5); b.st = 'exposed'; b.t = 9; b.door = 1;
            for (let i = 0; i < 40; i++) { step(STEP); p.invuln = 1; cam.yaw = 0.2; cam.pitch = 0.12; cam.dist = 6; updateCamera(STEP); }
            render(); say('kasa');
        }
        if (name === 'headtex') {   // fotoğraf kafa kesimlerini ekrana koy
            import('./outro.js?v=1.50').then(async o => {
                const t1 = o.photoHead('../resimler/sonpeygamber.png', [174, 78, 112, 158], [56, 80, 52, 77], { amt: 1.6, con: 1.15, blur: 4, tint: [0.97, 1.04, 0.9] });
                const t2 = o.photoHead('../resimler/cengiz.png', [50, 22, 88, 112], [44, 53, 37, 51]);
                await new Promise(r => setTimeout(r, 1500));
                [t1, t2].forEach((t, i) => { const im = document.createElement('img'); im.src = t.image.toDataURL(); im.style.cssText = `position:fixed;left:${40 + i * 300}px;top:80px;width:252px;background:#0f0;z-index:99`; document.body.appendChild(im); });
                say('kafa ' + t1.image.width + 'x' + t1.image.height);
            });
        }
        if (name === 'fetoshot') {   // canavara yakından bak: ?st=walk|crouch|slam
            G.enemies.forEach(e => { if (e.kind !== 'duran' && !e.dead) { e.dead = true; G.kills++; G.onKill(e); } });
            run(1.8); p.pos.set(0, 0, -192); p.hp = 99; run(5);
            const b = G.boss, st = new URLSearchParams(location.search).get('st') || 'walk';
            p.pos.set(b.pos.x + 1.2, 0, b.pos.z + 3.2); b.timer = 99;
            if (st !== 'walk') { b.st = 'crouch'; b.next = st === 'slam' ? 'slam' : 'volley'; b.t = 0.2; }
            for (let i = 0; i < 20; i++) { b.update(STEP); if (st !== 'walk') b.t = 0.2; }
            p.pos.set(b.pos.x + 6, 0, b.pos.z + 6); b.facing = +(new URLSearchParams(location.search).get('face') || 0);
            for (let i = 0; i < 3; i++) b.update(0.001);
            b.root.rotation.y = b.facing; b.root.visible = true;
            if (new URLSearchParams(location.search).get('hide')) b.m.cane.visible = false;
            const near = []; G.scene.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHexString() === '6b3f1d') near.push(o.parent === b.m.cane ? 'baston' : (o.parent && o.parent.type) + '@' + o.getWorldPosition(new THREE.Vector3()).toArray().map(v => v.toFixed(1)).join(',')); });
            const ang = b.facing + (+(new URLSearchParams(location.search).get('yaw') || 0.4)), dist = 3.4;
            G.freezeCam = true;
            H.camera.position.set(b.pos.x + Math.sin(ang) * dist, 1.5, b.pos.z + Math.cos(ang) * dist); H.camera.lookAt(b.pos.x, 1.1, b.pos.z);
            render(); say('feto ' + st + ' kahverengi: ' + near.join(' | '));
        }
        if (name === 'battery') {   // şarj azalır, şarj aleti doldurur, bitince can gider
            G.enemies.forEach(e => e.cd = 99);
            const b0 = G.battery; run(5); const b1 = G.battery;
            G.battery = 0.5; const hp0 = p.hp; run(0.8); const hp1 = p.hp, b2 = G.battery;
            const ch = G.world.items.find(i => i.kind === 'charger'); G.battery = 20; p.pos.set(ch.pos.x, 0, ch.pos.z); run(0.3);
            say(`şarj ${b0.toFixed(0)}→${b1.toFixed(0)} · bitince can ${hp0}→${hp1}, şarj ${b2.toFixed(0)} · alet sonrası ${G.battery.toFixed(0)}`);
        }
        if (name === 'teaboss') {   // canavarı yalnızca nişanlı atışla yen (telefon nişanı)
            H.input.touch = true;
            G.enemies.forEach(e => { if (e.kind !== 'duran' && !e.dead) { e.dead = true; G.kills++; G.onKill(e); } });
            run(1.8); p.pos.set(0, 0, -190); p.hp = 99; run(0.5);
            const b = G.boss; let n = 0;
            while (b && !b.dead && n < 600) {
                p.pos.set(b.pos.x, 0, b.pos.z + 9); p.facing = Math.PI; p.hp = 99; p.invuln = 1;
                key('Enter', true); step(STEP); key('Enter', false); n++;
                for (let i = 0; i < 20; i++) { step(STEP); p.invuln = 1; }
            }
            say(`${b && b.name} atışla öldü=${b && b.dead} atış=${n}`);
        }
        if (name === 'flight') {   // 6. bölüm: jetleri vur → tanker → düşür → haşhaşi sahnesi → karne
            const M = G.level.mode; let t = 0, shots = 0, sawTanker = false;
            const Q = new URLSearchParams(location.search), shotAt = +(Q.get('at') || 0);
            while (G.state === 'play' && t < 120) {
                p.invuln = 1; p.hp = 9;
                if (Math.floor(t * 60) % 9 === 0) { H.input.throwPressed = true; shots++; }
                step(STEP); updateCamera(STEP); t += STEP;
                if (G.boss) sawTanker = true;
                if (shotAt && t > shotAt) break;
            }
            if (shotAt) { render(); say(`uçuş t=${t.toFixed(1)} kills=${G.kills} tanker=${sawTanker} durum=${G.state}`); }
            else say(`kills=${G.kills} topla=${G.collect} tanker=${sawTanker} durum=${G.state} süre=${t.toFixed(1)} atış=${shots}`);
        }
        if (name === 'flighthit') {   // kalkansız füze can götürür, kalkanla durur
            let t = 0; const hp0 = p.hp;
            while (t < 25 && p.hp === hp0) { step(STEP); updateCamera(STEP); t += STEP; }
            const hit = hp0 - p.hp; p.invuln = 0; key('KeyE', true); const hp1 = p.hp; t = 0;
            while (t < 15) { step(STEP); updateCamera(STEP); t += STEP; p.invuln = 0; }
            key('KeyE', false); render();
            say(`füze can götürdü=${hit} kalkanla kayıp=${hp1 - p.hp} durum=${G.state}`);
        }
        if (name === 'ucusdenge') {   // kalkan açıkken rüşvet atılmaz; tanker dövüşünde torbalar gelmeyi sürdürür; yeniden denemede yoldaki torbalar kaybolmaz
            const F = G.level.mode.debug(), res = [], bas = n => { for (let i = 0; i < n; i++) { p.invuln = 1; H.input.throwPressed = true; step(STEP); } };
            key('KeyE', true); bas(60); res.push(`kalkanla atılan=${F.bribes.length} kalkan=${F.plane.shield.visible}`); key('KeyE', false); bas(30); res.push(`kalkansız atılan=${F.bribes.length}`);
            run(4); const m0 = F.bagsMade; G.kills = 12; let t = 0; while (!G.boss && t < 20) { p.invuln = 1; H.input.throwPressed = true; step(STEP); t += STEP; } res.push(`tanker=${!!G.boss} torba=${m0}→${F.bagsMade}`);
            const m1 = F.bagsMade; for (let i = 0; i < 1000; i++) { p.invuln = 1; step(STEP); } res.push(`dövüşte 17 sn sonra torba=${m1}→${F.bagsMade} yolda=${F.bags.length}`);
            const y = F.bags.length, m2 = F.bagsMade; H.retry(); res.push(`yeniden deneyince ${m2}→${F.bagsMade} (yolda ${y})`); render(); say(res.join(' · '));
        }
        if (name === 'puzzle') {   // yanlış tahmin, sonra doğru şifre → karne
            const M = G.level.mode, code = M.code();
            M.setTime(60);
            const wrong = '0123'.split('').filter(c => true).join('') === code ? '4567' : '0123';
            [...wrong].forEach(c => M.press(c)); M.press('✔');
            [...code].forEach(c => M.press(c)); M.press('✔');
            run(0.3); const pre = G.state; run(2.4);   // karne oyun saatiyle 2,4 sn sonra
            say(`önce=${pre} sonra=${G.state} yıldız=${G.level.stars()} puan=${G.score} ${G.level.wonDetail()}`);
        }
        if (name === 'bossfight') {   // 8-10: kapıyı aç, canavarın saldırılarını izle, sonra yen ve bölüm sonu sahnesini oynat
            const Q = new URLSearchParams(location.search), watch = +(Q.get('watch') || 8), shotAt = +(Q.get('at') || 0), shotWatch = Q.get('wshot');
            G.enemies.forEach(e => { if (e.kind !== 'duran' && !e.dead) { e.dead = true; G.kills++; G.onKill(e); } });
            run(1.8); p.pos.set(0, 0, -190); p.hp = 99; run(0.5);
            const b = G.boss, seen = new Set(), types = new Set(); let t = 0, maxY = 0, hits0 = G.livesLost;
            if (Q.get('pz')) p.pos.set(+(Q.get('px') || 0), 0, +Q.get('pz'));
            if (Q.get('shelf')) { const [sx, sz] = Q.get('shelf').split(',').map(Number); p.pos.set(sx, 1.81, sz); }
            while (t < watch) {
                step(STEP); updateCamera(STEP); t += STEP; p.hp = 99;
                seen.add(b.st); G.projectiles.forEach(q => types.add(q.type)); maxY = Math.max(maxY, b.pos.y);
                if (shotWatch && t > +shotWatch) break;
            }
            const hits = G.livesLost - hits0;
            if (shotWatch) { cam.yaw = Math.atan2(p.pos.x - b.pos.x, p.pos.z - b.pos.z) + (+Q.get('yo') || 0.9); cam.pitch = +(Q.get('pitch') || 0.45); for (let i = 0; i < 40; i++) updateCamera(STEP); render(); say(`${b.name} st=${b.st} hp=${b.hp} b=${b.pos.x.toFixed(1)},${b.pos.y.toFixed(1)},${b.pos.z.toFixed(1)} p=${p.pos.x.toFixed(1)},${p.pos.y.toFixed(1)},${p.pos.z.toFixed(1)} maxY=${maxY.toFixed(1)}`); }
            else {
                let n = 0, rerun = false;
                while (!b.dead && n < 400) { b.hurtT = 0; b.guard = 0; if (b.st === 'talk') b.t = 0; G.onHammer(b.pos.clone().setY(b.pos.y + 1.2), p); if (b.rerun) rerun = true; n++; step(STEP); }
                t = 0; const ost = new Set();
                while (G.state !== 'won' && t < 25) { step(STEP); updateCamera(STEP); t += STEP; p.invuln = 1; p.hp = 99; if (shotAt && G.outro && G.outro.t > shotAt) break; }
                if (shotAt) { cam.yaw = Math.atan2(p.pos.x - b.pos.x, p.pos.z - b.pos.z) + 0.6; cam.pitch = 0.3; for (let i = 0; i < 40; i++) updateCamera(STEP); }
                render();
                say(`${b.name} hal=${[...seen].join('/')} mermi=${[...types].join('/')} yükseklik=${maxY.toFixed(1)} can kaybı=${hits} vuruş=${n} tekrar=${rerun} durum=${G.state} sahne=${t.toFixed(1)}s`);
            }
        }
        if (name === 'moderetry') {   // uçuşta düş, tekrar dene; EKREM seçim tekrarındayken öl, tekrar dene
            let t = 0;
            if (G.level.mode) {
                p.hp = 1; if (G.level.mode.kind === 'drive') key('KeyW', true); while (!p.dead && t < 60) { step(STEP); updateCamera(STEP); t += STEP; }
                const died = p.dead; run(1.6); const st = G.state; H.retry(); run(1);
                say(`öldü=${died} panel=${st} sonra=${G.state} can=${p.hp} ölü=${p.dead}`);
            } else {
                G.enemies.forEach(e => { if (e.kind !== 'duran' && !e.dead) { e.dead = true; G.kills++; G.onKill(e); } });
                run(1.8); p.pos.set(0, 0, -190); run(0.5);
                const b = G.boss; while (!b.rerun) { b.hurtT = 0; b.guard = 0; if (b.st === 'talk') b.t = 0; G.onHammer(b.pos.clone().setY(1.2), p); step(STEP); }
                p.hp = 1; p.invuln = 0; b.guard = 0; while (!p.dead && t < 60) { step(STEP); t += STEP; }
                run(1.6); H.retry(); run(0.5);
                say(`öldü=${p.dead} sonra=${G.state} canavar=${G.boss && G.boss.name} can=${G.boss && G.boss.hp}/${G.boss && G.boss.maxHp} tekrar=${G.boss && G.boss.rerun}`);
            }
        }
        if (name === 'tencere') {   // kalkanla karşılayınca sersemlemeli, can gitmemeli
            const e = G.enemies.find(x => x.kind === 'tencere');
            G.enemies.forEach(x => { if (x !== e && x.kind !== 'duran') x.dead = true; });
            e.pos.set(0, 0, -200); p.pos.set(0, 0, -207); p.facing = 0; e.facing = Math.PI; e.cd = 0; e.alt = 0;   // boş meydanda
            key('KeyE', true); let stunned = false, sawCharge = false;
            for (let i = 0; i < 240; i++) { step(STEP); if (e.st === 'charge') sawCharge = true; if (e.st === 'stun') stunned = true; }
            key('KeyE', false); render();
            say(`hücum=${sawCharge} sersem=${stunned} can=${p.hp}/${p.maxHp}`);
        }
        // --- bölümü kilitleyen eski hatalar (1.44) ---
        const kill = () => import('./player.js?v=1.50').then(P => { p.hp = 1; p.invuln = 0; P.hurtPlayer(null, { force: true }); }), shown = id => !document.getElementById(id).hidden, click = id => document.getElementById(id).click();
        if (name === 'olduraklat') {   // ölünce panel gelmeden duraklat: devam edince panel gelmeli; baştan başlatınca gelmemeli
            kill().then(() => { run(0.4); click('pause-btn'); run(0); const a = G.state; click('resume'); run(1.4); const b = G.state, pa = shown('dead');
                H.startGame(); G.calm = 0; return kill().then(() => { run(0.4); click('pause-btn'); click('restart'); run(3); say(`duraklat=${a} devam edince=${b} panel=${pa} · baştan başlatınca=${G.state} yanlış panel=${shown('dead')} ölü=${p.dead}`); }); });
        }
        if (name === 'berabere') {   // canavarla oyuncu aynı anda ölür: panel gelir, TEKRAR DENE'den sonra bölüm yine de biter
            if (G.level.mode) { G.kills = G.target - 1; const M = G.level.mode; let t = 0; while (!G.boss && t < 60) { p.invuln = 1; p.hp = 9; const j = M.debug().jets.find(j => !j.dead && j.pos.z > -120 && j.pos.z < -15); if (j) { M.debug().pos.x = j.pos.x; M.debug().pos.y = j.pos.y; H.input.throwPressed = true; } step(STEP); t += STEP; } } else { G.enemies.forEach(e => { if (e.kind !== 'duran' && !e.dead) { e.dead = true; G.kills++; G.onKill(e); } }); run(1.8); p.pos.set(0, 0, -190); p.hp = 99; run(0.3); }
            const B = G.boss, bar = shown('boss-bar');
            kill().then(() => { if (B && B.forceDefeat) B.forceDefeat(); else if (B) { B.dead = true; B.deadT = 0; }   // tanker: forceDefeat yok
                run(5); const st = G.state; H.retry(); let t = 0; while (G.state !== 'won' && t < 40) { run(0.5); t += 0.5; }
                say(`${B && B.name}: can çubuğu=${bar} ölünce=${st} canavar öldü=${B && B.dead} tekrar deneyince=${G.state} (${t} sn)`); });
        }
        if (name === 'surus') {   // 12. bölüm: gazsız gitmez, değmek can götürmez, saldırılar götürür, kalkan, canavarın geçidi, bölüm sonu
            const M = G.level.mode, F = M.debug(), C = F.C, res = [], ok = (ad, v, not = '') => res.push(`${v ? '✓' : '✗ HATA'} ${ad}${not ? ' ' + not : ''}`), pads = l => Object.defineProperty(navigator, 'getGamepads', { value: () => l, configurable: true });
            const B = (n, on = []) => Array.from({ length: n }, (_, i) => ({ pressed: on.includes(i), value: on.includes(i) ? 1 : 0 })), sit = () => { p.hp = p.maxHp; p.invuln = 0; F.inv = 0; F.foes.clear(); F.spawnT = 999; F.cars.forEach(c => { c.on = false; }); C.v = 0; C.vx = 0; C.y = 0; C.air = false; C.turbo = false; C.throwCd = 0; }, S = k => { for (const q of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyE']) key(q, k.includes(q)); };
            import('./yol.js?v=1.50').then(Y => {
                let d0 = C.d; run(6); ok('gazsız durur', C.d === d0);
                pads([{ index: 0, id: 'MOZA R3 Base (Vendor: 346e)', connected: true, mapping: '', axes: [0.9, -1, -1, -1, -1, -1], buttons: B(32) }, { index: 1, id: 'PXN-CB1 (Vendor: 11ff)', connected: true, mapping: '', axes: [0, 0], buttons: B(32, [3, 6, 7]) }]); run(4); ok('takılı direksiyon ve pedal oynatmaz', C.d === d0 && !H.input.shieldHeld); pads([]);
                S(['KeyW']); run(3); ok('gazla gider', C.d - d0 > 50, `${(C.d - d0).toFixed(0)}m ${C.v.toFixed(0)}m/s`); S([]); run(9); ok('gaz bırakılınca durur', C.v < 0.05); d0 = C.d; run(3); ok('durunca kıpırdamaz', C.d - d0 < 0.05);
                const pd = { index: 0, id: 'Xbox (STANDARD GAMEPAD)', connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: B(17) }; pads([pd]); run(0.3); d0 = C.d; pd.buttons[7].pressed = true; pd.buttons[7].value = 1; run(1.5); const g2 = C.d - d0, thr = F.bribes.length; pd.buttons[7].pressed = false; pd.buttons[7].value = 0; pd.buttons[6].pressed = true; pd.buttons[6].value = 1; run(1); ok('kol: R2 gaz, L2 fren', g2 > 12 && !thr && C.v === 0 && !H.input.shieldHeld, `${g2.toFixed(0)}m`); pads([]); run(0.1);
                // değmek can götürmez
                const at = (d, x) => { sit(); C.d = d; C.x = x; F.pq = undefined; }; at(Y.COAST[0] + 200, 1.7); S(['KeyW']); Object.assign(F.cars[0], { on: true, d: C.d + 30, x: 1.7, lane: 2, tx: 1.7, v: 12, vt: 12, was: 1, y: 0, hop: 0, spin: 0 }); run(4); ok('trafiğe çarpmak', p.hp === p.maxHp, `hız ${C.v.toFixed(0)}`); at(Y.COAST[0] + 200, 1.7); S([]); Object.assign(F.cars[0], { on: true, d: C.d - 30, x: 1.7, lane: 2, tx: 1.7, v: 17, vt: 17, was: 0, y: 0, hop: 0, spin: 0 }); d0 = C.d; run(5); ok('arkadan gelen itmez', C.d - d0 < 0.05 && p.hp === p.maxHp);
                at(Y.BRIDGE[0] + 20, 5); S(['KeyW', 'KeyD']); run(2.5); ok('korkuluğa sürtmek', p.hp === p.maxHp && Math.abs(C.x) < Y.HALF); at(Y.PLAZA - 30, 5.2); F.gSet = F.passes; F.gate = 0; S(['KeyW']); const n0 = F.passes; run(2.5); ok('kapalı bariyeri kırmak', p.hp === p.maxHp && F.passes === n0 + 1 && !!F.arms[2].fly); at(Y.PLAZA - 40, 2.6); run(3); ok('gişe adası', p.hp === p.maxHp && Math.abs(C.x - 2.6) > 1.4);
                for (const k of ['kamyon', 'dolmus', 'gise']) { at(Y.BRIDGE[0] + 30, 0); S(['KeyW']); C.v = 30; const e = F.foes.spawn(k); e.d = C.d + 9; e.x = e.tx = 0; e.cd = 99; e.laneT = 99; e.v = 10; run(1.2); ok('değmek: ' + k, p.hp === p.maxHp); }
                // saldırılar can götürür, kalkan durdurur, rampadan atlayınca moloz altta kalır
                const hit = (ad, f, keys, want) => { at(Y.BRIDGE[0] + 30, 0); S(keys); C.v = 32; f(); let lost = 0; for (let i = 0; i < 150 && !lost; i++) { C.x = 0; step(STEP); lost = p.maxHp - p.hp; } ok(ad, lost === want, `(${lost} can)`); };
                for (const k of ['kaya', 'fatura', 'para']) { const f = () => F.foes.fire(k, C.d + 24, 0, k === 'kaya' ? 0.8 : 1.3, C.v - 18, 0, 0, 0.8); hit(k + ' değer', f, ['KeyW'], 1); hit(k + ' kalkanda durur', f, ['KeyW', 'KeyE'], 0); }
                const fren = () => { const e = F.foes.spawn('dolmus'); e.d = C.d + 13; e.x = e.tx = 0; e.v = 32; e.st = 'fren'; e.t = 0; e.hot = true; }; hit('dolmuşun ani freni', fren, ['KeyW'], 1); hit('ani fren kalkanda', fren, ['KeyW', 'KeyE'], 0); at(Y.BRIDGE[0] + 30, 0); S([]); { const e = F.foes.spawn('gise'); e.d = C.d + 25; e.x = e.tx = 0; e.cd = 0.1; let k = 0; for (let i = 0; i < 900 && p.hp === p.maxHp; i++) { step(STEP); k = i; } ok('duran da vurulur', p.hp < p.maxHp, `${(k / 60).toFixed(0)}s`); }
                // rüşvet
                at(Y.BRIDGE[0] + 30, 0); S(['KeyW']); { const e = F.foes.spawn('kamyon'); e.d = C.d + 25; e.x = e.tx = 1.7; e.cd = 99; const k0 = G.kills; let n = 0; for (let i = 0; i < 900 && !e.dead; i++) { p.hp = p.maxHp; H.input.throwPressed = i % 15 === 0; if (H.input.throwPressed) n++; step(STEP); } ok('kamyon teslim olur', e.dead && G.kills === k0 + 1, `${e.max} can, ${n} zarf`); }
                // canavar: hep birlikte gelir, yeşil geçit sersemletir, kırmızı vurur
                at(Y.BRIDGE[0] + 60, 0); S(['KeyW']); G.kills = G.target; run(2.2); ok('canavar geldi', !!G.boss && G.boss.name === 'DEV GİŞE' && shown('boss-bar')); const T = G.boss, gate = (i, v) => { let k = 0; T.st = 'yol'; T.n = 2; T.cd = 0.01; T.lanes = []; T.hp = T.maxHp; while (T.st !== 'gecit' && k++ < 900) step(STEP); p.hp = p.maxHp; p.invuln = 0; F.inv = 0; for (k = 0; k < 600 && !T.passed; k++) { F.inv = 0; C.x = Y.GATES[i === 'yesil' ? T.gate : (T.gate + 1) % 3]; C.v = v; step(STEP); } };
                run(3); gate('kirmizi', 34); ok('kırmızı geçit vurur', p.hp === p.maxHp - 1); for (let i = 0; i < 300 && T.st !== 'yol'; i++) step(STEP); gate('yesil', 34); const can = p.hp; for (let i = 0; i < 300 && T.st !== 'acik'; i++) step(STEP); ok('yeşil geçit kasayı açar', T.st === 'acik' && can === p.maxHp); const h0 = T.hp; T.hit(1); ok('açık kasa üç kat', h0 - T.hp === 3);
                // öl, tekrar dene: canavar yeniden gelir, araba durur; sonra bitir
                kill().then(() => { run(2.4); const st = G.state; S([]); H.retry(); run(0.5); ok('ölünce tekrar', st === 'dead' && G.state === 'play' && p.hp === p.maxHp && !!G.boss && G.boss !== T && M.debug().C.v === 0, `panel=${st} durum=${G.state} can=${p.hp} canavar=${!!G.boss}/${G.boss !== T} hız=${M.debug().C.v.toFixed(1)}`); run(3); G.boss.hp = 1; G.boss.st = 'yol'; G.boss.cd = 9; G.boss.hit(5); let t = 0; while (G.state !== 'won' && t < 40) { p.hp = p.maxHp; step(STEP); updateCamera(STEP); t += STEP; } ok('bölüm biter', G.state === 'won', `${t.toFixed(1)}s`);
                    H.startGame(12); G.calm = 0; run(0.5); ok('baştan: sayaç sıfır', M.debug().passes === 0 && !G.boss && G.kills === 0); H.loadLevel(1); ok('çıkınca balyoz ve bacaklar geri', p.m.hammer.visible && p.m.legL.visible && !H.input.drive); say((res.some(r => r.includes('HATA')) ? 'HATA VAR · ' : 'HEPSİ TAMAM · ') + res.join(' · ')); }).catch(e => say('KIRILDI ' + e.message + ' ' + (e.stack || '').slice(0, 300) + res.join(' · ')));
            }).catch(e => say('KIRILDI ' + e.message + ' ' + (e.stack || '').slice(0, 300) + res.join(' · ')));
        }
        if (name === 'puzzleduraklat') {   // 7. bölüm: çözer çözmez duraklat, devam edince karne gelmeli
            const M = G.level.mode; [...M.code()].forEach(c => M.press(c)); M.press('✔'); run(0.3); click('pause-btn'); const a = G.state; click('resume'); run(3); say(`duraklat=${a} sonra=${G.state}`);
        }
        if (name === 'ayar') {   // ayarlar paneli: duraklatmadan açılır, değerler saklanır ve işler; oyuna dönünce kapanır
            import('./settings.js?v=1.50').then(S => {
                const eski = localStorage.getItem('hirhiz3dAyar'), q = s => document.querySelector(s), set = (k, v) => { const e = q(`#set-list input[data-k="${k}"]`); if (e) { e.value = v; e.oninput(); e.onchange(); } };
                click('pause-btn'); q('#pause .set-btn').click(); const acik = S.settingsOpen();
                set('sens', 2); set('music', 0.5); q('[data-s="invert"]').click();
                const kayit = JSON.parse(localStorage.getItem('hirhiz3dAyar')); click('resume');
                const y0 = cam.yaw, p0 = cam.pitch; H.input.camDX = 100; H.input.camDY = 50; updateCamera(STEP);
                say(`açık=${acik} kayıt: hız=${kayit.sens} müzik=${kayit.music} ters=${kayit.invert} · dönüş=${(cam.yaw - y0).toFixed(2)} eğim=${(cam.pitch - p0).toFixed(2)} · oyunda kapalı=${!S.settingsOpen()} durum=${G.state}`);
                q('#set-reset').click(); if (eski) localStorage.setItem('hirhiz3dAyar', eski); else localStorage.removeItem('hirhiz3dAyar');
            });
        }
        if (name === 'ogretici') {   // öğretici: adımlar yapıldıkça ilerliyor mu, erken yapılan atlanıyor mu, bomba geri geliyor mu, sakin süre bekliyor mu; sonra atla (T)
            import('./ogretici.js?v=1.50').then(O => {
                const eski = localStorage.getItem('hirhiz3dOgren'), at = () => document.getElementById('teach-name').textContent + ' ' + document.getElementById('teach-n').textContent, res = [], tap = c => { key(c, true); step(STEP); key(c, false); };
                O.askTeach(); H.startGame(1); G.calm = 14; run(1.5); res.push(at());
                key('KeyW', true); run(1.2); key('KeyW', false); tap('Space'); run(1); res.push('yürü+zıpla → ' + at()); H.startGame(1); run(1.5); res.push('bölüm yeniden başlayınca ' + at());
                H.input.camDX = 300; run(1.2); res.push('bak → ' + at());
                for (let i = 0; i < 3; i++) { tap('KeyF'); run(0.45); } run(1); res.push('balyoz → ' + at());
                tap('Enter'); run(1.2); res.push('çay → ' + at()); key('KeyE', true); run(0.8); key('KeyE', false); run(0.9); res.push('kalkan → ' + at());
                tap('KeyQ'); run(1.6); res.push('yuvarlan → ' + at()); const c0 = G.calm > 0, b0 = G.grenades; tap('KeyR'); run(0.1); const b1 = G.grenades; run(1.4);
                res.push(`bomba ${b0}→${b1}→${G.grenades} bitti=${!O.teachOn()} sakin=${c0} kayıt=${localStorage.getItem('hirhiz3dOgren')}`);
                O.askTeach(); H.startGame(1); run(1.5); const on = O.teachOn(); tap('KeyT'); res.push(`yeniden=${on} atla sonrası=${O.teachOn()} kart gizli=${document.getElementById('teach').hidden}`);
                if (eski === null) localStorage.removeItem('hirhiz3dOgren'); say(res.join(' · '));
            });
        }
        if (name === 'isaret') {   // işaretler: kilit çerçevesi (açık / kalkanlı / duvar arkası), hasar yayının yönü, ekran dışı ok, yerdeki halka, çukur üstünde leke yok
            Promise.all([import('./isaret.js?v=1.50'), import('./player.js?v=1.50'), import('./util.js?v=1.50')]).then(([I, P, U]) => {
                const res = [], es = G.enemies.filter(e => e.kind !== 'duran'), q = s => document.querySelector(s), kare = n => { H.input.touch = true; H.calls(); for (let i = 0; i < n; i++) updateCamera(STEP); };   // H.calls: görünürlük (cullFar) da yenilensin
                es.forEach((e, i) => { e.cd = 99; e.st = 'idle'; e.pos.set(0, 0, -300 - i); }); p.pos.set(0, 0, 60); p.vel.set(0, 0, 0); cam.yaw = 0; cam.pitch = 0.2; cam.target.set(0, 1.6, 60); run(0.4);
                const e = es.find(x => !x.T.shieldFront) || es[0], at = () => { const a = G.aimAssist(); return a.e ? (a.e === e || a.e === k ? '' : 'BAŞKA ') + (I.blockedShot(a.e, a.pt) ? 'kapalı' : 'açık') : 'yok'; }, k = es.find(x => x.T.shieldFront);
                e.pos.set(0.6, 0, 52); e.covered = false; kare(20); res.push('önde=' + at());
                const duvar = new U.AABB(-3, 0, 55, 3, 3, 55.5, 'solid'); G.world.solids.push(duvar); kare(2); res.push('duvar arkası=' + at()); G.world.solids.pop();
                e.pos.set(0, 0, -300); if (k) { k.pos.set(0.6, 0, 52); k.facing = 0; kare(2); res.push('kalkanlı önden=' + at()); k.facing = Math.PI; kare(2); res.push('arkadan=' + at()); k.pos.set(0, 0, -310); }
                const yay = (x, z) => { p.invuln = 0; p.hp = p.maxHp; P.hurtPlayer({ x: p.pos.x + x, y: 0, z: p.pos.z + z }); kare(1); const m = /rotate\(([-\d.]+)rad/.exec(q('#hurt-dir').style.transform); return m ? Math.round(+m[1] * 57.3) : '?'; };
                res.push(`yay: ön=${yay(0, -5)}° sağ=${yay(5, 0)}° arka=${Math.abs(yay(0, 5))}° sol=${yay(-5, 0)}° görünür=${+q('#hurt-dir').style.opacity > 0}`);
                e.pos.set(0, 0, 80); e.st = 'aim'; kare(1); const ok = [...document.querySelectorAll('.edge')].filter(d => d.style.display === 'block'); res.push(`arkadan saldıran: ${ok.length} ok ${ok[0] ? ok[0].className : ''}`); e.st = 'idle'; kare(1); res.push('durunca ok=' + [...document.querySelectorAll('.edge')].filter(d => d.style.display === 'block').length);
                p.vel.set(0, 0, 0); p.pos.set(0, 0, 60); run(0.5); const leke = () => { let g = null; G.scene.traverse(o => { if (o.isGroup && o.children.length === 2 && o.children[1].geometry && o.children[1].geometry.type === 'RingGeometry' && !g) g = o; }); return g; };
                p.pos.y = 3; kare(1); let L = leke(); res.push(`havada leke y=${L.position.y.toFixed(2)} halka=${L.children[1].visible}`); const s = G.level.segs[0][1]; p.pos.set(0, 1, s - 1.5); kare(1); L = leke(); res.push(`çukur üstünde leke=${L.visible}`);
                render(); say(res.join(' · '));
            });
        }
        if (name === 'dukkan') {   // dükkân: kasa, satın alma, yetmeyen para, aç-kapa, giyme, oyuna etkisi (can, bomba, güç süresi, kalkan, balyoz, mıknatıs), kayıt
            import('./dukkan.js?v=1.50').then(D => {
                const res = [], q = s => document.querySelector(s), yedek = ['hirhiz3dKasa', 'hirhiz3dDukkan'].map(k => [k, localStorage.getItem(k)]), bas = s => { const e = q(s); if (e && !e.disabled) e.click(); return !!e && !e.disabled; };
                localStorage.setItem('hirhiz3dKasa', '1200000'); localStorage.removeItem('hirhiz3dDukkan'); D.loadShop(); H.toMenu(); q('#menu .shop-btn').click();
                res.push(`açık=${D.shopOpen()} kasa=${D.cash()}`); ['life', 'life', 'bomb', 'heavy'].forEach(k => bas(`[data-buy="${k}"]`)); res.push(`can×2+bomba+balyoz sonrası=${D.cash()} yetmeyen alınamadı=${!bas('[data-buy="guard"]')}`);
                D.earn(5000000); D.openShop('up'); ['guard', 'power', 'magnet'].forEach(k => bas(`[data-buy="${k}"]`)); bas('[data-tab="look"]'); bas('[data-buy="hat:kovboy"]'); bas('[data-buy="cape:mor"]'); bas('[data-buy="suit:siyah"]');
                res.push(`üstünde=${G.wearCode()} şapka=${!!p.m.hat} pelerin=${!!p.m.cape} ödül kilitli=${!q('[data-buy="hammer:altin"]')}`);
                D.closeShop(); H.startGame(G.level.id); G.calm = 0; run(0.2); res.push(`can=${p.hp}/${p.maxHp} bomba=${G.grenades} ağır=${p.heavy}`);
                import('./powerups.js?v=1.50').then(W => {
                    W.applyPower('hammer', p.pos.clone()); res.push(`dev balyoz=${p.power.hammer.toFixed(1)}sn`); p.power.hammer = 0;
                    const it = G.world.items.find(i => i.baseY < 0.1 && i.kind === G.level.collect.kind), hx = it.pos.x, hz = it.pos.z; p.pos.set(hx > 0 ? hx - 2.8 : hx + 2.8, 0, hz); p.vel.set(0, 0, 0); G.enemies.forEach(e => { e.dead = true; e.settled = true; }); run(1.2); res.push(`mıknatıs aldı=${it.taken}`);
                    H.startGame(G.level.id); res.push(`yeniden başlayınca yerinde=${it.pos.x === hx && it.pos.z === hz && !it.taken}`);
                    D.openShop('up'); bas('[data-sw="life"]'); D.closeShop(); H.startGame(G.level.id); res.push(`can kapatınca=${p.maxHp}`);
                    const k = JSON.parse(localStorage.getItem('hirhiz3dDukkan')); res.push(`kayıt can=${k.own.life} kapalı=${!!k.off.life} şapka=${k.wear.hat}`);
                    localStorage.setItem('hirhiz3dDukkan', '{"own":{"life":99,"xx":3,"hat:yok":1},"wear":{"hat":"kovboy"}}'); D.loadShop(); res.push(`bozuk kayıt: can=${D.S.own.life} başka=${Object.keys(D.S.own).length} şapka=${D.S.wear.hat || '-'}`);
                    yedek.forEach(([k, v]) => v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v)); say(res.join(' · '));
                });
            });
        }
        if (name === 'devam') {   // yarım kalan bölüm: ilk bayrak, menüye dönüş, DEVAM ET; ölen düşman, kırık tuğla, alınan eşya, puan, yer, can geri geliyor mu; canavardan devam; bitince silinme
            Promise.all([import('./enemies.js?v=1.50'), import('./kayit.js?v=1.50')]).then(([E, K]) => {
                const res = [], W = G.world, cont = document.getElementById('cont'), oldur = n => G.enemies.filter(e => !e.dead && e.kind !== 'duran').slice(0, n).forEach(e => { e.hurtT = 0; E.damageEnemy(e, 999, 'hammer'); });
                K.clearRun(); oldur(4); const cp = W.checkpoints[0]; p.pos.set(0, 0, cp.z + 3); run(0.2); p.pos.set(0, 0, cp.z - 1); run(0.3); res.push(`bayrak z=${cp.z} geçildi=${cp.reached} kayıt=${!!K.savedRun()}`);
                const br = W.bricks.findIndex(b => !b.power && !b.gold), it = W.items[1]; G.onBrickHit(W.bricks[br].aabb, 'ammo'); p.pos.copy(it.pos); run(0.1); p.pos.set(3, 0, cp.z - 12); p.hp = 2; G.grenades = 1;
                const k = G.kills, sc = G.score, dead = G.enemies.map(e => e.dead ? 1 : 0).join(''); H.toMenu(); res.push(`menüde düğme=${!cont.hidden} "${cont.textContent}"`);
                cont.click(); const W2 = G.world; res.push(`devam: yenilen=${G.kills === k} puan=${G.score === sc} düşman=${G.enemies.map(e => e.dead ? 1 : 0).join('') === dead} tuğla=${W2.bricks[br].broken} eşya=${W2.items[1].taken} can=${p.hp} bomba=${G.grenades} yer=${p.pos.z.toFixed(1)} bayrak=${W2.checkpoints[0].reached}/${W2.checkpoints[1].reached}`);
                run(1); oldur(20); W2.checkpoints[1].mark(true); run(0.2); p.pos.set(0, 0, -188); G.calm = 0; run(0.3); res.push(`canavar=${!!G.boss} kayıtta=${K.savedRun().b}`); H.toMenu(); cont.click(); run(0.2); res.push(`canavardan devam z=${p.pos.z.toFixed(1)} kapı açık=${G.world.barricade.open}`);
                p.pos.set(0, 0, -188); run(0.3); res.push(`yeniden geldi=${!!G.boss}`); G.showWon(); res.push(`bitince kayıt=${!!K.savedRun()}`);
                H.startGame(G.level.id); oldur(3); H.toMenu(); const s = JSON.parse(localStorage.getItem('hirhiz3dYarim')); s.n[0]++; localStorage.setItem('hirhiz3dYarim', JSON.stringify(s)); H.renderLevels(); cont.click(); res.push(`uymayan kayıt: yenilen=${G.kills} kayıt=${!!K.savedRun()}`);
                render(); say(res.join(' · '));
            });
        }
        if (name === 'ilerleme') {   // ilerleme kodu: dışa ver, boş cihaza yükle, dolu cihazla birleştir, bozuk kod, bağlantı metni
            import('./kayit.js?v=1.50').then(K => {
                const res = [], yedek = { ...localStorage }, LS = localStorage, koy = o => { LS.clear(); for (const k in o) LS.setItem(k, o[k]); };
                koy({ hirhiz3dStars1: '3', hirhiz3dBest1: '150000', hirhiz3dStars2: '2', hirhiz3dBest2: '90000', hirhiz3dAch: '{"ilk":1}', hirhiz3dAchN: '{"grenade":20}', hirhiz3dKasa: '240000', hirhiz3dDukkan: '{"own":{"life":1},"off":{},"wear":{}}', hirhizPid: 'pabcdef12345678', hirhizName: 'Deneme Ğü' });
                const kod = K.exportCode(); res.push(`uzunluk=${kod.length}`); koy({}); K.importCode(K.readCode('https://x.y/3d/#ilerleme=' + kod)); res.push(`boş cihaz: ⭐${LS.hirhiz3dStars1}${LS.hirhiz3dStars2} rekor=${LS.hirhiz3dBest1} kasa=${LS.hirhiz3dKasa} ad=${LS.hirhizName} kimlik=${LS.hirhizPid === 'pabcdef12345678'}`);
                koy({ hirhiz3dStars1: '1', hirhiz3dBest1: '200000', hirhiz3dStars3: '3', hirhiz3dAch: '{"zor":5}', hirhiz3dAchN: '{"grenade":31}', hirhiz3dKasa: '500000', hirhizName: 'Başka', hirhizPid: 'pzzzzzzzzzzzz' }); K.importCode(K.readCode(kod));
                res.push(`birleşme: ⭐${LS.hirhiz3dStars1}${LS.hirhiz3dStars2}${LS.hirhiz3dStars3} rekor=${LS.hirhiz3dBest1} başarım=${Object.keys(JSON.parse(LS.hirhiz3dAch)).join('+')} bomba=${JSON.parse(LS.hirhiz3dAchN).grenade} kasa=${LS.hirhiz3dKasa} ad=${LS.hirhizName}`);
                res.push(`bozuk=${K.readCode(kod.slice(0, -9))} satırlı=${!!K.readCode(kod.slice(0, 40) + '\n ' + kod.slice(40))} boş=${K.readCode('merhaba')}`); koy(yedek); say(res.join(' · '));
            });
        }
        if (name === 'tus') {   // tuş değiştirme: yeni tuş çalışır, eskisi çalışmaz, çakışan yer değiştirir, saklanır; ayarlar ekranından; solak düzende oyun kolu sağda
            Promise.all([import('./input.js?v=1.50'), import('./settings.js?v=1.50')]).then(([I, S]) => {
                const res = [], eski = localStorage.getItem('hirhiz3dTus'), q = s => document.querySelector(s), yer = () => { p.pos.set(0, 0, 60); p.vel.set(0, 0, 0); p.roll = p.rollCd = p.swing = 0; run(0.3); }, dene = c => { key(c, true); step(STEP); const r = p.roll > 0 ? 'yuvarlan' : p.swing > 0 ? 'balyoz' : '-'; key(c, false); yer(); return r; };
                I.bindKey(); yer(); H.toMenu(); S.openSettings(); q('#set-keys').click(); q('[data-a="roll"]').click(); const bekle = q('[data-a="roll"] kbd').textContent; key('KeyX', true); key('KeyX', false); res.push(`bekliyor="${bekle}" sonra="${q('[data-a="roll"] kbd').textContent}"`);
                q('[data-a="hammer"]').click(); key('KeyX', true); key('KeyX', false); res.push(`çakışma: balyoz=${I.KEYS.hammer} yuvarlan=${I.KEYS.roll}`); q('[data-a="hammer"]').click(); key('Escape', true); res.push(`esc: ${I.KEYS.hammer} açık=${S.settingsOpen()} saklı=${JSON.parse(localStorage.getItem('hirhiz3dTus')).hammer}`);
                S.closeSettings(); H.startGame(G.level.id); G.calm = 0; G.enemies.forEach(e => { e.dead = e.settled = true; }); yer(); res.push(`X=${dene('KeyX')} F=${dene('KeyF')} Q=${dene('KeyQ')} J(yedek)=${dene('KeyJ')} C(yedek)=${dene('KeyC')}`);
                I.bindKey('up', 'KeyI'); const z0 = p.pos.z; key('KeyI', true); run(0.5); key('KeyI', false); res.push(`I ile yürüdü=${(z0 - p.pos.z).toFixed(1)}m menü yazısı=${q('#key-help').textContent.slice(0, 40)}`); I.bindKey();
                S.SET.lefty = true; S.applySettings(); const cv = document.getElementById('c'); cv.setPointerCapture = () => {}; const bas = (x, t) => cv.dispatchEvent(new PointerEvent(t, { pointerId: 5, pointerType: 'touch', clientX: x, clientY: innerHeight * 0.6, bubbles: true }));
                bas(innerWidth * 0.8, 'pointerdown'); const joy = document.getElementById('joy').classList.contains('on'); bas(innerWidth * 0.8, 'pointerup'); bas(innerWidth * 0.2, 'pointerdown'); const joy2 = document.getElementById('joy').classList.contains('on'); bas(innerWidth * 0.2, 'pointerup'); const r = document.getElementById('pad').getBoundingClientRect();
                res.push(`solak: sağda kol=${joy} solda kol=${joy2} düğmeler x=${Math.round(r.left)}..${Math.round(r.right)}/${innerWidth}`); S.SET.lefty = false; S.applySettings();
                if (eski === null) localStorage.removeItem('hirhiz3dTus'); else localStorage.setItem('hirhiz3dTus', eski); say(res.join(' · '));
            });
        }
        if (name === 'direksiyon') {   // takılı direksiyon, pedal ve düğme kutusu oyunu oynatmasın; yanlarındaki gerçek kol çalışsın; kaymış çubuk, takılı kalan dokunuş, arkadaki pencere
            const B = (n, on = []) => Array.from({ length: n }, (_, i) => ({ pressed: on.includes(i), value: on.includes(i) ? 1 : 0 })), res = [], set = (g, i, v) => { g.buttons[i].pressed = v; g.buttons[i].value = v ? 1 : 0; };
            const W = { index: 0, id: 'MOZA R3 Base (Vendor: 346e)', connected: true, mapping: '', axes: [0.03, -1, -1, -1, -1, -1], buttons: B(32) }, W2 = { index: 0, id: 'USB Aygıtı (Vendor: 1234)', connected: true, mapping: '', axes: [0, 0, 0, 0, 0, 0], buttons: B(14) };
            const K = { index: 1, id: 'PXN-CB1 (Vendor: 11ff)', connected: true, mapping: '', axes: [0, 0], buttons: B(32, [3, 6, 17]) }, P = { index: 2, id: 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: B(17) }, E = { index: 3, id: 'USB Gamepad (Vendor: 0079)', connected: true, mapping: '', axes: [0.004, 0.004, 0.004, 0.004, 0], buttons: B(12) };
            let L = [W, K]; Object.defineProperty(navigator, 'getGamepads', { value: () => L, configurable: true }); H.setQuality('low');
            const git = (sn, f) => { const x = p.pos.x, z = p.pos.z, y = cam.yaw; f && f(); run(sn); return `${Math.hypot(p.pos.x - x, p.pos.z - z).toFixed(1)}m/${Math.abs(cam.yaw - y).toFixed(2)}`; }, dur = () => { P.axes.fill(0); E.axes.fill(0.004); run(0.6); };
            G.enemies.forEach(e => { e.dead = e.settled = true; }); G.calm = 0; run(0.3);
            res.push(`direksiyon+kutu: ${git(2)} kol=${H.input.pad} kalkan=${H.input.shieldHeld} menü="${H.input.nav}"`);
            L = [W2]; run(0.2); W2.axes.splice(0, 6, 0, -1, -1, -1, -1, -1); res.push(`adsız direksiyon: ${git(2)}`); set(W2, 2, true); run(0.2); set(W2, 2, false); res.push(`düğmesine basınca: ${git(2)} kol=${H.input.pad}`);
            L = [W, K, P]; run(0.2); res.push(`yanında kol: ileri ${git(1, () => { P.axes[1] = -1; })} kol=${H.input.pad} yeri=${H.input.padAt}`); dur();
            P.axes[1] = -0.22; res.push(`kaymış çubuk: ${git(2)}`); dur();
            const Q = { ...P, index: 1, axes: [0, -1, 0, 0], buttons: B(17) }; L = [W, Q]; const ilk = git(1); Q.axes[1] = 0; run(0.6); res.push(`itili bağlanan kol: ${ilk} · bırakıp itince ${git(1, () => { Q.axes[1] = -1; })}`); Q.axes[1] = 0; run(0.6);
            L = [E]; run(0.2); const once = git(1, () => { E.axes[1] = -1; }); dur(); set(E, 1, true); run(0.1); set(E, 1, false); run(0.6); res.push(`düzeni bilinmeyen kol: ${once} · düğmeden sonra ${git(1, () => { E.axes[1] = -1; })}`); dur();
            L = [P]; P.axes[1] = -1; run(0.3); dispatchEvent(new Event('blur')); const hf = document.hasFocus; document.hasFocus = () => false; run(0.8); res.push(`pencere arkada: ${git(1)}`); document.hasFocus = hf; dispatchEvent(new Event('focus')); res.push(`öne gelince: ${git(1)}`); dur();
            L = []; run(0.1); const cv = document.querySelector('canvas'), dok = (t, id, x, y, ilk) => cv.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', isPrimary: ilk, clientX: x, clientY: y, bubbles: true }));
            const w = innerWidth, h = innerHeight; dok('pointerdown', 91, w * 0.2, h * 0.6, true); dok('pointermove', 91, w * 0.2, h * 0.6 - 60, true); res.push(`dokunmatik: ${git(1)}`);   // parmak kalktı ama haber gelmedi
            dok('pointerdown', 92, w * 0.8, h * 0.4, true); dok('pointerup', 92, w * 0.8, h * 0.4, true); run(0.8); res.push(`kalktığı duyulmayan parmak, sonraki dokunuşta: ${git(1)}`); say(res.join(' · '));
        }
        if (name === 'kolgez') {   // kolla ve oklarla menüde gezinme: menü → ayarlar → kaydırma → geri; dükkân sekmesi; duraklatmada ○ devam (gerçek döngüde)
            const btns = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), res = [], $ = s => document.querySelector(s), sec = () => { const e = $('.nav-on'); return e ? e.id || e.dataset.k || e.dataset.tab || e.dataset.l || e.textContent.slice(0, 18) : '-'; };
            Object.defineProperty(navigator, 'getGamepads', { value: () => [{ connected: true, mapping: 'standard', buttons: btns, axes: [0, 0, 0, 0] }], configurable: true });
            const wait = () => new Promise(r => { let n = 4; const f = () => n-- > 0 ? requestAnimationFrame(f) : r(); f(); }), tap = async i => { btns[i].pressed = true; await wait(); btns[i].pressed = false; await wait(); };   // süreyle değil kareyle bekler
            H.setQuality('low'); (async () => {
                H.toMenu(); G.freeze = false; await wait(); await tap(13); res.push('ilk ' + sec()); await tap(12); res.push('yukarı ' + sec()); await tap(12); res.push('yukarı ' + sec()); await tap(15); res.push('sağ ' + sec());
                $('#menu .set-btn').click(); await wait(); res.push('ayarlar açılınca ' + sec()); for (let i = 0; i < 12 && !($('.nav-on') || {}).dataset?.k; i++) await tap(12); const e = $('.nav-on'), v0 = e && e.value; await tap(15); res.push(`${e && e.dataset.k}: ${v0}→${e && e.value}`); await tap(1); res.push('○ ayarlar kapalı=' + $('#settings').hidden);
                $('#menu .shop-btn').click(); await wait(); res.push('dükkân ' + sec()); await tap(15); await tap(0); res.push('sekme=' + $('#shop [data-tab].on').dataset.tab + ' seçili=' + sec()); await tap(1); res.push('○ dükkân kapalı=' + $('#shop').hidden);
                H.startGame(1); await wait(); await tap(9); res.push('start ' + G.state + ' ' + sec()); await tap(13); res.push('aşağı ' + sec()); await tap(1); res.push('○ ' + G.state); say(res.join(' · '));
            })();
        }
        if (name === 'kedi') {   // gizli kediler: yerleri, zeminde ve boşta mı, dokununca sayılıyor mu, saklanıyor mu, yeniden açılınca çıkmıyor mu; hepsi bulununca ödül
            Promise.all([import('./kediler.js?v=1.50'), import('./dukkan.js?v=1.50'), import('./physics.js?v=1.50')]).then(([K, D, F]) => {
                const res = [], eski = localStorage.getItem('hirhiz3dKedi'), lv = G.level.id; localStorage.removeItem('hirhiz3dKedi'); K.loadCats(); H.loadLevel(lv); H.startGame(lv); G.calm = 0; G.enemies.forEach(e => { e.dead = e.settled = true; });
                const L = K.levelCats().slice(); res.push(L.map(c => `${c.id}:${c.kind}(${c.pos.x.toFixed(1)},${c.pos.y.toFixed(1)},${c.pos.z.toFixed(1)}) zemin=${Math.abs(F.groundAt(G.world.solids, c.pos.x, c.pos.z, c.pos.y + 0.2, 0.1) - c.pos.y) < 0.05}`).join(' '));
                const k0 = D.S.earned; L.forEach(c => { p.pos.set(c.home[0], c.home[1] + 0.1, c.home[2] - 0.7);   // siperin öte yüzünden
                     p.vel.set(0, 0, 0); run(0.2); }); run(1.2); res.push(`bulunan=${G.cats()[0]} kasa+${D.S.earned - k0} sahnede kalan=${K.levelCats().length}`);
                H.loadLevel(lv); H.startGame(lv); res.push(`yeniden açılınca=${K.levelCats().length}`);
                const hep = [1, 2, 3, 4, 5, 8, 9, 10, 11].flatMap(n => ['a', 'b', 'c'].map(x => n + x)); localStorage.setItem('hirhiz3dKedi', JSON.stringify(hep.filter(x => x !== lv + 'b'))); K.loadCats(); H.loadLevel(lv); H.startGame(lv); G.enemies.forEach(e => { e.dead = e.settled = true; });
                const son = K.levelCats()[0]; p.pos.set(son.home[0], son.home[1] + 0.1, son.home[2] - 0.7); run(0.3); res.push(`son kedi: ${G.cats().join('/')} altın balyoz=${!!D.S.own['hammer:altin']}`); delete D.S.own['hammer:altin'];
                if (eski === null) localStorage.removeItem('hirhiz3dKedi'); else localStorage.setItem('hirhiz3dKedi', eski); say(res.join(' · '));
            });
        }
        if (name === 'gunluk') {   // günlük görev: gün boyu aynı, kilitli bölüme çıkmaz, şart tutunca ödül ve seri, ertesi gün yenisi, gün atlanınca seri sıfırlanır; resim çizilir
            Promise.all([import('./gunluk.js?v=1.50'), import('./dukkan.js?v=1.50')]).then(([D, S]) => {
                const res = [], eski = localStorage.getItem('hirhiz3dGunluk'), gun = 864e5, t0 = new Date(2026, 11, 20, 12).getTime(); localStorage.removeItem('hirhiz3dGunluk'); let t = t0; D.setClock(() => t);
                const acik = n => n <= 3, a = D.today(acik); t += 6 * 36e5; const b = D.today(acik); res.push(`aynı gün aynı=${a.text === b.text} açık bölüm=${a.lv <= 3}`); const gor = []; for (let i = 0; i < 12; i++) { t = t0 + i * gun; localStorage.removeItem('hirhiz3dGunluk'); gor.push(D.today(() => true).text); } res.push(`12 günde ${new Set(gor).size} farklı görev`); const araba = new Set(), her = new Set(); for (let i = 0; i < 150; i++) { t = t0 + i * gun; localStorage.removeItem('hirhiz3dGunluk'); const q = D.today(() => true); her.add(q.lv); if (q.lv === 12) araba.add(JSON.parse(localStorage.getItem('hirhiz3dGunluk')).kind); } res.push(`bölümler: ${[...her].sort((x, y) => x - y).join(',')} · 12. bölümde: ${[...araba].sort().join(',')}`);
                localStorage.removeItem('hirhiz3dGunluk'); const kur = kind => localStorage.setItem('hirhiz3dGunluk', JSON.stringify({ ...JSON.parse(localStorage.getItem('hirhiz3dGunluk') || '{}'), lv: G.level.id, kind })); t = t0; D.today(() => true); kur('cansiz');
                G.livesLost = 1; const x = D.dailyWon(() => true); G.livesLost = 0; const e0 = S.S.earned, y = D.dailyWon(() => true); res.push(`can kaybıyla: ${x.ok} · cansız: ${y.ok} +${S.S.earned - e0} · ikinci kez=${D.dailyWon(() => true)}`);
                for (const [i, k, s] of [[1, 'topla', () => { G.collect = 10; }], [2, 'kac', () => { G.stats.dodge = 3; }], [3, 'seri', () => { G.stats.slam = 4; }]]) { t = t0 + i * gun; D.today(() => true); kur(k); s(); const r = D.dailyWon(() => true); res.push(`${i + 1}. gün ${k}: ${r.ok} seri=${D.today(() => true).streak}`); }
                t = t0 + 6 * gun; res.push(`gün atlayınca seri=${D.today(() => true).streak}`); D.setCard(D.cardOf(G.level, 2)); const c = D.drawCard(); window.__card = c.toDataURL('image/png'); res.push(`resim=${c.width}x${c.height}`);
                D.setClock(() => Date.now()); if (eski === null) localStorage.removeItem('hirhiz3dGunluk'); else localStorage.setItem('hirhiz3dGunluk', eski); say(res.join(' · '));
            });
        }
        if (name === 'akici') {   // akıcı görüntü: kasınca basamak iner, düzelince çıkar, işe yaramıyorsa geri döner; ayardan kapanır; DÜŞÜK'te uzak binalar çizilmez
            import('./settings.js?v=1.50').then(S => {
                const res = [], W = H.watch; H.setQuality('mid'); res.push('hızlı: ' + W(() => 60, 20)); res.push('20 fps, inince düzelir: ' + W(i => [22, 30, 38, 50, 58][i], 20)); res.push('rahatladı: ' + W(() => 60, 60));
                H.setQuality('mid'); res.push('inmek yaramıyor: ' + W(() => 25, 20)); S.SET.dyn = false; H.setQuality('mid'); res.push('ayar kapalı: ' + W(() => 20, 20)); S.SET.dyn = true;
                const Z = +(new URLSearchParams(location.search).get('z') || 80); p.pos.set(0, 0, Z); cam.target.set(0, 1.6, Z); cam.yaw = 0; run(0.2);
                H.setQuality('mid'); H.calls(); const a = H.calls(); H.setQuality('low'); setTimeout(() => { H.calls(); res.push(`orta ${a} → düşük ${H.calls()}`); H.setQuality('mid'); setTimeout(() => { H.calls(); res.push(`yine orta ${H.calls()}`); H.setQuality('low'); H.calls(); say(res.join(' · ')); }, 250); }, 250);
            });
        }
        if (name === 'cevir') {   // dik telefonda "yan çevir": oyun durur, çevrilince kapanır, "dik oynayacağım" bir daha sormaz (gerçek döngüde, dik ekranda çalıştır)
            import('./settings.js?v=1.50').then(async S => {
                const kare = n => new Promise(r => { const f = () => n-- > 0 ? requestAnimationFrame(f) : r(); f(); }), res = [], t = document.getElementById('turn'); S.SET.portrait = false; H.setQuality('low'); G.freeze = false;
                for (let i = 0; i < 60 && t.hidden; i++) await kare(2); res.push(`dik=${innerHeight > innerWidth} uyarı=${!t.hidden} durum=${G.state}`); document.getElementById('turn-ok').click(); await kare(8); res.push(`dik oyna → uyarı=${!t.hidden} durum=${G.state} saklandı=${JSON.parse(localStorage.getItem('hirhiz3dAyar')).portrait}`); S.setOpt('portrait', false); G.freeze = true; say(res.join(' · '));
            });
        }
        if (name === 'yuvarlan') {   // yuvarlanma: yol, saldırının işlemediği ve işlediği anlar, bekleme, zıplayınca iptal, kolla ve düğmeyle
            const res = [], tap = c => { key(c, true); step(STEP); key(c, false); }, yer = () => { p.pos.set(0, 0, 60); p.vel.set(0, 0, 0); p.facing = Math.PI; p.roll = p.rollCd = p.invuln = 0; cam.yaw = 0; run(0.4); };
            G.enemies.forEach(e => { e.dead = true; });
            import('./player.js?v=1.50').then(P => {
                yer(); const z0 = p.pos.z; tap('KeyQ'); const ilk = p.roll > 0; run(0.1); const hp0 = p.hp; P.hurtPlayer(null); const korundu = p.hp === hp0;
                run(0.32); p.invuln = 0; P.hurtPlayer(null); res.push(`başladı=${ilk} yolda korundu=${korundu} sonunda can=${hp0}→${p.hp}`);
                run(0.6); res.push(`yol=${(z0 - p.pos.z).toFixed(1)}m`);
                p.hp = p.maxHp; yer(); tap('KeyC'); run(0.5); tap('KeyC'); res.push(`beklemede ikinci=${p.roll > 0}`);
                yer(); tap('KeyQ'); run(0.1); tap('Space'); res.push(`zıplayınca roll=${p.roll} vy=${p.vel.y.toFixed(1)}`);
                yer(); document.getElementById('b-roll').dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, pointerType: 'touch', cancelable: true })); step(STEP); res.push(`düğme=${p.roll > 0}`);
                say(res.join(' · '));
            });
        }
        if (name === 'seri') {   // balyoz serisi: üç vuruş art arda, üçüncüsü arkadakine de değer; ara verince baştan başlar
            const res = [], tap = c => { key(c, true); step(STEP); key(c, false); };
            const es = G.enemies.filter(e => !e.dead && e.kind !== 'duran').slice(0, 3); G.enemies.forEach(e => { if (!es.includes(e)) e.dead = true; });
            p.pos.set(0, 0, 60); p.facing = Math.PI; cam.yaw = 0; run(0.3);
            const koy = () => es.forEach((e, i) => { e.pos.set([0, 1.2, 0][i], 0, 60 + [-1.6, -1, 1.8][i]); e.vel && e.vel.set(0, 0, 0); });
            es.forEach(e => { e.hp = 20; e.cd = 99; }); const hp = () => es.map(e => e.hp).join('/'); res.push('başta ' + hp());
            for (let n = 0; n < 3; n++) { koy(); tap('KeyF'); const c = p.combo; for (let i = 0; i < 60 && p.swing > 0; i++) { koy(); step(STEP); } res.push(`${c + 1}. vuruş → ${hp()}`); }
            run(0.6); tap('KeyF'); res.push(`ara verince seri=${p.combo + 1}`); run(0.2); tap('KeyF'); run(0.35); res.push(`vuruş sürerken basınca seri=${p.combo + 1}`);
            render(); say(res.join(' · '));
        }
        if (name === 'saydam') {   // kamerayla karakter arasındaki tuğla / raf saydam mı, uzaklaşınca eski malzemesine dönüyor mu
            const W = G.world, res = [];
            for (const tur of ['brick', 'shelf']) {
                const a = W.solids.find(a => a.type === tur && a.active && a.mesh && a.mesh.isMesh && a.min.z < 60); if (!a) { res.push(tur + '=yok'); continue; }
                const m0 = a.mesh.material, at = z => { p.pos.set((a.min.x + a.max.x) / 2, 0, z); p.vel.set(0, 0, 0); cam.yaw = 0; cam.pitch = 0.32; cam.dist = 7.2; cam.target.copy(p.pos).setY(1.6); updateCamera(0.0001); };
                at(a.min.z - 2.2); const ghost = a.mesh.material !== m0 && a.mesh.material.transparent; render(); at(a.max.z + 20); res.push(`${tur}: arada saydam=${ghost} uzakta eski malzeme=${a.mesh.material === m0}`);
            }
            say(res.join(' · '));
        }
        if (name === 'calls') { run(0.5); const r = []; for (const z of [7, -40, -100, -170]) { p.pos.set(0, 0, z); cam.target.set(0, 1.6, z); run(0.3); r.push(z + ':' + H.calls()); } say(r.join(' ')); }
        if (name === 'pit') {
            p.pos.set(0, 0, -34); cam.yaw = 0; key('KeyW', true); run(1.4); key('KeyW', false); run(0.8);
            say(`can=${p.hp} z=${p.pos.z.toFixed(1)} y=${p.pos.y.toFixed(1)}`);
        }
    } catch (e) { say('HATA: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
}
// Çizim sayısı: ?test=calls
export function calls(r) { return r.info.render.calls; }
