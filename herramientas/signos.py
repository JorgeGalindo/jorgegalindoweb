"""signos.py — los signos que DM Mono no trae (← → ↑ ↓ ⌂ ✶ ▌ ▸ ₂), dibujados con su ancho y su grosor. Salida: signos.woff2"""
import sys, math, os
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.pens.cu2quPen import Cu2QuPen
AQUI=Path(__file__).resolve().parent
DM=AQUI.parent/'assets/fuentes/dm-mono-400.woff2'
G=76
def poli(pen,pts):
    pen.moveTo(pts[0]); [pen.lineTo(p) for p in pts[1:]]; pen.closePath()
def barra(pen,a,b,g=G):
    dx,dy=b[0]-a[0],b[1]-a[1]; L=math.hypot(dx,dy); nx,ny=-dy/L*g/2,dx/L*g/2
    poli(pen,[(round(a[0]+nx),round(a[1]+ny)),(round(b[0]+nx),round(b[1]+ny)),(round(b[0]-nx),round(b[1]-ny)),(round(a[0]-nx),round(a[1]-ny))])
def flecha(pen,rot):
    c=(300,290); r=lambda x,y:(c[0]+(x-c[0])*math.cos(rot)-(y-c[1])*math.sin(rot),c[1]+(x-c[0])*math.sin(rot)+(y-c[1])*math.cos(rot))
    barra(pen,r(50,290),r(520,290)); barra(pen,r(336,476),r(549,263)); barra(pen,r(549,317),r(336,104))
def g(f):
    p=TTGlyphPen(None); f(p); return p.glyph()
def casa(p):
    out=[(70,0),(70,390),(300,640),(530,390),(530,0)]; inn=[(146,76),(454,76),(454,360),(300,528),(146,360)]
    poli(p,out[::1]); poli(p,inn[::1])
def estrella(p):
    pts=[]
    for i in range(12):
        a=math.pi/2-i*math.pi/6; r=300 if i%2==0 else 112; pts.append((round(300+r*math.cos(a)),round(330+r*math.sin(a))))
    poli(p,pts)
src=TTFont(DM); gs=src.getGlyphSet(); dos=src.getBestCmap()[ord('2')]
def sub2(p): gs[dos].draw(TransformPen(Cu2QuPen(p,1.0) ,(0.62,0,0,0.62,114,-130)))
glifos={'.notdef':g(lambda p:poli(p,[(80,0),(80,700),(520,700),(520,0)])),'izq':g(lambda p:flecha(p,math.pi)),'arr':g(lambda p:flecha(p,math.pi/2)),'der':g(lambda p:flecha(p,0)),'aba':g(lambda p:flecha(p,-math.pi/2)),'casa':g(casa),'estrella':g(estrella),'bloque':g(lambda p:poli(p,[(40,-120),(40,800),(400,800),(400,-120)])),'tri':g(lambda p:poli(p,[(130,40),(130,520),(500,280)])),'dossub':g(sub2)}
cm={0x2190:'izq',0x2191:'arr',0x2192:'der',0x2193:'aba',0x2302:'casa',0x2736:'estrella',0x258c:'bloque',0x25b8:'tri',0x2082:'dossub'}
fb=FontBuilder(1000,isTTF=True); fb.setupGlyphOrder(list(glifos)); fb.setupCharacterMap(cm); fb.setupGlyf(glifos)
gt=fb.font['glyf']; fb.setupHorizontalMetrics({k:(600,gt[k].xMin if gt[k].numberOfContours else 0) for k in glifos}); fb.setupHorizontalHeader(ascent=992,descent=-310)
fb.setupNameTable({'familyName':'Signos','styleName':'Regular'}); fb.setupOS2(sTypoAscender=992,sTypoDescender=-310,usWinAscent=992,usWinDescent=310); fb.setupPost(isFixedPitch=1)
fb.font.flavor='woff2'; fb.save(AQUI.parent/'assets/fuentes/signos.woff2')
