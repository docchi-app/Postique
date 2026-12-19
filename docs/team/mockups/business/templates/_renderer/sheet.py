import sys
from PIL import Image
out=sys.argv[1]; W=int(sys.argv[2]); fs=sys.argv[3:]
ims=[Image.open(f).convert('RGB') for f in fs]
ims=[i.resize((W,int(i.height*W/i.width))) for i in ims]
cols=min(4,len(ims)); rows=(len(ims)+cols-1)//cols
H=max(i.height for i in ims)
s=Image.new('RGB',(cols*W+(cols+1)*10,rows*H+(rows+1)*10),(90,90,90))
for k,i in enumerate(ims): s.paste(i,(10+(k%cols)*(W+10),10+(k//cols)*(H+10)))
s.save(out,quality=88)
