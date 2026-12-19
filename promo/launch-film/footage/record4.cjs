// Records real app footage (Creator R1 build, flag postique.dev.creator=1) at 390x844 @2x via CDP screencast.
// usage: APP_URL=http://127.0.0.1:5199 SAMPLES=<app>/public/samples/full node record.cjs <outdir>
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const URL=process.env.APP_URL||'http://127.0.0.1:5199/';const S=process.env.SAMPLES;const out=process.argv[2];
fs.mkdirSync(out+'/raw',{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
await ctx.addInitScript(()=>{localStorage.setItem('postique.dev.creator','1');});
const p=await ctx.newPage();
await p.goto(URL,{waitUntil:'networkidle'});await sleep(1200);
await p.click('.cr-tile-c');await sleep(600);
await p.fill('input','Mithai House');await p.click('text=Food');await sleep(300);
await p.locator('input').press('Enter');await sleep(1000);
await p.locator('input[type=file]').first().setInputFiles([S+'/thali.87e867.jpg',S+'/mithai.254583.jpg',S+'/chaat.f3d2e7.jpg']);await sleep(3500);
const c=p.locator('.card',{hasText:/^New in/}).first();
await p.evaluate(()=>window.scrollTo(0,0));await sleep(700);
const cdp=await ctx.newCDPSession(p);const frames=[];let n=0;
cdp.on('Page.screencastFrame',async f=>{const i=n++;fs.writeFileSync(`${out}/raw/${String(i).padStart(5,'0')}.jpg`,Buffer.from(f.data,'base64'));frames.push({i,t:f.metadata.timestamp});try{await cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId});}catch(e){}});
await cdp.send('Page.startScreencast',{format:'jpeg',quality:92,maxWidth:780,maxHeight:1688,everyNthFrame:1});
const marks=[];const now=()=>Date.now()/1000;
async function tap(sel,name,opts={}){const l=typeof sel==='string'?p.locator(sel).first():sel;const bb=await l.boundingBox();const x=bb.x+bb.width/2,y=bb.y+bb.height/2;marks.push({name,t:now(),x,y});await p.touchscreen.tap(x,y);}
await sleep(900);
const T0=now();marks.push({name:'start',t:T0});
await sleep(600);
marks.push({name:'feed_scroll',t:now()});
await p.evaluate(()=>window.scrollTo({top:330,behavior:'smooth'}));await sleep(1300);
await tap(c,'card_tap');await sleep(1800);
marks.push({name:'editor',t:now()});
await sleep(600);
marks.push({name:'end',t:now()});
await cdp.send('Page.stopScreencast');await sleep(300);
fs.writeFileSync(out+'/frames.json',JSON.stringify({frames,marks,T0}));
await p.screenshot({path:out+'/final.png'});
await b.close();console.log('frames',frames.length,'dur',(now()-T0).toFixed(1));
})();
