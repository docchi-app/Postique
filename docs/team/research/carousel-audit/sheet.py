import sys,glob,os
from PIL import Image,ImageDraw
W=1500
def fit(p,mw,mh):
    im=Image.open(p); s=min(mw/im.width,mh/im.height,1); return im.resize((int(im.width*s),int(im.height*s)),Image.LANCZOS)
def block(i):
    H=0;rows=[]
    ex=[p for p in sorted(glob.glob(f'/tmp/audit/strips/{i}__*.jpg')) if p.rsplit('__')[1][:-4] not in('own','hindi','plain')]
    lw=1000 if ex else 1490
    L=[fit(f'/tmp/audit/strips/{i}__{k}.jpg',lw,185) for k in('own','hindi','plain')]
    Rr=[fit(p,W-lw-15,160) for p in ex]
    h=max(sum(x.height+4 for x in L),sum(x.height+4 for x in Rr) if Rr else 0)+14
    b=Image.new('RGB',(W,h),(120,120,120));d=ImageDraw.Draw(b);d.text((4,1),i+'  own/hindi/plain | '+' '.join(p.rsplit('__')[1][:-4] for p in ex),fill='yellow')
    y=14
    for x in L:b.paste(x,(4,y));y+=x.height+4
    y=14
    for x in Rr:b.paste(x,(lw+10,y));y+=x.height+4
    return b
out=sys.argv[1];bs=[block(i) for i in sys.argv[2:]]
c=Image.new('RGB',(W,sum(b.height for b in bs)));y=0
for b in bs:c.paste(b,(0,y));y+=b.height
c.save(out,quality=88);print(out,c.size)
