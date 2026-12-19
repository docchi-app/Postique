import sys,glob,os
from PIL import Image, ImageDraw, ImageFont
FONT=sys.argv[3]
name=sys.argv[1]; out=sys.argv[2]
fs=sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','reels','keys-'+name,'*.jpg')))
W=300; H=int(W*1920/1080)
f=ImageFont.truetype(FONT,20); fb=ImageFont.truetype(FONT,26)
s=Image.new('RGB',(len(fs)*(W+16)+16,H+110),(24,22,20)); d=ImageDraw.Draw(s)
d.text((16,14),name.replace('-',' '),font=fb,fill=(246,241,233))
for k,fn in enumerate(fs):
    im=Image.open(fn).resize((W,H),Image.LANCZOS); x=16+k*(W+16); s.paste(im,(x,56))
    ms,lab=os.path.basename(fn)[:-4].split('__')
    d.text((x,H+66),f'{int(ms)/1000:.2f}s  {lab}',font=f,fill=(200,195,188))
s.save(out,quality=88)
