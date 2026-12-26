// HIRHIZ 3D: bölüm açılırken donmayı önleyen hazırlık. Dünya kurulduktan sonra, ilk kare çizilmeden önce:
//  1. gölgelendiriciler arka planda derlenir (compiled(); oyun döngüsü beklemez, yükleme ekranı ya da hikâye akar)
//  2. dokular ekran kartına azar azar gönderilir  3. ertelenmiş ön çizimler yapılır (G.bakes: vatan.js bakeElev)
//  4. sahnenin tamamı bir kez çizilir: yürürken yeni görünen köşelerde takılma olmaz
import { G } from './state.js?v=1.47';
import { prepSky } from './canyon.js?v=1.47';

const tick = () => new Promise(r => setTimeout(r, 0));
const within = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);
export let warm = { done: true, p: Promise.resolve() };
// Tarayıcı ekranı gerçekten boyayana kadar bekler (sekme arkadaysa en çok 250 ms)
export const painted = () => within(new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 0)))), 250);

// Dünya kurulurken hemen gereken tek ağır gölgelendirici: gök. İlk açılışta bir kez beklenir
let sky = null;
export const skyReady = renderer => sky || (sky = within(Promise.resolve().then(() => prepSky(renderer)).catch(e => console.warn('gök', e)), 15000));

function textures(scene) {
    const S = new Set(), add = t => { if (t && t.isTexture && !t.isRenderTargetTexture && t.version > 0 && t.image && t.image.complete !== false) S.add(t); };
    scene.traverse(o => { for (const m of o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []) { for (const k in m) add(m[k]); if (m.uniforms) for (const k in m.uniforms) add(m.uniforms[k].value); } });
    return S;
}
// renderer.compileAsync'in dayanıklısı: beklerken bölüm değişip malzeme silinirse hata vermez, eski bekleyiş hemen bırakılır
async function compiled(renderer, scene, camera, live) {
    const left = renderer.compile(scene, camera), t0 = performance.now();
    while (left.size && live() && performance.now() - t0 < 15000) {
        await new Promise(r => setTimeout(r, 10));
        left.forEach(m => { const q = renderer.properties.get(m).currentProgram; if (!q || q.isReady()) left.delete(m); });
    }
}
// draw(): kamerayı yerleştirip sahneyi bir kez çizer (main.js). Yeni bölüm yüklenirse eski hazırlık kendiliğinden bırakılır.
export function warmUp(renderer, scene, camera, draw) {
    const w = { done: false, p: null }, live = () => warm === w; warm = w;
    const bakes = G.bakes || []; G.bakes = null;
    const go = async () => {
        await tick();
        for (const b of bakes) { if (!live()) return; await within(b.prep(), 15000); if (!live()) return; b.run(); await tick(); }
        if (!live()) return;
        await compiled(renderer, scene, camera, live); if (!live()) return;
        let t0 = performance.now();
        for (const t of textures(scene)) { if (!live()) return; renderer.initTexture(t); if (performance.now() - t0 > 8) { await tick(); t0 = performance.now(); } }
        if (!live()) return;
        const off = []; scene.traverse(o => { if (o.frustumCulled && (o.isMesh || o.isPoints || o.isLine)) { o.frustumCulled = false; off.push(o); } });
        try { draw(); } finally { off.forEach(o => { o.frustumCulled = true; }); }
        await tick();
    };
    w.p = go().catch(e => console.warn('hazırlık', e)).then(() => { w.done = true; });   // hata olsa da oyun açılır (eskisi gibi ilk karede derlenir)
    return w.p;
}
