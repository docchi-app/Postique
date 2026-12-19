from PIL import Image, ImageDraw, ImageFont
F=ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Medium.otf',30)
import os
T=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')+'/'
E=T+'elegant/'
covers=[('newin-k1-s1','feed'),('newin-k2-s1','feed'),('newin-k3-s1','feed'),('love-k1-s1','feed'),('offer-k2-feed','feed'),('fest-k3','feed'),
        ('reel-k1-frame0','story'),('reel-k2-frame0','story'),('reel-k3-frame0','story'),('restock-k1-story','story'),('offer-k3-story','story'),('restock-k2-story','story')]
def crop34(im,kind):
    if kind=='feed': return im.crop((34,0,1080-34,1350))      # 4:5 -> 3:4, 34 px off each side
    return im.crop((0,240,1080,1680))                          # 9:16 Reel cover -> 3:4 keeps y 240-1680
# 1) overlay sheet: what the grid trims, in red
tiles=[]
for n,k in covers:
    im=Image.open(E+n+'.jpg').convert('RGB'); o=Image.new('RGBA',im.size,(0,0,0,0)); d=ImageDraw.Draw(o)
    if k=='feed': d.rectangle((0,0,33,1350),fill=(230,30,30,120)); d.rectangle((1046,0,1080,1350),fill=(230,30,30,120))
    else: d.rectangle((0,0,1080,239),fill=(230,30,30,120)); d.rectangle((0,1681,1080,1920),fill=(230,30,30,120))
    im=Image.alpha_composite(im.convert('RGBA'),o).convert('RGB'); im=im.resize((360,int(360*im.height/im.width))); tiles.append((n,im))
S=Image.new('RGB',(6*380+20,2*(640+60)+20),(30,28,26)); d=ImageDraw.Draw(S)
for i,(n,im) in enumerate(tiles):
    x=20+(i%6)*380; y=20+(i//6)*700; d.text((x,y),n,font=F,fill=(235,230,222)); S.paste(im,(x,y+44))
S.save(T+'grid/grid-crop-overlay.jpg',quality=85)
# 2) the profile grid as it shows: 3 columns of 3:4 tiles, 1 px gaps, on a 390-wide phone at 2x
W=780; tw=(W-4)//3; th=int(tw*4/3)
G=Image.new('RGB',(W,4*th+3*2+120),(255,255,255)); d=ImageDraw.Draw(G)
d.text((24,40),'Profile grid (3:4 crop), 390 px phone @2x',font=F,fill=(20,20,20))
order=[0,6,4, 1,7,10, 2,8,5, 3,9,11]
for j,i in enumerate(order):
    n,k=covers[i]; im=crop34(Image.open(E+n+'.jpg').convert('RGB'),k).resize((tw,th),Image.LANCZOS)
    G.paste(im,((j%3)*(tw+2),120+(j//3)*(th+2)))
G.save(T+'grid/profile-grid-3x4.jpg',quality=88); print(G.size)
