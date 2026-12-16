// Oyun döngüsü: güncelleme, sabit adımlı döngü, duraklatma, oyunu başlatma, ekran boyutu
// (index.html bu dosyaları sırayla yükler; tanımlar paylaşılır, yükleme anında çalışan kod main.js'tedir)

function update() {
    if(!gameStarted || paused || userPaused) return;
    if(!levelCompleted && !levelEnding && !player.isDying) levelStats.frames++;   // karnedeki süre
    if(rush) rushTick();   // canavar koşusunun süresi (js/rush.js)
    if(isPuzzle()) return;   // 7. bölüm: bulmaca HTML'de, oyun döngüsü beklemede
    if(isFlight()) { updateFlight(); return; }
    if(camShake > 0) camShake--;
    if(hitStop > 0) { hitStop--; return; }   // vuruş donması: ekran çizilir, oyun bekler

    if(!player.isDying) {
        let moveDir = (keys.a ? -1 : (keys.d ? 1 : joyDir));
        player.shield = keys.s || shieldHeld;
        if(player.invuln > 0) player.invuln--;
        if(player.slow > 0) player.slow--;   // 1. bölüm: TOMA'nın gaz bulutu yavaşlatır
        if(player.knock > 0) { player.knock--; player.vx *= 0.9; }   // vurulunca kısa süre geri savrulur
        else player.vx = moveDir ? moveDir * player.speed * (player.shield ? 0.5 : 1) * (power.speed > 0 ? 1.6 : 1) * (player.slow > 0 ? 0.5 : 1) : player.vx * 0.85;   // kalkanla yavaş, hız gücüyle hızlı
        if(moveDir) player.dir = moveDir;
        // Adım hızı yürüme hızına bağlı: ayaklar yerde kaymaz
        if(player.grounded) player.legCycle += Math.abs(player.vx) * 0.06;

        // İnerken yerçekimi daha güçlü (tok iniş), tepede tuş basılıyken yarım (kontrol kolay), düşüş hızının sınırı var
        let g = player.vy > 0 ? GRAVITY * FALL_MULT : GRAVITY;
        if(jumpHeld && Math.abs(player.vy) < APEX_THRESHOLD) g *= APEX_HANG;
        player.vy = Math.min(player.vy + g, MAX_FALL);
        player.x += player.vx;
        player.y += player.vy;

        // Harita sınırları: zeminin dışına çıkılmasın
        player.x = Math.max(0, Math.min(player.x, WORLD_WIDTH - player.w));
        // Bir şekilde aşağı düşülürse öl
        if(player.y > height + 200) fallIntoPit();   // çukura düşen bir can kaybeder, son zemine döner

        if(player.mouthOpen > 0) player.mouthOpen -= 0.05;
        updateHammer();

        const wasGrounded = player.grounded, fallVy = player.vy;
        player.grounded = false;
        for(let p of platforms) {
            if (player.x + player.w * 0.2 < p.x + p.w && player.x + player.w * 0.8 > p.x &&
                player.y + player.h > p.y && player.y + player.h < p.y + p.h + player.vy + 10 && player.vy >= 0) {
                player.y = p.y - player.h; player.vy = 0; player.grounded = true;
                // Ayakların tamamı zemindeyse burayı güvenli nokta say
                if(player.x >= p.x && player.x + player.w <= p.x + p.w) { player.safePlat = p; player.safeOff = player.x - p.x; }
            } else if (p.h < 100 && player.vy < 0 && player.x + 30 < p.x + p.w && player.x + player.w - 30 > p.x &&
                       player.y < p.y + p.h && player.y - player.vy >= p.y + p.h - 2) {
                // Köşe düzeltmesi: rafın kenarına birkaç piksel değdiyse kafa çarpmaz, yana kayıp geçer
                const fromRight = (p.x + p.w) - (player.x + 30), fromLeft = (player.x + player.w - 30) - p.x;
                if(fromRight <= CORNER_NUDGE && fromRight < fromLeft) { player.x += fromRight + 1; continue; }
                if(fromLeft <= CORNER_NUDGE) { player.x -= fromLeft + 1; continue; }
                // Tuğla rafa alttan kafa attı: yukarı çıkamaz
                player.y = p.y + p.h; player.vy = 2; player.jumping = false;
            }
        }
        collideBricks();
        if(!wasGrounded && player.grounded && fallVy > 6) onLand(fallVy);   // iniş tozu + ezilme
        if(player.squash) { player.squash *= 0.78; if(Math.abs(player.squash) < 0.01) player.squash = 0; }
        updateJumpAssist();
    } else {
        player.y += 2; player.deathAngle += 0.05; player.opacity -= 0.01;
    }

    particles.forEach(p => { p.x += p.vx; p.y += p.vy; p.life -= (1/60); });
    particles = particles.filter(p => p.life > 0);
    updateFx();   // piksel efektleri (js/pixelfx.js)
    camX = player.x - width/2;

    items.forEach(it => {
        if(!it.collected && !(it.rise > 0) && Math.hypot(player.x + player.w/2 - it.x, player.y + player.h/2 - it.y) < 100) {
            it.collected = true;
            spawnFx('collect', it.x, it.y + 40, 2);   // alınca parıltı (pixelfx)
            if(it.power) { grantPower(it.power, it.x, it.y); addScore(1000); $('score').innerText = score; return; }
            if(pickupChapterItem(it)) return;
            addScore(5000); 
            $('score').innerText = score;
            $('sfx-pickup').currentTime = 0; $('sfx-pickup').play().catch(()=>{});
            if(LEVELS[currentLevel].item === 'tape') playSfx('sifirla', { vol: 0.6 });   // 3. bölüm: kaset alınınca sayaç sıfırlanır
            player.mouthOpen = 1.0;
            createParticle(it.x, it.y, pickupText(), "#22c55e", 0.8);
        }
    });

    enemies.forEach(en => {
        if(en.hurt > 0) en.hurt--;
        if(en.dead) {
            if(en.deathT < DEATH_FRAMES) en.deathT++;
            if(en.kvx) { en.x += en.kvx; en.kvx *= 0.82; if(Math.abs(en.kvx) < 0.3) en.kvx = 0; }   // darbeyle geri savrulma
            if(enemyLeaves(en)) { en.dir = en.fallDir; en.walkCycle += 0.4; en.lastSpeed = 5; }   // bavuluyla yürüyüp gider
            return;
        }
        if(en.kind === 'duran') return;   // 1. bölüm: Duran Adam kıpırdamaz
        if(en.kind === 'riot') { updateRiot(en); enemyContact(en); return; }
        if(en.kind === 'sniper') { updateSniper(en); enemyContact(en); return; }
        if(en.kind === 'tank') { updateTank(en); enemyContact(en); return; }
        if(en.kind === 'gas') { updateGas(en); enemyContact(en); return; }
        if(en.kind === 'civil') { updateCivil(en); return; }   // siviller zararsız

        // --- Düşman hareketi (tabancalı polis) ---
        const PATROL_RANGE = 250, CHASE_RANGE = 400, CHASE_DIST = 700;
        const enCenter = en.x + en.w / 2, plCenter = player.x + player.w / 2;
        const distToPlayer = plCenter - enCenter;
        let speed = en.speed;
        if(!player.isDying && Math.abs(distToPlayer) < CHASE_DIST) {
            // Oyuncu yakında: ona doğru yürü (ama bölgesinden fazla uzaklaşma)
            en.dir = Math.sign(distToPlayer) || en.dir;
            speed *= 1.4;
            if(Math.abs(en.x + en.dir * speed - en.homeX) > CHASE_RANGE) speed = 0;
            if(Math.abs(distToPlayer) < 20) speed = 0; // Tam üstündeyken titreme olmasın
        } else {
            // Devriye: bölge sınırına gelince geri dön
            if(en.x - en.homeX > PATROL_RANGE) en.dir = -1;
            else if(en.x - en.homeX < -PATROL_RANGE) en.dir = 1;
        }
        en.x += en.dir * speed;
        en.x = Math.max(0, Math.min(en.x, WORLD_WIDTH - en.w));
        en.walkCycle += speed * 0.08;   // Adım hızı yürüme hızına bağlı
        en.lastSpeed = speed;           // Çizimde "yürüyor mu / duruyor mu" için

        // Polis: oyuncu yakındaysa ve ona dönükse nişan alır, ardından ateş eder
        const toPlayer = (player.x + player.w / 2) - (en.x + en.w / 2);
        const near = !player.isDying && Math.abs(toPlayer) < 900;
        const facing = Math.sign(toPlayer) === en.dir;
        en.aim += ((near && facing ? 1 : 0) - en.aim) * 0.12;
        if(en.flash > 0) en.flash--;
        if(near && ++en.timer > en.interval && en.aim > 0.8) {
            en.timer = 0;
            en.flash = 6;
            projectiles.push({ type: 'bullet', x: en.x + en.w / 2 + en.dir * 60, y: en.y + 57,
                               vx: en.dir * 11, vy: 0, active: true, life: 140, angle: 0, skin: en.skin ? 'slogan' : null });
            const pan = (en.x + en.w / 2 - camX - width / 2) / (width / 2);
            if(en.skin) playSfx('hit', { rate: 1.6, vol: 0.3, pan });   // Gezi: slogan atar
            else playGunshot(pan, Math.max(0.15, 0.6 - Math.abs(toPlayer) / 2000));
        }
        enemyContact(en);
    });

    playerProjectiles.forEach(p => {
        p.x += p.vx; p.vy += GRAVITY * 0.4; p.y += p.vy; p.angle += 0.2; p.life--;
        if(bribeHitsBrick(p)) return;
        enemies.forEach(en => {
            if(!en.dead && p.active && p.x > en.x && p.x < en.x + en.w && p.y > en.y && p.y < en.y + en.h) {
                if(LEVELS[currentLevel].noBribe) { p.active = false; refuseBribe(en, p); }   // 1. bölüm: "Biz rüşvet almayız!"
                else if(en.kind === 'riot' && p.vx * en.dir < 0 && en.atk !== 'rest') riotBlock(p);   // kalkana önden çarptı (soluklanırken kalkan aşağıda)
                else { p.active = false; killEnemy(en); }
            }
        });
        if(boss && !boss.dying && p.active && p.x > boss.x + 40 && p.x < boss.x + boss.w - 40 && p.y > boss.y && p.y < boss.y + boss.h) {
            p.active = false;
            if(bossShielded(boss)) bossArmor(p.x, p.y); else damageBoss(1);   // zırhlı canavar: yalnızca üstüne zıplanınca
        }
    });
    playerProjectiles = playerProjectiles.filter(p => p.active && p.life > 0);

    projectiles.forEach(p => {
        p.x += p.vx;
        if(PROJECTILES[p.type]) { PROJECTILES[p.type][0](p); return; }   // bölüme özel mermiler (ör. gezi.js)
        if(p.type === 'fire') { updateFire(p); return; }
        if(p.type === 'wave') { updateWave(p); return; }
        if(p.type === 'dollar1') { updateOneDollar(p); return; }
        if(p.type === 'bullet') updateBullet(p);
        if(p.type === 'gas') updateGasShell(p);
    });
    projectiles = projectiles.filter(p => p.active && p.life > 0);
    updateBoss();
    updateGate();
    updateOutro();
    updateSeloCell();   // 9. bölüm: Selo'nun hücre sahnesi
    updateGrannies();
    updatePowers();
    updateChapter();
    updateBricks();
    checkBest();
}

// Sabit adımlı döngü: oyun mantığı her ekranda saniyede 60 kez çalışır
// (120 Hz ekranlarda oyun hızlanmaz, 30 Hz'de yavaşlamaz)
const STEP = 1000 / 60;
let lastTime = null, accumulator = 0;
function loop(now) {
    if(lastTime === null) lastTime = now;
    // Sekme arka plandayken biriken süreyi sınırla (geri dönünce ışınlanma olmasın)
    const frameMs = now - lastTime;
    accumulator += Math.min(frameMs, 250);
    lastTime = now;
    qualityWatch(frameMs);   // ilk 10 sn kasıyorsa grafik ayarı önerisi
    const t0 = fpsMeter ? performance.now() : 0;
    while(accumulator >= STEP) { update(); accumulator -= STEP; }
    const t1 = fpsMeter ? performance.now() : 0;
    draw();
    if(fpsMeter) fpsSample(frameMs, t1 - t0, performance.now() - t1);
    requestAnimationFrame(loop);
}

// Performans göstergesi: adrese ?fps=1 eklenince sol altta çıkar (telefonda takılma ölçmek için).
// FPS, kare süresi (ort. / en kötü %5), oyun mantığı ve çizim süresi (ms). Saniyede bir yenilenir.
const fpsMeter = /[?&]fps=1/.test(location.search) ? { frames: [], upd: 0, drw: 0, last: 0, el: null } : null;
function fpsSample(frameMs, updMs, drawMs) {
    const m = fpsMeter;
    if(!m.el) {
        m.el = document.createElement('div');
        m.el.style.cssText = 'position:fixed;left:6px;bottom:6px;z-index:9999;background:rgba(0,0,0,.75);color:#4ade80;font:12px monospace;padding:4px 6px;border-radius:4px;pointer-events:none;white-space:pre';
        document.body.appendChild(m.el);
    }
    if(frameMs > 0 && frameMs < 1000) m.frames.push(frameMs);
    m.upd += updMs; m.drw += drawMs;
    const now = performance.now();
    if(now - m.last < 1000 || !m.frames.length) return;
    const n = m.frames.length, avg = m.frames.reduce((a, b) => a + b, 0) / n;
    const p95 = m.frames.slice().sort((a, b) => a - b)[Math.floor(n * 0.95)];
    m.el.textContent = `FPS ${(1000 / avg).toFixed(0)}  kare ${avg.toFixed(1)}ms  kötü ${p95.toFixed(1)}ms\nmantık ${(m.upd / n).toFixed(1)}ms  çizim ${(m.drw / n).toFixed(1)}ms  ${canvas.width}x${canvas.height}`;
    m.frames = []; m.upd = 0; m.drw = 0; m.last = now;
}

// --- DURAKLATMA ---
function setUserPause(on) {
    if(!gameStarted || paused || levelCompleted) on = false;   // bölüm sonu ekranındayken duraklatma yok
    if(userPaused === on) return;
    userPaused = on;
    keys.a = keys.d = keys.s = keys.w = false; shieldHeld = false;
    const m = $('bg-music');
    if(on) m.pause(); else m.play().catch(()=>{});
    $('pause-btn').textContent = on ? '▶' : '⏸';
    $('restart-btn').style.display = on ? 'block' : 'none';
}
// Duraklatma menüsünden bölümü baştan başlat: puan bölüm başındaki hâline döner, kontrol noktaları silinir
function restartFromPause() {
    if(!userPaused || player.isDying || levelEnding || levelCompleted) return;   // ölüm sonrası kendi yeniden başlatması var
    setUserPause(false);
    if(rush) { rush.lost += levelStats.lost; rushLoad(); return; }   // canavar koşusu: aynı canavar baştan
    score = levelStartScore; $('score').innerText = score;
    goToLevel(currentLevel);   // hikâye zaten görüldü: doğrudan bölüm kurulur, karne sıfırlanır
}

let startLevelChoice = 1;   // bölüm seçme ekranından seçilen bölüm
function startGame(n = startLevelChoice) {
    if (!storyDone[n]) { playStory(n, () => startGame(n)); return; }   // önce bölümün hikâyesi
    initAudio();   // tarayıcılar sesi ancak bir tıklamayla başlatmaya izin verir
    removeIntro();
    $('overlay-screen').style.display = 'none';
    gameStarted = true;
    document.body.classList.add('playing');
    $('pause-btn').style.display = 'block';
    $('help-btn').style.display = 'block';
    resizeCanvas();
    goToLevel(n);
    requestAnimationFrame(loop);
    const bgMusic = $('bg-music');
    bgMusic.volume = 0.1; bgMusic.play().catch(()=>{});
}
// Canvas'ı ekranın gerçek piksel yoğunluğuna göre boyutlandır (Retina/telefonlarda net görüntü).
// Küçük ekranlarda (yan tutulan telefon) dünya küçültülerek çizilir: oyun en az MIN_VIEW_H x MIN_VIEW_W
// birimlik bir alan görür, böylece 180 birim boyundaki oyuncu ekranın yarısını kaplamaz.
// width/height oyun birimidir; ölçekleme setTransform ile yapılır.
const MIN_VIEW_H = 620, MIN_VIEW_W = 960;
let viewScale = 1;
function resizeCanvas() {
    const dpr = qualityDpr();   // grafik ayarına göre 1 / 1,5 / 2 ile sınırlı (3x ekranda 9 kat piksel çizilirdi; js/quality.js)
    const cssW = window.innerWidth, cssH = window.innerHeight;
    viewScale = Math.min(1, cssH / MIN_VIEW_H, cssW / MIN_VIEW_W);
    width = cssW / viewScale;
    height = cssH / viewScale;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';
    ctx.setTransform(dpr * viewScale, 0, 0, dpr * viewScale, 0, 0);
}

// Telefonda oyunu tam ekran ve yatay aç (tarayıcı çubukları ekranı yemesin). Desteklenmiyorsa sessizce geçer.
function goFullscreenLandscape() {
    if (!matchMedia('(pointer: coarse)').matches) return;
    const el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req || document.fullscreenElement || document.webkitFullscreenElement) return;
    try {
        const p = req.call(el, { navigationUI: 'hide' });
        const lock = () => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} };
        if (p && p.then) p.then(lock).catch(() => {}); else lock();
    } catch (e) {}
}
