// HIRHIZ 3D: sesler (2D oyunun ses dosyaları kullanılır, ../sfx ve ana klasör)
let ac = null, master = null, musicGain = null, voiceBus = null, voiceOut = null, fxBus = null, muted = false;
import { tr, lang } from './i18n.js?v=1.50';
import { HALK_SES, HALK_EK, HALK_12 } from './halk_ses.js?v=1.50';
const BUF = {}, GAIN = {};
// Konuşmalar: dosyalar çok farklı seviyede kaydedilmiş (bazısı -35 dB), yüklenirken aynı seviyeye getirilir
// ve çalarken müzik kısılır (ducking).
const VOICES = new Set(['ekrem_guzel', 'ekrem_aday', 'bismillah', 'saygili', 'makara', 'sifirla', 'cengiz', 'hasret', 'yaallah', 'savci', 'peygamber', 'lutuf', 'yalarim', 'granny', 'hashasi', 'selo', 'ekrem']);
const VOICE_RMS = 0.28;     // hedef ortalama seviye (~ -11 dB; tepeleri sıkıştırıcı tutar)
const MUSIC_VOL = 0.35, MUSIC_DUCK = 0.08;   // konuşma sürerken müzik iyice kısılır
const VOL = { music: 1, fx: 1, voice: 1 };   // ayarlar paneli (settings.js)
let duckUntil = 0;
function levelGain(d) {   // konuşma için: ortalamayı hedefe çek, tepe 0.98'i geçmesin
    let sum = 0, n = 0, peak = 0;
    for (let c = 0; c < d.numberOfChannels; c++) {
        const a = d.getChannelData(c);
        for (let i = 0; i < a.length; i += 4) { const v = Math.abs(a[i]); sum += v * v; n++; if (v > peak) peak = v; }
    }
    // sessiz kısımlar ortalamayı düşürmesin: yalnızca konuşulan kısma (tepenin %5'inden yüksek) bakılır
    let s2 = 0, n2 = 0; const th = peak * 0.05;
    for (let c = 0; c < d.numberOfChannels; c++) {
        const a = d.getChannelData(c);
        for (let i = 0; i < a.length; i += 4) { const v = Math.abs(a[i]); if (v > th) { s2 += v * v; n2++; } }
    }
    const rms = Math.sqrt((n2 ? s2 / n2 : sum / Math.max(1, n)));
    if (!rms || !peak) return 1;
    return Math.max(1, Math.min(VOICE_RMS / rms, 2.5 / peak, 12));   // tepe aşımını voiceBus sıkıştırıcısı yumuşatır
}
const FILES = {
    hit: ['../sfx/hit1.mp3', '../sfx/hit2.mp3', '../sfx/hit3.mp3', '../sfx/hit4.mp3', '../sfx/hit5.mp3'],
    coin: ['../pickupCoin.wav'],
    boom: ['../explosion.wav'],
    ouch: ['../sfx/ahh.mp3'],
    cry: ['../sfx/uufff.mp3'],
    cry_kadin: ['../sfx/kadin_cry.mp3'],     // kırmızılı kadın ölünce (kadın sesi)
    ah_kadin: ['../sfx/kadin_ah.mp3'],       // kırmızılı kadın vurulunca
    saygili: ['../sfx/saygili_giris.mp3'],
    makara: ['../sfx/makara_giris.mp3'],      // 2. bölüm sonu: Egemen Bağış'a benzeyen karakter kutlar (makara.mp3'ün ilk 10 sn'si)   // 2. bölüm SAYGILI gelince (kullanıcının verdiği sesin ilk 20 sn'si)
    sifirla: ['../sfx/sifirla.mp3'],          // 3. bölüm: kaset alınınca ve kasa sıfırlarken
    cengiz: ['../sfx/milletinminakoycaz.mp3'], // 3. bölüm sonu: Cengiz
    hasret: ['../sfx/hasret.mp3'],            // 5. bölüm: FETÖ gelince HIRHIZ "Hocam gel, bu hasret bitsin!"
    yaallah: ['../sfx/feto2_greet.mp3'],      // FETÖ öfkelenince "Ya Allah!"
    savci: ['../sfx/savci.mp3'],              // 5. bölüm sonu: HIRHIZ "Bir savcı 2 polisle hepinizi bitiririm!"
    peygamber: ['../sfx/sonpeygamber.mp3'],   // 5. bölüm sonu: kutlamaya gelen adam
    lutuf: ['../sfx/lutuf.mp3'],
    yalarim: ['../sfx/yalarim.mp3'],          // 4. bölüm sonu: yalarım amca (2D'de 2. bölüm sonundaydı)              // 4. bölüm sonu: HIRHIZ "15 Temmuz Allah'ın bir lütfü!"
    granny: ['../sfx/gotununkili.mp3'],       // 1. bölüm sonu: koşarak gelen teyzelerin tezahüratı
    hashasi: ['../sfx/hashasi.mp3'],          // 6. bölüm sonu: HIRHIZ "Bunlar haşhaşi! Bunlar sülük!"
    selo: ['../sfx/selo_giris.mp3'],          // 9. bölüm SELO gelince (kullanıcının verdiği sesin 25-35 sn'si)
    ekrem: ['../sfx/ekrem_guzel.mp3'],        // 10. bölüm EKREM: "Her şey çok güzel olacak!"
    ekrem_guzel: ['../sfx/ekrem_guzel.mp3'], ekrem_aday: ['../sfx/ekrem_aday.mp3'],   // hikâye replikleri (story2d.js STORY_VOICES)
    bismillah: ['../sfx/bismillah.mp3']       // FETÖ: "Ya Allah, bismillah!" (gelirken ve bastonla vurmadan önce; boss_feto.js sayBismillah)
};
try { muted = localStorage.getItem('hirhizMute') === '1'; } catch (e) {}

const music = new Audio();
music.loop = true; music.volume = 0.35;

// Sekme arkadayken sus, dönünce aç. iPhone telefon görüşmesi / uygulama değişimi sonrası sesi ancak dokunuşla açtırır
const wake = () => { if (ac && ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {}); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); else if (ac) ac.suspend(); });
addEventListener('pointerdown', wake, true);

export function unlockAudio() {
    if (ac) { wake(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ac.destination);
    // Konuşmalar sıkıştırıcıdan geçer: yükseltilen seslerin tepeleri cızırdamasın
    voiceBus = ac.createDynamicsCompressor();
    voiceBus.threshold.value = -14; voiceBus.knee.value = 6; voiceBus.ratio.value = 12;
    voiceBus.attack.value = 0.003; voiceBus.release.value = 0.2;
    voiceOut = ac.createGain(); voiceBus.connect(voiceOut); voiceOut.connect(master);
    fxBus = ac.createGain(); fxBus.connect(master);   // efektler ve sentezlenen bütün sesler
    // Müzik de Web Audio'dan geçer: iPhone'da <audio>.volume çalışmaz (müzik hep tam seste kalıyordu) ve konuşmada kısılabilsin
    try {
        musicGain = ac.createGain(); musicGain.gain.value = MUSIC_VOL * VOL.music;
        ac.createMediaElementSource(music).connect(musicGain); musicGain.connect(master);
        music.volume = 1;
    } catch (e) { musicGain = null; }
    applyVolumes();
    for (const k in FILES) {
        BUF[k] = [];
        FILES[k].forEach((src, i) => fetch(src).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b))
            .then(d => { BUF[k][i] = d; (GAIN[k] = GAIN[k] || [])[i] = VOICES.has(k) ? levelGain(d) : 1; }).catch(() => {}));
    }
    loadCrowd();
}

function applyVolumes() {
    if (!ac) return;
    fxBus.gain.cancelScheduledValues(ac.currentTime); fxBus.gain.value = VOL.fx; voiceOut.gain.value = VOL.voice;
    if (musicGain) { musicGain.gain.cancelScheduledValues(ac.currentTime); musicGain.gain.value = MUSIC_VOL * VOL.music; } else music.volume = Math.min(1, MUSIC_VOL * VOL.music);
}
export function setVolumes(v) { Object.assign(VOL, v); applyVolumes(); }   // { music, fx, voice }: 0 .. 1.5

export function playSfx(name, { rate = 1, vol = 1 } = {}) {
    if (!ac || muted) return 0;
    const all = BUF[name] || [], idx = all.map((b, i) => b ? i : -1).filter(i => i >= 0);
    if (!idx.length) return 0;
    const i = idx[Math.floor(Math.random() * idx.length)];
    const src = ac.createBufferSource();
    src.buffer = all[i];
    const voice = VOICES.has(name);
    src.playbackRate.value = voice ? rate : rate * (0.95 + Math.random() * 0.1);
    const g = ac.createGain(); g.gain.value = vol * ((GAIN[name] && GAIN[name][i]) || 1);
    src.connect(g); g.connect(voice ? voiceBus : fxBus); src.start();
    lastSrc = src;
    const dur = src.buffer.duration / src.playbackRate.value;   // çalan sesin süresi (saniye)
    if (voice) { stopShouts(); talkEnd = Math.max(talkEnd, ac.currentTime + dur); duck(dur, dur < 4 ? 0.7 : 1); }   // uzun girişlerde (SAYGILI 20 sn) efektler kısılmaz
    return dur;
}

// Konuşma boyunca müziği ve biraz da efektleri kıs (söz anlaşılsın), bitince yavaşça geri aç. fx: efektlerin indiği seviye (1: kısılmaz)
function duck(dur, fx) {
    const now = ac.currentTime;
    duckUntil = Math.max(duckUntil, now + dur);
    const dip = (g, low, full) => {
        g.cancelScheduledValues(now);
        g.setValueAtTime(g.value, now);
        g.linearRampToValueAtTime(low, now + 0.15);
        g.setValueAtTime(low, duckUntil);
        g.linearRampToValueAtTime(full, duckUntil + 0.6);
    };
    if (fx < 1) dip(fxBus.gain, fx * VOL.fx, VOL.fx);
    if (musicGain) dip(musicGain.gain, MUSIC_DUCK * VOL.music, MUSIC_VOL * VOL.music);
}

// Sentezlenmiş kısa sesler (zıplama, balyoz savurma, tencere)
export function beep(type) {
    if (!ac || muted) return;
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.connect(g); g.connect(fxBus);
    if (type === 'jump') { o.type = 'square'; o.frequency.setValueAtTime(320, t); o.frequency.exponentialRampToValueAtTime(640, t + 0.12); g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15); o.start(t); o.stop(t + 0.16); }
    else if (type === 'swing') { o.type = 'sawtooth'; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.18); g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2); o.start(t); o.stop(t + 0.21); }
    else if (type === 'pan') { o.type = 'triangle'; o.frequency.setValueAtTime(1400 + Math.random() * 300, t); g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25); o.start(t); o.stop(t + 0.26); }
    else if (type === 'mine') { o.type = 'square'; o.frequency.setValueAtTime(1900, t); g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07); o.start(t); o.stop(t + 0.08); }
    else if (type === 'roll') { o.type = 'triangle'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(130, t + 0.22); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.09, t + 0.05); g.gain.exponentialRampToValueAtTime(0.001, t + 0.26); o.start(t); o.stop(t + 0.27); }
    else if (type === 'stomp') { o.type = 'square'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(880, t + 0.1); g.gain.setValueAtTime(0.1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.start(t); o.stop(t + 0.19); }
}

// Kedi miyavı (kediler.js): perdesi yükselip inen iki kaynak, ağzın açılıp kapanması gibi kayan süzgeç. deep: dev kedi (0.3 gibi: kalın ve uzun)
export function meow(vol = 1, deep = 1) {
    if (!ac || muted) return;
    const t = ac.currentTime, k = (0.92 + Math.random() * 0.25) * deep, len = (0.5 + Math.random() * 0.2) / Math.sqrt(deep), f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = 'bandpass'; f.Q.value = 2.2; f.frequency.setValueAtTime(900 * k, t); f.frequency.linearRampToValueAtTime(2300 * k, t + len * 0.35); f.frequency.linearRampToValueAtTime(1000 * k, t + len);
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.3 * vol, t + 0.06); g.gain.setValueAtTime(0.26 * vol, t + len * 0.6); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    [['sawtooth', 1], ['triangle', 1.005]].forEach(([type, d]) => {
        const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(480 * k * d, t); o.frequency.linearRampToValueAtTime(760 * k * d, t + len * 0.3); o.frequency.linearRampToValueAtTime(420 * k * d, t + len);
        o.connect(f); o.start(t); o.stop(t + len + 0.02);
    });
    f.connect(g); g.connect(fxBus);
}
// Gürültü sesi (TOMA'nın su tazyiki): süzgeçten geçmiş beyaz gürültü, yavaşça söner
let noiseBuf = null;
export function hiss(dur = 1.5, freq = 1400, vol = 0.18) {
    if (!ac || muted) return;
    if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const t = ac.currentTime, src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noiseBuf; src.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.7;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.08); g.gain.setValueAtTime(vol, t + dur - 0.3); g.gain.linearRampToValueAtTime(0, t + dur);
    src.connect(f); f.connect(g); g.connect(fxBus); src.start(t); src.stop(t + dur + 0.05);
}
// Jet geçişi: arkadan yaklaşan uğultu yükselir, yanından geçerken tepe yapar, sonra kalınlaşarak uzaklaşır (Doppler hissi)
export function jetPass(dur = 2.6, vol = 0.32, peakAt = 0.55) {
    if (!ac || muted) return;
    if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const t = ac.currentTime, src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noiseBuf; src.loop = true; f.type = 'lowpass'; f.Q.value = 1.2;
    const pk = t + dur * peakAt;
    f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(3800, pk); f.frequency.exponentialRampToValueAtTime(250, t + dur);
    g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(vol, pk); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(fxBus); src.start(t); src.stop(t + dur + 0.05);
    // motorun ıslığı (yükselip düşen ton)
    const o = ac.createOscillator(), og = ac.createGain(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(900, pk); o.frequency.exponentialRampToValueAtTime(260, t + dur);
    og.gain.setValueAtTime(0.001, t); og.gain.exponentialRampToValueAtTime(vol * 0.12, pk); og.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(og); og.connect(fxBus); o.start(t); o.stop(t + dur + 0.05);
}
// Ses duvarı patlaması: çift "BUM" (N dalgası) + derin gümbürtü
export function sonicBoom() {
    if (!ac || muted) return;
    playSfx('boom', { rate: 0.5, vol: 1 });
    setTimeout(() => playSfx('boom', { rate: 0.42, vol: 0.9 }), 110);
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(28, t + 1.2);
    g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.3);
    o.connect(g); g.connect(fxBus); o.start(t); o.stop(t + 1.35);
}
// Goril kükremesi: hırıltılı gürültü + titreyen kalın testere dişi
export function roar(dur = 1.1) {
    if (!ac || muted) return;
    if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const t = ac.currentTime, src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noiseBuf; src.loop = true; f.type = 'bandpass'; f.frequency.setValueAtTime(420, t); f.frequency.linearRampToValueAtTime(260, t + dur); f.Q.value = 2;
    g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.12); g.gain.setValueAtTime(0.5, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(fxBus); src.start(t); src.stop(t + dur + 0.05);
    const o = ac.createOscillator(), og = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(150, t); o.frequency.linearRampToValueAtTime(95, t + dur);
    lfo.frequency.value = 23; lg.gain.value = 18; lfo.connect(lg); lg.connect(o.frequency);
    og.gain.setValueAtTime(0.001, t); og.gain.exponentialRampToValueAtTime(0.16, t + 0.1); og.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(og); og.connect(fxBus); o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
}
// Göğüs davulu: art arda boğuk gümlemeler
export function chestBeat(n = 6, gap = 0.13) {
    if (!ac || muted) return;
    const t0 = ac.currentTime + 0.15;
    for (let i = 0; i < n; i++) {
        const t = t0 + i * gap, o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.1);
        g.gain.setValueAtTime(0.55, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        o.connect(g); g.connect(fxBus); o.start(t); o.stop(t + 0.13);
    }
}
// Tencere tokuşturma: metalin birbirine uymayan titreşimleri + kısa vuruş gürültüsü
export function clang(vol = 0.3, seed = 0) {
    if (!ac || muted || vol <= 0.01) return;
    const t = ac.currentTime, f0 = 520 + (seed * 137 % 1) * 380, out = ac.createGain(); out.gain.value = vol; out.connect(fxBus);
    [1, 1.52, 2.27, 2.93, 4.1].forEach((r, i) => { const o = ac.createOscillator(), g = ac.createGain(), d = 0.42 / (1 + i * 0.55); o.type = i ? 'sine' : 'triangle'; o.frequency.value = f0 * r * (1 + Math.random() * 0.012); g.gain.setValueAtTime(0.3 / (1 + i * 0.4), t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.02); });
    noise(t, 0.035, 3800, 0.5, out);
}
function noise(t, dur, freq, vol, dest, type = 'bandpass') {
    if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random()); s.stop(t + dur + 0.02);
}
// --- ARABA (12. bölüm) ---
// Motor: her karede çağrılır, çağrı kesilince (duraklatma, menü, bölüm sonu) 0,2 saniyede kendiliğinden susar. v: hız (m/s)
let eng = null;
export function engine(v, { gas = false, turbo = false, air = false } = {}) {
    if (!ac || muted) return;
    if (!eng) {
        const o1 = ac.createOscillator(), o2 = ac.createOscillator(), o3 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), g2 = ac.createGain(), g3 = ac.createGain(), w = ac.createBufferSource(), wf = ac.createBiquadFilter(), wg = ac.createGain();
        o1.type = 'sawtooth'; o2.type = 'square'; o3.type = 'triangle'; f.type = 'lowpass'; f.Q.value = 1.2; g.gain.value = 0; g2.gain.value = 0.5; g3.gain.value = 0.8; o1.connect(f); o2.connect(g2); g2.connect(f); o3.connect(g3); g3.connect(f); f.connect(g); g.connect(fxBus);
        noise(ac.currentTime, 0.01, 800, 0.0001, fxBus); w.buffer = noiseBuf; w.loop = true; wf.type = 'bandpass'; wf.frequency.value = 620; wf.Q.value = 0.5; wg.gain.value = 0; w.connect(wf); wf.connect(wg); wg.connect(fxBus); [o1, o2, o3, w].forEach(o => o.start()); eng = { o1, o2, o3, f, g, wf, wg };
    }
    const t = ac.currentTime, G4 = [0, 9, 18, 28, 60], k = G4.findIndex(x => v < x), i = Math.max(1, k < 0 ? 4 : k), u = (v - G4[i - 1]) / (G4[i] - G4[i - 1]), hz = (i === 1 ? 34 + u * 52 : 54 + u * (i === 4 ? 46 : 34)) * (air ? 1.25 : 1) * (turbo ? 1.12 : 1);   // vites değiştikçe devir düşer
    const set = (p, val, c = 0.05) => { p.cancelScheduledValues(t); p.setTargetAtTime(val, t, c); }, vol = gas || turbo ? 0.074 : 0.044;
    set(eng.o1.frequency, hz); set(eng.o2.frequency, hz * 0.5); set(eng.o3.frequency, hz * 2.01); set(eng.f.frequency, 260 + v * 16 + (gas ? 260 : 0) + (turbo ? 500 : 0)); set(eng.g.gain, vol); eng.g.gain.setTargetAtTime(0, t + 0.16, 0.06);
    set(eng.wf.frequency, 420 + v * 16); set(eng.wg.gain, Math.min(0.11, v * v * 0.000045)); eng.wg.gain.setTargetAtTime(0, t + 0.16, 0.06);
}
// Korna: iki sesli; her seferinde başka bir araba
export function horn(vol = 1) {
    if (!ac || muted) return; const t = ac.currentTime, f = [392, 440, 349, 494][Math.random() * 4 | 0], n = Math.random() < 0.4 ? 2 : 1, d = n === 2 ? 0.13 : 0.34;
    for (let i = 0; i < n; i++) [f, f * 1.26].forEach(h => { const o = ac.createOscillator(), g = ac.createGain(), q = ac.createBiquadFilter(), a = t + i * 0.2; o.type = 'sawtooth'; o.frequency.value = h; q.type = 'lowpass'; q.frequency.value = 1900; g.gain.setValueAtTime(0.001, a); g.gain.linearRampToValueAtTime(0.07 * vol, a + 0.015); g.gain.setValueAtTime(0.07 * vol, a + d); g.gain.linearRampToValueAtTime(0.001, a + d + 0.05); o.connect(q); q.connect(g); g.connect(fxBus); o.start(a); o.stop(a + d + 0.07); });
}
// Lastik cıyaklaması
export function screech(vol = 1) { if (!ac || muted) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(960 + Math.random() * 240, t); o.frequency.linearRampToValueAtTime(820, t + 0.2); g.gain.setValueAtTime(0.055 * vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.24); o.connect(g); g.connect(fxBus); o.start(t); o.stop(t + 0.25); noise(t, 0.2, 2300, 0.2 * vol, fxBus); }
// Gişe bipi: k perdeyi değiştirir
export function chime(k = 1) { if (!ac || muted) return; const t = ac.currentTime; [[1175, 0], [1568, 0.09]].forEach(([f, a]) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = f * k; g.gain.setValueAtTime(0.05, t + a); g.gain.setValueAtTime(0.05, t + a + 0.07); g.gain.exponentialRampToValueAtTime(0.001, t + a + 0.16); o.connect(g); g.connect(fxBus); o.start(t + a); o.stop(t + a + 0.17); }); }
// Çarpma: gövde gümlemesi, sac ve cam
export function crash(vol = 1) { if (!ac || muted) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.22); g.gain.setValueAtTime(0.5 * vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(g); g.connect(fxBus); o.start(t); o.stop(t + 0.31); noise(t, 0.22, 700, 0.55 * vol, fxBus, 'lowpass'); noise(t + 0.02, 0.35, 4200, 0.16 * vol, fxBus, 'highpass'); clang(0.22 * vol, Math.random()); }
// Fatura yazıcısı: iğne vuruşlu cızırtı ve satır sonları
export function printer(dur = 3) { if (!ac || muted) return; const t = ac.currentTime; for (let a = 0; a < dur; a += 0.058) noise(t + a, 0.034, 2600 + (Math.floor(a / 0.4) % 2) * 700, 0.42, fxBus); for (let a = 0.38; a < dur; a += 0.4) noise(t + a, 0.07, 900, 0.5, fxBus, 'lowpass'); }
// --- ELEKTRİK (11. bölüm) ---
// Kıvılcım: 100 Hz'le kesilen cızırtı (hoparlörde ark sesi)
export function zap(vol = 1, dur = 0.35) {
    if (!ac || muted || vol <= 0.01) return;
    const t = ac.currentTime, out = ac.createGain(), am = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
    out.gain.setValueAtTime(0.42 * vol, t); out.gain.setValueAtTime(0.42 * vol, t + dur * 0.7); out.gain.exponentialRampToValueAtTime(0.001, t + dur); out.connect(fxBus);
    am.gain.value = 0.5; lfo.type = 'square'; lfo.frequency.value = 97 + Math.random() * 12; lg.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain); am.connect(out);
    noise(t, dur, 5200, 0.9, am, 'highpass'); noise(t, dur, 2300, 0.8, am);
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(100, t); g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(out); o.start(t); lfo.start(t); o.stop(t + dur); lfo.stop(t + dur);
}
// Şalter: ağır bir tak, ardından kısa trafo uğultusu
export function relay(vol = 1) {
    if (!ac || muted || vol <= 0.01) return;
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.07); g.gain.setValueAtTime(0.3 * vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1); o.connect(g); g.connect(fxBus); o.start(t); o.stop(t + 0.11);
    noise(t, 0.05, 1900, 0.5 * vol, fxBus);
    [100, 200, 300].forEach((f, i) => { const h = ac.createOscillator(), q = ac.createGain(); h.type = 'triangle'; h.frequency.value = f; q.gain.setValueAtTime(0.001, t + 0.05); q.gain.linearRampToValueAtTime(0.06 * vol / (i + 1), t + 0.15); q.gain.exponentialRampToValueAtTime(0.001, t + 0.9); h.connect(q); q.connect(fxBus); h.start(t + 0.05); h.stop(t + 0.92); });
}
// Kısa devre: patlama, cızırtı ve elektriğin sönerken inen uğultusu
export function shortCircuit() {
    if (!ac || muted) return;
    playSfx('boom', { rate: 0.8, vol: 0.9 }); zap(1.2, 0.9);
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(34, t + 1.5); f.type = 'lowpass'; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(180, t + 1.5);
    g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.6); o.connect(f); f.connect(g); g.connect(fxBus); o.start(t); o.stop(t + 1.65);
}
// Bekçi düdüğü: içindeki bilyenin titrettiği iki yakın ton
export function whistle(vol = 1, dur = 0.5) {
    if (!ac || muted || vol <= 0.01) return;
    const t = ac.currentTime, g = ac.createGain(), am = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); l.type = 'triangle'; l.frequency.value = 34; lg.gain.value = 0.42; am.gain.value = 0.58; l.connect(lg); lg.connect(am.gain);
    [2780, 2915].forEach(f => { const o = ac.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f * 0.94, t); o.frequency.linearRampToValueAtTime(f, t + 0.05); o.connect(am); o.start(t); o.stop(t + dur + 0.02); });
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.15 * vol, t + 0.03); g.gain.setValueAtTime(0.15 * vol, t + dur * 0.8); g.gain.linearRampToValueAtTime(0.001, t + dur); am.connect(g); g.connect(fxBus); l.start(t); l.stop(t + dur + 0.02); noise(t, dur, 3100, 0.05 * vol, g);
}
// Dev kedinin tıslaması / hırlaması ve mırlaması (24 Hz titreşim)
export function catHiss(vol = 1, dur = 0.7) { if (!ac || muted) return; const t = ac.currentTime; noise(t, dur, 3400, 0.55 * vol, fxBus); noise(t, dur * 0.8, 1300, 0.4 * vol, fxBus); }
export function growl(dur = 1.1, vol = 1, f0 = 88, rate = 27) {
    if (!ac || muted) return;
    const t = ac.currentTime, o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), am = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * 0.8, t + dur); f.type = 'lowpass'; f.frequency.value = 620; f.Q.value = 3;
    am.gain.value = 0.55; l.type = 'triangle'; l.frequency.value = rate; lg.gain.value = 0.45; l.connect(lg); lg.connect(am.gain);
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.4 * vol, t + dur * 0.25); g.gain.setValueAtTime(0.4 * vol, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(f); f.connect(am); am.connect(g); g.connect(fxBus); o.start(t); l.start(t); o.stop(t + dur + 0.05); l.stop(t + dur + 0.05);
}
// Yumurta / domates patlaması: ıslak şap
export function splatSound(vol = 1) {
    if (!ac || muted) return; const t = ac.currentTime; noise(t, 0.13, 900, 0.5 * vol, fxBus, 'lowpass');
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.1); g.gain.setValueAtTime(0.22 * vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.13); o.connect(g); g.connect(fxBus); o.start(t); o.stop(t + 0.14);
}
// --- BALKON HALKI: hazır kayıtlar (sfx/halk_<dil>.mp3, 11. bölümünkiler halk11_<dil>.mp3, 12. bölümün trafiğindekiler halk12_<dil>.mp3; hangi söz nerede: halk_ses.js; hepsini tools/halk_sesleri.py yazar) ---
// Eskiden sözleri cihazın kendi konuşma sesi okuyordu: telefon o okurken oyunun bütün sesini kısıyor, o dilde iyi sesi olmayan cihazda söz
// anlaşılmıyordu. Artık herkes aynı kayıtları duyar; uzaklık sesi kısmaz, aynı anda tek kişi bağırır, karakterlerin konuşması bölünmez.
const BANKS = [{ T: HALK_SES, file: 'halk' }, { T: HALK_EK, file: 'halk11' }, { T: HALK_12, file: 'halk12' }], crowd = { src: null, g: null };   // ikincisi yalnız 11., üçüncüsü yalnız 12. bölümde iner
let talkEnd = 0;   // konuşan karakterin sözü ne zaman bitiyor (ses saati)
export function loadCrowd(i = 0) {   // yalnız oyunun dili indirilir
    const B = BANKS[i], l = B.T[lang] ? lang : 'tr';
    if (!ac || B.lang === l) return;
    B.lang = l; B.buf = null;
    fetch(`../sfx/${B.file}_${l}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b))
        .then(d => { B.buf = d; B.gain = levelGain(d); }).catch(() => { B.lang = ''; });   // olmadıysa bir sonraki bağırışta yeniden dener
}
// Döner: sözün süresi (sn); 0: ses çalınamıyor (kapalı ya da kayıt inmedi); -1: şu an başkası konuşuyor, biraz sonra yeniden dene
export function shout(text, { woman = false, seed = 0 } = {}) {
    const n = BANKS.findIndex(b => (b.T.lines || []).includes(text));
    if (!ac || muted || n < 0) return 0;
    loadCrowd(n);
    const now = ac.currentTime, B = BANKS[n], V = B.T[B.lang], i = B.T.lines.indexOf(text);
    if (!B.buf || !V) return 0;
    if (crowd.src || now < talkEnd + 0.4) return -1;
    const men = Object.keys(V).filter(k => k[0] === 'm'), [at, len] = V[woman ? 'f1' : men[Math.floor(seed * 13.7) % men.length]][i], rate = 0.95 + (seed * 7.3 % 1) * 0.1;
    const src = ac.createBufferSource(), g = ac.createGain();
    src.buffer = B.buf; src.playbackRate.value = rate; g.gain.value = B.gain; src.connect(g); g.connect(voiceBus);
    src.onended = () => { if (crowd.src === src) crowd.src = null; };
    src.start(now, Math.max(0, at - 0.04), len + 0.14);   // pay: mp3'ün başındaki boşluğu her tarayıcı aynı kesmez
    crowd.src = src; crowd.g = g; duck(len / rate, 0.35);
    return len / rate;
}
export function stopShouts() {
    const s = crowd.src; if (!s) return;
    crowd.src = null; crowd.g.gain.setTargetAtTime(0, ac.currentTime, 0.03);
    try { s.stop(ac.currentTime + 0.15); } catch (e) {}
}
// Siren: iki tonlu (TOMA meydana girerken)
export function siren(dur = 2.4) {
    if (!ac || muted) return;
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = 'square'; o.connect(g); g.connect(fxBus);
    for (let k = 0; k * 0.4 < dur; k++) o.frequency.setValueAtTime(k % 2 ? 660 : 880, t + k * 0.4);
    g.gain.setValueAtTime(0.045, t); g.gain.setValueAtTime(0.045, t + dur - 0.2); g.gain.linearRampToValueAtTime(0, t + dur);
    o.start(t); o.stop(t + dur);
}
let wantMusic = false;   // müzik şu an çalmalı mı (menüde hayır): sessizden çıkınca yalnızca o zaman başlar
export function playMusic(src) {
    wantMusic = true;
    if (!music.src.endsWith(src.replace('..', ''))) music.src = src;
    if (!muted) music.play().catch(() => {});
}
export function stopMusic() { wantMusic = false; music.pause(); }
// Parçanın hızı, perdesi değişmeden (11. bölümün canavarı kızdıkça hızlanır); işi biten 1'e döndürür
export function musicRate(v = 1) { try { music.preservesPitch = music.webkitPreservesPitch = true; music.playbackRate = v; } catch (e) {} }
// Hikâye replikleri: aynı anda tek konuşma (yenisi gelince eskisi susar)
let lastSrc = null, voiceSrc = null;
export function playVoice(kind) { stopVoice(); const d = playSfx(kind); if (d) voiceSrc = lastSrc; return d; }
export function stopVoice() { if (voiceSrc) { try { voiceSrc.stop(); talkEnd = 0; } catch (e) {} } voiceSrc = null; }
export const talking = () => !!ac && !muted && ac.currentTime < talkEnd;   // şu an bir karakter konuşuyor mu (iki söz üst üste binmesin)
export function isMuted() { return muted; }
export function setMuted(m) {
    muted = m;
    try { localStorage.setItem('hirhizMute', m ? '1' : '0'); } catch (e) {}
    if (master) master.gain.value = m ? 0 : 0.8;
    if (m) music.pause(); else if (wantMusic) music.play().catch(() => {});
}
export function audioDebug() { return { gains: GAIN, music: !!musicGain, playing: !music.paused, vol: ac && { music: musicGain && musicGain.gain.value, fx: fxBus.gain.value, voice: voiceOut.gain.value } }; }   // yalnızca testler için
