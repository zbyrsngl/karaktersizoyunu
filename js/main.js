// Başlangıç: bütün dosyalar yüklendikten sonra olay dinleyicileri kurulur, açılış sahnesi başlar
// (index.html bu dosyaları sırayla yükler; tanımlar paylaşılır, yükleme anında çalışan kod main.js'tedir)

// Sürüm kontrolü: telefon index.html'i bir süre önbellekte tutar; yeni sürüm yayındaysa sayfayı yeni adresle bir kez
// yeniden aç (3D'deki gibi). Sürüm bu dosyanın ?v= numarasıdır; dosyalar değişince version.txt ve bütün ?v= birlikte artırılır.
const VER = ((document.currentScript && document.currentScript.src.match(/[?&]v=([\d.]+)/)) || [])[1] || '';
(() => {
    const el = document.createElement('div');
    el.id = 'ver'; el.textContent = VER ? 'v' + VER : '';
    $('overlay-screen').appendChild(el);   // açılış ekranının köşesinde: telefonda yeni sürümün yüklendiği buradan görülür
    const Q = new URLSearchParams(location.search);
    if (!VER || location.protocol === 'file:') return;
    fetch('version.txt?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(v => {
        v = v.trim();
        if (/^\d+(\.\d+)*$/.test(v) && v !== VER && Q.get('r') !== v) { Q.set('r', v); location.replace(location.pathname + '?' + Q); }
    }).catch(() => {});
})();

document.querySelectorAll('.lang-btn[data-lang]').forEach(b => b.addEventListener('click', () => applyLang(b.dataset.lang)));
applyLang(lang);
updateBestUi();
$('pause-btn').addEventListener('click', () => { if(userPaused) goFullscreenLandscape(); setUserPause(!userPaused); });
$('restart-btn').addEventListener('click', restartFromPause);
// Başka sekmeye geçince oyun kendiliğinden durur
document.addEventListener('visibilitychange', () => {
    if(document.hidden) { setUserPause(true); saveBest(); releaseKeys(); $('intro-music').pause(); if(audioCtx) audioCtx.suspend(); }
    else { wakeAudio(); if(introRAF && $('sound-btn') && $('sound-btn').dataset.on) $('intro-music').play().catch(() => {}); }
});
// iPhone sesi telefon görüşmesi / uygulama değişimi sonrası kapatır ve ancak dokunuşla açtırır
window.addEventListener('pointerdown', wakeAudio, true);
// Pencere odağını kaybedince tuşun bırakıldığı haberi gelmez: karakter kendi kendine yürümesin
function releaseKeys() { keys.a = keys.d = keys.s = keys.w = false; releaseJump(); }
window.addEventListener('blur', releaseKeys);
// Tıklanan düğme odakta kalmasın: yoksa Boşluk (zıpla) o düğmeye yeniden basar
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if(b && gameStarted) b.blur(); });

window.onkeydown = e => {
    if(e.target && e.target.tagName === 'INPUT') return;   // sıralamaya isim yazılırken oyun tuşları çalışmaz
    let k = e.key.toLowerCase();
    if(rankingOpen()) { if(e.key === 'Escape') closeRanking(); return; }
    if(achOpen()) { if(e.key === 'Escape' || e.key === 'Enter') closeAch(); return; }
    if(story) { storyKey(e); return; }
    if(levelSelectOpen()) { if(e.key === 'Escape') closeLevelSelect(); return; }
    if($('howto').style.display === 'flex') { if(e.key === 'Escape' || e.key === 'Enter') closeHowto(); return; }
    if(pz && gameStarted && !levelCompleted && !paused) { puzzleKey(e); return; }   // 7. bölüm bulmacası
    if(e.key === 'Escape' || k === 'p') { setUserPause(!userPaused); return; }
    if(userPaused) { if(k === 'r') restartFromPause(); return; }
    if(k==='a' || e.key==='ArrowLeft') keys.a=true; if(k==='d' || e.key==='ArrowRight') keys.d=true; if(k==='s' || e.key==='ArrowDown') keys.s=true;
    if(k==='w' || e.key==='ArrowUp') keys.w=true;
    if(e.key===' ' && !e.repeat) { jumpHeld = true; jump(); } if(e.key==='Enter') shoot(); if(k==='f' && !e.repeat) hammer();
};
window.onkeyup = e => {
    if(e.target && e.target.tagName === 'INPUT') return;
    let k = e.key.toLowerCase();
    if(e.key === ' ') releaseJump();
    if(k==='a' || e.key==='ArrowLeft') keys.a=false; if(k==='d' || e.key==='ArrowRight') keys.d=false; if(k==='s' || e.key==='ArrowDown') keys.s=false;
    if(k==='w' || e.key==='ArrowUp') keys.w=false;
};
resizeIntro();
window.addEventListener('resize', () => { if (introRAF) resizeIntro(); if (story) resizeStory(); });
$('story').addEventListener('pointerdown', e => { if (e.target.id !== 'story-skip') storyNext(); });
$('story-skip').addEventListener('click', endStory);
introRAF = requestAnimationFrame(introLoop);
$('sound-btn').addEventListener('click', () => setIntroSound(!$('sound-btn').dataset.on));
$('overlay-screen').addEventListener('pointerdown', e => {
    const b = $('sound-btn');
    // Düğmelere (BÖLÜM SEÇ, NASIL OYNANIR, dil, ses) basınca ses kendiliğinden açılmaz; sadece boş alana dokununca açılır
    if (!b || b.dataset.touched || e.target.closest('button')) return;
    b.dataset.touched = '1';
    setIntroSound(true);
});
$('howto-btn').addEventListener('click', () => openHowto(false));
$('levels-btn').addEventListener('click', openLevelSelect);
$('levels').addEventListener('click', e => { if (e.target === $('levels')) closeLevelSelect(); });
$('rank-btn').addEventListener('click', openRanking);   // dünya sıralaması (js/leaderboard.js)
$('ranks').addEventListener('click', e => { if (e.target === $('ranks')) closeRanking(); });
renderRankBtn();
$('ach-btn').addEventListener('click', openAch);   // başarımlar (js/achievements.js)
$('ach').addEventListener('click', e => { if (e.target === $('ach')) closeAch(); });
renderAchBtn();
$('rush-btn').addEventListener('click', () => { initAudio(); startRush(); });   // canavar koşusu (js/rush.js)
renderRushBtn();
document.querySelectorAll('.lang-btn[data-lang]').forEach(b => b.addEventListener('click', () => { renderAchBtn(); renderRushBtn(); }));
renderLevelSelect();
$('help-btn').addEventListener('click', () => openHowto(false));
$('howto').addEventListener('click', e => { if (e.target === $('howto')) closeHowto(); });   // panelin dışına tıklayınca kapanır
renderHowto();
$('start-button').onclick = () => {
    startLevelChoice = 1;
    initAudio();
    goFullscreenLandscape();
    if (!howtoSeen()) openHowto(true);   // ilk kez oynayana önce kurallar
    else startGame();
};
joyWrap.addEventListener('pointerdown', e => {
    e.preventDefault();
    joyPointer = e.pointerId;
    joyWrap.setPointerCapture(e.pointerId);
    joyMove(e);
});
joyWrap.addEventListener('pointermove', e => { if (e.pointerId === joyPointer) joyMove(e); });
joyWrap.addEventListener('pointerup', joyEnd);
joyWrap.addEventListener('pointercancel', joyEnd);

$('jump-btn').addEventListener('pointerdown', e => { e.preventDefault(); jumpHeld = true; $('jump-btn').setPointerCapture(e.pointerId); jump(); });
['pointerup', 'pointercancel'].forEach(ev => $('jump-btn').addEventListener(ev, releaseJump));
$('shoot-btn').addEventListener('pointerdown', e => { e.preventDefault(); shoot(); });
$('hammer-btn').addEventListener('pointerdown', e => { e.preventDefault(); hammer(); });
// Kalkan: buton basılı tutulduğu sürece kalkık kalır
$('shield-btn').addEventListener('pointerdown', e => { e.preventDefault(); shieldHeld = true; $('shield-btn').setPointerCapture(e.pointerId); });
['pointerup', 'pointercancel'].forEach(ev => $('shield-btn').addEventListener(ev, () => { shieldHeld = false; }));

window.onresize = () => {
    const oldHeight = height;
    resizeCanvas();
    if(!gameStarted || oldHeight === undefined) return;
    // Dünya ekranın altına hizalı; yükseklik değişince her şeyi aynı miktarda kaydır
    const dy = height - oldHeight;
    if(dy === 0) return;
    [platforms, items, enemies, projectiles, playerProjectiles, particles, bricks, debris, flyers].forEach(list => list.forEach(o => o.y += dy));
    player.y += dy;
    if(boss) boss.y += dy;
};
// iPhone ekran dönünce yeni ölçüyü geç verir: dönüş bittikten sonra bir kez daha ölç
window.addEventListener('orientationchange', () => setTimeout(() => window.dispatchEvent(new Event('resize')), 350));
