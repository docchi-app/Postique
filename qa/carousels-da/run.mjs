import {createRequire} from 'node:module';import fs from 'node:fs';
const {chromium}=createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [,,S,what]=process.argv;
const ids=(process.env.IDS||'long-view,white-room,torn,album,by-hand,magazine,inset,tone,over,ribbon,contact,gutter').split(',').map(x=>'w5-'+x);
const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',String(e)));
await p.route('**/qa/samples/**',r=>r.fulfill({path:'public/'+new URL(r.request().url()).pathname.slice(4)}));
await p.goto('http://localhost:5199/qa/harness.html');await p.waitForFunction(()=>window.qa);
await p.evaluate(()=>window.qa.init());await p.evaluate(()=>window.qa.loadSamples());
for(const m of JSON.parse(fs.readFileSync(S+'/ph/meta.json')))await p.evaluate(([k,b64,f])=>window.qa.addPhoto(k,b64,f),[m.k,fs.readFileSync(`${S}/ph/${m.k}.jpg`).toString('base64'),m.faces.length?m.faces:undefined]);
await p.waitForTimeout(1500);
const mix=(n,o=0)=>Array.from({length:n},(_,i)=>'p'+((i+o)%8+1));
for(const id of ids){
 const I=await p.evaluate(id=>window.qa.seqInfo(id),id);
 const rows={A:[{id},{id,use:mix(40)},{id,use:mix(40,3),text:'hi'}],
  B:[{id,bodies:I.max,use:mix(40,1),text:'realhi'},{id,bodies:I.min},{id,use:[...mix(4),...Array(36).fill('blur:p4')]}],
  D:[{id}],C:[{id},{id,use:mix(40)},{id,use:mix(40,3),text:'hi'}],F:[]}[what];
 if(what==='B')rows[2].use=[...mix(3),...Array(36).fill('blur:p3')];

 if(what==='F'){for(const [bn,bodies] of [['def',I.def],['max',I.max]]){const r=await p.evaluate(async([id,bodies])=>{const out={};let tot=0;
   for(let o=0;o<8;o++){window.__cv=[];window.qa.shot({id,bodies,scale:1,use:Array.from({length:40},(_,i)=>'p'+((i+o)%8+1))});
    const seen=new Set();for(const c of window.__cv){if(!c.f)continue;for(const f of c.f){const a=c.m[0],X=v=>v*a+c.m[4]+c.m[2]*(c.y+c.h/2);
     const l=X(Math.max(c.x,c.dx+f.x*c.dw)),r2=X(Math.min(c.x+c.w,c.dx+(f.x+f.w)*c.dw));const w=r2-l;if(w<14)continue;const j=Math.ceil(l/360)*360;tot++;
     if(j<r2&&Math.min(j-l,r2-j)>w*.12&&j<(bodies+2)*360){const k='s'+j/360+'|'+(j/360+1)+' box '+Math.round(X(c.x)-j+360)+'..'+Math.round(X(c.x+c.w)-j+360)+' w'+Math.round(c.h);if(!seen.has(k+f.x+o)){seen.add(k+f.x+o);out[k]=(out[k]||0)+1}}}}}
   return out},[id,bodies]);console.log(id,bn,JSON.stringify(r))}continue}
 for(const r of rows){await p.evaluate(a=>window.qa.shot(a),{...r,text:r.text==='hidef'?undefined:r.text,scale:.2});}
 await p.waitForTimeout(300);
 const url=await p.evaluate(async([rows,sc])=>{const ims=[];for(const r of rows){const i=new Image();i.src=window.qa.shot({...r,scale:sc});await i.decode();ims.push(i)}
  const s=sc,c=document.createElement('canvas');c.width=Math.max(...ims.map(i=>i.width));c.height=ims.reduce((h,i)=>h+i.height+14,0);const g=c.getContext('2d');g.fillStyle='#0a5';g.fillRect(0,0,c.width,c.height);let y=0;
  for(const i of ims){g.drawImage(i,0,y);for(let x=0;x<=i.width+1;x+=360*s){g.fillStyle='#f0f';g.fillRect(x-1,y+i.height,3,10)}y+=i.height+14}
  return c.toDataURL('image/jpeg',.85)},[rows,({B:.3,C:.45,D:.45})[what]]);
 fs.writeFileSync(`${S}/out/${id}-${what}.jpg`,Buffer.from(url.split(',')[1],'base64'));
 // words: smallest size, off-slide, crossing a join
 if(false)for(const [n,a] of [['def',{id}],['long-hi',{id,text:'hi'}],['long-hi-max',{id,text:'hi',bodies:I.max}],['long-en-max',{id,text:'en',bodies:I.max}]]){
  const t=await p.evaluate(a=>window.qa.tb(a),a);const bad=t.filter(q=>q.w>2&&(Math.floor((q.x+1)/360)!==Math.floor((q.x+q.w-1)/360)||q.y<4||q.y+q.h>448||q.x%360<8||(q.x+q.w)%360>352));
  if(bad.length)console.log(id,n,bad.length,bad.slice(0,3).map(q=>`s${Math.floor(q.x/360)+1} x${Math.round(q.x%360)} w${Math.round(q.w)} y${Math.round(q.y)} "${q.text.slice(0,18)}"`).join(' | '))}
 if(0)console.log(id,I.min,I.def,I.max,JSON.stringify(I).length<400?JSON.stringify(I):'');
}
await b.close();
