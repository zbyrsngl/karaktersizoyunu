// Yayından önce çalıştır: node tools/surum.js
// 2D ve 3D aynı sürümü taşır: 1.41 → 1.42 → 1.43 ... (version.txt, bütün ?v= numaraları, 3d/js/main.js VER) ve sw.js'teki sürüm ile dosya listesi yenilenir.
// Belli bir sürüme geçmek için: node tools/surum.js 2.0
// Sürümü artırmadan yalnızca sw.js listesini yenilemek için: node tools/surum.js --liste
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), P = f => path.join(root, f);
const read = f => fs.readFileSync(P(f), 'utf8'), write = (f, s) => fs.writeFileSync(P(f), s);
const ls = (d, re) => fs.readdirSync(P(d)).filter(f => re.test(f)).map(f => d + '/' + f);
const now = read('version.txt').trim(), asked = process.argv.slice(2).find(a => /^\d+\.\d+$/.test(a));
if (!asked && !/^\d+\.\d+$/.test(now)) throw new Error('version.txt okunamadı: ' + now);
const next = v => { const [a, b] = v.split('.'); return `${a}.${+b + 1}`; };   // son bölüm tam sayı olarak artar: 1.99 → 1.100
const v2 = asked || (process.argv.includes('--liste') ? now : next(now)), v3 = v2;

write('version.txt', v2 + '\n'); write('3d/version.txt', v3 + '\n');
write('index.html', read('index.html').replace(/\?v=[\d.]+/g, '?v=' + v2));
// 3D sayfası 2D'nin bazı dosyalarını da kullanır (../js/...): onlar 2D sürümünü taşır, böylece önbellekte tek kopya olur
write('3d/index.html', read('3d/index.html').replace(/(["'])([^"']+)\?v=[\d.]+/g, (m, q, f) => `${q}${f}?v=${f.startsWith('../') ? v2 : v3}`));
const mods = ls('3d/js', /\.js$/);
for (const f of mods) {
    const s = read(f);
    let n = s.replace(/(\.js\?v=)[\d.]+/g, '$1' + v3);
    if (f.endsWith('/main.js')) n = n.replace(/const VER = '[\d.]+'/, `const VER = '${v3}'`);
    if (n !== s) write(f, n);
    const bad = n.match(/from '\.\/[^'?]+'/);   // sürümsüz içe aktarma aynı modülü iki kez yükler
    if (bad) throw new Error(`${f}: ?v= eksik → ${bad[0]}`);
}

// --- sw.js dosya listesi: CORE kurulurken, MEDIA (müzikler) oyun açıldıktan sonra indirilir ---
const refs = (html, base) => [...read(html).matchAll(/(?:src|href)="([^"]+\.(?:js|css)\?v=[\d.]+)"/g)].map(m => path.posix.join(base, m[1]));
const core = new Set(['./', '3d/', 'manifest.webmanifest', ...refs('index.html', ''), ...refs('3d/index.html', '3d'),
    ...mods.filter(f => !/(test|main)\.js$/.test(f) && !/story2d|story3d_(shim|patch)/.test(f)).map(f => f + '?v=' + v3),
    '3d/vendor/three.module.min.js', 'recep.jpg', 'explosion.wav', 'pickupCoin.wav',
    ...ls('resimler', /\.(png|jpg)$/), ...ls('resimler/fx', /\.png$/).map(f => f + '?v=42'), 'resimler/ikon/icon-192.png']);
// Kodda adı geçen sesler (klasördeki ham kayıtlar girmesin)
const code = [...ls('js', /\.js$/), ...mods, 'index.html'].map(read).join('\n');
const media = [...new Set([...code.matchAll(/(?:sfx\/)?[\w]+\.mp3/g)].map(m => m[0]))].concat([1, 2, 3, 4, 5].map(i => `sfx/hit${i}.mp3`)).filter((f, i, a) => a.indexOf(f) === i && fs.existsSync(P(f)));
for (const f of core) if (!/\/$|^\.$/.test(f) && f !== './' && !fs.existsSync(P(f.split('?')[0]))) throw new Error('dosya yok: ' + f);
const list = a => '[\n' + a.map(f => `    '${f}'`).join(',\n') + '\n]';
write('sw.js', read('sw.js').replace(/const VERSION = '[^']*'/, `const VERSION = '${v2}'`)
    .replace(/const CORE = \[[^\]]*\]/, 'const CORE = ' + list([...core]))
    .replace(/const MEDIA = \[[^\]]*\]/, 'const MEDIA = ' + list(media)));
console.log(`Sürüm ${v2} (2D ve 3D) · sw.js: ${core.size} dosya + ${media.length} ses`);
