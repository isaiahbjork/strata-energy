# Build the Strata wordmark as SVG outlines from Archivo (OFL) at a fixed width/weight instance,
# then cut it into three layers with two hairline gaps (the "strata"). Usage: python3 wordmark.py
import io, sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen

SRC = '../../node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2'
def build(text='strata', wdth=118, wght=640, track=-12):
    f = TTFont(SRC)
    inst = instantiateVariableFont(f, {'wdth': wdth, 'wght': wght})
    gs = inst.getGlyphSet(); cmap = inst.getBestCmap(); hmtx = inst['hmtx']
    x = 0; paths = []
    for ch in text:
        g = cmap[ord(ch)]
        pen = SVGPathPen(gs)
        gs[g].draw(pen)
        paths.append((x, pen.getCommands()))
        x += hmtx[g][0] + track
    width = x - track
    asc = inst['OS/2'].sxHeight
    return paths, width, asc, inst['head'].unitsPerEm

paths, width, xh, upm = build()
# coordinates: font units, y up. x-height band 0..xh; ascender of t goes higher.
top = 760; bottom = -10  # crop box (t ascender ~ 700)
d = ' '.join(f'<path transform="translate({x} 0)" d="{c}"/>' for x, c in paths)
H = top - bottom
gap = 26  # hairline gap in font units
g1 = xh * 0.36; g2 = xh * 0.68  # two cuts through the x-height
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 {bottom} {width} {H}" width="{width/10:.0f}" height="{H/10:.0f}">
<defs><mask id="m" maskUnits="userSpaceOnUse" x="0" y="{bottom}" width="{width}" height="{H}"><rect x="0" y="{bottom}" width="{width}" height="{H}" fill="#fff"/><rect x="-10" y="{g1:.0f}" width="{width+20}" height="{gap}" fill="#000"/><rect x="-10" y="{g2:.0f}" width="{width+20}" height="{gap}" fill="#000"/></mask></defs>
<g transform="translate(0 {top+bottom}) scale(1 -1)" mask="url(#m)" fill="currentColor">{d}</g></svg>'''
open('wordmark-test.svg', 'w').write(svg)
print(width, xh, upm)
