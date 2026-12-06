# Composite a path-traced unit into a photo: shadows/bounce from beauty/plate ratio, unit pixels white-balanced
# to the photo. Usage: python3 tools/composite.py <shot> <photo.jpg> <out.jpg> [--flip] [--blur 1.2] [--grain 0.012]
#   [--gain 1.0] [--pattern] (multiply the unit by the photo's light pattern, e.g. dappled shade)
import sys, argparse
import numpy as np
from PIL import Image, ImageOps, ImageFilter
import cv2

ap = argparse.ArgumentParser()
ap.add_argument('shot'); ap.add_argument('photo'); ap.add_argument('out')
ap.add_argument('--flip', action='store_true'); ap.add_argument('--blur', type=float, default=0.8)
ap.add_argument('--grain', type=float, default=0.01); ap.add_argument('--gain', type=float, default=1.0)
ap.add_argument('--pattern', type=float, default=0.0); ap.add_argument('--warm', type=float, default=0.0)
ap.add_argument('--led', default=None, help='shot name of the LED-on beauty; writes <out>-led.png additive layer')
ap.add_argument('--rblur', type=float, default=2.2, help='blur of the shadow ratio (px); larger = softer cast shadows')
ap.add_argument('--shade', type=float, default=1.0, help='strength of rendered shadow on the photo')
ap.add_argument('--sun', type=float, default=0.0, help='sunlit scene: the unit shadow only darkens the lit parts of the photo, down to its own shade tone')
ap.add_argument('--illum', type=float, default=0.0, help='let the photo\'s low-frequency light colour the unit')
a = ap.parse_args()

def lin(x): x = x / 255.0; return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)
def srgb(x): x = np.clip(x, 0, 1); return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055) * 255
load = lambda p: np.asarray(Image.open(p).convert('RGB'), dtype=np.float64)

photo = Image.open(a.photo).convert('RGB')
if a.flip: photo = ImageOps.mirror(photo)
P = lin(np.asarray(photo, dtype=np.float64))
B = lin(load(f'tools/out/pt/{a.shot}.png'))
Pl = lin(load(f'tools/out/pt/{a.shot}-plate.png'))
def defly(X):
    # path-tracing fireflies: replace pixels far brighter than their neighbourhood median
    med = np.stack([cv2.medianBlur(X[..., c].astype(np.float32), 5) for c in range(3)], -1)
    l, lm = X.mean(axis=2), med.mean(axis=2)
    bad = (l > lm * 1.18 + 0.01)[..., None]
    return np.where(bad, med, X)
B = defly(B); Pl = defly(Pl)
M = load(f'tools/out/pt/{a.shot}-mask.png')[..., :1] / 255.0
assert P.shape == B.shape, (P.shape, B.shape)

# shadow / bounce ratio on the wall, smoothed to kill path-tracing noise
ratio = (B + 1e-4) / (Pl + 1e-4)
ratio = cv2.GaussianBlur(ratio.astype(np.float32), (0, 0), a.rblur)
ratio = np.clip(ratio, 0, 3)
ratio = 1 + (ratio - 1) * a.shade

# white balance + exposure: match the plate's wall to the photo's wall in a band around the unit
ys, xs = np.where(M[..., 0] > 0.5)
y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
pad = 120
band = np.zeros(M.shape[:2], bool)
band[max(0, y0 - pad):y1 + pad, max(0, x0 - pad):x1 + pad] = True
band &= M[..., 0] < 0.01
gain = (np.median(P[band], axis=0) + 1e-4) / (np.median(Pl[band], axis=0) + 1e-4)
gain *= a.gain
print('gain', gain.round(3))
U = B * gain
if a.warm: U = U * np.array([1 + a.warm, 1, 1 - a.warm])
if a.pattern:
    # the photo's own light pattern (dappled shade, window light) falls on the unit too
    lum = P.mean(axis=2)
    base = cv2.GaussianBlur(lum.astype(np.float32), (0, 0), 120)
    pat = np.clip(lum / (base + 1e-4), 0.2, 2.0)
    pat = cv2.GaussianBlur(pat.astype(np.float32), (0, 0), 3)
    U = U * (1 + (pat[..., None] - 1) * a.pattern)

if a.illum:
    field = cv2.GaussianBlur(P.astype(np.float32), (0, 0), 160)
    ref = np.median(P[band], axis=0)
    U = U * (1 + (field / (ref + 1e-4) - 1) * a.illum)
if a.sun:
    lum = P.mean(axis=2)
    base = cv2.GaussianBlur(lum.astype(np.float32), (0, 0), 120)
    pat = np.clip(lum / (base + 1e-4), 0.05, 3)
    pat = cv2.GaussianBlur(pat.astype(np.float32), (0, 0), 2)
    lo = np.percentile(pat[band], 6)
    shadeP = P * np.clip(lo / pat, 0, 1)[..., None]
    sh = np.clip((1 - ratio.mean(axis=2)) / 0.5, 0, 1) * a.sun
    bounce = np.clip(ratio - 1, 0, None)  # keep the LED spill on the wall
    wall = P * (1 - sh[..., None]) + shadeP * sh[..., None]
    wall = wall * (1 + bounce)
    out = wall * (1 - M) + U * M
else:
    out = P * ratio * (1 - M) + U * M
img = srgb(out)
if a.blur: img = cv2.GaussianBlur(img.astype(np.float32), (0, 0), a.blur)
if a.grain:
    rng = np.random.default_rng(7)
    n = rng.normal(0, 255 * a.grain, img.shape[:2])[..., None]
    img = img + n * M  # the photo already has grain; add matching grain to the render only
Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(a.out, quality=95)
print('wrote', a.out)

if a.led:
    # additive LED layer: lit render minus unlit render (same camera), as an RGB image on black
    L = defly(lin(load(f'tools/out/pt/{a.led}.png'))) * gain
    off = B * gain
    diff = np.clip(L - off, 0, None)
    diff = cv2.GaussianBlur(diff.astype(np.float32), (0, 0), 0.6)
    d = srgb(diff)
    Image.fromarray(np.clip(d, 0, 255).astype(np.uint8)).save(a.out.rsplit('.', 1)[0] + '-led.png')
    print('wrote led layer')
