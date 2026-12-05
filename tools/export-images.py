# Export every render and composite to the WebP sizes the pages use. Usage: python3 tools/export-images.py
import os
import numpy as np
from PIL import Image, ImageOps
OUT = 'public/img'
PT = 'tools/out/pt'
os.makedirs(OUT, exist_ok=True)

import cv2
def defly(im):
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    med = cv2.medianBlur(a.astype(np.uint8), 5).astype(np.float32)
    bad = (a.mean(axis=2) > med.mean(axis=2) * 1.15 + 6)[..., None]
    return Image.fromarray(np.where(bad, med, a).astype(np.uint8))

def save(im, name, w, h=None, q=80):
    im = im.convert('RGB')
    if h is None: h = round(im.height * w / im.width)
    im = ImageOps.fit(im, (w, h), Image.LANCZOS) if abs(im.width / im.height - w / h) > 0.01 else im.resize((w, h), Image.LANCZOS)
    im.save(f'{OUT}/{name}.webp', quality=q, method=6)
    return f'{name} {w}x{h} {os.path.getsize(f"{OUT}/{name}.webp") // 1024}KB'

def defly_open(p):
    return defly(Image.open(p))

def crop_c(im, cx, cy, w, h):
    x0 = int(min(max(0, cx - w / 2), im.width - w)); y0 = int(min(max(0, cy - h / 2), im.height - h))
    return im.crop((x0, y0, x0 + w, y0 + h))

log = []
# Quality: the plaster's limewash and the bead-blast grain are fine, low-contrast texture, which WebP flattens into
# blocks below about q86. The wide shots (configurator, pair) are mostly that texture, so they get the highest setting.
# studio shots (portrait 4:5)
for n in ['studio-frost', 'studio-graphite']:
    im = defly_open(f'{PT}/{n}.png')
    log += [save(im, f'{n}-1300', 1300, 1625, 84), save(im, f'{n}-900', 900, 1125, 86), save(im, f'{n}-600', 600, 750, 86)]
# details of the same model: side profile, the etched mark, the conduit gland
for src, n in [('profile2', 'profile'), ('detail-mark', 'detail-mark'), ('detail-gland', 'detail-gland')]:
    im = defly_open(f'{PT}/{src}.png')
    log += [save(im, f'{n}-900', 900, 1125, 86), save(im, f'{n}-600', 600, 750, 86)]
pair = defly_open(f'{PT}/pair.png')
log += [save(pair, 'pair-2000', 2000, 1250, 90), save(pair, 'pair-1400', 1400, 875, 90), save(pair, 'pair-900', 900, 563, 90)]
for f in ['frost', 'graphite']:
    for k in [10, 20, 30]:
        im = defly_open(f'{PT}/cfg-{f}-{k}.png')
        log += [save(im, f'cfg-{f}-{k}-900', 900, 900, 90), save(im, f'cfg-{f}-{k}-700', 700, 700, 90), save(im, f'cfg-{f}-{k}-500', 500, 500, 90)]
ex = defly_open(f'{PT}/exploded.png')
log += [save(ex, 'exploded-1600', 1600, 1000, 80), save(ex, 'exploded-900', 900, 563, 78)]
mac = defly_open(f'{PT}/macro2.png')
a = np.asarray(mac.convert('RGB')).astype(int)
cyan = (a[..., 1] - a[..., 0]).clip(0)
sx = int(np.argmax(cyan.sum(axis=0)))
log += [save(mac, f'macro-{w}', w, q=90) for w in (2400, 1600, 1200)]
log.append(save(crop_c(mac, sx + 120, 750, 1200, 1500), 'macro-m-900', 900, 1125, 86))
# swatches from the flat part of the studio panels
for f in ['frost', 'graphite']:
    im = defly_open(f'{PT}/studio-{f}.png').crop((420, 820, 740, 1140))
    log.append(save(im, f'swatch-{f}', 128, 128, 90))
# composites
e = Image.open('tools/out/exterior-comp.jpg')
log += [save(e.crop((0, 225, 2400, 1575)), f'exterior-{w}', w, round(w * 1350 / 2400)) for w in (2400, 1600, 1200)]
log.append(save(crop_c(e, 1340, 870, 1200, 1500), 'exterior-m-900', 900, 1125))
g = Image.open('tools/out/garage-comp.jpg').crop((0, 0, 2400, 3000))
log += [save(g, 'garage-900', 900, 1125), save(g, 'garage-600', 600, 750)]
c = Image.open('tools/out/cta-comp.jpg')
log += [save(c, f'cta-{w}', w) for w in (2400, 1600, 1200)]
log.append(save(crop_c(c, 1530, 800, 1200, 1600), 'cta-m-900', 900, 1200))
# OG: the hero with the strip lit
base = np.asarray(Image.open('tools/out/hero-base.jpg').convert('RGB')).astype(float)
led = np.asarray(Image.open('tools/out/hero-led-clean.png').convert('RGB')).astype(float)
kk = base.shape[1] / 2400
og = Image.fromarray(np.clip(base + led, 0, 255).astype(np.uint8)).crop(tuple(int(v * kk) for v in (300, 170, 2400, 1272)))
og.resize((1200, 630), Image.LANCZOS).save(f'{OUT}/og.jpg', quality=84)
print('\n'.join(log))
