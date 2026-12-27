"""favicon.py — [j] en DM Mono, ya en curvas, sobre el amarillo del titular. Salida: assets/favicon.svg"""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
A=Path(__file__).resolve().parents[1]/'assets'; f=TTFont(A/'fuentes/dm-mono-500.woff2'); gs=f.getGlyphSet(); cm=f.getBestCmap(); k=46/1000
def g(c,x,y=46):
    p=SVGPathPen(gs,ntos=lambda v:f'{v:.1f}'.rstrip('0').rstrip('.')); gs[cm[ord(c)]].draw(TransformPen(p,(k,0,0,-k,x,y))); return p.getCommands()
open(A/'favicon.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M0 0h64v64H0z" fill="#FBCF82"/><path d="{g("[",-2.5)}{g("j",17.2)}{g("]",39)}" fill="#161616"/></svg>\n')
