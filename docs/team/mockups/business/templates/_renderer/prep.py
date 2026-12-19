# Prepare photo slots: copy/crop source -> photos/use/<name>.jpg, and the UGLY variant <name>.ugly.jpg
import sys, json, glob, os, numpy as np
from PIL import Image, ImageFilter, ImageEnhance
C='/tmp/claude-0/s/403414750238/scratchpad/photos/cands/'
SAMP='/home/user/Postique/public/samples/full/'
U='/tmp/claude-0/s/403414750238/scratchpad/photos/use/'
def src(s):
    if s.startswith('s:'): return glob.glob(SAMP+s[2:]+'.*.jpg')[0]
    return glob.glob(C+s+'*')[0]
def ugly(im, kind, seed):
    rng=np.random.default_rng(seed)
    w,h=im.size
    # tilt + crop (hand-held), budget-phone softness
    im=im.rotate(rng.uniform(-3,3), resample=Image.BICUBIC, expand=False, fillcolor=(40,36,30))
    im=im.crop((int(w*.03),int(h*.03),int(w*.97),int(h*.97)))
    small=im.resize((max(1,int(im.width*.38)),max(1,int(im.height*.38))),Image.BILINEAR)
    im=small.resize(im.size,Image.BILINEAR).filter(ImageFilter.GaussianBlur(1.2))
    a=np.asarray(im).astype(np.float32)/255
    cast={'tube':(0.90,1.0,1.06),'tungsten':(1.10,0.97,0.72),'dim':(0.98,0.96,0.95)}[kind]
    a=a*np.array(cast)
    a=np.power(np.clip(a,0,1),1.35)*0.78   # underexposed, crushed mids
    # flash-less noise: luma + chroma
    n=rng.normal(0,0.045,a.shape[:2])[...,None]+rng.normal(0,0.02,a.shape)
    a=np.clip(a+n,0,1)
    # vignette
    yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]]
    r=np.sqrt(((xx/a.shape[1]-.5)*1.3)**2+((yy/a.shape[0]-.5)*1.3)**2)
    a=a*(1-0.35*np.clip(r-0.25,0,1))[...,None]
    out=Image.fromarray((a*255).astype(np.uint8))
    return out
M=json.load(open(sys.argv[1]))
for name,(s,kind) in M.items():
    im=Image.open(src(s)).convert('RGB')
    if max(im.size)>1600: im.thumbnail((1600,1600))
    im.save(U+name+'.jpg',quality=92)
    u=ugly(im,kind,abs(hash(name))%1000)
    u.save(U+name+'.ugly.jpg',quality=38)
    print(name, im.size)
