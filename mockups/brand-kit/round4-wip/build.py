# run: python3 build.py OUTDIR  (writes OUTDIR/dev.html; copy strip.js there too)
import os,re,sys
D=os.path.dirname(os.path.abspath(__file__))+'/'
s=open(D+'../index.html').read()
a=s.index('/* opening: one mover'); b=s.index("/* captions and waits */")
s=s[:a]+open(D+'op.js').read()+open(D+'op2.js').read()+s[b:]
css='''.splash{position:absolute;inset:0;z-index:20;overflow:hidden}.ink{position:absolute;inset:0;background:var(--ink0)}
.c0{position:absolute;left:50%;top:50%;width:0;height:0}.c0 .bx{position:absolute;overflow:hidden}.wd,.mk0{position:absolute;display:block;fill:var(--bone);overflow:visible}.one,.two2,.pl{position:absolute;left:0;top:0;transform-origin:0 0}.two2,.tile,.win{opacity:0}
.fd,.tile{position:absolute;background:var(--sig)}.tile{border-radius:20px}
'''
a=s.index('.splash{position'); b=s.index('/* route bar */'); s=s[:a]+css+s[b:]
s=s.replace('</style>','#op{position:fixed;inset:0;width:100vw;max-width:none;height:100vh;border:0;border-radius:0;z-index:99}</style>')
s=re.sub(r'id="opk">.*?</div>','id="opk"></div>',s)
open(os.path.join(sys.argv[1],'dev.html'),'w').write(s)
