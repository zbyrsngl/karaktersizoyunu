// HIRHIZ 3D — 6. bölümün dünyası: kıvrılan kızıl kanyon, dibinde nehir, çalılar, bulutlu gündüz göğü.
// Kanyon bir kez hesaplanır (yükseklik, güneş gölgesi, köşe karartması köşe noktalarına pişirilir) ve LEN metrede bir
// başa sarar: oyun sırasında işlemciye yük binmez, telefonda da akar. Uçak hep merkezde durur; yer altından akar ve
// kanyonun kıvrımına göre döner (kanyon uçağın olduğu yerde hep -Z yönüne bakar).
import * as THREE from '../vendor/three.module.min.js';
import { G } from './state.js?v=1.45';

const LEN = 2400, CHUNK = 200, N = LEN / CHUNK;      // döngü boyu ve parça boyu (m)
const WATER = -28;                                    // suyun yüksekliği
const TAU = Math.PI * 2;
const COARSE = matchMedia('(pointer: coarse)').matches;   // telefon: biraz seyrek örgü
const DS = COARSE ? 4 : 2.5;
const SUN = new THREE.Vector3(0.62, 0.6, 0.5).normalize();   // güneşe doğru (kanyona göre; arkadan, sağdan)

// --- GÜRÜLTÜ (y yönünde sarar: döngünün dikişi görünmez) ---
const P = new Float32Array(65536);
{ let s = 1234567; for (let i = 0; i < P.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) | 0; P[i] = (s >>> 8) / 8388608 - 1; } }
const lat = (x, y) => P[((x * 157) ^ (y * 4129)) & 65535];
function noise(x, y, per) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const y0 = ((yi % per) + per) % per, y1 = (y0 + 1) % per;
    const a = lat(xi, y0), b = lat(xi + 1, y0), c = lat(xi, y1), d = lat(xi + 1, y1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, per, oct) {
    let s = 0, a = 0.5;
    for (let i = 0; i < oct; i++) { s += a * noise(x + i * 37, y, per); x *= 2; y *= 2; per *= 2; a *= 0.5; }
    return s;
}
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// --- KANYONUN BİÇİMİ ---
// Merkez çizgisi: iki yumuşak dalga. Uçağın 190 m önünde en çok ~35 m sapar, jetler duvardan geçmez gibi durur
const center = s => 45 * Math.sin(TAU * 2 * s / LEN) + 8 * Math.sin(TAU * 4 * s / LEN + 1.3);
const slope = s => 45 * TAU * 2 / LEN * Math.cos(TAU * 2 * s / LEN) + 8 * TAU * 4 / LEN * Math.cos(TAU * 4 * s / LEN + 1.3);
// Kesit: [merkezden uzaklık, yükseklik]; dik katmanlar ve aralarında basamaklar
const PROF = [[0, -34], [13, -32], [18, -27.4], [30, -23], [44, -9], [47, 8], [58, 14], [61, 33], [77, 41], [81, 63], [92, 67], [95, 78], [130, 81], [400, 84]];
function profile(d) {
    for (let i = 1; i < PROF.length; i++) if (d < PROF[i][0]) { const a = PROF[i - 1], b = PROF[i]; return a[1] + (b[1] - a[1]) * (d - a[0]) / (b[0] - a[0]); }
    return 84;
}
const per = k => Math.round(LEN / k);
function height(u, s) {
    const d = Math.abs(u), far = sstep(16, 60, d);
    // nehir dipte kendi kıvrılır, genişliği değişir
    const off = (noise(1.5, s / 120, per(120)) * 13 + noise(8.5, s / 40, per(40)) * 3.5) * (1 - sstep(16, 42, d));
    let q = Math.abs(u - off) + (fbm(u / 100, s / 100, per(100), 3) * 46 - 3) * far + (noise(5.5, s / 60, per(60)) * 5 + fbm(u / 9 + 80, s / 9, per(9), 2) * 4) * (1 - sstep(30, 60, d));
    const r = 1 - Math.abs(noise(u / 150 + 9, s / 120, per(120)));          // yan vadiler
    q -= Math.pow(r, 7) * 34 * sstep(38, 80, d);
    const r2 = 1 - Math.abs(noise(u / 34 + 3, s / 24, per(24)));            // duvardaki oluklar ve burunlar
    q += (0.62 - r2) * 13 * sstep(28, 50, d);
    const r3 = 1 - Math.abs(noise(u / 60 + 21, s / 11, per(11))); q += (0.6 - r3) * 4.5 * sstep(34, 54, d);
    q += fbm(u / 12, s / 12, per(12), 3) * 3.2 * sstep(20, 44, d);
    let h = profile(q);
    if (h > 0) h *= 0.86 + 0.24 * noise(2.5 + (u > 0 ? 7 : 0), s / 300, per(300));   // sırtların yüksekliği değişir
    return h + fbm(u / 10 + 50, s / 10, per(10), 3) * 1.7 * sstep(14, 26, d);
}

// Sütunlar: duvarlarda sık, nehirde ve düzlükte seyrek
const COLS = (() => {
    const half = [];
    for (let u = 0; u < 16; u += 5) half.push(u);
    for (let u = 16; u < 112; u += COARSE ? 2 : 1.5) half.push(u);
    for (let u = 112, k = 4; u < 330; u += k, k *= 1.3) half.push(u);
    return [...half.slice(1).reverse().map(v => -v), ...half];
})();

function bake() {
    const nc = COLS.length, nr = Math.round(LEN / DS), H = new Float32Array(nc * nr);
    for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) H[j * nc + i] = height(COLS[i], j * DS);
    // u → sütun (1 m çözünürlüklü tablo)
    const U0 = COLS[0], tab = new Float32Array(Math.ceil(COLS[nc - 1] - U0) + 2);
    for (let k = 0, i = 0; k < tab.length; k++) { const u = U0 + k; while (i < nc - 2 && COLS[i + 1] <= u) i++; tab[k] = Math.min(nc - 1.001, i + Math.max(0, (u - COLS[i]) / (COLS[i + 1] - COLS[i]))); }
    const at = (u, s) => {
        const k = Math.min(tab.length - 2, Math.max(0, u - U0)), k0 = k | 0, c = tab[k0] + (tab[k0 + 1] - tab[k0]) * (k - k0), i = Math.min(nc - 2, c | 0), fx = c - i;
        let r = s / DS; r = ((r % nr) + nr) % nr; const j = r | 0, fy = r - j, j1 = (j + 1) % nr, a = (j % nr) * nc + i, b = j1 * nc + i;
        return (H[a] * (1 - fx) + H[a + 1] * fx) * (1 - fy) + (H[b] * (1 - fx) + H[b + 1] * fx) * fy;
    };
    const world = (x, s) => at(x - center(s), s);
    const STEPS = [3, 6, 10, 15, 22, 31, 43, 58, 78, 105, 140];
    const DIRS = []; for (let k = 0; k < 8; k++) DIRS.push([Math.cos(k / 8 * TAU), Math.sin(k / 8 * TAU)]);
    const nrm = new Float32Array(nc * nr * 3), lit = new Uint8Array(nc * nr * 2);
    for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) {
        const o = j * nc + i, u = COLS[i], s = j * DS, x = center(s) + u, h = H[o];
        const e = 1.4, gx = (world(x + e, s) - world(x - e, s)) / (2 * e), gs = (world(x, s + e) - world(x, s - e)) / (2 * e), l = Math.hypot(gx, 1, gs);
        nrm[o * 3] = -gx / l; nrm[o * 3 + 1] = 1 / l; nrm[o * 3 + 2] = gs / l;    // z = -s
        let sh = 1; const h0 = Math.max(h, WATER) + 0.6;
        for (const t of STEPS) { const k = (h0 + SUN.y * t - world(x + SUN.x * t, s - SUN.z * t)) / t * 7 + 0.5; if (k < sh) { sh = k; if (sh <= 0) break; } }
        let ao = 0;
        for (const [a, b] of DIRS) { let m = 0; for (const r of [5, 16, 45]) m = Math.max(m, (world(x + a * r, s + b * r) - h) / r); ao += 1 - m / Math.hypot(1, m); }
        lit[o * 2] = Math.max(0, sh) * 255; lit[o * 2 + 1] = ao / 8 * 255;
    }
    return { nc, nr, H, nrm, lit };
}

// --- DOKULAR ---
// Kaya dokusu (sarar): rg = eğim, b = yükseklik, a = iri lekeler
export function rockTexture() {
    const S = COARSE ? 256 : 512, h = new Float32Array(S * S), d = new Uint8Array(S * S * 4);
    const wrapN = (x, y, f, o) => {   // iki yönde saran fbm: x yönü için iki örnek karıştırılır
        const k = x, a = fbm(k * f, y * f, f, o), b = fbm((k - 1) * f, y * f, f, o); return a * (1 - k) + b * k;
    };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const X = x / S, Y = y / S, n = wrapN(X, Y, 6, 5), r = 1 - Math.abs(wrapN(X, Y, 9, 4)) * 2.2;
        h[y * S + x] = n * 0.6 + r * 0.45;
    }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const o = (y * S + x) * 4, k = S / 512, dx = (h[y * S + (x + 1) % S] - h[y * S + (x + S - 1) % S]) * k, dy = (h[((y + 1) % S) * S + x] - h[((y + S - 1) % S) * S + x]) * k;
        d[o] = 127.5 + Math.max(-1, Math.min(1, dx * 9)) * 127; d[o + 1] = 127.5 + Math.max(-1, Math.min(1, dy * 9)) * 127;
        d[o + 2] = Math.max(0, Math.min(255, 70 + h[y * S + x] * 200)); d[o + 3] = 128 + wrapN(x / S, y / S, 3, 3) * 170;
    }
    const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    return t;
}
// Kaya katmanlarının rengi (alttan üste): koyu kahve → ten → kızıl duvar → turuncu bantlar → krem başlık
function strataTexture() {
    const stops = [[0, '#4a3226'], [0.10, '#6b452f'], [0.17, '#84573a'], [0.24, '#7a4630'], [0.31, '#985a3a'], [0.36, '#8f4a32'], [0.42, '#a04631'], [0.55, '#ab4a35'], [0.66, '#b4553c'], [0.78, '#a9432f'], [0.86, '#c07a55'], [0.92, '#d9b48c'], [1, '#d3bb98']];
    const n = 256, d = new Uint8Array(n * 4), a = new THREE.Color(), b = new THREE.Color();
    let band = 0;
    for (let i = 0; i < n; i++) {
        const t = i / (n - 1); let k = 1; while (k < stops.length - 1 && t > stops[k][0]) k++;
        a.setStyle(stops[k - 1][1], THREE.LinearSRGBColorSpace); b.setStyle(stops[k][1], THREE.LinearSRGBColorSpace); a.lerp(b, (t - stops[k - 1][0]) / (stops[k][0] - stops[k - 1][0]));
        if (i % 3 === 0) band = lat(i, 77) * 0.13 + (lat(i, 5) > 0.72 ? 0.16 : 0);
        const m = 1 + band; d[i * 4] = Math.min(255, a.r * 255 * m); d[i * 4 + 1] = Math.min(255, a.g * 255 * m); d[i * 4 + 2] = Math.min(255, a.b * 255 * m); d[i * 4 + 3] = 255;
    }
    const t = new THREE.DataTexture(d, 1, n); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    return t;
}

// --- GÖK: bir kez dokuya çizilir (bulutlar her karede hesaplanmasın); jetlerin üstündeki yansıma da buradan ---
const SKY_FRAG = `
varying vec2 vUv; uniform vec3 uSun; uniform float uWarm, uNight;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<7;i++){ s+=a*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
float cum(vec2 q){ return n(q*.9+3.)*.5+n(q*2.3)*.22+fb(q*3.4)*.62; }
vec3 cumulus(vec3 c,float az,float el){
    for(int k=0;k<2;k++){
        float fk=float(k), sc=mix(2.6,4.6,fk), base=mix(.30,.13,fk), top=mix(.34,.16,fk);
        vec2 q=vec2(az*sc+fk*17.,el*sc*1.7);
        float env=smoothstep(base-.035,base+.02,el)*smoothstep(base+top,base+.05,el);
        float m=cum(q)+env*.42-.22-.25*(1.-smoothstep(.35,.6,n(vec2(az*1.6+fk*9.,2.))));
        float a=smoothstep(.62,.72,m)*env;
        float l=cum(q+vec2(.10,.16)); float li=clamp((m-(l+env*.42-.22))*3.2+.62+(el-base)*2.2,0.,1.);
        vec3 cc=mix(vec3(.60,.68,.80),vec3(1.,.985,.95),smoothstep(.15,.8,li));
        c=mix(c,mix(cc,vec3(.72,.82,.95),fk*.25),a*.97);
    }
    return c;
}
void main(){
    float az=(vUv.x-.5)*6.2831853, el=(vUv.y-.5)*3.14159265;
    if(uNight>1.5) el=abs(el);                                  // gün batımı: ufkun altı göğün aynası (deniz)
    vec3 d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));
    float y=max(d.y,0.);
    vec3 c=mix(vec3(.60,.76,.95),vec3(.21,.44,.86),pow(smoothstep(0.,.55,y),.75));
    c=mix(c,vec3(.10,.27,.66),smoothstep(.4,1.,y));
    float s=max(dot(d,uSun),0.); c+=vec3(1.,.85,.6)*(pow(s,8.)*.18+pow(s,300.)*1.5);
    // ince tüy bulutlar
    vec2 p=d.xz/(d.y+.18); float ci=fb(vec2(p.x*.7+p.y*.35,p.y*2.6-p.x*.5)+fb(p*1.3)*.8);
    c=mix(c,vec3(.93,.96,1.),smoothstep(.52,.86,ci)*.55*smoothstep(.06,.3,d.y));
    // kabarık bulutlar: ufka yakın, altı düz ve gölgeli
    vec3 c0=c; c=cumulus(c0,az,el); if(az>2.6) c=mix(c,cumulus(c0,az-6.2831853,el),smoothstep(2.6,3.1415,az));   // dikiş görünmesin
    c=mix(c,mix(vec3(.74,.82,.93),vec3(.93,.87,.78),uWarm),smoothstep(.13+uWarm*.12,-.01,d.y)*.75);
    if(d.y<0.) c=mix(vec3(.70,.76,.86),vec3(.36,.22,.16),smoothstep(-.12,-.5,d.y));
    if(uNight>2.5){                                             // yaz gecesi: berrak lacivert, yıldızlar, Samanyolu, dolunay
        c=mix(vec3(.050,.085,.150),vec3(.014,.026,.066),smoothstep(0.,.45,y)); c+=vec3(.060,.052,.050)*exp(-y*9.);
        float s3=max(dot(d,uSun),0.); vec3 mb=normalize(vec3(.62,.38,.35)); float bw=dot(d,mb), mw=exp(-bw*bw*14.)*smoothstep(.10,.5,y); c+=vec3(.040,.046,.070)*mw*(.25+1.3*fb(d.xz*5.+d.y*3.))*smoothstep(.2,.75,fb(d.zx*9.+4.)+.15);
        vec2 g=vec2(az*cos(el)*150.,el*150.); for(int k=0;k<2;k++){ vec2 q=g*(k==0?1.:1.9)+float(k)*31.7, i=floor(q), f=fract(q)-.5; float r=h(i), z=step(mix(.93,.86,mw),r)*smoothstep(.02,.16,y); vec2 o=vec2(h(i+3.1),h(i+7.7))*.6-.3; c+=mix(vec3(.75,.85,1.),vec3(1.,.9,.75),h(i+1.3))*z*smoothstep(.22,.0,length(f-o))*pow(h(i+5.5),4.)*1.5; }
        c+=vec3(.30,.36,.48)*(pow(s3,30.)*.20+pow(s3,400.)*.55); float md=smoothstep(.99905,.99930,s3); c=mix(c,vec3(1.,.97,.88)*(.80+.25*fb(d.xy*46.)),md);
        float tc=smoothstep(.60,.90,ci)*smoothstep(.05,.2,d.y); c=mix(c,vec3(.10,.12,.17)+vec3(.35,.38,.42)*pow(s3,14.),tc*.35);
        if(vUv.y<.5) c*=.7;
    } else if(uNight>1.5){                                             // gün batımı: ufuk turuncu, yukarısı pembe-mor-lacivert, bulutların altı alev rengi
        float s2=max(dot(d,uSun),0.), t=pow(s2,2.5);
        c=mix(mix(vec3(.90,.42,.30),vec3(1.,.62,.26),t),mix(vec3(.66,.30,.40),vec3(.95,.46,.32),t),smoothstep(0.,.16,y));
        c=mix(c,mix(vec3(.30,.22,.44),vec3(.52,.32,.46),t),smoothstep(.10,.42,y)); c=mix(c,vec3(.085,.115,.27),smoothstep(.34,.95,y));
        c=mix(c,mix(vec3(.86,.42,.46),vec3(1.,.62,.36),t),smoothstep(.50,.84,ci)*.62*smoothstep(.05,.22,d.y)*(1.-.55*y));
        vec3 a0=cumulus(vec3(0.),az,el), a1=cumulus(vec3(1.),az,el); if(az>2.6){ float w=smoothstep(2.6,3.1415,az); a0=mix(a0,cumulus(vec3(0.),az-6.2831853,el),w); a1=mix(a1,cumulus(vec3(1.),az-6.2831853,el),w); }
        float al=clamp(1.-(a1.x-a0.x),0.,1.), li=dot(a0,vec3(.33))/max(al,.02); vec3 cl=mix(vec3(.27,.17,.29),mix(vec3(.92,.42,.36),vec3(1.,.66,.36),t),smoothstep(.62,1.,li)); c=mix(c,cl,al*.92);
        c+=vec3(1.,.55,.22)*(pow(s2,7.)*.34+pow(s2,60.)*.5)+vec3(1.,.9,.65)*smoothstep(.99955,.99975,s2)*2.;
        if(vUv.y<.5) c*=.62;
    } else if(uNight>.5){                                              // gece: koyu mavi, bulutların altı şehir ışığından turuncu
        float l=dot(c,vec3(.3,.5,.2)); c=mix(vec3(.020,.036,.075),vec3(.105,.105,.13),smoothstep(.45,1.,l));
        c+=vec3(.30,.165,.085)*exp(-max(d.y,0.)*6.)*(.55+.6*l); if(d.y<0.) c=vec3(.10,.075,.06);
    }
    gl_FragColor=vec4(c,1.);
}`;
// Bütün bölümler aynı gök gölgelendiricisini kullanır: bir kez derlenir, silinmez. prepSky: dünyadan önce arkada derler (main.js)
let skyS = null;
function skyScene() {
    if (skyS) return skyS;
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene();
    const m = new THREE.ShaderMaterial({ uniforms: { uSun: { value: SUN }, uWarm: { value: 0 }, uNight: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: SKY_FRAG, depthTest: false });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; sc.add(q);
    return skyS = { cam, sc, m };
}
export function prepSky(renderer) {
    const { sc, cam } = skyScene(), rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), old = renderer.getRenderTarget(); renderer.setRenderTarget(rt);
    try { return renderer.compileAsync(sc, cam); } finally { renderer.setRenderTarget(old); rt.dispose(); }
}
export function bakeSky(renderer, sun = SUN, warm = 0, night = 0) {
    const W = 2048, H = 1024, rt = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false });
    const { cam, sc, m } = skyScene(); m.uniforms.uSun.value = sun; m.uniforms.uWarm.value = warm; m.uniforms.uNight.value = night;
    const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(sc, cam);
    const px = new Uint8Array(W * H * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, H, px);   // okunup saklanır: telefon grafik belleğini geri alsa da gök kaybolmaz
    renderer.setRenderTarget(old); rt.dispose();
    const t = new THREE.DataTexture(px, W, H); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping;
    t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
    return t;
}

// Gökten yansıma haritası (PMREM; dünyaların scene.environment'ı). Telefonda yarı boy gökten kurulur: bölüm başına 24 yerine 6 MB
// ekran kartı belleği (dünyalar saklandığı için bütün bölümlerinki birikir)
export function bakeEnv(renderer, sky) {
    let src = sky;
    if (COARSE) {
        const { width: W, height: H, data: a } = sky.image, w = W / 2, h = H / 2, o = new Uint8Array(w * h * 4), R = W * 4;
        for (let y = 0, k = 0; y < h; y++) for (let x = 0, i = y * 2 * R; x < w; x++, i += 8) for (let c = 0; c < 4; c++, k++) o[k] = (a[i + c] + a[i + 4 + c] + a[i + R + c] + a[i + R + 4 + c]) >> 2;
        src = new THREE.DataTexture(o, w, h); src.colorSpace = sky.colorSpace; src.mapping = sky.mapping; src.magFilter = src.minFilter = THREE.LinearFilter; src.wrapS = THREE.RepeatWrapping; src.needsUpdate = true;
    }
    const pm = new THREE.PMREMGenerator(renderer), env = pm.fromEquirectangular(src).texture;
    pm.dispose(); if (src !== sky) src.dispose();
    return env;
}

// Göğü gösteren kubbe (kamerayı izler)
export function skyDome(sky) {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: sky } },
        vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `uniform sampler2D t; varying vec3 d; void main(){ vec3 n=normalize(d); gl_FragColor=texture2D(t,vec2(atan(n.z,n.x)*.15915494+.5,asin(clamp(n.y,-1.,1.))*.31830989+.5));
            #include <colorspace_fragment>
        }` }));
    dome.renderOrder = -10; dome.frustumCulled = false;
    return dome;
}

// --- GÖLGELENDİRİCİLER ---
const COMMON = `
uniform vec3 uSun, uSunW, uPlane; uniform sampler2D uRock; uniform float uTime;
vec3 finish(vec3 c, float d){                                   // uzaklık pusu + film tonu
    float f=1.-exp(-pow(d*.00125,1.35));
    c=mix(c,vec3(.36,.47,.72),f);
    c*=.86; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return clamp(c,0.,1.);
}
float planeShadow(vec3 w){ vec3 q=w-uPlane; float t=-dot(q,uSunW); vec3 r=q+uSunW*t; return t>0.?1.-.6*smoothstep(4.6,1.2,length(r*vec3(.75,1.,1.))):1.; }
`;
const TERR_V = `
attribute vec2 aLit; varying vec3 vP,vN,vW; varying vec2 vL; varying float vD;
void main(){ vP=position; vN=normal; vL=aLit; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 m=viewMatrix*w; vD=length(m.xyz); gl_Position=projectionMatrix*m; }`;
const TERR_F = COMMON + `
uniform sampler2D uStrata; varying vec3 vP,vN,vW; varying vec2 vL; varying float vD;
void main(){
    vec3 N=normalize(vN), b=pow(abs(N),vec3(4.)); b/=b.x+b.y+b.z;
    vec3 p=vP*.02;                                              // 50 m'lik iri doku
    vec4 tx=texture2D(uRock,vec2(p.z,p.y*1.6)), ty=texture2D(uRock,p.xz), tz=texture2D(uRock,vec2(p.x,p.y*1.6));
    vec4 A=tx*b.x+ty*b.y+tz*b.z;
    vec3 q=vP*.12;                                              // yakın ayrıntı (8.3 m; 200 m'de tam sarar)
    vec4 sx=texture2D(uRock,q.zy*vec2(1.,1.4)), sy=texture2D(uRock,q.xz), sz=texture2D(uRock,q.xy*vec2(1.,1.4));
    vec4 B=sx*b.x+sy*b.y+sz*b.z;
    float near=smoothstep(330.,40.,vD);
    vec3 g=vec3(0.);                                            // doku eğimi → yüzey yönü
    g+=b.x*vec3(0.,(tx.g-.5)+(sx.g-.5)*near,(tx.r-.5)+(sx.r-.5)*near);
    g+=b.y*vec3((ty.r-.5)+(sy.r-.5)*near,0.,(ty.g-.5)+(sy.g-.5)*near);
    g+=b.z*vec3((tz.r-.5)+(sz.r-.5)*near,(tz.g-.5)+(sz.g-.5)*near,0.);
    float ledge=texture2D(uRock,vec2(.37,vP.y*.045)).b+texture2D(uRock,vec2(.71+vP.z*.005,vP.y*.13)).b*.6;   // yatay katman çizgileri
    float steep=smoothstep(.90,.50,N.y+(A.b-.5)*.5+(B.b-.5)*.3);
    vec3 n=normalize(N-g*(1.5+steep*1.1));
    float y=vP.y+(A.a-.5)*9.+(B.b-.5)*2.*near;
    vec3 rock=texture2D(uStrata,vec2(.5,(y+30.)/112.)).rgb;
    rock*=.16+.95*pow(ledge*.66,1.35)+.5*(B.b-.4)*near;
    float stain=texture2D(uRock,vec2((vP.x+vP.z)*.035,vP.y*.006)).b; rock*=mix(1.,.62,smoothstep(.55,.85,stain)*steep);   // dikey su lekeleri
    vec3 dirt=mix(vec3(.17,.098,.052),vec3(.27,.17,.092),A.a); dirt=mix(dirt,texture2D(uStrata,vec2(.5,(y+30.)/112.)).rgb*.7,.38);
    float bush=smoothstep(.60,.72,B.b*.65+A.b*.45)*smoothstep(48.,-6.,vP.y); dirt=mix(dirt,vec3(.045,.05,.02),bush*.8);
    float bank=smoothstep(-22.,-26.5,vP.y); dirt=mix(dirt,vec3(.26,.20,.125)*(.6+.8*B.b),bank*.7);
    dirt*=mix(1.,.45,smoothstep(-26.6,-28.,vP.y));              // suyun kenarı ıslak
    vec3 alb=mix(dirt*(.72+.56*B.b),rock,steep);
    float crev=mix(.42,1.15,smoothstep(.22,.62,A.b*.5+B.b*.5));
    float sun=max(dot(n,uSun),0.)*smoothstep(.0,.9,vL.x)*planeShadow(vW);
    float ao=vL.y*vL.y*.9+.1;
    vec3 L=vec3(4.5,3.75,2.8)*sun+vec3(.36,.52,.90)*ao*(.62+.38*n.y)+vec3(.46,.20,.10)*(1.-ao*.55)*(.55-.35*n.y);
    gl_FragColor=vec4(finish(alb*L*crev,vD),1.);
    #include <colorspace_fragment>
}`;
const WAT_V = `
attribute vec2 aDep; varying vec3 vW,vP; varying vec2 vDp; varying float vD;
void main(){ vP=position; vDp=aDep; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 m=viewMatrix*w; vD=length(m.xyz); gl_Position=projectionMatrix*m; }`;
const WAT_F = COMMON + `
varying vec3 vW,vP; varying vec2 vDp; varying float vD;
void main(){
    vec2 p=vP.xz; float t=uTime;
    vec4 a=texture2D(uRock,p*vec2(.05,.03)+vec2(.0,t*.05)), b=texture2D(uRock,p*vec2(.12,.08)+vec2(t*.02,t*.09)), c=texture2D(uRock,p*.02+vec2(.3,t*.02));
    float calm=mix(1.,.35,smoothstep(80.,500.,vD));
    vec2 r=((a.rg-.5)*.8+(b.rg-.5)*.7+(c.rg-.5)*.3)*calm;
    vec3 n=normalize(vec3(r.x,1.,r.y)), V=normalize(cameraPosition-vW), R=reflect(-V,n);
    float fr=.03+.97*pow(1.-max(dot(n,V),0.),5.);
    float wall=smoothstep(.75,.25,R.y+(c.b-.5)*.3);             // alçak yansıma: kanyon duvarı; yüksek: gök
    vec3 refl=mix(vec3(.22,.38,.70),vec3(.22,.09,.05)*mix(.45,1.1,vDp.y),wall);
    vec3 deep=mix(vec3(.004,.030,.030),vec3(.008,.058,.052),c.a), sh=vec3(.055,.075,.04);
    vec3 col=mix(sh,deep,smoothstep(0.,2.6,vDp.x))*(.55+.9*vDp.y*planeShadow(vW));
    col=mix(col,refl,fr);
    float sp=pow(max(dot(normalize(V+uSunW),n),0.),260.)*vDp.y; col+=vec3(1.,.92,.75)*sp*5.;
    float foam=smoothstep(.56,.76,b.b*.6+a.b*.5)*(smoothstep(.9,.1,vDp.x)*.8+smoothstep(.72,.9,c.b)*.7); col=mix(col,vec3(.75,.80,.78),clamp(foam,0.,.75));
    gl_FragColor=vec4(finish(col,vD),smoothstep(0.,.35,vDp.x));
    #include <colorspace_fragment>
}`;
const BUSH_V = `
varying vec3 vN,vC,vW; varying float vD,vH;
void main(){ mat4 m=modelMatrix*instanceMatrix; vN=normalize(mat3(instanceMatrix)*normal); vH=position.y; vC=instanceColor; vec4 w=m*vec4(position,1.); vW=w.xyz; vec4 q=viewMatrix*w; vD=length(q.xyz); gl_Position=projectionMatrix*q; }`;
const BUSH_F = COMMON + `
varying vec3 vN,vC,vW; varying float vD,vH;
void main(){ vec3 n=normalize(vN); float s=max(dot(n,uSun),0.); vec3 L=vec3(3.2,2.8,2.2)*s+vec3(.40,.52,.75)*(.6+.4*n.y);
    gl_FragColor=vec4(finish(vC*L*mix(.45,1.,smoothstep(-.3,.7,vH)),vD),1.);
    #include <colorspace_fragment>
}`;

// --- KURULUM (bir kez; bölüm yeniden açılınca aynısı kullanılır) ---
let C = null;
function make() {
    const D = bake(), { nc, nr, H, nrm, lit } = D;
    const uni = { uSun: { value: SUN }, uSunW: { value: SUN.clone() }, uPlane: { value: new THREE.Vector3() }, uRock: { value: rockTexture() }, uStrata: { value: strataTexture() }, uTime: { value: 0 } };
    const terr = new THREE.ShaderMaterial({ uniforms: uni, vertexShader: TERR_V, fragmentShader: TERR_F });
    const wat = new THREE.ShaderMaterial({ uniforms: uni, vertexShader: WAT_V, fragmentShader: WAT_F, transparent: true });
    const bushM = new THREE.ShaderMaterial({ uniforms: uni, vertexShader: BUSH_V, fragmentShader: BUSH_F });
    const group = new THREE.Group(), chunks = [], rows = Math.round(CHUNK / DS);
    // çalı / kaya: yamuk küre
    const bg = new THREE.IcosahedronGeometry(1, 0), bp = bg.attributes.position;
    for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i), k = 1.1 + 0.55 * noise(x * 3.1 + 9, (y + z * 1.7) * 3.1 + 20, 999); bp.setXYZ(i, x * k, y * k * 0.8 + 0.25, z * k); }
    const wc = COLS.map((u, i) => i).filter(i => Math.abs(COLS[i]) < 40), idx = (cols, n) => {
        const a = []; for (let j = 0; j < n; j++) for (let i = 0; i < cols - 1; i++) { const p = j * cols + i, q = p + cols; a.push(p, p + 1, q, p + 1, q + 1, q); } return a;
    };
    const TI = idx(nc, rows), WI = idx(wc.length, rows);
    let seed = 7; const rnd = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    for (let k = 0; k < N; k++) {
        const pos = new Float32Array(nc * (rows + 1) * 3), nn = new Float32Array(pos.length), ll = new Uint8Array(nc * (rows + 1) * 2);
        const wp = new Float32Array(wc.length * (rows + 1) * 3), wd = new Float32Array(wc.length * (rows + 1) * 2);
        const spots = [];
        for (let j = 0; j <= rows; j++) {
            const r = (k * rows + j) % nr, s = (k * rows + j) * DS, cx = center(s);
            for (let i = 0; i < nc; i++) {
                const o = j * nc + i, f = r * nc + i;
                pos[o * 3] = cx + COLS[i]; pos[o * 3 + 1] = H[f]; pos[o * 3 + 2] = -j * DS;
                nn.set(nrm.subarray(f * 3, f * 3 + 3), o * 3); ll[o * 2] = lit[f * 2]; ll[o * 2 + 1] = lit[f * 2 + 1];
                if (j < rows && nrm[f * 3 + 1] > 0.72 && H[f] > WATER + 0.7 && Math.abs(COLS[i]) < 110) {
                    const nearW = Math.max(0, 1 - (H[f] - WATER) / 14);
                    if (rnd() < (0.07 + nearW * 0.42) * (0.35 + 1.3 * sstep(-0.15, 0.35, noise(COLS[i] / 14 + 60, s / 14, 9999)))) spots.push([cx + COLS[i] + rnd() * 1.5, H[f], -(j + rnd()) * DS, lit[f * 2] / 255, nearW]);
                }
            }
            wc.forEach((ci, i) => { const o = j * wc.length + i, f = r * nc + ci; wp[o * 3] = cx + COLS[ci]; wp[o * 3 + 1] = WATER; wp[o * 3 + 2] = -j * DS; wd[o * 2] = WATER - H[f]; wd[o * 2 + 1] = lit[f * 2] / 255; });
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('aLit', new THREE.BufferAttribute(ll, 2, true)); g.setIndex(TI); g.computeBoundingSphere();
        const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.BufferAttribute(wp, 3)); w.setAttribute('aDep', new THREE.BufferAttribute(wd, 2)); w.setIndex(WI); w.computeBoundingSphere();
        const c = new THREE.Group(); c.add(new THREE.Mesh(g, terr));
        const wm = new THREE.Mesh(w, wat); wm.renderOrder = -1; c.add(wm);
        const im = new THREE.InstancedMesh(bg, bushM, spots.length);
        spots.forEach(([x, y, z, sh, nearW], i) => {
            const rock = rnd() < 0.22, s = rock ? 0.2 + rnd() * rnd() * 1.1 : 0.22 + rnd() * rnd() * (0.5 + nearW * 0.9);
            Q.setFromAxisAngle(UP, rnd() * TAU); M.compose(V.set(x, y, z), Q, S.set(s, s * (0.75 + rnd() * 0.5), s)); im.setMatrixAt(i, M);
            if (rock) col.setRGB(0.20, 0.115, 0.066); else col.setRGB(0.032 + rnd() * 0.03, 0.040 + rnd() * 0.022 + nearW * 0.012, 0.012 + rnd() * 0.01);
            im.setColorAt(i, col.multiplyScalar(0.4 + 0.6 * sh));
        });
        im.computeBoundingSphere(); c.add(im);
        group.add(c); chunks.push(c);
    }
    // gök kubbesi
    const sky = bakeSky(G.renderer);
    const dome = skyDome(sky);
    const env = bakeEnv(G.renderer, sky);
    return { group, chunks, dome, env, uni, s: 120 };
}

export const WATER_Y = WATER;
// Kanyonu sahneye koyar; jetlerin metal yüzeyi göğü yansıtsın diye scene.environment'ı da ayarlar
export function addCanyon(scene) {
    C = C || make();
    scene.add(C.group, C.dome); scene.environment = C.env;
    scene.background = null;
    C.sun = scene.children.find(o => o.isDirectionalLight);
    moveCanyon(0, new THREE.Vector3(0, 9, 0));
    return C;
}
// d: bu karede gidilen yol (m); at: uçağın yeri
const YAX = new THREE.Vector3(0, 1, 0);
export function moveCanyon(d, at, dt = 0) {
    C.s = (C.s + d) % LEN; C.uni.uTime.value = (C.uni.uTime.value + dt) % 1000;
    const s = C.s, th = Math.atan(slope(s)), x = center(s), c = Math.cos(th), sn = Math.sin(th);
    C.group.rotation.y = th;
    C.group.position.set(-(x * c - s * sn), 0, -(-x * sn - s * c));
    C.chunks.forEach((g, k) => { let a = k * CHUNK - s; a = ((a + 260) % LEN + LEN) % LEN - 260; g.position.z = -(s + a); g.visible = a < 1150; g.children[2].visible = a < (COARSE ? 420 : 620); });
    C.uni.uSunW.value.copy(SUN).applyAxisAngle(YAX, th); C.uni.uPlane.value.copy(at);
    C.dome.rotation.y = th;
    if (C.sun) { C.sun.position.copy(at).addScaledVector(C.uni.uSunW.value, 36); C.sun.target.position.copy(at); }
    C.turn = th;
}
export function canyonCamera(camera) { C.dome.position.copy(camera.position); }
