import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire('/home/user/Postique/')('playwright');
export const IDS='long-view,white-room,torn,album,by-hand,magazine,inset,tone,over,ribbon,contact,gutter'.split(',').map(x=>'w5-'+x);
export async function open(port){
 const b=await chromium.launch({args:['--no-sandbox']}); const p=await b.newPage();
 p.on('pageerror',e=>console.log('PAGEERR',String(e)));
 await p.goto(`http://localhost:${port}/qa/harness.html`); await p.waitForFunction(()=>window.qa); await p.evaluate(()=>window.qa.init()); await p.evaluate(()=>window.qa.loadSamples());
 await p.evaluate(()=>document.fonts.ready.then(()=>new Promise(r=>setTimeout(r,800))));
 return {b,p};
}
// faces: [cx, cy, width] of the head in 0..1 of the photo width
export const HARD=[
 ['red-fort-wall',1000,1301,[[.5,.33,.36]],'#c4452f'],['friends-beach-backs',1500,1003,[[.14,.42,.16]],'#2a5fa0'],['friends-citylights',1500,1041,[[.22,.55,.13],[.5,.48,.13],[.77,.55,.13]],'#50203a'],
 ['kulhad-chai',1500,1087,[[.84,.42,.18]],'#e7b43c'],['delhi-lane',1000,1409,[[.33,.36,.3],[.68,.5,.27]],'#3c7c4c'],['monsoon-rain',1000,1253,[[.5,.38,.42]],'#666'],['friends-roadtrip',1500,1123,[[.5,.4,.2]],'#80418a'],['sand-feet',1200,1200,[[.25,.4,.24]],'#3c7c8c']];
export async function hard(p){
 await p.evaluate(async HARD=>{
  const m=await import('/src/engine/samples.ts'); 
  for(const [i,[s,w,h,fs,col]] of HARD.entries()){
   const c=Object.assign(document.createElement('canvas'),{width:w,height:h}),g=c.getContext('2d');
   let im; try{im=m.sampleImg(s,'full')}catch{im=m.sampleImg('friends-beach-backs','full')} const k=Math.max(w/im.w,h/im.h); g.drawImage(im.el,(w-im.w*k)/2,(h-im.h*k)/2,im.w*k,im.h*k);
   const out=[];
   for(const [cx,cy,fw] of fs){const X=cx*w,Y=cy*h,R=fw*w/2,H=R*1.25;
    g.fillStyle=col;g.beginPath();g.roundRect(X-R*1.7,Y+H*1.25,R*3.4,h,R*.8);g.fill();g.fillStyle='#b07550';g.fillRect(X-R*.3,Y+H*.7,R*.6,H*.7);
    g.fillStyle='#1d1614';g.beginPath();g.ellipse(X,Y-H*.12,R,H*1.0,0,0,7);g.fill();g.fillStyle='#b07550';g.beginPath();g.ellipse(X,Y+H*.05,R*.82,H*.95,0,0,7);g.fill();
    g.fillStyle='#1d1614';for(const d of[-1,1]){g.beginPath();g.arc(X+d*R*.33,Y,R*.09,0,7);g.fill()}g.strokeStyle='#7a2020';g.lineWidth=R*.07;g.beginPath();g.arc(X,Y+H*.25,R*.35,.4,2.7);g.stroke();
    out.push({x:(X-R)/w,y:(Y-H*1.12)/h,w:2*R/w,h:H*2.12/h,score:.9});}
   await window.qa.addPhoto('h'+i,c.toDataURL('image/jpeg',.9).split(',')[1],out);
  }},HARD);
}
export {fs};
