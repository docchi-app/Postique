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
const c=p.locator('.card',{hasText:'Product drop story'}).first();
await c.scrollIntoViewIfNeeded();await sleep(300);
const cy=await c.evaluate(e=>e.getBoundingClientRect().top+window.scrollY);
await p.evaluate(()=>window.scrollTo(0,0));await sleep(700);
const cdp=await ctx.newCDPSession(p);const frames=[];let n=0;
cdp.on('Page.screencastFrame',async f=>{const i=n++;fs.writeFileSync(`${out}/raw/${String(i).padStart(5,'0')}.jpg`,Buffer.from(f.data,'base64'));frames.push({i,t:f.metadata.timestamp});try{await cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId});}catch(e){}});
await cdp.send('Page.startScreencast',{format:'jpeg',quality:92,maxWidth:780,maxHeight:1688,everyNthFrame:1});
const marks=[];const now=()=>Date.now()/1000;
async function tap(sel,name,opts={}){const l=typeof sel==='string'?p.locator(sel).first():sel;const bb=await l.boundingBox();const x=bb.x+bb.width/2,y=bb.y+bb.height/2;marks.push({name,t:now(),x,y});await p.touchscreen.tap(x,y);}
await sleep(900);
const T0=now();marks.push({name:'start',t:T0});
// 0) FEED -> template
await sleep(500);
marks.push({name:'feed_scroll',t:now()});
await p.evaluate(y=>window.scrollTo({top:y-330,behavior:'smooth'}),cy);await sleep(1200);
await tap(c,'card_tap');await sleep(1800);
marks.push({name:'editor',t:now()});
// 3) WORDS
await tap('nav >> text=Words','words_tab');await sleep(1000);
const inputs=p.locator('input');
const head=inputs.nth(0);await head.click();await head.fill('');marks.push({name:'words_type',t:now()});await p.keyboard.type('DIWALI DROP',{delay:55});await sleep(500);
const prod=inputs.nth(1);await prod.click();await prod.fill('');await p.keyboard.type('Festive thali',{delay:45});await sleep(400);
const price=inputs.nth(2);await price.click();await price.fill('₹499');await sleep(300);const dm=inputs.nth(3);await dm.click();await dm.fill('DM “THALI” to order');await sleep(400);
marks.push({name:'words_end',t:now()});
// 2) PHOTO
await p.evaluate(()=>document.activeElement&&document.activeElement.blur());await tap('nav >> text=Photos','photos_tab');await sleep(700);
await sleep(300);
marks.push({name:'photo_add',t:now()});
await p.locator('input[type=file]').first().setInputFiles([S+'/thali.87e867.jpg',S+'/mithai.254583.jpg']);await sleep(1800);
marks.push({name:'photo_end',t:now()});
// 1) LOOK
await tap('nav >> text=Look','look_tab');await sleep(1000);
await tap(p.locator('button:visible',{hasText:/^Warm$/}),'look_warm');await sleep(900);
await tap(p.locator('button:visible',{hasText:/^Vivid$/}),'look_vivid');await sleep(1200);
marks.push({name:'look_end',t:now()});await p.screenshot({path:out+'/look.png'});
await p.evaluate(()=>document.activeElement&&document.activeElement.blur());await sleep(400);
// 4) FINISHED
await tap('text=Preview','preview');await sleep(1800);
marks.push({name:'finished',t:now()});
await sleep(1300);
marks.push({name:'end',t:now()});
await cdp.send('Page.stopScreencast');await sleep(300);
fs.writeFileSync(out+'/frames.json',JSON.stringify({frames,marks,T0}));
await p.screenshot({path:out+'/final.png'});
await b.close();console.log('frames',frames.length,'dur',(now()-T0).toFixed(1));
})();
