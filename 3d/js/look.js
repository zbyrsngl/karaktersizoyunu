// HIRHIZ 3D — "gerçekçi görünüm" katmanı (bölüm verisinde hq olan bölümler: 1. Gezi, 2. Vatan Caddesi, 3. Boğaz, 4. köprü, 5. Marmaris, 7. oda, 8. çiftlik, 9. dağ, 10. Saraçhane, 11. kesinti gecesi).
//  • Durağan gölge: binaların ve ağaçların gölgesi güneşin gözünden bir kez büyük bir dokuya çizilir; bütün ışıklı malzemeler
//    (karakterler de) onu okur. Oyun sırasında bedava: uzaktaki sokak da gölgeli görünür, her karede çizilen gölge yalnız hareketlilere kalır.
//  • Gece (uNight): yol boyunca eşit aralıklı sokak lambaları ve en yakın iki polis çakarı her pikselde hesaplanır; karakterler,
//    arabalar, binalar aynı ışığı alır (gerçek nokta ışık kullanılmaz, telefonda ucuz).
//  • Elektrik kesintisi (uNight = 2, 11. bölüm, fener.js yönetir): her sokak lambasının açık/kapalı hâli uLampT dokusunda (32 göz: göz = lamba sırası + 14);
//    kapalı lambanın çevresi karanlık (uDim), oyuncunun ve arkadaşının feneri (uTor*) her pikselde hesaplanır, pencereler ve tabelalar da ona bakar (lkPow).
//  • Film tonu: parlak yerler patlamaz, renkler sıcaklaşır.
// Öteki bölümlerde uOn = 0: görüntüleri değişmez.
import * as THREE from '../vendor/three.module.min.js';

export const LOOK = { uOn: { value: 0 }, uStat: { value: null }, uStatM: { value: new THREE.Matrix4() }, uStatS: { value: new THREE.Vector2(1, 1) },
    uExpo: { value: 0.92 }, uNight: { value: 0 }, uCamW: { value: new THREE.Matrix4() },
    uLampP: { value: new THREE.Vector4(18, 7.6, 5.9, 9) },      // aralık, yanlardaki x, yükseklik, z kayması
    uLampZ: { value: new THREE.Vector4(108, -240, -184, 22.5) }, // ilk ve son z; bu z'den sonra (meydan) lambaların x'i
    uLampC: { value: new THREE.Vector3(150, 92, 44) },
    uPolP: { value: [new THREE.Vector3(0, -99, 0), new THREE.Vector3(0, -99, 0)] }, uPolC: { value: [new THREE.Vector3(), new THREE.Vector3()] },
    uLampT: { value: null }, uDim: { value: 0.3 },   // kesinti: lambaların hâli, karanlıkta kalan dolaylı ışık
    uTorP: { value: [new THREE.Vector3(0, -99, 0), new THREE.Vector3(0, -99, 0)] }, uTorD: { value: [new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, -1, 0)] }, uTorC: { value: [new THREE.Vector3(), new THREE.Vector3()] } };
const world2stat = new THREE.Matrix4();

// Gölge kenarı: telefonda 4, bilgisayarda 16 örnek (yumuşak kenar)
const SOFT = matchMedia('(pointer: coarse)').matches ? `    vec2 q=c.xy*uStatS-.5, f=fract(q), t=1./uStatS, b=(floor(q)+.5)*t; float z=c.z-.0007;
    return mix(mix(step(z,lkD(b)),step(z,lkD(b+vec2(t.x,0.))),f.x),mix(step(z,lkD(b+vec2(0.,t.y))),step(z,lkD(b+t)),f.x),f.y);
` : `    vec2 q=c.xy*uStatS-.5, f=fract(q), t=1./uStatS, b=(floor(q)+.5)*t; float z=c.z-.001, s=0.;
    vec4 wx=vec4(1.-f.x,1.,1.,f.x), wy=vec4(1.-f.y,1.,1.,f.y);
    for(int j=0;j<4;j++) for(int i=0;i<4;i++) s+=wx[i]*wy[j]*step(z,lkD(b+vec2(float(i-1),float(j-1))*t));
    return s/9.;
`;
const PARS = `
uniform float uLookOn, uExpo, uNight; uniform mat4 uCamW; uniform vec4 uLampP, uLampZ; uniform vec3 uLampC, uPolP[2], uPolC[2]; uniform sampler2D uStat; uniform mat4 uStatM; uniform vec2 uStatS;
uniform sampler2D uLampT; uniform float uDim; uniform vec3 uTorP[2], uTorD[2], uTorC[2];
float lkLamp(float q){ return texture2D(uLampT,vec2((clamp(q,0.,19.)+.5)/32.,.5)).r; }
float lkPow(float z){ return uNight<1.5?1.:lkLamp(floor((z-uLampP.w)/uLampP.x+.5)+14.); }   // o noktaya en yakın lamba yanıyor mu
float lkD(vec2 p){ return dot(texture2D(uStat,p),vec4(5.9371814e-8,1.5199185e-5,.0038909912,.99609375)); }
float lookShade(){
    if(uLookOn<.5) return 1.;
    vec3 c=(uStatM*vec4(-vViewPosition,1.)).xyz;
    if(c.x<.002||c.y<.002||c.x>.998||c.y>.998) return 1.;
${SOFT}}
vec3 lkNight(vec3 N, vec3 W){
    vec3 e=vec3(0.); float k=floor((W.z-uLampP.w)/uLampP.x);
    for(int i=0;i<2;i++){ float z=(k+float(i))*uLampP.x+uLampP.w; if(z>uLampZ.x||z<uLampZ.y) continue; float lx=z<uLampZ.z?uLampZ.w:uLampP.y, on=lkPow(z); if(on<.004) continue; if(uNight>1.5&&z<uLampZ.z) on*=4.;   // trafo merkezinin projektörleri
        for(int s=-1;s<2;s+=2){ vec3 d=vec3(float(s)*lx,uLampP.z,z)-W; float r2=dot(d,d); d/=sqrt(r2); e+=on*uLampC*(max(dot(N,d),0.)*.85+.15)*smoothstep(-.35,.45,d.y)/(r2+7.); } }
    if(W.z>22.&&abs(W.x)<9.4) e+=lkPow(W.z)*uLampC*.0102*exp(-(9.3-abs(W.x))*.42)*smoothstep(5.,2.,W.y);   // dükkânlardan taşan ışık
    for(int i=0;i<2;i++){ vec3 d=uPolP[i]-W; float r2=dot(d,d); d/=sqrt(r2); e+=uPolC[i]*(max(dot(N,d),0.)*.8+.2)/(r2+5.); }
    if(uNight>1.5) for(int i=0;i<2;i++){ vec3 d=uTorP[i]-W; float r2=dot(d,d), l=max(sqrt(r2),.001); d/=l; float c=dot(-d,uTorD[i]);   // el feneri: parlak göbek, yumuşak kenar, sahibinin çevresinde hafif ışık
        float s=smoothstep(.945,.990,c)*.70+smoothstep(.875,.945,c)*.30, w=max(dot(N,d),0.)*.45+.55*smoothstep(-.35,.15,dot(N,d)); vec3 tl=uTorC[i]*(w*s/(r2+75.)+(.45+.55*max(dot(N,d),0.))*.0016/(1.+r2*.14)); e+=tl/(1.+tl.g*.075); }
    return e;
}
vec3 lookTone(vec3 c){ c*=uExpo; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return clamp(c,0.,1.); }
`;
// Malzemenin gölgelendiricisine durağan gölgeyi ve film tonunu ekler; extra: malzemenin kendi eki
export function patchLook(sh) {
    sh.uniforms.uLookOn = LOOK.uOn; sh.uniforms.uStat = LOOK.uStat; sh.uniforms.uStatM = LOOK.uStatM; sh.uniforms.uStatS = LOOK.uStatS;
    for (const k of ['uExpo', 'uNight', 'uCamW', 'uLampP', 'uLampZ', 'uLampC', 'uPolP', 'uPolC', 'uLampT', 'uDim', 'uTorP', 'uTorD', 'uTorC']) sh.uniforms[k] = LOOK[k];
    sh.fragmentShader = sh.fragmentShader
        .replace('void main() {', PARS + 'void main() {')
        .replace('#include <lights_fragment_begin>', 'float lkS = lookShade();\n' + THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= lkS;'))
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    if(uNight>.5) reflectedLight.directDiffuse += lkNight(inverseTransformDirection(normal,viewMatrix),(uCamW*vec4(-vViewPosition,1.)).xyz)*BRDF_Lambert(diffuseColor.rgb);
    if(uNight>1.5){ float dz=(uCamW*vec4(-vViewPosition,1.)).z, am=mix(uDim,1.,lkLamp((dz-uLampP.w)/uLampP.x+14.)); reflectedLight.indirectDiffuse*=am; reflectedLight.indirectSpecular*=am; }`)
        .replace('#include <tonemapping_fragment>', 'if(uLookOn>.5) gl_FragColor.rgb = lookTone(gl_FragColor.rgb);');
}
const base = function (sh) { patchLook(sh); };
[THREE.MeshLambertMaterial, THREE.MeshStandardMaterial, THREE.MeshPhongMaterial].forEach(M => { M.prototype.onBeforeCompile = base; });

// Durağan gölgeyi çizer. meshes: gölge verenler; sun: güneşe doğru birim vektör; box: gölgenin düşeceği alan {x0,x1,z0,z1,h}; D: güneş gözünün uzaklığı (çok uzun alanda büyütülür: 12. bölüm)
let rt = null, last = null;
const DEPTH = new Map();
function depthMat(m) {
    const k = m.map && m.alphaTest ? m.map.uuid : 'x';
    if (!DEPTH.has(k)) DEPTH.set(k, new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide, ...(k === 'x' ? {} : { map: m.map, alphaTest: 0.45 }) }));
    return DEPTH.get(k);
}
export function bakeStatic(renderer, meshes, sun, bx, W, H) {
    last = [renderer, meshes, sun, bx, W, H];
    if (rt) rt.dispose();
    rt = new THREE.WebGLRenderTarget(W, H, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    const c = new THREE.Vector3((bx.x0 + bx.x1) / 2, 0, (bx.z0 + bx.z1) / 2);
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 600);
    cam.up.set(0, 0, -1); cam.position.copy(c).addScaledVector(sun, bx.D || 300); cam.lookAt(c); cam.updateMatrixWorld(true);
    const b = new THREE.Box3(), v = new THREE.Vector3(), inv = cam.matrixWorld.clone().invert();
    for (const x of [bx.x0, bx.x1]) for (const z of [bx.z0, bx.z1]) for (const y of [-3, bx.h]) b.expandByPoint(v.set(x, y, z).applyMatrix4(inv));
    Object.assign(cam, { left: b.min.x, right: b.max.x, bottom: b.min.y, top: b.max.y, near: Math.max(1, -b.max.z - 120), far: -b.min.z + 10 }); cam.updateProjectionMatrix();
    const sc = new THREE.Scene(); sc.background = new THREE.Color(1, 1, 1); sc.overrideMaterial = null;
    const keep = meshes.map(m => [m, m.material, m.parent, m.visible]);
    meshes.forEach(m => { m.updateWorldMatrix(true, false); });
    const proxies = meshes.map(m => {   // aynı geometri, derinlik malzemesi (asıl sahneye dokunulmaz)
        const p = m.isInstancedMesh ? new THREE.InstancedMesh(m.geometry, depthMat(m.material), m.count) : new THREE.Mesh(m.geometry, Array.isArray(m.material) ? m.material.map(depthMat) : depthMat(m.material));
        if (m.isInstancedMesh) p.instanceMatrix = m.instanceMatrix;
        p.matrixAutoUpdate = false; p.matrix.copy(m.matrixWorld); p.frustumCulled = false; sc.add(p); return p;
    });
    const old = renderer.getRenderTarget(), se = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false;
    renderer.setRenderTarget(rt); renderer.setClearColor(0xffffff, 1); renderer.clear(); renderer.render(sc, cam); renderer.setRenderTarget(old); renderer.setClearColor(0x000000, 1); renderer.shadowMap.enabled = se;
    proxies.length = 0; keep.length = 0;
    world2stat.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    LOOK.uStat.value = rt.texture; LOOK.uStatS.value.set(W, H); LOOK.uOn.value = 1;
}
export function rebakeStatic() { if (last && LOOK.uOn.value) bakeStatic(...last); }
// Sahne çizilmeden hemen önce çağrılır (scene.onBeforeRender)
export function lookFrame(camera) { LOOK.uStatM.value.multiplyMatrices(world2stat, camera.matrixWorld); LOOK.uCamW.value.copy(camera.matrixWorld); }
export function lookOff() { LOOK.uOn.value = 0; LOOK.uNight.value = 0; LOOK.uExpo.value = 0.92; LOOK.uLampP.value.set(18, 7.6, 5.9, 9); LOOK.uLampZ.value.set(108, -240, -184, 22.5); LOOK.uLampC.value.set(150, 92, 44); LOOK.uPolC.value.forEach(c => c.set(0, 0, 0)); LOOK.uTorC.value.forEach(c => c.set(0, 0, 0)); LOOK.uDim.value = 0.3; }

// --- YUMUŞAK KENARLI KUTU: karakterler ve süsler için (keskin küp yerine kenarları yuvarlatılmış) ---
// Birim: her eksende 4 dilim [-1, -(1-r), (1-r), 1]; 96 köşe, 108 üçgen
const RB = (() => {
    const p = [], ix = [], ax = [[0, 1, 2], [1, 2, 0], [2, 0, 1]];
    for (const [a, b, c] of ax) for (const s of [-1, 1]) {
        const o = p.length;
        for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const v = [0, 0, 0]; v[a] = i; v[b] = j; v[c] = s < 0 ? 0 : 3; p.push(v); }
        for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const q = o + j * 4 + i; if (s > 0) ix.push(q, q + 1, q + 5, q, q + 5, q + 4); else ix.push(q, q + 5, q + 1, q, q + 4, q + 5); }
    }
    return { p, ix };
})();
export function roundVerts(w, h, d, r) {
    const H = [w / 2, h / 2, d / 2], pos = [], nor = [];
    for (const v of RB.p) {
        const q = [], n = [];
        for (let k = 0; k < 3; k++) { const e = H[k], inn = e - r, x = v[k] === 0 ? -e : v[k] === 1 ? -inn : v[k] === 2 ? inn : e; q[k] = Math.max(-inn, Math.min(inn, x)); n[k] = v[k] === 0 ? -1 : v[k] === 3 ? 1 : 0; }
        const l = Math.hypot(n[0], n[1], n[2]);
        for (let k = 0; k < 3; k++) { n[k] /= l; pos.push(q[k] + n[k] * r); nor.push(n[k]); }
    }
    return { pos, nor, idx: RB.ix };
}
const RG = new Map();
export function roundGeo(w, h, d, r = Math.min(w, h, d) * 0.36) {
    const k = [w, h, d, r].map(v => v.toFixed(3)).join();
    if (!RG.has(k)) {
        const v = roundVerts(w, h, d, r), g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(v.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(v.nor, 3)); g.setIndex(v.idx);
        RG.set(k, g);
    }
    return RG.get(k);
}

// --- ORGANİK BİÇİMLER: kol, bacak, gövde (kesitlerden örülür; box ile aynı ölçüler) ---
// rings: [y (0 üst, 1 alt), en çarpanı, derinlik çarpanı, z kayması]
const SHAPES = {
    limb: [[-0.02, 0.35, 0.35, 0], [0.015, 0.8, 0.8, 0], [0.09, 1.08, 1.08, 0], [0.3, 1.02, 1.04, 0], [0.52, 0.86, 0.9, 0.02], [0.62, 0.88, 0.92, 0.02], [0.8, 0.78, 0.82, -0.02], [0.96, 0.7, 0.74, 0], [1, 0.4, 0.4, 0]],
    torso: [[-0.05, 0.28, 0.42, 0], [0, 0.55, 0.62, 0], [0.05, 0.86, 0.78, 0], [0.14, 1.04, 0.94, 0], [0.32, 1.02, 1.1, 0.02], [0.6, 0.88, 1.0, 0.02], [0.8, 0.86, 0.96, 0], [0.96, 0.94, 1.0, 0], [1.02, 0.8, 0.85, 0], [1.04, 0.3, 0.3, 0]],
    head: [[-0.0, 0.12, 0.12, 0], [0.03, 0.5, 0.5, -0.02], [0.12, 0.8, 0.82, -0.03], [0.3, 0.98, 1.02, -0.03], [0.5, 1.0, 1.04, -0.02], [0.68, 0.93, 0.98, 0.01], [0.84, 0.76, 0.84, 0.05], [0.95, 0.5, 0.58, 0.08], [1, 0.15, 0.2, 0.09]]
};
export function bodyGeo(shape, w, h, d) {
    const k = shape + [w, h, d].map(v => v.toFixed(3)).join();
    if (!RG.has(k)) {
        const n = 14, pos = [], idx = [], P = shape === 'torso' ? 0.72 : 0.86;
        for (const [t, a, b, z] of SHAPES[shape]) for (let i = 0; i <= n; i++) { const q = i / n * Math.PI * 2, c = Math.cos(q), s = Math.sin(q); pos.push(Math.sign(c) * Math.pow(Math.abs(c), P) * w / 2 * a, h * (0.5 - t), Math.sign(s) * Math.pow(Math.abs(s), P) * d / 2 * b + z * d); }
        for (let j = 0; j < SHAPES[shape].length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
        const N = g.attributes.normal; for (let j = 0; j < SHAPES[shape].length; j++) { const a = j * (n + 1), b = a + n, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
        RG.set(k, g);
    }
    return RG.get(k);
}
