# Wordmark v3: the serpentine mark becomes the "s" of strata (scaled to the x-height, stroke matched to the stems),
# followed by "trata" outlined from Archivo (OFL) at wdth 122 / wght 580. One path, no font at runtime.
import json
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
SRC = '../../node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2'
inst = instantiateVariableFont(TTFont(SRC), {'wdth': 122, 'wght': 580})
gs = inst.getGlyphSet(); cmap = inst.getBestCmap(); hmtx = inst['hmtx']
TOP = 720; XH = inst['OS/2'].sxHeight
# measure the stem of 't' and 'r' to match the mark's stroke
bp = BoundsPen(gs); gs[cmap[ord('r')]].draw(bp)
# mark: 24 units tall, stroke 4 -> scale so height = x-height + overshoot
OV = 10
s = (XH + OV) / 24.0
MARK = 'M24 0H7A7 7 0 0 0 7 14H17A3 3 0 0 1 17 20H0V24H17A7 7 0 0 0 17 10H7A3 3 0 0 1 7 4H24Z'
lsb = 22
mark_w = 24 * s
x = lsb + mark_w + 58  # gap tuned to the default s->t spacing
cmds = []; b = BoundsPen(gs)
for ch in 'trata':
    g = cmap[ord(ch)]
    pen = SVGPathPen(gs, ntos=lambda v: '%.0f' % v)
    gs[g].draw(TransformPen(pen, (1, 0, 0, -1, x, TOP)))
    cmds.append(pen.getCommands())
    gs[g].draw(TransformPen(b, (1, 0, 0, -1, x, TOP)))
    x += hmtx[g][0] - 14
x0, y0, x1, y1 = b.bounds
mark_top = TOP - XH - OV / 2
vb = [0, round(y0) - 4, round(x1) + 6, round(y1 - y0) + 8]
out = {
  'viewBox': ' '.join(map(str, vb)),
  'mark': f'<path transform="translate({lsb} {mark_top:.1f}) scale({s:.4f})" d="{MARK}"/>',
  'word': f'<path d="{"".join(cmds)}"/>',
  'aspect': vb[2] / vb[3],
}
json.dump(out, open('wordmark3.json', 'w'))
print(out['viewBox'], round(out['aspect'], 3), 'stroke', round(4 * s), 'r bounds', bp.bounds)
html = f'''<html><body style="margin:0;background:#ECE8E1;color:#16171A;padding:40px">
<svg viewBox="{out['viewBox']}" style="height:90px;display:block" fill="currentColor">{out['mark']}{out['word']}</svg><br>
<svg viewBox="{out['viewBox']}" style="height:21px;display:block" fill="currentColor">{out['mark']}{out['word']}</svg><br>
<div style="background:#1B1D20;color:#DCDDD9;padding:18px;display:inline-block"><svg viewBox="{out['viewBox']}" style="height:21px;display:block" fill="currentColor">{out['mark']}{out['word']}</svg></div>
</body></html>'''
open('preview3.html', 'w').write(html)
