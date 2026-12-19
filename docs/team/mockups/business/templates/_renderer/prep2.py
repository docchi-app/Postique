# Fix pass photo prep: hi-res heroes, the B/A mock pair, real ugly scenes + budget-phone degrade + the kit's auto fix.
import numpy as np, sys
from PIL import Image, ImageFilter
import os
# python3 prep2.py <folder with the Unsplash downloads named <slot>.jpg> (see CREDITS.md for the photoPaths)
RAW=(sys.argv[1] if len(sys.argv)>1 else 'raw')+'/'
U=os.path.join(os.path.dirname(os.path.abspath(__file__)),'photos','use')+'/'
def save(im,name,q=86): im.save(U+name+'.jpg',quality=q,optimize=True,progressive=True); print(name,im.size)
for n in ['k1-cake2','k1-cookies','k1-brownies','k3-bridal','k3-hands']:
    im=Image.open(RAW+n+'.jpg').convert('RGB'); save(im,n,84)
# B/A mock: paste photo as "before"; "after" recolours the paste (dark lines) to a 2-day stain. Same hand, same pattern.
im=Image.open(RAW+"k3-paste.jpg").convert("RGB"); save(im,'k3-paste')
a=np.asarray(im).astype(np.float32)/255
L=a@np.array([.299,.587,.114])
skin=np.asarray(im.filter(ImageFilter.MedianFilter(31))).astype(np.float32)/255  # rough skin under the lines
m=np.clip((0.50-L)/0.28,0,1)[...,None]
m=np.asarray(Image.fromarray((m[...,0]*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32)[...,None]/255
stain=np.array([0.52,0.15,0.06])
tex=np.clip(0.75+0.9*(L[...,None]-0.12),0.6,1.1)
st=skin*(1-0.88*m)+ (stain*tex)*0.88*m
st=np.clip(st*np.array([1.02,1.0,0.97]),0,1)
save(Image.fromarray((st*255).astype(np.uint8)),'k3-stain')
# ugly scenes: real cluttered/bedsheet/dark photos, then a budget-phone capture on top
def phone(im, cast, tilt, ev, seed, crop):
    rng=np.random.default_rng(seed); w,h=im.size
    im=im.crop((int(w*crop[0]),int(h*crop[1]),int(w*crop[2]),int(h*crop[3])))
    im=im.rotate(tilt,resample=Image.BICUBIC,expand=False,fillcolor=(30,28,24))
    w,h=im.size; im=im.crop((int(w*.04),int(h*.04),int(w*.96),int(h*.96)))
    im.thumbnail((1200,1200)); sm=im.resize((im.width//2,im.height//2),Image.BILINEAR); im=sm.resize(im.size,Image.BILINEAR)
    a=np.asarray(im).astype(np.float32)/255
    a=np.power(np.clip(a*np.array(cast),0,1),1.25)*ev
    a=a+rng.normal(0,0.035,a.shape[:2])[...,None]+rng.normal(0,0.018,a.shape)
    yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]]; r=np.sqrt(((xx/a.shape[1]-.5)*1.4)**2+((yy/a.shape[0]-.5)*1.4)**2)
    a=a*(1-0.45*np.clip(r-0.3,0,1))[...,None]
    return Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8))
def fix(im):
    # what the kit's auto step does: grey-world white balance, levels 1-99%, lift mids, light denoise
    im=im.filter(ImageFilter.MedianFilter(3))
    a=np.asarray(im).astype(np.float32)/255
    L=a.mean(2); mid=(L>.12)&(L<.88)
    g=a[mid].mean(0); a=a*(1+0.7*(g.mean()/g-1))
    lo,hi=np.percentile(a,1),np.percentile(a,99.3); a=np.clip((a-lo)/(hi-lo),0,1)
    m=a.mean(); a=np.power(a,np.clip(np.log(0.46)/np.log(max(m,0.05)),0.55,0.9)); a=a*np.array([1.02,1.0,0.97])
    return Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(2,40,3))
TUBE=(0.86,1.0,1.10); TUNG=(1.12,0.96,0.70); DIM=(1.0,0.97,0.94)
U2={ 'u-bedcookies':(TUBE,-3.5,0.62,(0,0,1,1)), 'u-sheetcookies':(TUBE,2.5,0.66,(0,0,1,1)), 'u-bedtray':(TUNG,-2.5,0.70,(0,.05,1,1)),
     'u-box':(TUNG,3.0,0.62,(0,0,1,1)), 'u-cloths':(TUBE,-2.0,0.70,(0,0,1,1)), 'u-mehndi':(TUNG,2.0,0.80,(0,0,1,1)), 'u-hands':(DIM,-3.0,0.62,(0,0,1,1)) }
for i,(n,(c,t,ev,cr)) in enumerate(U2.items()):
    u=phone(Image.open(RAW+n+'.jpg').convert('RGB'),c,t,ev,i+7,cr); u.save(U+n+'.ugly.jpg',quality=48); fix(u).save(U+n+'.fix.jpg',quality=88); print(n,u.size)
