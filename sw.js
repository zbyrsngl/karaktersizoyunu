// Service worker: oyun internetsiz de açılsın, ikinci açılış hızlı olsun.
//  • Sayfa (index.html): önce internet (yeni sürüm hemen gelir), internet yoksa saklanan kopya
//  • Diğer dosyalar: önce saklanan kopya. Kod dosyaları ?v= taşıdığı için yeni sürüm hep yeni adrestir, eskisi gösterilmez
//  • version.txt, dünya sıralaması ve iki kişilik oyun sunucusu: hiç saklanmaz
// VERSION, CORE ve MEDIA'yı elle değiştirme: node tools/surum.js yazar.
const VERSION = '56-39';
const CORE = [
    './',
    '3d/',
    'manifest.webmanifest',
    'css/style.css?v=56',
    'js/i18n.js?v=56',
    'js/bgtext.js?v=56',
    'js/core.js?v=56',
    'js/difficulty.js?v=56',
    'js/audio.js?v=56',
    'js/fx_sheets.js?v=56',
    'js/pixelfx.js?v=56',
    'js/render.js?v=56',
    'js/player.js?v=56',
    'js/enemies.js?v=56',
    'js/bosses.js?v=56',
    'js/grannies.js?v=56',
    'js/boss_outro.js?v=56',
    'js/boss_feto.js?v=56',
    'js/powerups.js?v=56',
    'js/score.js?v=56',
    'js/levels.js?v=56',
    'js/chapters.js?v=56',
    'js/chapter_bg.js?v=56',
    'js/boss_kasa.js?v=56',
    'js/boss_darbetank.js?v=56',
    'js/boss_bylock.js?v=56',
    'js/bricks.js?v=56',
    'js/flight.js?v=56',
    'js/quality.js?v=56',
    'js/game.js?v=56',
    'js/intro.js?v=56',
    'js/howto.js?v=56',
    'js/story_faces.js?v=56',
    'js/story_scenes.js?v=56',
    'js/story_text.js?v=56',
    'js/story.js?v=56',
    'js/story_chapters.js?v=56',
    'js/selo.js?v=56',
    'js/newsbg.js?v=56',
    'js/ekrem.js?v=56',
    'js/gezi.js?v=56',
    'js/saygili.js?v=56',
    'js/temmuz.js?v=56',
    'js/feto_son.js?v=56',
    'js/report.js?v=56',
    'js/achievements.js?v=56',
    'js/rush.js?v=56',
    'js/lb_url.js?v=56',
    'js/leaderboard.js?v=56',
    'js/puzzle.js?v=56',
    'js/levelselect.js?v=56',
    'js/input.js?v=56',
    'js/gamepad.js?v=56',
    'js/main.js?v=56',
    'js/pwa.js?v=56',
    '3d/style.css?v=39',
    '3d/js/boot.js?v=39',
    '3d/js/story3d_shim.js?v=39',
    '3d/js/story2d.js?v=39',
    '3d/js/story3d_patch.js?v=39',
    '3d/js/main.js?v=39',
    '3d/js/abiler.js?v=39',
    '3d/js/achievements.js?v=39',
    '3d/js/audio.js?v=39',
    '3d/js/bossrush.js?v=39',
    '3d/js/boss_core.js?v=39',
    '3d/js/boss_darbetank.js?v=39',
    '3d/js/boss_feto.js?v=39',
    '3d/js/boss_human.js?v=39',
    '3d/js/boss_kasa.js?v=39',
    '3d/js/boss_saygili.js?v=39',
    '3d/js/boss_toma.js?v=39',
    '3d/js/decor.js?v=39',
    '3d/js/enemies.js?v=39',
    '3d/js/flight.js?v=39',
    '3d/js/flight_fx.js?v=39',
    '3d/js/fx.js?v=39',
    '3d/js/gezi.js?v=39',
    '3d/js/gorilla.js?v=39',
    '3d/js/grenade.js?v=39',
    '3d/js/hazards.js?v=39',
    '3d/js/i18n.js?v=39',
    '3d/js/input.js?v=39',
    '3d/js/leaderboard.js?v=39',
    '3d/js/level1.js?v=39',
    '3d/js/level10.js?v=39',
    '3d/js/level2.js?v=39',
    '3d/js/level3.js?v=39',
    '3d/js/level4.js?v=39',
    '3d/js/level5.js?v=39',
    '3d/js/level6.js?v=39',
    '3d/js/level7.js?v=39',
    '3d/js/level8.js?v=39',
    '3d/js/level9.js?v=39',
    '3d/js/levelscenes.js?v=39',
    '3d/js/models.js?v=39',
    '3d/js/net.js?v=39',
    '3d/js/outro.js?v=39',
    '3d/js/physics.js?v=39',
    '3d/js/player.js?v=39',
    '3d/js/police.js?v=39',
    '3d/js/powerups.js?v=39',
    '3d/js/puzzle.js?v=39',
    '3d/js/soldiers.js?v=39',
    '3d/js/state.js?v=39',
    '3d/js/story3d.js?v=39',
    '3d/js/streets.js?v=39',
    '3d/js/tanks.js?v=39',
    '3d/js/terrorists.js?v=39',
    '3d/js/util.js?v=39',
    '3d/js/world.js?v=39',
    '3d/vendor/three.module.min.js',
    'recep.jpg',
    'explosion.wav',
    'pickupCoin.wav',
    'resimler/4lucete.png',
    'resimler/cengiz.png',
    'resimler/sarraf.png',
    'resimler/sonpeygamber.png',
    'resimler/sonpeygamber_yuz.png',
    'resimler/yalarim.png',
    'resimler/fx/block.png?v=42',
    'resimler/fx/boom.png?v=42',
    'resimler/fx/collect.png?v=42',
    'resimler/fx/confetti.png?v=42',
    'resimler/fx/hit.png?v=42',
    'resimler/fx/poof.png?v=42',
    'resimler/fx/pow.png?v=42',
    'resimler/ikon/icon-192.png'
];
const MEDIA = [
    'sfx/uufff.mp3',
    'sfx/kadin_cry.mp3',
    'sfx/feto2_greet.mp3',
    'sfx/gotununkili.mp3',
    'sfx/yalarim.mp3',
    'sfx/milletinminakoycaz.mp3',
    'sfx/sifirla.mp3',
    'sfx/hasret.mp3',
    'sfx/savci.mp3',
    'sfx/sonpeygamber.mp3',
    'sfx/lutuf.mp3',
    'sfx/hashasi.mp3',
    'sfx/selo_giris.mp3',
    'sfx/saygili_giris.mp3',
    'sfx/saygili_namus.mp3',
    'sfx/ekrem_guzel.mp3',
    'sfx/ekrem_aday.mp3',
    'sfx/ahh.mp3',
    'chiptune_level1.mp3',
    'bozkir_dortnal.mp3',
    'chiptune_level3.mp3',
    'intro_title.mp3',
    'sfx/hit1.mp3',
    'sfx/hit2.mp3',
    'sfx/hit3.mp3',
    'sfx/hit4.mp3',
    'sfx/hit5.mp3',
    'sfx/kadin_ah.mp3',
    'sfx/makara_giris.mp3',
    'sfx/bismillah.mp3'
];
const CACHE = 'hirhiz-' + VERSION;

self.addEventListener('install', e => {
    // no-cache: tarayıcının 10 dakikalık önbelleğinden eski dosya gelmesin (değişmeyen dosya yeniden inmez, 304)
    e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
    e.waitUntil((async () => {
        for (const k of await caches.keys()) if (k.startsWith('hirhiz-') && k !== CACHE) await caches.delete(k);
        await self.clients.claim();
    })());
});
// Sayfa oyunu açtıktan sonra ister (js/pwa.js): sesler birer birer, olmayanlar indirilir
self.addEventListener('message', e => {
    if (e.data !== 'media') return;
    e.waitUntil((async () => {
        const c = await caches.open(CACHE);
        for (const u of MEDIA) if (!await c.match(u)) try { await c.add(u); } catch (err) {}
    })());
});

self.addEventListener('fetch', e => {
    const r = e.request, url = new URL(r.url);
    if (r.method !== 'GET' || url.origin !== location.origin || url.pathname.endsWith('/version.txt')) return;
    if (r.mode === 'navigate') { e.respondWith(page(r, url)); return; }
    e.respondWith(asset(r));
});
async function page(r, url) {
    const c = await caches.open(CACHE);
    try {
        return await fetch(r, { cache: 'no-cache' });
    } catch (err) {
        return await c.match(url.pathname.includes('/3d') ? '3d/' : './') || Response.error();
    }
}
async function asset(r) {
    const c = await caches.open(CACHE), range = r.headers.get('range');
    const hit = await c.match(r.url);
    if (hit) return range ? slice(hit, range) : hit;
    try {
        const res = await fetch(r);
        if (res.ok && res.status === 200 && !range) c.put(r.url, res.clone()).catch(() => {});
        return res;
    } catch (err) {
        return await c.match(r.url, { ignoreSearch: true }) || Response.error();
    }
}
// Safari müziği parça parça (Range) ister ve 206 cevabı bekler: saklanan dosyadan istenen parça kesilir
async function slice(res, range) {
    const buf = await res.arrayBuffer(), m = /bytes=(\d*)-(\d*)/.exec(range) || [], n = buf.byteLength;
    let a = m[1] ? +m[1] : m[2] ? Math.max(0, n - m[2]) : 0, b = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
    if (a >= n) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${n}` } });
    return new Response(buf.slice(a, b + 1), { status: 206, headers: {
        'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${a}-${b}/${n}`, 'Content-Length': String(b - a + 1), 'Accept-Ranges': 'bytes' } });
}
