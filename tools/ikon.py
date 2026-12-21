# Uygulama simgesi: HIRHIZ'ın gözleri ve ağzı (recep.jpg'den) + goril başı (kodla çizilir).
# Çalıştır: C:/Python314/python.exe tools/ikon.py   → resimler/ikon/*.png
import math, random, os
from PIL import Image, ImageDraw, ImageFilter, ImageChops

ROOT = os.path.join(os.path.dirname(__file__), '..')
OUT = os.path.join(ROOT, 'resimler', 'ikon')
SRC = Image.open(os.path.join(ROOT, 'recep.jpg')).convert('RGB')
N = 1024            # çizim boyu; sonra küçültülür (kenarlar yumuşak olsun)
S = 7               # resimden alınan parçaların büyütmesi

FUR, FUR_HI, FUR_LO = (38, 35, 42), (78, 72, 86), (20, 18, 24)
SKIN, SKIN_HI, SKIN_LO = (64, 56, 58), (96, 86, 88), (34, 29, 31)
LINE = (12, 10, 14)


def soft_ellipse(w, h, feather):
    m = Image.new('L', (w, h), 0)
    ImageDraw.Draw(m).ellipse((feather, feather, w - feather, h - feather), fill=255)
    return m.filter(ImageFilter.GaussianBlur(feather / 2))


def gorillify(im):
    """Parçadaki ten rengini goril derisine çevirir; göz akı, bebek, bıyık ve dudak olduğu gibi kalır."""
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b = px[x, y]
            # ten: turuncu/kahve tonu (kırmızı > yeşil ≥ mavi); dudak pembesi (mavi > yeşil) ve gri bıyık ten sayılmaz
            skin = r > g and g >= b - 4 and (r - b) > 30
            if skin:
                k = min(1.0, (r - b - 30) / 25)
                lum = (r * 0.3 + g * 0.59 + b * 0.11) / 255
                t = tuple(int(SKIN_LO[i] + (SKIN_HI[i] - SKIN_LO[i]) * lum * 1.1) for i in range(3))
                px[x, y] = tuple(int(px[x, y][i] * (1 - k) + t[i] * k) for i in range(3))
    return im


def piece(box, feather, sc=S):
    im = SRC.crop(box)
    im = im.resize((im.width * sc, im.height * sc), Image.LANCZOS).filter(ImageFilter.UnsharpMask(3, 80, 2))
    return gorillify(im), soft_ellipse(im.width, im.height, feather)


def fur_blob(d, cx, cy, rx, ry, color, spikes=150, jag=0.035, seed=1):
    rnd = random.Random(seed)
    pts = []
    for i in range(spikes * 2):
        a = i / (spikes * 2) * math.tau
        k = 1 + (jag if i % 2 == 0 else -jag * 0.3) * (0.6 + rnd.random() * 0.8)
        pts.append((cx + math.cos(a) * rx * k, cy + math.sin(a) * ry * k))
    d.polygon(pts, fill=color)


def fur_strands(d, cx, cy, rx, ry, n, seed):
    rnd = random.Random(seed)
    for _ in range(n):
        a, r = rnd.random() * math.tau, math.sqrt(rnd.random())
        x, y = cx + math.cos(a) * rx * r, cy + math.sin(a) * ry * r
        ang = a + rnd.uniform(-0.5, 0.5)
        L = rnd.uniform(14, 26)
        col = FUR_HI if rnd.random() < 0.6 else FUR_LO
        d.line((x, y, x + math.cos(ang) * L, y + math.sin(ang) * L), fill=col, width=4)


def head(size_k=1.0):
    """Saydam zeminli goril başı (N×N)."""
    im = Image.new('RGBA', (N, N), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx = N // 2

    # kulaklar (kürkün arkasından çıkar)
    for sx in (-1, 1):
        ex = cx + sx * 372
        d.ellipse((ex - 70, 520, ex + 70, 680), fill=LINE)
        d.ellipse((ex - 58, 532, ex + 58, 668), fill=SKIN)
        d.ellipse((ex - 30, 565, ex + 30, 635), fill=SKIN_LO)

    # kürk: geniş baş + tepede goril sırtı (tepe kemiği)
    fur_blob(d, cx, 600, 372, 370, LINE, seed=3)
    fur_blob(d, cx, 360, 250, 230, LINE, seed=4)
    fur_blob(d, cx, 600, 360, 358, FUR, seed=5)
    fur_blob(d, cx, 360, 238, 218, FUR, seed=6)
    fur_strands(d, cx, 600, 340, 340, 420, 7)
    fur_strands(d, cx, 360, 220, 200, 160, 8)

    # yüz derisi: alın + yanaklar + ağız çıkıntısı
    face = Image.new('L', (N, N), 0)
    fd = ImageDraw.Draw(face)
    fd.ellipse((cx - 290, 380, cx + 290, 560), fill=255)       # kaş kemeri hizası
    fd.ellipse((cx - 250, 430, cx + 250, 860), fill=255)       # yanaklar
    fd.ellipse((cx - 270, 650, cx + 270, 950), fill=255)       # ağız çıkıntısı
    outline = face.filter(ImageFilter.MaxFilter(13))
    im.paste(LINE + (255,), (0, 0), outline)
    skin = Image.new('RGBA', (N, N), SKIN + (255,))
    # deri gölgesi: üst açık, alt koyu
    grad = Image.linear_gradient('L').resize((N, N))
    skin = Image.composite(Image.new('RGBA', (N, N), SKIN_LO + (255,)), skin, grad.point(lambda v: max(0, v - 120)))
    im.paste(skin, (0, 0), face)
    d = ImageDraw.Draw(im)

    # ağız çıkıntısı biraz açık renk
    d.ellipse((cx - 250, 670, cx + 250, 935), fill=(74, 66, 68))

    # gözler (resimden); çukurları koyu
    for ex in (cx - 120, cx + 120):
        d.ellipse((ex - 105, 455, ex + 105, 575), fill=SKIN_LO)
    for (ox, oy), ex in (((104, 91), cx - 120), ((138, 91), cx + 120)):
        p, m = piece((ox - 14, oy - 9, ox + 14, oy + 9), 22)
        im.paste(p, (ex - p.width // 2, 515 - p.height // 2), m)

    d = ImageDraw.Draw(im)
    # kaş kemeri: gözlerin üstünde kalın çıkıntı
    d.chord((cx - 300, 350, cx + 300, 520), 180, 360, fill=LINE)
    d.chord((cx - 290, 362, cx + 290, 506), 180, 360, fill=SKIN)
    d.chord((cx - 250, 380, cx + 250, 450), 195, 345, fill=SKIN_HI)
    for ex in (cx - 120, cx + 120):            # iki kaş tümseği
        d.chord((ex - 125, 418, ex + 125, 520), 180, 360, fill=SKIN)
        d.arc((ex - 125, 418, ex + 125, 520), 190, 350, fill=SKIN_HI, width=8)
    for i in range(5):          # alın kırışıkları
        y = 400 + i * 14
        d.arc((cx - 200 + i * 20, y, cx + 200 - i * 20, y + 60), 200, 340, fill=SKIN_LO, width=5)

    # ağız + bıyık (resimden)
    p, m = piece((95, 112, 151, 163), 30, 6)
    im.paste(p, (cx - p.width // 2 + 10, 792 - p.height // 2), m)

    # goril burnu: gözlerin arasından inen köprü, geniş yassı uç, iri kıvrık delikler
    d = ImageDraw.Draw(im)
    d.polygon([(cx - 38, 500), (cx + 38, 500), (cx + 70, 610), (cx - 70, 610)], fill=SKIN)
    d.line((cx - 38, 505, cx - 70, 605), fill=SKIN_LO, width=6)
    d.line((cx + 38, 505, cx + 70, 605), fill=SKIN_LO, width=6)
    d.ellipse((cx - 135, 580, cx + 135, 705), fill=LINE)
    d.ellipse((cx - 126, 588, cx + 126, 697), fill=SKIN)
    d.ellipse((cx - 80, 592, cx + 80, 635), fill=SKIN_HI)
    for sx in (-1, 1):
        nl = Image.new('RGBA', (N, N), (0, 0, 0, 0))     # yana yatık, dışa açılan delik
        ImageDraw.Draw(nl).ellipse((cx - 50, 636, cx + 50, 684), fill=LINE)
        nl = nl.rotate(sx * -24, center=(cx, 660), resample=Image.BICUBIC)
        im.alpha_composite(nl, (sx * 62, 0))
    d = ImageDraw.Draw(im)

    # fes (karakterin şapkası), tepede hafif yana yatık
    fez = Image.new('RGBA', (N, N), (0, 0, 0, 0))
    z = ImageDraw.Draw(fez)
    z.polygon([(cx - 150, 300), (cx + 150, 300), (cx + 112, 92), (cx - 112, 92)], fill=LINE)
    z.polygon([(cx - 138, 290), (cx + 138, 290), (cx + 104, 102), (cx - 104, 102)], fill=(196, 22, 34))
    z.polygon([(cx + 30, 290), (cx + 138, 290), (cx + 104, 102), (cx + 40, 102)], fill=(150, 14, 26))
    z.ellipse((cx - 112, 78, cx + 112, 122), fill=LINE)
    z.ellipse((cx - 102, 84, cx + 102, 116), fill=(170, 16, 28))
    # ay yıldız
    z.ellipse((cx - 78, 160, cx - 10, 228), fill=(245, 245, 245))
    z.ellipse((cx - 64, 160, cx + 2, 222), fill=(196, 22, 34))
    star = [(cx - 2 + 22 * math.cos(a) * (1 if i % 2 == 0 else 0.42), 194 + 22 * math.sin(a) * (1 if i % 2 == 0 else 0.42))
            for i, a in enumerate(-math.pi / 2 + k * math.pi / 5 for k in range(10))]
    z.polygon(star, fill=(245, 245, 245))
    # püskül
    z.line((cx, 100, cx - 150, 150), fill=LINE, width=14)
    z.line((cx - 150, 150, cx - 170, 250), fill=LINE, width=18)
    fez = fez.rotate(-12, center=(cx, 300), resample=Image.BICUBIC)
    im.alpha_composite(fez, (30, 20))

    if size_k != 1.0:
        s = int(N * size_k)
        small = im.resize((s, s), Image.LANCZOS)
        im = Image.new('RGBA', (N, N), (0, 0, 0, 0))
        im.alpha_composite(small, ((N - s) // 2, (N - s) // 2 + int(N * (1 - size_k) * 0.1)))
    return im


def background():
    g = Image.linear_gradient('L').resize((N, N))
    top, bot = Image.new('RGB', (N, N), (30, 27, 75)), Image.new('RGB', (N, N), (134, 25, 143))
    bg = Image.composite(bot, top, g).convert('RGBA')
    glow = Image.new('L', (N, N), 0)
    ImageDraw.Draw(glow).ellipse((150, 150, N - 150, N - 150), fill=120)
    halo = Image.new('RGBA', (N, N), (251, 191, 36, 0))
    halo.putalpha(glow.filter(ImageFilter.GaussianBlur(120)))
    bg.alpha_composite(halo)
    return bg


def make(k):
    im = background()
    im.alpha_composite(head(k))
    return im


full = make(0.98)
mask = make(0.74)     # maskeli simge: telefon kenarları keser, baş iç bölgede kalmalı
full.resize((512, 512), Image.LANCZOS).convert('RGB').save(os.path.join(OUT, 'icon-512.png'), optimize=True)
full.resize((192, 192), Image.LANCZOS).convert('RGB').save(os.path.join(OUT, 'icon-192.png'), optimize=True)
full.resize((32, 32), Image.LANCZOS).convert('RGB').save(os.path.join(OUT, 'favicon-32.png'), optimize=True)
mask.resize((512, 512), Image.LANCZOS).convert('RGB').save(os.path.join(OUT, 'icon-maskable-512.png'), optimize=True)
mask.resize((180, 180), Image.LANCZOS).convert('RGB').save(os.path.join(OUT, 'apple-touch-icon.png'), optimize=True)
print('ok')
