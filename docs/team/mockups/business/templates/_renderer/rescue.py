# T-M1 rescue sheets: the photo as the seller took it -> what the kit made of it, with what the kit did.
import json
from PIL import Image, ImageDraw, ImageFont
T='/home/user/Postique/docs/team/mockups/business/templates/'
FB=ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-SemiBold.otf',34)
F=ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Medium.otf',28)
FS=ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Medium.otf',26)
P=[('reel','k1','u-bedcookies','Product Reel · K1','Cookies on a bed, tube light, tilted',
    ['Arch on a tinted mat: the bedsheet and the book drop out','Crop 1.2x on the cookies','House grade: blue cast fixed, mids lifted, noise cleaned','Soft photo: the arch stays on the drop, never full bleed']),
   ('offer','k1','u-sheetcookies','Offer · K1','Cookies on a crumpled sheet, dim, blue cast',
    ['Circle window crops out the sheet and the book','Crop 1.25x on the plate','House grade: white balance, levels, lift']),
   ('fest','k1','u-bedtray','Festival · K1','Bowl on a bed tray, yellow bulb, tilted',
    ['Jharokha window on the Deep ground','Crop 1.25x on the bowl','House grade: tungsten cast fixed']),
   ('newin','k2','u-cloths','New in · K2','Dupattas piled on a table, tube light',
    ['Arch on a tinted mat','Echo fill: the photo\'s own colours, blurred, behind the window','Crop 1.22x','House grade: cast fixed, lifted']),
   ('newin','k3','u-mehndi','New in · K3','Mehendi in a dark, crowded room',
    ['Arch hides the room and the people','Echo fill behind the window','Crop 1.22x on the hand','House grade: brightened, warm cast fixed']),
   ('restock','k1','u-box','Restock · K1','Box on a dark counter, yellow light',
    ['Auto-mat: full bleed switches to the arch','App chip under the post: "Framed to look sharper"','Echo blur behind the arch','House grade: cast fixed, lifted']),
   ('restock','k3','u-hands','Restock · K3','Hands in a dim room, tilted',
    ['Auto-mat: full bleed switches to the arch','App chip under the post: "Framed to look sharper"','Echo blur behind the arch','House grade: brightened, noise cleaned'])]
H=1000; BG=(28,26,24); INK=(240,235,226); DIM=(170,164,155)
tiles=[]
for tpl,kit,n,title,raw_desc,steps in P:
    raw=Image.open(T+f'_renderer/photos/use/{n}.ugly.jpg').convert('RGB'); raw=raw.resize((int(raw.width*H/raw.height),H)) if raw.width/raw.height<1.1 else raw.resize((760,int(raw.height*760/raw.width)))
    out=Image.open(T+f'ugly/{tpl}-{kit}-ugly.jpg').convert('RGB'); out=out.resize((int(out.width*H/out.height),H),Image.LANCZOS)
    tw=max(F.getlength('· '+s) for s in steps); W=max(60+raw.width+120+out.width+60, 60+raw.width+120+int(tw)+60); Ht=110+H+60+len(steps)*44+(70 if tpl=='restock' else 0)+50
    im=Image.new('RGB',(W,Ht),BG); d=ImageDraw.Draw(im)
    d.text((60,36),title,font=FB,fill=INK)
    d.text((60,110+H+18),'As taken: '+raw_desc,font=FS,fill=DIM)
    im.paste(raw,(60,110+(H-raw.height)//2))
    ax=60+raw.width+30; d.text((ax+14,110+H//2-30),'→',font=ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-SemiBold.otf',60),fill=INK)
    ox=60+raw.width+120; im.paste(out,(ox,110))
    y=110+H+18
    if tpl=='restock':
        cw=d.textlength('✓ Framed to look sharper',font=F)+48; d.rounded_rectangle((ox,y,ox+cw,y+54),radius=27,fill=(58,54,50)); d.text((ox+24,y+11),'Framed to look sharper',font=F,fill=INK); y+=74
    for s in steps: d.text((ox,y),'· '+s,font=F,fill=INK); y+=44
    im.save(T+f'ugly/rescue-{tpl}-{kit}.jpg',quality=86); tiles.append(im)
# contact sheet: all pairs, 2 per row, scaled
sc=0.5; ts=[t.resize((int(t.width*sc),int(t.height*sc)),Image.LANCZOS) for t in tiles]
rows=[ts[i:i+2] for i in range(0,len(ts),2)]
Wt=max(sum(t.width for t in r)+20*(len(r)+1) for r in rows); Htot=sum(max(t.height for t in r)+20 for r in rows)+80
S=Image.new('RGB',(Wt,Htot),(18,17,16)); d=ImageDraw.Draw(S); d.text((20,24),'Ugly photos, as taken  →  what the kit makes of them (real bedsheet, dark-room and cluttered scenes, budget-phone capture)',font=FS,fill=INK)
y=80
for r in rows:
    x=20
    for t in r: S.paste(t,(x,y)); x+=t.width+20
    y+=max(t.height for t in r)+20
S.save(T+'ugly/ugly-contact-sheet.jpg',quality=84); print(S.size)
