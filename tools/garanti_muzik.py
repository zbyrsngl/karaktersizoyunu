# Özgün parça: "Makam Arabası" (12. bölüm). Mi hicaz, 152 vuruş: Anadolu usulü sörf rock; yaylı yankılı fuzz gitar, itiş kakış bas, org, davul, darbuka, korna.
#   python -I tools/garanti_muzik.py cikti.wav     sonra: ffmpeg -i cikti.wav -c:a libmp3lame -b:a 96k makam_arabasi.mp3
import sys, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR, BPM = 44100, 152
E8, BAR = 60 / BPM / 2, 8
rng = np.random.default_rng(1212)


def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def at(bar, e): return int(round((bar * BAR + e) * E8 * SR))
def band(x, lo, hi, order=2): return sosfilt(butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def high(x, f): return sosfilt(butter(2, f, 'highpass', fs=SR, output='sos'), x)
def low(x, f, o=2): return sosfilt(butter(o, f, fs=SR, output='sos'), x)


# --- Akorlar: bas kökü, org sesleri ---
E, F, DM, AM, G, C = (40, (64, 68, 71)), (41, (65, 69, 72)), (38, (62, 65, 69)), (45, (64, 69, 72)), (43, (62, 67, 71)), (36, (64, 67, 72))
A_H, B_H, I_H = [E, F, DM, E, E, F, DM, E], [AM, DM, G, C, F, DM, E, E], [E, E, F, E]
# --- Ezgi: (nota, sekizlik) ---
RIFF = [[(64, 1), (64, .5), (64, .5), (65, 1), (68, 1), (69, 1), (68, 1), (65, 2)], [(64, 1), (64, .5), (64, .5), (65, 1), (68, 1), (71, 1), (69, 1), (68, 1), (65, 1)],
        [(65, 1), (65, .5), (65, .5), (69, 1), (72, 1), (71, 1), (69, 1), (68, 1), (69, 1)], [(68, 1), (65, 1), (64, 4), (None, 2)]]
A1 = [[(71, 1.5), (72, .5), (71, 1), (69, 1), (68, 1), (69, 1), (71, 2)], [(72, 1.5), (71, .5), (69, 1), (68, 1), (65, 1), (68, 1), (69, 2)],
      [(74, 1), (72, 1), (71, 1), (69, 1), (71, 1), (69, 1), (68, 1), (65, 1)], [(64, 1), (65, 1), (68, 1), (65, 1), (64, 3), (None, 1)],
      [(71, 1.5), (72, .5), (71, 1), (74, 1), (76, 2), (74, 1), (72, 1)], [(77, 1), (76, 1), (74, 1), (72, 1), (74, 2), (72, 1), (71, 1)],
      [(72, 1), (71, 1), (69, 1), (68, 1), (69, 1), (68, 1), (65, 1), (68, 1)], [(64, 4), (None, 1), (64, 1), (68, 1), (71, 1)]]
A2 = A1[:4] + [[(76, 1), (76, .5), (76, .5), (77, 1), (80, 1), (81, 2), (80, 1), (77, 1)], [(81, 1), (80, 1), (77, 1), (76, 1), (77, 2), (76, 1), (74, 1)],
               [(74, .5), (76, .5), (74, 1), (72, 1), (71, 1), (72, .5), (74, .5), (72, 1), (71, 1), (69, 1)], [(68, 1), (69, 1), (71, 1), (68, 1), (64, 2), (None, 2)]]
B1 = [[(69, 3), (72, 1), (76, 2), (74, 1), (72, 1)], [(74, 3), (72, 1), (69, 2), (65, 2)], [(71, 3), (74, 1), (79, 2), (77, 1), (74, 1)], [(76, 4), (72, 2), (67, 2)],
      [(72, 3), (69, 1), (77, 2), (76, 1), (74, 1)], [(74, 3), (72, 1), (69, 2), (72, 2)], [(71, 1), (72, 1), (71, 1), (69, 1), (68, 1), (69, 1), (71, 1), (74, 1)], [(76, 2), (71, 2), (68, 2), (71, 2)]]
REST = [[(None, 8)]]
# (ezgi, akor, çalan, davul yoğunluğu, korna ölçüleri)
SONG = [(RIFF, I_H, 'gtr', 1, []), (A1, A_H, 'gtr', 2, [3]), (A2, A_H, 'gtr', 2, [7]), (B1, B_H, 'org', 1, []), (A2, A_H, 'iki', 2, [3]), (REST * 4, I_H, 'gtr', 3, [0, 1, 2, 3])]
bars = [(m, h, w, d, i in k) for mel, har, w, d, k in SONG for i, (m, h) in enumerate(zip(mel, har))]
N, TAIL = at(len(bars), 0), int(2.6 * SR)
T = {k: np.zeros(N + TAIL) for k in ('bass', 'gtr', 'org', 'pad', 'kick', 'snare', 'hat', 'darb', 'horn', 'tom')}


def add(k, i, x, g=1.0):
    b = T[k]; j = min(len(b), i + len(x)); b[max(0, i):j] += x[max(0, -i):j - i] * g


def pick(f, sec, n, d0, dk, tilt, bite, pos=0.18):   # mızraplı tel
    t = np.arange(int(sec * SR)) / SR; y = np.zeros_like(t)
    for k in range(1, n + 1):
        fk = f * k * np.sqrt(1 + 0.00009 * k * k)
        if fk > 10500: break
        y += np.sin(2 * np.pi * fk * t + k * 1.3) * np.exp(-t * (d0 + dk * k)) / k ** tilt * (0.25 + abs(np.sin(np.pi * k * pos)))
    y *= np.minimum(1, t / 0.0025)
    m = min(len(y), 500); y[:m] += rng.standard_normal(m) * np.exp(-np.arange(m) / 90) * bite
    return y * np.minimum(1, (t[-1] - t) / 0.012)


def organ(f, sec, vib=6.2):
    t = np.arange(int(sec * SR)) / SR; ph = 2 * np.pi * f * (t + 0.0016 * np.sin(2 * np.pi * vib * t) / vib * 2)
    y = sum(a * np.sign(np.sin(ph * k)) * 0.5 + a * np.sin(ph * k) for k, a in ((1, .8), (2, .55), (4, .32), (8, .12)))
    return low(y, 3600) * np.minimum(1, t / 0.006) * np.minimum(1, (t[-1] - t) / 0.02)


def kick(): t = np.arange(int(.22 * SR)) / SR; return np.sin(2 * np.pi * (46 * t + 34 * (1 - np.exp(-t * 34)) / 34 * 3.1)) * np.exp(-t * 15) + high(rng.standard_normal(len(t)), 2500) * np.exp(-t * 330) * .25
def snare(v=1): t = np.arange(int(.2 * SR)) / SR; return (np.sin(2 * np.pi * 186 * t) * np.exp(-t * 26) * .6 + band(rng.standard_normal(len(t)), 900, 8200) * np.exp(-t * 21) * .75) * v
def hat(o=False): t = np.arange(int((.22 if o else .055) * SR)) / SR; return high(rng.standard_normal(len(t)), 7000) * np.exp(-t * (15 if o else 75))
def tom(f): t = np.arange(int(.3 * SR)) / SR; return np.sin(2 * np.pi * (f * t + f * .35 * (1 - np.exp(-t * 20)) / 20)) * np.exp(-t * 10)
def dum(): t = np.arange(int(.2 * SR)) / SR; return np.sin(2 * np.pi * (88 * t + 1.2 * (1 - np.exp(-t * 30)))) * np.exp(-t * 17)
def tek(v=1): t = np.arange(int(.07 * SR)) / SR; return band(rng.standard_normal(len(t)), 1800, 5200) * np.exp(-t * 62) * v + np.sin(2 * np.pi * 620 * t) * np.exp(-t * 60) * .3 * v
def honk(sec):   # iki sesli araba kornası
    t = np.arange(int(sec * SR)) / SR; y = sum(np.sign(np.sin(2 * np.pi * f * t)) * .5 + np.sin(2 * np.pi * f * 2 * t) * .3 for f in (349.2, 440.0)); return band(y, 280, 2600) * np.minimum(1, t / .008) * np.minimum(1, (t[-1] - t) / .02)


HAT, OPEN = hat(), hat(True)
for b, (mel, (root, tri), who, dr, hornb) in enumerate(bars):
    e = 0
    for note, ln in mel:   # gitar: kısa notalar tek mızrap, uzunlar titretmeli
        if note is not None:
            if who in ('gtr', 'iki'):
                n = int(round(ln * 2)) if ln >= 2 else 1
                for q in range(n):
                    s = ln * E8 / n; add('gtr', at(b, e + ln * q / n) + int(rng.normal(0, 40)), pick(hz(note), s + (.16 if q == n - 1 else .02), 26, 2.6, .55, .92, .2), (1 if q == 0 else .74))
                    if who == 'iki': add('gtr', at(b, e + ln * q / n) + 260, pick(hz(note + 12), s + .06, 16, 3.2, .7, 1.0, .1), .34)
            else: add('org', at(b, e), organ(hz(note), ln * E8 * .96), .5); add('org', at(b, e), organ(hz(note + 12), ln * E8 * .96), .16)
        e += ln
    # bas: sekizlikler
    pat = [0, 0, 12, 0, 7, 0, 1 if root in (40, 45) else 2, 0] if dr != 3 else [0, 0, 1, 4, 5, 4, 1, 0]
    for q, o in enumerate(pat): add('bass', at(b, q), pick(hz(root + o - (12 if root > 43 else 0)), E8 * 1.02, 14, 3.4, .9, 1.05, .16, .24), 1.0 if q % 2 == 0 else .8)
    # org akorları: sekizliklerin arasına
    if dr != 3:
        for q in ((1, 3, 5, 7) if who != 'org' else (0, 3, 6)):
            for m in tri: add('pad', at(b, q), organ(hz(m), E8 * (.42 if who != 'org' else .8)), .15)
    # davul
    for q in ((0, 3, 4) if dr != 1 else (0, 4)): add('kick', at(b, q), kick())
    last = b + 1 == len(bars) or (b + 1) in np.cumsum([len(s[0]) for s in SONG])
    for q in (2, 6): add('snare', at(b, q), snare())
    if dr >= 2: add('snare', at(b, 3), snare(.32)); add('snare', at(b, 7), snare(.26))
    if last:
        for q, f in enumerate((210, 210, 165, 165, 120, 120)): add('tom', at(b, 5 + q * .5), tom(f), .9)
    for q in range(8): add('hat', at(b, q), OPEN if q == 7 and dr >= 2 else HAT, .9 if q % 2 == 0 else .6)
    for q, k in ((0, 'd'), (1, 't'), (3, 't'), (4, 'd'), (6, 't'), (6.5, 'k'), (7, 'k')): add('darb', at(b, q), dum() if k == 'd' else tek(1 if k == 't' else .55), .9 if dr == 3 else .5)
    if hornb:
        if dr == 3: [add('horn', at(b, q), honk(E8 * l * .9)) for q, l in (((4, .8), (5, .8), (6, 1.7)) if b % 2 else ((6, .8), (7, .8)))]
        else: [add('horn', at(b, q), honk(E8 * .55), .8) for q in (6, 7)]

# --- Yaylı yankı (spring reverb): birbirini izleyen, tizleşen damlalar ---
t = np.arange(int(1.5 * SR)) / SR; ir = np.zeros_like(t)
for k in range(11):
    d = .031 * (k + 1) + rng.uniform(-.002, .002); i = int(d * SR); L = int(.05 * SR); q = np.arange(L) / SR; ch = np.sin(2 * np.pi * (3900 * q - 30000 * q ** 2)) * np.exp(-q * 60); ir[i:i + L] += ch[:max(0, min(L, len(ir) - i))] * .75 ** k * (1 if k % 2 else -1)
ir = low(ir, 4200) + band(rng.standard_normal(len(t)), 500, 3000) * np.exp(-t * 5.2) * .035
g = np.tanh(high(T['gtr'], 180) * 2.6) * .62; g = low(high(g, 200), 5600); wet = fftconvolve(g, ir)[:len(g)]; wet *= .5 * np.sqrt(np.mean(g ** 2)) / np.sqrt(np.mean(wet ** 2))
bass = np.tanh(low(T['bass'], 1900) * 1.5) * .8; org = T['org'] * (1 + .22 * np.sin(2 * np.pi * 6.1 * np.arange(len(T['org'])) / SR))
hall = lambda x, s, m, a: fftconvolve(x, high(rng.standard_normal(int(s * SR)), 350) * np.exp(-np.arange(int(s * SR)) / SR * 6 / s) * (np.arange(int(s * SR)) > m * SR))[:len(x)] * a


def norm(x, r): return x * r / (np.sqrt(np.mean(x[np.abs(x) > 1e-4] ** 2)) + 1e-9)


gd = norm(g, .165); wt = norm(wet, .065); parts = {
    'bass': (norm(bass, .108), 0), 'gtr': (gd, -.18), 'org': (norm(org, .135), .22), 'pad': (norm(T['pad'], .055), .4), 'kick': (norm(T['kick'], .145), 0), 'snare': (norm(T['snare'], .125), .06),
    'hat': (norm(T['hat'], .042), -.35), 'darb': (norm(T['darb'], .075), .45), 'horn': (norm(T['horn'], .06), .3), 'tom': (norm(T['tom'], .16), -.1)}
L, R = np.zeros(N + TAIL), np.zeros(N + TAIL)
for x, p in parts.values(): L += x * np.sqrt((1 - p) / 2) * 1.41; R += x * np.sqrt((1 + p) / 2) * 1.41
L += wt * .4 + norm(hall(parts['snare'][0] + parts['darb'][0], .5, .006, 1), .016); R += wt * 1.0 + norm(hall(parts['snare'][0] + parts['darb'][0], .55, .009, 1), .016)
for x in (L, R): x[:TAIL] += x[N:N + TAIL]   # kuyruk başa eklenir: döngü dikişsiz
L, R = L[:N], R[:N]
y = np.stack([L, R], 1); y = np.tanh(y * 1.5) / 1.5; y = high(y.T, 32).T; y *= .8 / np.abs(y).max()
w = wave.open(sys.argv[1], 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()); w.close()
print('süre %.1f sn, rms %.3f' % (N / SR, np.sqrt(np.mean(y ** 2))))
