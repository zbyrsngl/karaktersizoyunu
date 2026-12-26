# Özgün parça: "Gece Kedisi" (11. bölüm). Re hicaz, maksum usulü: sinsi sinsi yürüyen kontrbas, klarnet, pizzicato yaylılar, vibrafon, darbuka, parmak şıklatma.
#   python -I tools/kedi_muzik.py cikti.wav     sonra: ffmpeg -i cikti.wav -c:a libmp3lame -b:a 96k gece_kedisi.mp3
# Canavar gelince oyun aynı parçayı hızlandırarak çalar (3d/js/audio.js musicRate).
import sys, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR, BPM = 44100, 108
E8, BAR = 60 / BPM / 2, 8          # sekizlik süresi, ölçü başına sekizlik
SWING = 0.055                      # ikinci sekizlikler hafif geç
rng = np.random.default_rng(1111)


def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def at(bar, e): return int(round((bar * BAR + e + (SWING * 2 if e % 1 == 0 and int(e) % 2 else 0)) * E8 * SR))
def band(x, lo, hi, order=2): return sosfilt(butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def high(x, f): return sosfilt(butter(2, f, 'highpass', fs=SR, output='sos'), x)
def low(x, f): return sosfilt(butter(2, f, fs=SR, output='sos'), x)


# --- Akorlar (kök MIDI, üç ses) ---
D, EB, GM, CM, A7 = (38, (66, 69, 74)), (39, (67, 70, 75)), (43, (67, 70, 74)), (36, (67, 72, 75)), (45, (64, 67, 73))
INTRO_H = [D, D, EB, D]
A_H = [D, EB, GM, D, GM, D, EB, D]
B_H = [GM, GM, EB, D, CM, CM, D, A7]

# --- Klarnet (nota, sekizlik); None: es ---
A1 = [[(None, 1), (69, 1), (70, 1), (69, 1), (66, 2), (None, 1), (67, 1)], [(66, 1), (63, 2), (62, 3), (None, 2)],
      [(None, 1), (69, 1), (70, 1), (72, 1), (74, 2), (72, 1), (70, 1)], [(69, 4), (None, 4)],
      [(None, 1), (74, 1), (75, 1), (74, 1), (72, 2), (None, 1), (70, 1)], [(72, 1), (70, 2), (69, 3), (None, 2)],
      [(67, 1), (69, 1), (70, 1), (67, 1), (66, 1), (67, 1), (63, 2)], [(62, 5), (None, 3)]]
A2 = A1[:4] + [[(None, 1), (78, 1), (79, 1), (78, 1), (75, 2), (None, 1), (74, 1)], [(75, .5), (74, .5), (72, 2), (70, 1), (69, 2), (None, 2)],
               [(70, 1), (69, 1), (67, 1), (66, 1), (67, 1), (66, 1), (63, 2)], [(62, 3), (None, 1), (74, .5), (72, .5), (70, 1), (None, 2)]]
B1 = [[(74, 3), (72, 1), (70, 2), (69, 2)], [(70, 2), (67, 2), (None, 2), (67, 1), (69, 1)], [(70, 3), (69, 1), (67, 2), (63, 2)], [(66, 2), (62, 2), (None, 4)],
      [(75, 3), (74, 1), (72, 2), (70, 2)], [(72, 2), (67, 2), (None, 2), (70, 1), (72, 1)], [(74, 1), (75, 1), (74, 1), (72, 1), (70, 1), (69, 1), (67, 1), (66, 1)],
      [(67, 1), (69, 1), (73, 2), (None, 4)]]
REST = [[(None, 8)]]
# (ezgi, akor, darbuka, vibrafon ezgiyi mi çalar, miyav ölçüleri)
SONG = [(REST * 4, INTRO_H, 0, False, [3]), (A1, A_H, 1, False, [3]), (A2, A_H, 2, False, [3]), (B1, B_H, 2, False, [3]), (A1, A_H, 1, True, [3, 7]), (A2, A_H, 2, False, [3])]
bars = [(m, h, d, v, i in mw) for mel, har, d, v, mw in SONG for i, (m, h) in enumerate(zip(mel, har))]
N = at(len(bars), 0)
TAIL = int(2.5 * SR)
T = {k: np.zeros(N + TAIL) for k in ('bass', 'pizz', 'clar', 'vib', 'perc', 'snap', 'meow', 'spark')}


def add(k, i, x, g=1.0):
    b = T[k]; j = min(len(b), i + len(x)); b[max(0, i):j] += x[max(0, -i):j - i] * g


def pluck(f, sec, n, d0, dk, tilt, click=0.0):
    t = np.arange(int(sec * SR)) / SR; y = np.zeros_like(t)
    for k in range(1, n + 1):
        if f * k > 9000: break
        fk = f * k * np.sqrt(1 + 0.00012 * k * k)          # telin hafif gerginliği
        y += np.sin(2 * np.pi * fk * t + k) * np.exp(-t * (d0 + dk * k)) / k ** tilt * (0.35 + abs(np.sin(np.pi * k * 0.22)))
    y *= np.minimum(1, t / 0.004)
    if click: y[:900] += low(rng.standard_normal(900), 1500) * np.exp(-np.arange(900) / 180) * click
    return y * np.minimum(1, (t[-1] - t) / 0.03)


def vibe(f, sec=1.7):
    t = np.arange(int(sec * SR)) / SR
    return (np.sin(2 * np.pi * f * t) * np.exp(-2.2 * t) + 0.28 * np.sin(2 * np.pi * 3.98 * f * t) * np.exp(-7 * t) + 0.07 * np.sin(2 * np.pi * 9.7 * f * t) * np.exp(-22 * t)) * (1 + 0.22 * np.sin(2 * np.pi * 5.1 * t)) * np.minimum(1, t / 0.002)


def dum():
    t = np.arange(int(0.3 * SR)) / SR; f = 82 + 95 * np.exp(-t * 38)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 13) + low(rng.standard_normal(len(t)), 700) * np.exp(-t * 60) * 0.25


def tek(hzv=430):
    t = np.arange(int(0.12 * SR)) / SR
    return (band(rng.standard_normal(len(t)), 1500, 5200) * np.exp(-t * 62) * 0.7 + np.sin(2 * np.pi * hzv * t) * np.exp(-t * 48) * 0.5 + np.sin(2 * np.pi * hzv * 2.3 * t) * np.exp(-t * 70) * 0.25)


def snap():
    n = int(0.09 * SR); t = np.arange(n) / SR; x = band(rng.standard_normal(n), 1300, 3400)
    return x * (np.exp(-t * 90) + 0.6 * np.where(t > 0.012, np.exp(-(t - 0.012) * 75), 0))


def brush(sec=0.16):
    n = int(sec * SR); t = np.arange(n) / SR
    return high(rng.standard_normal(n), 5200) * np.sin(np.pi * np.clip(t / sec, 0, 1)) ** 2


def meow():
    """Susturuculu borazan 'mi-yav' der: perde çıkar iner, ağız açılır kapanır."""
    sec = 0.95; t = np.arange(int(sec * SR)) / SR; u = t / sec
    m = np.interp(u, [0, .12, .38, .75, 1], [69, 73.5, 74, 69, 65.5]) + 0.18 * np.sin(2 * np.pi * 6 * t) * np.clip(u * 3 - 1, 0, 1); ph = 2 * np.pi * np.cumsum(hz(m)) / SR
    c = np.interp(u, [0, .1, .32, .6, 1], [420, 900, 2100, 1150, 420]); y = np.zeros_like(t)
    for k in range(1, 22): y += np.sin(ph * k) * np.exp(-((hz(m) * k - c) / (260 + 0.28 * c)) ** 2) / k ** 0.25
    return y * np.interp(u, [0, .06, .3, .7, 1], [0, .8, 1, .7, 0])


def spark():
    n = int(rng.uniform(0.12, 0.26) * SR); t = np.arange(n) / SR
    return high(rng.standard_normal(n), 2600) * (np.sin(2 * np.pi * 100 * t) > 0.2) * (rng.random(n // 300 + 1) > 0.35).repeat(300)[:n] * np.exp(-t * 9)


# --- Klarnet: art arda gelen notalar tek solukta, perdeden perdeye kayarak ---
def clarinet(notes):
    """notes: [(başlangıç örneği, bitiş örneği, midi)]; tek solukluk söz"""
    a, z = notes[0][0], notes[-1][1]; n = z - a + int(0.09 * SR); t = np.arange(n) / SR; m = np.zeros(n); e = np.ones(n)
    for i, (s, q, p) in enumerate(notes): m[s - a:] = p; k = s - a; w = int(0.022 * SR); i and e.__setitem__(slice(max(0, k - w), k + w), np.minimum(e[max(0, k - w):k + w], 0.55))
    w = int(0.032 * SR); m = np.convolve(np.pad(m, (w, w), 'edge'), np.ones(w) / w, 'same')[w:-w]; e = np.convolve(np.pad(e, (w, w), 'edge'), np.ones(w) / w, 'same')[w:-w]
    m -= 0.9 * np.exp(-t * 26); held = np.zeros(n)                                       # alttan alarak girer
    for s, q, p in notes: L = q - s; held[s - a:q - a] = np.clip((np.arange(L) / SR - 0.2) * 5, 0, 1)
    m += 0.2 * held * np.sin(2 * np.pi * 5.4 * t); f = hz(m); ph = 2 * np.pi * np.cumsum(f) / SR
    e *= np.minimum(1, t / 0.03) * np.minimum(1, np.maximum(0, (n - 1) / SR - t) / 0.09); br = 0.75 + 0.25 * e; y = np.zeros(n)
    for k, g in enumerate([1, .05, .55, .06, .30, .05, .17, .04, .10, .03, .06, .02, .03], 1): y += np.sin(ph * k) * g * br ** (k * 0.8) * (f * k < 11000)
    return a, (y + band(rng.standard_normal(n), 1200, 4200) * 0.035) * e


line, out = [], []
for bi, (mel, (root, tri), drums, vibLead, mw) in enumerate(bars):
    p = 0
    for note, dur in mel:
        if note is None:
            if line: out.append(line); line = []
        else:
            s, q = at(bi, p), at(bi, p + dur)
            if vibLead: add('vib', s, vibe(hz(note + 12)), 0.9)
            else: line.append((s, q, note))
        p += dur
    if (bi + 1) % 4 == 0 and line: out.append(line); line = []
    # kontrbas: parmak ucunda yürür; ölçü sonunda sıradaki köke yarım sesle yaklaşır
    nxt = bars[(bi + 1) % len(bars)][1][0]; steps = [(0, root, 1), (3, root + 7, .62), (4, root + 12, .85), (6, root + 7 if bi % 2 else root + 10, .6), (7, nxt + (1 if nxt < root else -1), .7)]
    for e, m, g in steps: add('bass', at(bi, e), pluck(hz(m), 0.75 if e != 7 else 0.3, 12, 2.6, 0.9, 1.15, 0.5), g)
    # pizzicato yaylılar: zayıf zamanlarda
    if drums:
        for e, g in ([(2, .8), (5, .6), (6, .8)] if drums == 1 else [(1, .5), (2, .85), (5, .65), (6, .85), (6.5, .45)]):
            for m in tri: add('pizz', at(bi, e) + int(rng.integers(0, 260)), sum(pluck(hz(m) * d, 0.34, 9, 9, 1.8, 1.0, 0.12) for d in (0.997, 1.003)), g)
    if not vibLead and bi % 2 == 0 and bi >= 4:
        for i, m in enumerate(tri): add('vib', at(bi, 0) + int(i * 0.045 * SR), vibe(hz(m + 12)), 0.32)
    # usul: maksum (düm tek . tek düm . tek .)
    if drums:
        for e, k, g in [(0, 'd', 1), (1, 't', .55), (3, 't', .8), (4, 'd', .9), (6, 't', .9)] + ([(2.5, 't', .22), (5, 't', .3), (5.5, 't', .24), (7, 't', .35), (7.5, 't', .28)] if drums == 2 else []): add('perc', at(bi, e) + int(rng.integers(0, 90)), dum() if k == 'd' else tek(430 * rng.uniform(.97, 1.03)), g)
        if bi % 8 == 7:
            for i in range(6): add('perc', at(bi, 6) + int(i * E8 * SR / 3), tek(400 + i * 22), .35 + i * .09)
    for e in (2, 6): add('snap', at(bi, e), snap(), 1)
    for e in range(8): add('snap', at(bi, e), brush(), 0.32 if e % 2 else 0.2)
    if mw: add('meow', at(bi, 4.5), meow())
    if bi % 4 == 1: add('spark', at(bi, 7), spark(), rng.uniform(.5, 1))
if line: out.append(line)
for L in out:
    a, y = clarinet(L); add('clar', a, y)

# --- Karışım: her çalgının yeri ayrı, küçük bir salon yankısı ---
PAN = {'bass': 0, 'clar': -.12, 'pizz': .34, 'vib': -.38, 'perc': .12, 'snap': -.22, 'meow': .3, 'spark': -.5}
GAIN = {'bass': .36, 'clar': .17, 'pizz': .075, 'vib': .12, 'perc': .30, 'snap': .33, 'meow': .075, 'spark': .07}
WET = {'bass': .05, 'clar': .3, 'pizz': .32, 'vib': .35, 'perc': .14, 'snap': .3, 'meow': .4, 'spark': .4}
L, R, S = np.zeros(N + TAIL), np.zeros(N + TAIL), np.zeros(N + TAIL)
for k, x in T.items():
    x = x * GAIN[k]; c = (PAN[k] + 1) * np.pi / 4; L += x * np.cos(c) * 1.414; R += x * np.sin(c) * 1.414; S += x * WET[k]
n = int(1.3 * SR); d = np.exp(-np.arange(n) / SR * 5.2) * np.minimum(1, np.arange(n) / (0.012 * SR))
for ch, seed in ((L, 5), (R, 6)):
    ir = low(np.random.default_rng(seed).standard_normal(n), 5200) * d; ch += fftconvolve(S, ir / np.sqrt(np.sum(ir ** 2)), 'full')[:N + TAIL] * 0.9
out = np.stack([L, R], 1); out[:TAIL] += out[N:N + TAIL]; out = out[:N]          # sondaki yankı başa sarar: kesintisiz döngü
out = high(out.T, 38).T; out /= np.sqrt(np.mean(out ** 2)) / 0.13; out = np.tanh(out * 1.05); out *= 0.92 / np.abs(out).max()
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype('<i2').tobytes())
print(f'{len(bars)} ölçü, {N / SR:.1f} sn, ortalama {20 * np.log10(np.sqrt(np.mean(out ** 2))):.1f} dB')
