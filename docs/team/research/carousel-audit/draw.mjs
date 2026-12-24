import { writeFileSync } from 'node:fs';
const { openShow } = await import(new URL('../../../../qa/design-engine/page.mjs', import.meta.url).href);
const ids=process.argv[2].split(',');const out='/tmp/audit/strips/';
const {page,close}=await openShow();
page.on('console',m=>m.type()==='error'&&!/favicon|404/.test(m.text())&&console.log('console',m.text().slice(0,160)));
await page.evaluate(o=>{window.oldPlain=o},!!process.env.OLD);
await page.evaluate(async()=>{
 const S=await import('/src/engine/seq.ts'),L=await import('/src/engine/layout.ts'),T=await import('/src/engine/types.ts'),R=await import('/src/engine/render.ts'),SA=await import('/src/engine/samples.ts'),F=await import('/src/engine/focus.ts'),TY=await import('/src/engine/typestyle.ts'),{TEMPLATES}=await import('/src/templates/index.ts');
 const {SAMPLES,loadSample,sampleImg}=SA;
 function plain(id,i){const src=sampleImg(id,'full');const [w,h]=i%2?[1200,900]:[900,1200];const c=document.createElement('canvas');[c.width,c.height]=[w,h];const g=c.getContext('2d',{willReadFrequently:true});const s=Math.max(w/src.w,h/src.h)*1.04;const f=SAMPLES[id].focus;const at=(room,k)=>-Math.max(0,Math.min(room,room*k+(i%3-1)*40));g.drawImage(src.el,at(src.w*s-w,f.x),src.h>src.w&&w>h&&!window.oldPlain?0:at(src.h*s-h,f.y),src.w*s,src.h*s);const px=g.getImageData(0,0,w,h);const day=i%4===3?0.72:1;let r=7+i*131;for(let q=0;q<px.data.length;q+=4){r=(r*1103515245+12345)&0x7fffffff;const n=((r>>12)%17)-8;const [A,G,B]=[px.data[q],px.data[q+1],px.data[q+2]];const y=A*.3+G*.59+B*.11;const m=(v,k)=>((v*.72+y*.28-128)*.8+134)*k*day+n;px.data[q]=m(A,1.04);px.data[q+1]=m(G,1);px.data[q+2]=m(B,.86);}g.putImageData(px,0,0);return{el:c,w,h};}
 async function found(ids){const list=ids.map(plain);for(const p of list){p.info={ow:p.w,oh:p.h,state:'pending',refine:'idle',kind:'none',faces:[],focus:null};await F.analyse(p.info,p);F.refineFaces(p.info,p);for(let i=0;i<200&&p.info.refine==='queued';i++)await new Promise(r=>setTimeout(r,50));if(!['done','none'].includes(p.info.refine))window.bad=(window.bad||0)+1;}return list;}
 const hi=v=>/^[\d\s.,:/%₹#–-]*$/.test(v)?v:v.length<=9?'यादें':v.length<=22?'पहाड़ों की सुबह':'वो दिन जो हम कभी नहीं भूलेंगे';
 async function draw(t,{set,seq,photos,layout}){
  const ids=seq?S.samplesOf(t,seq):t.samples;await Promise.all(ids.map(s=>loadSample(s,'full',true)));
  let grid=L.defaultGrid(t);if(layout)grid={...grid,layout:layout.id};
  const lay=layout??(t.layouts?L.layoutOf(t,grid):undefined);
  const n=seq?S.seqPages(t.seq,seq):T.pagesOf(t,lay);const need=lay?L.layoutSlots(lay):t.slots;
  let text;if(seq){text=S.seqText(t,seq,'en');if(set==='hindi')text={...text,...S.seqText(t,seq,'hindi')};}
  else{text={...Object.fromEntries(t.fields.map(f=>[f.key,f.value])),...lay?.text};if(set==='hindi')for(const k in text)text[k]=hi(text[k]);}
  let ph=ids.map(s=>sampleImg(s,'full'));if(!seq)ph=Array.from({length:need},(_,i)=>ph[i%ph.length]);
  if(photos){ph=Array.from({length:seq?ids.length:need},(_,i)=>photos[i%photos.length]);}
  const c=document.createElement('canvas');[c.width,c.height]=[720*n,900];
  await t.ready?.(text);const inp={template:t,photos:ph,text,accent:lay?.accent??t.accents[0],watermark:false,type:TY.DEFAULT_TYPE,...(seq?{seq}:{grid})};
  R.renderFrame(c,inp,9);await document.fonts.ready;R.renderFrame(c,inp,9);return{c,n,ids,need:ph.length};}
 window.go=async id=>{const t=TEMPLATES.find(x=>x.id===id);const res=[];const seq=t.seq?S.defaultSeq(t.seq):undefined;
  let layout0;if(!t.seq&&t.layouts){const g=L.defaultGrid(t);const l=L.layoutOf(t,g);if(T.pagesOf(t,l)===1)layout0=t.layouts.find(l=>(l.pages??t.pages)>1);}
  const own=await draw(t,{set:'en',seq,layout:layout0});res.push(['own',own.c,own.n,own.need]);
  const h=await draw(t,{set:'hindi',seq,layout:layout0});res.push(['hindi',h.c,h.n,h.need]);
  const pool=await found(own.ids);const p=await draw(t,{set:'en',seq,photos:pool,layout:layout0});res.push(['plain',p.c,p.n,p.need]);
  if(t.seq){const done=new Set();for(const want of [3,4,6]){let best;for(let b=t.seq.min;b<=t.seq.max;b++){const s=S.seqOfLength(t.seq,b);const k=S.seqSlots(t,s);if(!best||k<=want)best=[s,k,b];}if(done.has(best[2])||best[0].length===seq.length)continue;done.add(best[2]);const r=await draw(t,{set:'en',seq:best[0],photos:pool});res.push(['p'+best[1],r.c,r.n,best[1]]);}}
  else for(const l of (t.layouts??[]).filter(l=>l!==layout0&&(l.pages??t.pages)>1).slice(0,3)){if(!layout0&&L.layoutOf(t,L.defaultGrid(t))===l)continue;const r=await draw(t,{set:'en',photos:pool,layout:l});res.push(['L-'+l.id,r.c,r.n,r.need]);}
  // each strip at 240 px a slide
  return res.map(([k,c,n,need])=>{const o=document.createElement('canvas');[o.width,o.height]=[240*n,300];const g=o.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,o.width,300);return[k,n,need,o.toDataURL('image/jpeg',.9),k==='own'||k==='plain'||k==='hindi'?c.toDataURL('image/jpeg',.85):null];});};
});
for(const id of ids){try{const r=await page.evaluate(i=>window.go(i),id);for(const [k,n,need,u,b] of r){writeFileSync(`${out}${id}__${k}.jpg`,Buffer.from(u.split(',')[1],'base64'));if(b)writeFileSync(`/tmp/audit/big/${id}__${k}.jpg`,Buffer.from(b.split(',')[1],'base64'));}console.log(id,r.map(x=>`${x[0]}:${x[1]}sl/${x[2]}ph`).join(' '));}catch(e){console.log('FAIL',id,e.message.slice(0,300));}}
console.log('finder unanswered',await page.evaluate(()=>window.bad||0));
await close();process.exit(0)
