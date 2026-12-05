# Hero: base (strip off) + additive strip layer, from the 3600 x 2400 retina composite.
# Run after:  python3 tools/composite.py hero-hd-off tools/bg/sun-07-3600-flip.jpg tools/out/hero-base.jpg --led hero-hd ...
# Writes desktop widths 2880/1920/1280, the phone square crop, and src/data/hero-led.json (strip geometry for main.js).
import json
import numpy as np, cv2
from PIL import Image
base = Image.open('tools/out/hero-base.jpg')
W, H = base.size
L = np.asarray(Image.open('tools/out/hero-base-led.png').convert('RGB'), dtype=np.float32)
lum = L.mean(axis=2)
# Keep only the lit segments (large connected regions; isolated bright pixels are fireflies) and build the glow from them.
n, lab, stats, _ = cv2.connectedComponentsWithStats((lum > 60).astype(np.uint8), 8)
keep = np.zeros(lum.shape, np.float32)
k = W / 2400
for i in range(1, n):
    if stats[i, cv2.CC_STAT_AREA] >= 120 * k * k: keep[lab == i] = 1
core = cv2.GaussianBlur(cv2.dilate(keep, np.ones((3, 3), np.uint8)), (0, 0), 0.9 * k)
strip = cv2.GaussianBlur(L, (0, 0), 0.6 * k) * core[..., None]
tint = np.array([63, 227, 203], np.float32) / 255
halo = cv2.GaussianBlur(keep, (0, 0), 7 * k) * 70 + cv2.GaussianBlur(keep, (0, 0), 26 * k) * 46 + cv2.GaussianBlur(keep, (0, 0), 70 * k) * 30
led = Image.fromarray(np.clip(strip + halo[..., None] * tint, 0, 255).astype(np.uint8))
led.save('tools/out/hero-led-clean.png')
for w in (2880, 1920, 1280):
    h = round(H * w / W)
    base.resize((w, h), Image.LANCZOS).save(f'public/img/hero-{w}.webp', quality=90 if w < 2880 else 88, method=6)
    led.resize((w, h), Image.LANCZOS).save(f'public/img/hero-led-{w}.webp', quality=74, method=6)
# phone: a square crop around the unit
box = (int(560 * k), 0, int(560 * k) + H, H)
M = 1100
base.crop(box).resize((M, M), Image.LANCZOS).save(f'public/img/hero-m-{M}.webp', quality=82, method=6)
led.crop(box).resize((M, M), Image.LANCZOS).save(f'public/img/hero-m-led-{M}.webp', quality=74, method=6)
# strip + unit geometry in image pixels
ys, xs = np.where(keep > 0)
x = float(np.median(xs)); bottom = float(ys.max())
lit_top = float(ys.min())
seg = (bottom - lit_top) / 7  # 7 of 8 segments lit (87%)
top = bottom - 8 * seg
mask = np.asarray(Image.open('tools/out/pt/hero-hd-mask.png').convert('L'))
mx = np.where(mask.max(axis=0) > 128)[0]
geo_d = {'w': W, 'h': H, 'x': round(x), 'top': round(top), 'bottom': round(bottom), 'left': int(mx.min()), 'right': int(mx.max())}
sc = M / H
geo_m = {'w': M, 'h': M, **{kk: round((geo_d[kk] - (box[0] if kk in ('x', 'left', 'right') else 0)) * sc) for kk in ('x', 'top', 'bottom', 'left', 'right')}}
json.dump({'d': geo_d, 'm': geo_m}, open('src/data/hero-led.json', 'w'))
print('hero exported', geo_d, geo_m)
