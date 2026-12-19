# For each ugly render: the raw ugly photo the user gave | what the template made of it
import json,glob,os
from PIL import Image, ImageDraw, ImageFont
F=ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Medium.otf',22)
src=open('r/photos.js').read()
import re
def first_photo(kit,tpl):
    m=re.search(r"%s: \{(.*?)\n  \}"%kit, src, re.S); blk=m.group(1)
    m2=re.search(r"%s: \[\{ n: '([^']+)'"%tpl, blk); return m2.group(1)
U=[('newin','k1'),('newin','k3'),('reel','k1'),('prices','k2'),('offer','k3'),('love','k1'),('restock','k2'),('ba','k3'),('fest','k1')]
H=640; tiles=[]
for t,k in U:
    raw=Image.open(f'../photos/use/{first_photo(k,t)}.ugly.jpg'); raw.thumbnail((H,H))
    out=Image.open(f'out/final/ugly/{t}-{k}-ugly.jpg'); out=out.resize((int(out.width*H/out.height),H))
    w=raw.width+out.width+30; tile=Image.new('RGB',(w,H+50),(30,28,26)); tile.paste(raw,(0,50)); tile.paste(out,(raw.width+30,50))
    d=ImageDraw.Draw(tile); d.text((0,12),f'{t} · {k}   photo as taken  →  template',font=F,fill=(235,230,222)); tiles.append(tile)
rows=[tiles[i:i+3] for i in range(0,len(tiles),3)]
W=max(sum(t.width for t in r)+40*(len(r)-1) for r in rows)
S=Image.new('RGB',(W+80,len(rows)*(H+50+60)+40),(30,28,26)); y=40
for r in rows:
    x=40
    for t in r: S.paste(t,(x,y)); x+=t.width+40
    y+=H+50+60
S.thumbnail((3000,3000)); S.save('out/final/ugly/ugly-contact-sheet.jpg',quality=85); print(S.size)
