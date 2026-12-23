// node sheet.mjs PORT OUT MODE(samples|own|hi) [PAGEW] [ids,comma] [N photos] [offset] [names]
import {createRequire} from 'node:module';import fs from 'node:fs';import {hard} from './lib.mjs';
const { chromium } = createRequire('/home/user/Postique/')('playwright');
const [,,port,out,mode,pw='180',ids='',n='5',off='0',names='']=process.argv;
const b=await chromium.launch({args:['--no-sandbox']});const p=await b.newPage();p.on('pageerror',e=>console.log('PAGEERR',String(e)));
await p.route('**/qa/samples/**',r=>r.fulfill({path:'/home/user/Postique/public'+new URL(r.request().url()).pathname.slice(3)}));
await p.goto(`http://localhost:${port}/qa/harness.html`);await p.waitForFunction(()=>window.qa);await p.evaluate(()=>window.qa.init());await p.evaluate(()=>window.qa.loadSamples());
await p.evaluate(()=>document.fonts.ready.then(()=>new Promise(r=>setTimeout(r,1000))));
if(names==='HARD'){await p.evaluate(()=>{window.HP=[];window.qa.addPhoto=async(k,b64,faces)=>{const el=new Image();el.src='data:image/jpeg;base64,'+b64;await el.decode();window.HP.push({el,w:el.naturalWidth,h:el.naturalHeight,info:{ow:el.naturalWidth,oh:el.naturalHeight,state:'done',refine:'none',kind:'face',faces,focus:{x:faces[0].x+faces[0].w/2,y:faces[0].y+faces[0].h/2}}})}});await hard(p)}
const u=await p.evaluate(async({mode,pw,ids,n,off,names,NAMED})=>{
 const [{newDraft},S,Q,W,R,SM]=await Promise.all(['/src/ui/Editor.tsx','/src/ui/seqEdit.ts','/src/engine/seq.ts','/src/templates/wave5/index.ts','/src/engine/render.ts','/src/engine/samples.ts'].map(m=>import(m)));
 if(!SM.samplesLoaded(['friends-dhaba','dupatta-turned'],'full'))throw new Error('CARTOONS');
 const list=ids?ids.split(',').map(i=>W.WAVE5.find(t=>t.id==='w5-'+i)):W.WAVE5;
 let own=null;
 if(names==='HARD')own=window.HP;else if(names||mode==='own'){
  own=[];
  for(const x of (names?names.split(','):NAMED)){const [s,f]=x.split('@');const im={...SM.sampleImg(s,'full')};
   if(f){const q=f.split(';').map(z=>{const [cx,cy,w,h]=z.split('_').map(Number);return{x:cx-w/2,y:cy-h/2,w,h,score:.9}});im.info={ow:im.w,oh:im.h,state:'done',refine:'none',kind:'face',faces:q,focus:{x:q[0].x+q[0].w/2,y:q[0].y+q[0].h/2}}}
   own.push(im)}
 }
 const LONG=(k,v)=>/(note)/.test(k)?'जब हम सब पहली बार साथ में पहाड़ों पर घूमने गए थे':/title|end|close/.test(k)?'हमारी सबसे प्यारी यादें और ढेर सारी मस्ती':'दिसंबर की वो आख़िरी शाम, नैनीताल में';
 const one=(tpl)=>{let d=newDraft(tpl);
  if(mode!=='own'){ if(mode.startsWith('hi'))d={...d,text:Object.fromEntries(Object.entries(Q.seqText(tpl,d.seq,'hindi')).map(([k,v])=>[k,mode==='hilong'&&v&&!/count|date/.test(k)?LONG(k,v):v]))}; const ids=Q.samplesOf(tpl,d.seq); d={...d,raw:SM.sampleImgs(ids,'full')}; }
  else {const raw=[...d.raw];
   if(+n>raw.length)d=S.growFor(d,+n,'en').d;
   const r2=[...d.raw];Q.slotMap(tpl,d.seq).reading.slice(0,+n).forEach((s,i)=>r2[s]=own[(i+ +off)%own.length]&&{...own[(i+ +off)%own.length]});
   d=S.savedDraft({...d,raw:r2});}
  const pages=Q.seqPages(tpl.seq,d.seq,d.text);
  const k=pw/360*2;const c=Object.assign(document.createElement('canvas'),{width:pages*pw*2,height:450*k});
  R.renderFrame(c,{template:d.tpl,photos:d.raw,text:d.text,accent:d.accent,watermark:false,grid:d.grid,type:d.type,seq:d.seq},3.2,{x:0,w:pages*360});
  return {c,pages,tpl}};
 for(const t of list)one(t);await new Promise(r=>setTimeout(r,2500));
 const rows=list.map(one);const M=Math.max(24,pw*.12),H=pw*1.25,T=Math.max(20,pw*.15),G=pw*.16;
 const maxP=Math.max(...rows.map(r=>r.pages));const o=Object.assign(document.createElement('canvas'),{width:Math.round(maxP*pw+2*M),height:Math.round(M*2+rows.length*(H+T+G)-G)});
 const g=o.getContext('2d');g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(0,0,o.width,o.height);
 rows.forEach((r,i)=>{const y=M+i*(H+T+G);g.fillStyle='#111';g.font=`600 ${T*.62}px Geist, sans-serif`;g.textBaseline='alphabetic';g.fillText(r.tpl.name,M,y+T*.62);
  g.drawImage(r.c,M,y+T,r.pages*pw,H);g.strokeStyle='#ddd';g.lineWidth=1;g.strokeRect(M-.5,y+T-.5,r.pages*pw+1,H+1);
  g.fillStyle='#666';for(let j=0;j<=r.pages;j++){g.fillRect(M+j*pw-1,y+T-pw*.03,2,pw*.025);g.fillRect(M+j*pw-1,y+T+H+pw*.005,2,pw*.025)}});
 return o.toDataURL('image/jpeg',.9)
},{mode,pw:+pw,ids,n,off,names,NAMED:(process.env.OWN||'friends-two-now,dupatta-turned,friends-citylights,monsoon-rain,friends-dhaba').split(',')});
fs.writeFileSync(out,Buffer.from(u.split(',')[1],'base64'));await b.close();
