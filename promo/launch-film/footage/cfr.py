# frames.json (timestamped screencast) -> constant 30 fps app.mp4 (t=0 at marks.start) + marks.json (seconds, relative)
import json,sys,subprocess,os
d=sys.argv[1];o=json.load(open(d+'/frames.json'));fr=o['frames'];T0=o['T0']
s=max(i for i,f in enumerate(fr) if f['t']<=T0)
fr=fr[s:];lines=[]
for k,f in enumerate(fr):
    t=max(f['t'],T0);nt=fr[k+1]['t'] if k+1<len(fr) else f['t']+0.1
    dur=max(nt-t,0.001)
    lines.append(f"file '{d}/raw/{f['i']:05d}.jpg'\nduration {dur:.4f}")
lines.append(f"file '{d}/raw/{fr[-1]['i']:05d}.jpg'")
open(d+'/list.txt','w').write("\n".join(lines))
subprocess.check_call(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',d+'/list.txt','-vf','fps=30,scale=780:1688','-c:v','libx264','-crf','20','-pix_fmt','yuv420p','-t','20.5',os.path.join(os.path.dirname(os.path.abspath(__file__)),'app.mp4')])
m={x['name']:{**{k:v for k,v in x.items() if k!='name'},'t':round(x['t']-T0,3)} for x in o['marks']}
json.dump(m,open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'marks.json'),'w'),indent=1);print(json.dumps({k:v['t'] for k,v in m.items()}))
