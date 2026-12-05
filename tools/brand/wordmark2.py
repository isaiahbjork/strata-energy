# Final wordmark: "strata" from Archivo (OFL) at wdth 122 / wght 580, tracked -14, outlines baked to one SVG path.
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
import json
SRC = '../../node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2'
f = TTFont(SRC)
inst = instantiateVariableFont(f, {'wdth': 122, 'wght': 580})
gs = inst.getGlyphSet(); cmap = inst.getBestCmap(); hmtx = inst['hmtx']
TOP = 720
x = 0; cmds = []; bp = BoundsPen(gs)
for ch in 'strata':
    g = cmap[ord(ch)]
    pen = SVGPathPen(gs, ntos=lambda v: ('%.0f' % v))
    tp = TransformPen(pen, (1, 0, 0, -1, x, TOP))
    gs[g].draw(tp)
    cmds.append(pen.getCommands())
    tb = TransformPen(bp, (1, 0, 0, -1, x, TOP)); gs[g].draw(tb)
    x += hmtx[g][0] - 14
xmin, ymin, xmax, ymax = bp.bounds
d = ''.join(cmds)
vb = [round(xmin) - 2, round(ymin) - 2, round(xmax - xmin) + 4, round(ymax - ymin) + 4]
json.dump({'d': d, 'viewBox': vb, 'xh': inst['OS/2'].sxHeight}, open('wordmark.json', 'w'))
print(vb, len(d))
