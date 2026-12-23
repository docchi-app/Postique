#!/usr/bin/env node
/* Tries variants of the app's face finder on the faces photos: node qa/design-engine/finder.mjs [folder with faces.json] [--all]
 * One summary per variant; --all lists every face found late, missed or false, with its score (long). */
import { readFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module'; import http from 'node:http';
const { chromium } = createRequire(import.meta.url)('playwright');
const R=fileURLToPath(new URL('../../', import.meta.url)); const ALL=process.argv.includes('--all'); const dir=process.argv.slice(2).find(a=>!a.startsWith('--'))||R+'qa/design-engine/faces';
const L=JSON.parse(readFileSync(dir+'/faces.json')); const src=readFileSync(R+'public/vendor/mediapipe/face-worker.js','utf8');
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];try{ if(u==='/'){r.setHeader('content-type','text/html');return r.end('<p>');}
 const f=u.startsWith('/img/')?dir+'/'+u.slice(5):R+'public/vendor/mediapipe'+u; r.setHeader('content-type',u.endsWith('.js')?'text/javascript':'application/octet-stream'); r.end(readFileSync(f));}catch{r.statusCode=404;r.end();}}); await new Promise(r=>srv.listen(0,r));
const V={now:s=>s, low:s=>s.replace('minDetectionConfidence: 0.5','minDetectionConfidence: 0.25'),
 low4:s=>s.replace('minDetectionConfidence: 0.5','minDetectionConfidence: 0.25').replace('[3, 0.4]]','[3, 0.4], [4, 0.3]]'),
 turn:s=>s.replace('minDetectionConfidence: 0.5','minDetectionConfidence: 0.25').replace('  all.sort(',`  for (const deg of [-35,35]) for (const [sx,sy,cw,ch] of [[0,0,W,H],...parts.slice(0,4)]) {
   const S=Math.max(cw,ch), c=new OffscreenCanvas(S,S), g=c.getContext('2d'), t=deg*Math.PI/180; g.translate(S/2,S/2); g.rotate(t); g.drawImage(bitmap,sx,sy,cw,ch,-cw/2,-ch/2,cw,ch);
   for (const d of det.detect(c).detections){const b=d.boundingBox; const px=b.originX+b.width/2-S/2, py=b.originY+b.height/2-S/2; const ux=px*Math.cos(-t)-py*Math.sin(-t)+cw/2+sx, uy=px*Math.sin(-t)+py*Math.cos(-t)+ch/2+sy;
    all.push({x:(ux-b.width/2)/W,y:(uy-b.height/2)/H,w:b.width/W,h:b.height/H,score:d.categories[0].score,deg});}}
  all.sort(`)};
const b=await chromium.launch();
const iou=(a,b)=>Math.abs(a.x+a.w/2-b[0]-b[2]/2)<b[2]/2&&Math.abs(a.y+a.h/2-b[1]-b[3]/2)<b[3]/2;
await Promise.all(Object.entries(V).map(async([n,fn])=>{ const p=await b.newPage(); await p.route('**/face-worker.js',r=>r.fulfill({contentType:'text/javascript',body:fn(src)})); await p.goto(`http://127.0.0.1:${srv.address().port}/`);
 const res=await p.evaluate(async ids=>{const w=new Worker('/face-worker.js');const out=[];for(const id of ids){const i=new Image();i.src='/img/'+id+'.jpg';await i.decode();const k=Math.min(1,1024/Math.max(i.width,i.height));const bm=await createImageBitmap(i,{resizeWidth:Math.round(i.width*k),resizeHeight:Math.round(i.height*k)});const t=performance.now();const d=await new Promise((r,j)=>{w.onmessage=e=>r(e.data);w.onerror=e=>r({error:e.message});w.postMessage({id,bitmap:bm},[bm]);});out.push({id,...d,ms:performance.now()-t});}return out;},L.map(e=>e.id));
 let o=`== ${n}: median ${Math.round(res.map(r=>r.ms).sort((a,b)=>a-b)[res.length>>1])} ms, first ${Math.round(res[0].ms)} ${res[0].error||''}\n`; let got=0,miss=0,bad=0;
 res.forEach((r,i)=>{const e=L[i]; const T=[...(e.found||[]).filter((_,k)=>!e.wrong?.includes(k)),...(e.missed||[])]; const F=r.faces||[]; const nf=(e.found||[]).length-(e.wrong||[]).length;
  T.forEach((t,k)=>{const h=F.find(f=>iou(f,t)); if(h)got++;else miss++; if(k>=nf&&h) o+=`  ${e.id} hand#${k-nf} FOUND ${h.score.toFixed(2)}\n`; else if(!h&&n!=='now') o+=`  ${e.id} #${k} missed\n`;});
  const fp=F.filter(f=>!T.some(t=>iou(f,t))); bad+=fp.filter(f=>f.score>=0.6).length; if(fp.length&&ALL)o+=`  ${e.id} false: ${fp.map(f=>f.score.toFixed(2)+'@'+[f.x,f.y,f.w].map(v=>v.toFixed(2))).join(' ')}\n`;});
 console.log(o+`  got ${got}, missed ${miss}, false at 0.6 or more ${bad}`);}));
await b.close();srv.close();
