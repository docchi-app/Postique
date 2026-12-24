#!/usr/bin/env node
/* Any photo file and any typed words on a single post, with the app's face finder. Prints how much of the photo is kept. */
// own.mjs out job...   job: name|design.json|photo path or sample:id|en or hindi|{"key":"text"}
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const R=fileURLToPath(new URL('../../',import.meta.url));
const { createServer } = await import('vite');
const { chromium } = createRequire(import.meta.url)('playwright');
const [out,k,...jobs]=process.argv.slice(2);mkdirSync(out,{recursive:true});
const server=await createServer({root:R,base:'/',logLevel:'error',server:{port:0,host:'127.0.0.1',hmr:false,watch:null}});await server.listen();
const b=await chromium.launch();
try{const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
const fonts=/<link[^>]*fonts\.googleapis\.com\/css2[^>]*>/s.exec(readFileSync(R+'index.html','utf8'))?.[0]??'';
await p.route('**/show.html',r=>r.fulfill({contentType:'text/html',body:readFileSync(R+'qa/design-engine/show.html','utf8').replace('<!--fonts-->',fonts)}));
await p.goto(server.resolvedUrls.local[0]+'qa/design-engine/show.html');await p.waitForFunction(()=>window.api);await p.evaluate(()=>window.api.fonts());
for(const j of jobs){const [name,file,photo,lang,edit]=j.split('|');const d=JSON.parse(readFileSync(file,'utf8'));
const e=edit?JSON.parse(edit):{};for(const w of d.slides[0].parts)if(w.kind==='word'){w.text={...w.text,en:e[w.key]??w.text[lang]};}
const src=photo.startsWith('sample:')?null:'data:image/jpeg;base64,'+readFileSync(photo,'base64');
if(!src)d.samples=[photo.slice(7)];
const r=await p.evaluate(async([d,src,k])=>{const s=await import('/qa/design-engine/show.ts');const c=await import('/src/engine/design/compile.ts');const f=await import('/src/engine/focus.ts');const L=await import('/src/engine/luma.ts');
let ph;if(src){const el=new Image();el.src=src;await el.decode();const q=document.createElement('canvas');q.width=el.width;q.height=el.height;q.getContext('2d').drawImage(el,0,0);
const info={ow:el.width,oh:el.height,state:'pending',refine:'idle',kind:'none',faces:[],focus:null};const img={el:q,w:el.width,h:el.height,info};await f.analyse(info,img);f.refineFaces(info,img);for(let i=0;i<200&&info.refine==='queued';i++)await new Promise(r=>setTimeout(r,50));ph=[img];}
const x=await s.draw(c.compileDesign(d),'en',k,undefined,ph);const r=L.studyRecs().filter(r=>r.slot>=0)[0];
return {u:x.c.toDataURL('image/jpeg',.9),kept:r&&[r.bw/r.w,r.bh/r.h].map(v=>+v.toFixed(2)),faces:ph?.[0].info.faces.length};},[d,src,Number(k)]);
writeFileSync(`${out}/${name}.jpg`,Buffer.from(r.u.split(',')[1],'base64'));console.log(name,'kept w,h',r.kept,'faces',r.faces);}
}finally{await b.close();await server.close();}
