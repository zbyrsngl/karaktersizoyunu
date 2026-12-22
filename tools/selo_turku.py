# Özgün türkü: "Yol Ver Dağlar" — SELO'nun kapışma müziği (9. bölüm). Bağlama (Karplus-Strong tel), kaval, davul. Beste özgün, lisans gerektirmez.
# Kullanım: python tools/selo_turku.py cikti.wav   sonra: ffmpeg -i cikti.wav -b:a 112k sfx/selo_turku.mp3
import sys, wave
import numpy as np
SR, BPM = 44100, 100
E8 = 60 / BPM / 2                      # sekizlik
rng = np.random.default_rng(21)
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
SEG = 70.6                             # Hüseyni: 2. derece (si) çeyrek sese yakın pes
A, C, D, E, F, G, a, b, c, d, e, g = 69, 72, 74, 76, 77, 79, 81, 82.6, 84, 86, 88, 91
R = None
# Her ölçü 8 sekizlik: (nota, süre)
V1 = [[(E,1),(E,1),(F,1),(E,1),(D,2),(E,2)], [(D,1),(C,1),(D,1),(E,1),(C,2),(SEG,2)],
      [(C,1),(C,1),(D,1),(C,1),(SEG,2),(C,2)], [(SEG,1),(A,1),(SEG,1),(C,1),(A,4)]]
V2 = [[(a,2),(a,1),(G,1),(E,2),(G,2)], [(F,1),(E,1),(F,1),(G,1),(E,4)],
      [(D,1),(E,1),(F,1),(E,1),(D,1),(C,1),(D,2)], [(C,1),(SEG,1),(C,1),(SEG,1),(A,4)]]
NK = [[(a,3),(b,1),(c,2),(b,2)], [(a,1),(G,1),(a,1),(b,1),(a,4)],
      [(G,2),(a,1),(G,1),(F,1),(E,1),(G,2)], [(F,1),(E,1),(D,1),(F,1),(E,4)],
      [(E,2),(F,1),(E,1),(D,2),(E,2)], [(D,1),(C,1),(D,1),(E,1),(C,4)],
      [(SEG,1),(C,1),(D,1),(C,1),(SEG,1),(C,1),(SEG,1),(A,1)], [(A,6),(R,2)]]
ARA = [[(A,1),(E,1),(E,1),(D,1),(E,1),(G,1),(a,2)], [(G,1),(a,1),(G,1),(E,1),(D,1),(E,1),(C,2)],
       [(D,1),(E,1),(D,1),(C,1),(SEG,1),(C,1),(D,2)], [(C,1),(SEG,1),(A,1),(SEG,1),(A,4)]]
# (ezgi, kaval çalar mı, davul)
FORM = [(ARA,0,0),(V1,1,1),(V2,1,1),(NK,1,1),(ARA,0,1),(V1,1,1),(V2,1,1),(NK,1,1)]
bars = [(m, k, dr) for mel, k, dr in FORM for m in mel]
N = int(round(len(bars) * 8 * E8 * SR))
saz, kav, drm = np.zeros(N), np.zeros(N), np.zeros(N)
def add(buf, t, s):                    # sondaki kuyruk başa sarar: döngü dikişsiz
    i = int(t * SR) % N; idx = (i + np.arange(len(s))) % N; np.add.at(buf, idx, s)
CACHE = {}
def pluck(m, dur, bright=0.5):         # Karplus-Strong: gecikme hattı periyot periyot
    key = (m, round(dur, 3), bright)
    if key in CACHE: return CACHE[key]
    f, over = hz(m), 1
    P = SR / f - 0.5; n0 = int(P); n = int(dur * SR); x = rng.uniform(-1, 1, n0)
    for _ in range(int(3 - bright * 4)): x = 0.5 * (x + np.roll(x, 1))
    x -= np.roll(x, max(1, n0 // 7)) * 0.7                       # eşiğe yakın mızrap
    out = np.empty(n + n0); cur = x; o = 0; loss = 0.996 if m < 70 else 0.993
    while o < n:
        out[o:o + n0] = cur; prev = np.concatenate(([cur[-1]], cur[:-1])); cur = loss * 0.5 * (cur + prev) + 0; o += n0
    y = out[:n]; t = np.arange(n) / SR
    # tam perde: örneklemeyle ince akort
    y = np.interp(np.arange(n) * (f / (SR / (n0 + 0.5))), np.arange(n), y, right=0)
    y *= np.minimum(1, (dur - t) / 0.03); y /= np.max(np.abs(y)) + 1e-9
    CACHE[key] = y; return y
def kaval(m0, m, dur):                 # nefesli: kayarak girer, sonda titrer
    n = int(dur * SR); t = np.arange(n) / SR
    glide = m + (m0 - m) * np.exp(-t * 38) if m0 else np.full(n, float(m))
    vib = 0.22 * np.sin(2 * np.pi * 5.4 * t) * np.clip((t - 0.22) * 4, 0, 1)
    ph = 2 * np.pi * np.cumsum(hz(glide + vib)) / SR
    s = np.sin(ph) + 0.42 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph) + 0.07 * np.sin(4 * ph)
    nz = rng.normal(0, 1, n); nz = np.convolve(nz, np.ones(6) / 6, 'same')
    en = np.minimum(1, t / 0.05) * np.minimum(1, (dur - t) / 0.06) * (0.85 + 0.15 * np.sin(2 * np.pi * 5.4 * t))
    return (s + nz * 0.16) * en
for bi, (mel, kv, dr) in enumerate(bars):
    t0 = bi * 8 * E8; pos = 0; prev = None
    for m, du in mel:
        if m is not None:
            hits = max(1, du) * 2 if du > 1 else (2 if rng.random() < 0.35 else 1)          # uzun seste mızrap taraması
            for k in range(hits):
                h = du * E8 / hits; at = t0 + pos * E8 + k * h + rng.uniform(0, 0.006); v = (1 if k == 0 else 0.42 + 0.1 * (k % 2))
                add(saz, at, pluck(m, 0.9) * v); add(saz, at + 0.004, pluck(m - 12, 1.0) * v * 0.55)
            if du == 2 and rng.random() < 0.5: add(saz, t0 + pos * E8 - 0.05, pluck(m + 2, 0.12) * 0.5)   # çarpma
            if kv: add(kav, t0 + pos * E8, kaval(prev or m - 1, m, du * E8 * 0.98))
            prev = m
        pos += du
    for s8, v in [(0, 1), (3, .55), (4, .8), (6, .55), (7, .4)]:                            # dem telleri
        add(saz, t0 + s8 * E8, pluck(45, 1.4, 0.3) * v * 0.6); add(saz, t0 + s8 * E8 + 0.007, pluck(52, 1.2, 0.3) * v * 0.45)
    if dr:
        for s8, kind, v in [(0,'d',1),(2,'t',.5),(3,'d',.7),(4,'d',.55),(6,'t',.7),(7,'t',.35)] + ([(5,'t',.4),(5.5,'t',.4)] if bi % 4 == 3 else []):
            n = int(0.35 * SR); t = np.arange(n) / SR
            if kind == 'd': s = np.sin(2 * np.pi * np.cumsum(62 + 70 * np.exp(-t * 30)) / SR) * np.exp(-t * 11)
            else: nz = rng.normal(0, 1, n); s = (nz - np.roll(nz, 1)) * np.exp(-t * 60) * 0.35 + np.sin(2 * np.pi * 330 * t) * np.exp(-t * 45) * 0.4
            add(drm, t0 + s8 * E8, s * v)
kav += 0.28 * np.roll(kav, int(0.19 * SR)) + 0.16 * np.roll(kav, int(0.37 * SR)); saz += 0.14 * np.roll(saz, int(0.11 * SR))
mix = saz / np.max(np.abs(saz)) * 0.8 + kav / np.max(np.abs(kav)) * 0.42 + drm / np.max(np.abs(drm)) * 0.55
mix = np.tanh(mix * 1.25); mix *= 0.9 / np.max(np.abs(mix))
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
print(f'{len(bars)} ölçü, {N / SR:.1f} sn, ölçü {8 * E8:.2f} sn')
