# Balkon halkının bağırışları: sfx/halk_<dil>.mp3 (dil başına tek dosya) ve 3d/js/halk_ses.js (hangi söz dosyanın kaçıncı saniyesinde).
# Sesler ücretsiz Piper seslerinden bir kez üretilir; oyun hazır kaydı çalar, böylece her cihazda aynı ve anlaşılır duyulur.
#
#   pip install piper-tts sherpa-onnx pyworld numpy scipy      (ffmpeg de gerekli)
#   python -I tools/halk_sesleri.py SESLER_KLASORU [--dil tr] [--deneme 4] [--bolum 11]
#   --bolum: yalnız o bölümde inen ek sözler (BANKS): 11 → sfx/halk11_<dil>.mp3 ve halk_ses.js HALK_EK; 12 (trafiktekiler) → sfx/halk12_<dil>.mp3 ve HALK_12.
#            Öbür kayıtlara dokunmaz.
#
# SESLER_KLASORU: https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models adresindeki vits-piper-* paketleri (VOICES listesindekiler)
# ve seçim için sherpa-onnx-whisper-small. Her söz birkaç kez üretilir; hem sessizde hem müzik gibi bir gürültü altında Whisper'ın en doğru
# yazdığı tutulur (oyunda müzik ve patlama sesleri arasında duyulacak).
# Yeni söz: aşağıdaki LINES'a ve halk.js'teki listeye ekle (çevirisi i18n.js'ten okunur), sonra bu dosyayı yeniden çalıştır.
import argparse, glob, json, os, re, subprocess, sys, tempfile, unicodedata
import numpy as np
from scipy.signal import butter, lfilter, resample_poly, sosfilt

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
LANGS = ['tr', 'en', 'fr', 'nl', 'de', 'ru']
LINES = ['Senin doğduğun güne lanet olsun!', 'Yuh sana, yuh!', 'Hırsız var!', 'Defol git mahallemizden!',
         'Allah seni bildiği gibi yapsın!', 'Utan, utan!', 'Al sana yumurta!', 'Al sana domates!']
LINES_EK = ['Elektrik geldi!', 'Trafoya kedi girmiş!', 'Mumları yakın, sayım sürüyor!']
LINES_12 = ['Önüne bak, önüne!', 'Burası bedava yol, köprüden git!', 'Sıraya gir, sıraya!', 'Çakarı yakan geçiyor!', 'Makam arabasıymış, bak sen!']
# bölüm: (sözler, dosya adı, halk_ses.js'teki tablo)
BANKS = {0: (LINES, 'halk', 'HALK_SES'), 11: (LINES_EK, 'halk11', 'HALK_EK'), 12: (LINES_12, 'halk12', 'HALK_12')}
# Balonda bir kez yazan kısa söz, seslendirilirken iki kez bağrılır (tek başına çok kısa kalıyor)
SPOKEN = {'Hırsız var!': 'Hırsız var, hırsız var!', 'Defol git mahallemizden!': 'Defol, defol git mahallemizden!'}
# dil: [(ad, Piper sesi (+ ile yedeği: ilki sözü anlaşılır söyleyemezse), perde (Hz), ağız boşluğu katı)]. Adı m ile başlayan erkek, f ile başlayan kadın. Bağıran insanın perdesi yüksektir:
# ses bu perdeye çekilir. Türkçe, Rusça ve Almancada uygun özgür kadın sesi yok, erkek sesinden dönüştürülür (Fransızcada tersi).
VOICES = {
    'tr': [('m1', 'tr_TR-fahrettin-medium', 150, 1.02), ('m2', 'tr_TR-fettah-medium+tr_TR-fahrettin-medium', 178, 1.05), ('f1', 'tr_TR-fettah-medium+tr_TR-fahrettin-medium', 245, 1.17)],
    'en': [('m1', 'en_US-joe-medium', 155, 1.02), ('m2', 'en_US-joe-medium', 185, 1.08), ('f1', 'en_US-ljspeech-medium', 250, 1)],
    'fr': [('m1', 'fr_FR-siwis-medium', 150, 0.86), ('m2', 'fr_FR-siwis-medium', 175, 0.91), ('f1', 'fr_FR-siwis-medium', 250, 1)],
    'nl': [('m1', 'nl_BE-rdh-medium', 155, 1.02), ('m2', 'nl_BE-rdh-medium', 185, 1.08), ('f1', 'nl_BE-nathalie-medium', 250, 1)],
    'de': [('m1', 'de_DE-thorsten-medium', 155, 1.02), ('m2', 'de_DE-thorsten-medium', 185, 1.08), ('f1', 'de_DE-thorsten-medium', 245, 1.17)],
    'ru': [('m1', 'ru_RU-denis-medium', 150, 1.02), ('m2', 'ru_RU-dmitri-medium', 178, 1.05), ('f1', 'ru_RU-dmitri-medium', 245, 1.17)],
}
SR, GAP, SPEED, RANGE = 24000, 0.32, 0.87, 1.25      # SPEED < 1: ağır ağır, anlaşılır; RANGE: bağıranın sesi daha çok iner çıkar


def find(base, pattern):
    hits = glob.glob(os.path.join(base, '**', pattern), recursive=True)
    if not hits:
        sys.exit('bulunamadı: ' + pattern)
    return hits[0]


def texts(lines):
    """Sözlerin 6 dildeki hali, oyunun kendi çeviri dosyasından."""
    src = open(os.path.join(ROOT, 'js', 'i18n.js') if os.path.exists(os.path.join(ROOT, 'js', 'i18n.js')) else os.path.join(ROOT, '3d', 'js', 'i18n.js'), encoding='utf-8').read()
    alt = os.path.join(ROOT, '3d', 'js', 'i18n.js')
    if os.path.exists(alt):
        src += open(alt, encoding='utf-8').read()
    out = {l: {} for l in LANGS}
    for line in lines:
        m = re.search(r'["\']' + re.escape(line) + r'["\']\s*:\s*(\[[^\]]*\])', src)
        if not m:
            sys.exit('çevirisi yok: ' + line)
        tr5 = json.loads(m.group(1).replace("'", '"') if m.group(1)[1] == "'" else m.group(1))
        out['tr'][line] = line
        for l, t in zip(LANGS[1:], tr5):
            out[l][line] = t
    return out


def norm(s):
    s = unicodedata.normalize('NFC', s.lower().replace('i̇', 'i'))
    return re.sub(r'[^\w]+', '', s)


def cer(a, b):
    a, b = norm(a), norm(b)
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1):
            p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[-1] / max(1, len(a))


def convert(x, sr, hz, formant):
    """Perde hz'e çekilir, iniş çıkışı artar, ağız boşluğu değişir (başka kişi); sözün kendisi aynı kalır."""
    import pyworld as pw
    x = np.asarray(x, np.float64)
    f0, t = pw.harvest(x, sr, f0_floor=60, f0_ceil=420)
    f0 = pw.stonemask(x, f0, t, sr)
    sp, ap = pw.cheaptrick(x, f0, t, sr), pw.d4c(x, f0, t, sr)
    n = sp.shape[1]
    src = np.clip(np.arange(n) / formant, 0, n - 1)
    sp2 = np.exp(np.stack([np.interp(src, np.arange(n), r) for r in np.log(sp + 1e-16)]))
    ap2 = np.stack([np.interp(src, np.arange(n), r) for r in ap])
    v = f0 > 0
    mid = np.exp(np.median(np.log(f0[v])))
    f1 = np.zeros_like(f0)
    f1[v] = np.clip(hz * (f0[v] / mid) ** RANGE, 60, 520)
    return pw.synthesize(f1, sp2.copy(order='C'), ap2.copy(order='C'), sr)


def peaking(x, sr, f, gain, q):
    A, w = 10 ** (gain / 40), 2 * np.pi * f / sr
    a = np.sin(w) / (2 * q)
    b = np.array([1 + a * A, -2 * np.cos(w), 1 - a * A])
    c = np.array([1 + a / A, -2 * np.cos(w), 1 - a / A])
    return lfilter(b / c[0], c / c[0], x)


def shape(x, sr):
    """Küçük telefon hoparlöründe anlaşılsın: uğultu kesilir, sessiz harflerin bölgesi öne alınır, sessiz ve gürültülü yerler yaklaştırılır."""
    x = np.asarray(x, np.float64)
    if sr != SR:
        g = np.gcd(sr, SR)
        x = resample_poly(x, SR // g, sr // g)
    x = sosfilt(butter(2, 150, 'highpass', fs=SR, output='sos'), x)
    x = peaking(x, SR, 2800, 5, 0.8)
    # baştaki ve sondaki sessizlik
    env = np.sqrt(np.convolve(x * x, np.ones(480) / 480, 'same'))
    on = np.where(env > env.max() * 0.012)[0]
    x = x[max(0, on[0] - int(0.05 * SR)):on[-1] + int(0.06 * SR)]   # söz başındaki h, d gibi zayıf sesler kesilmesin
    env = np.sqrt(np.convolve(x * x, np.ones(480) / 480, 'same')) + 1e-6
    ref = np.sqrt(np.mean(x[env > env.max() * 0.1] ** 2))
    gain = np.clip((ref / env) ** 0.45, 0.4, 2.2)
    gain = np.convolve(gain, np.ones(240) / 240, 'same')
    x = x * gain
    act = np.abs(x) > np.abs(x).max() * 0.05
    x = x * (0.2 / np.sqrt(np.mean(x[act] ** 2)))
    # sokağın hafif yankısı
    y = np.concatenate([x, np.zeros(int(0.2 * SR))])
    low = sosfilt(butter(1, 3000, fs=SR, output='sos'), x)
    for d, g in ((0.085, 0.13), (0.16, 0.07)):
        k = int(d * SR)
        y[k:k + len(x)] += low * g
    x = np.tanh(y * 1.05) / 1.05 if np.abs(y).max() > 0.95 else y
    n = int(0.006 * SR)
    x[:n] *= np.linspace(0, 1, n)
    x[-n * 6:] *= np.linspace(1, 0, n * 6)
    return x


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('base')
    ap.add_argument('--dil', nargs='*', default=LANGS)
    ap.add_argument('--deneme', type=int, default=4)
    ap.add_argument('--bolum', type=int, default=0, choices=list(BANKS))
    a = ap.parse_args()
    lines, file, key = BANKS[a.bolum]
    import sherpa_onnx as so
    from piper_tts import PiperVoice, SynthesisConfig
    T = texts(lines)
    enc = find(a.base, 'small-encoder.int8.onnx')
    table_path = os.path.join(ROOT, '3d', 'js', 'halk_ses.js')
    tables = {b[2]: {} for b in BANKS.values()}
    if os.path.exists(table_path):
        src = open(table_path, encoding='utf-8').read()
        for k in tables:
            m = re.search(k + r' = (\{.*?\});\n', src, re.S)
            tables[k] = json.loads(m.group(1)) if m else {}
    table = tables[key]
    table['lines'] = lines
    for lang in a.dil:
        rec = so.OfflineRecognizer.from_whisper(encoder=enc, decoder=enc.replace('encoder', 'decoder'), tokens=enc.replace('encoder.int8.onnx', 'tokens.txt'), language=lang, task='transcribe', num_threads=2)

        noise = np.cumsum(np.random.default_rng(3).standard_normal(SR * 6))   # kalın sesleri baskın gürültü
        noise = sosfilt(butter(1, 120, 'highpass', fs=SR, output='sos'), noise)
        noise *= 0.055 / np.sqrt(np.mean(noise ** 2))

        def heard(x):
            s = rec.create_stream()
            y = resample_poly(x, 2, 3).astype(np.float32)
            s.accept_waveform(16000, np.concatenate([np.zeros(8000, np.float32), y, np.zeros(8000, np.float32)]))
            rec.decode_stream(s)
            return s.result.text
        engines, parts, pos, rows = {}, [np.zeros(int(0.1 * SR))], 0.1, {}
        for name, voice, hz, formant in VOICES[lang]:
            for v in voice.split('+'):
                if v not in engines:
                    engines[v] = PiperVoice.load(find(a.base, v + '.onnx'))
            rows[name] = []
            for line in lines:
                best, text = None, SPOKEN.get(T[lang][line], T[lang][line])
                for k, v in ((k, v) for v in voice.split('+') for k in range(a.deneme)):
                    if k == 0 and best and best[0] < 0.12:
                        break
                    C = list(engines[v].synthesize(text, SynthesisConfig(length_scale=1 / SPEED)))
                    sr = C[0].sample_rate
                    x = np.concatenate([np.concatenate([c.audio_float_array, np.zeros(int(0.14 * sr))]) for c in C]).astype(np.float64)   # cümleler arasında kısa soluk
                    x = shape(convert(x, sr, hz, formant), sr)
                    h, h2 = heard(x), heard(x + noise[:len(x)])
                    c = (cer(text, h) + cer(text, h2)) / 2
                    if best is None or c < best[0]:
                        best = (c, x, f'{h.strip()} | {h2.strip()}')
                    if c == 0 and k >= 1:
                        break
                c, x, h = best
                print(f'{lang} {name} {c:.2f} {len(x) / SR:.2f}s  {text}  →  {h}', flush=True)
                rows[name].append([round(pos, 2), round(len(x) / SR, 2)])
                parts += [x, np.zeros(int(GAP * SR))]
                pos += len(x) / SR + GAP
        y = np.concatenate(parts)
        with tempfile.TemporaryDirectory() as tmp:
            raw = os.path.join(tmp, 'a.raw')
            (np.clip(y, -1, 1) * 32767).astype('<i2').tofile(raw)
            out = os.path.join(ROOT, 'sfx', f'{file}_{lang}.mp3')
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', raw, '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', out], check=True)
        table[lang] = rows
        print(lang, f'{len(y) / SR:.1f} sn', os.path.getsize(out) // 1024, 'KB', flush=True)
        def body(t):
            return json.dumps({k: t[k] for k in ['lines', *LANGS] if k in t}, ensure_ascii=False).replace('], "', '],\n    "').replace('}, "', '},\n  "')
        open(table_path, 'w', encoding='utf-8').write(
            '// HIRHIZ 3D: balkon halkının hazır kayıtları (HALK_SES: sfx/halk_<dil>.mp3; HALK_EK: 11. bölümün sözleri, sfx/halk11_<dil>.mp3; HALK_12: 12. bölümde trafiktekiler, sfx/halk12_<dil>.mp3).\n'
            '// Bu dosyayı tools/halk_sesleri.py yazar, elle değiştirme. Her ses (m: erkek, f: kadın) için lines sırasıyla [başlangıç, süre] saniye.\n'
            + ''.join(f'export const {k} = {body(t)};\n' for k, t in tables.items()))


main()
