# Test photos: drawn stand-in people (no real person) on the repo's own sample scenes, so a face cut at a join is easy to see.
from PIL import Image,ImageDraw,ImageFilter,ImageEnhance
import glob,json,sys
O=sys.argv[1]
def bg(k,w,h,blur=6,dark=1):
  im=Image.open(glob.glob(f'public/samples/full/{k}.*.jpg')[0]).convert('RGB');s=max(w/im.width,h/im.height)
  im=im.resize((int(im.width*s)+1,int(im.height*s)+1));x=(im.width-w)//2;y=(im.height-h)//2
  return ImageEnhance.Brightness(im.crop((x,y,x+w,y+h)).filter(ImageFilter.GaussianBlur(blur))).enhance(dark)
def person(d,W,H,cx,cy,r,shirt,skin=(176,118,84)):
  x,y=cx*W,cy*H
  d.rounded_rectangle((x-r*2,y+r*1.35,x+r*2,H+200),r*.9,fill=shirt); d.rectangle((x-r*.35,y+r*.8,x+r*.35,y+r*1.6),fill=skin)
  d.ellipse((x-r*1.12,y-r*1.4,x+r*1.12,y+r*1.0),fill=(30,22,20)); d.ellipse((x-r*.88,y-r*1.05,x+r*.88,y+r*1.2),fill=skin)
  for s in(-1,1): d.ellipse((x+s*r*.38-r*.11,y-r*.12,x+s*r*.38+r*.11,y+r*.1),fill=(20,14,12))
  d.arc((x-r*.42,y+r*.2,x+r*.42,y+r*.75),15,165,fill=(110,30,30),width=max(4,int(r*.09)))
sets=[('p1','dupatta-turned',810,1440,[(.5,.36,.17)],1),('p2','friends-beach-backs',1440,1080,[(.12,.42,.13),(.86,.4,.13)],1),
('p3','monsoon-rain',810,1440,[(.2,.3,.2)],1),('p4','friends-citylights',1440,1080,[(.25,.5,.1),(.5,.45,.1),(.75,.52,.1)],.35),
('p5','market-spice',810,1440,[],1),('p6','cafe-window',1440,1080,[(.82,.4,.15)],1),('p7','rajasthan-wall',810,1440,[(.33,.33,.15),(.72,.42,.14)],1),('p8','holi-colour',1080,1440,[(.5,.3,.16)],1)]
cols=[(196,70,50),(40,90,150),(230,180,60),(60,120,80),(150,60,120)]
meta=[];n=0
for k,b,W,H,ps,dk in sets:
  im=bg(b,W,H,0 if not ps else 6,1 if ps else 1);d=ImageDraw.Draw(im);fs=[]
  for cx,cy,rr in ps:
    r=rr*min(W,H)*(1 if W>H else 1.0);person(d,W,H,cx,cy,r,cols[n%5]);n+=1
    x0=max(0,cx-r/W);x1=min(1,cx+r/W);fs.append(dict(x=x0,y=cy-1.1*r/H,w=x1-x0,h=2.3*r/H,score=.9))
  if dk<1: im=ImageEnhance.Brightness(im).enhance(dk)
  im.save(f'{O}/{k}.jpg',quality=88);meta.append(dict(k=k,faces=fs))
json.dump(meta,open(f'{O}/meta.json','w'))
