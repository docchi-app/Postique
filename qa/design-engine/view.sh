S=/tmp/claude-0/s/060361300628/scratchpad/o; timeout 110 node run.mjs $S strips $1; python3 -c "
from PIL import Image
import json
a=[Image.open('$S/%s-$1.jpg'%j['args'][0]) for j in json.load(open('jobs.json'))]
w=1560;ims=[i.resize((w,int(i.height*w/i.width))) for i in a]
o=Image.new('RGB',(w,sum(i.height for i in ims)+10),'red');y=0
for i in ims:o.paste(i,(0,y));y+=i.height+10
o.save('$S/v.jpg',quality=80)"
