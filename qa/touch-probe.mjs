/*
 * Touch probes: every gesture (swipe, turn, word, pinch, hold) ended in every way (up, cancel, lost up, other fingers, Back, tool change), then the next touch.
 * A finding tool, not a gate: touch-mix.mjs is the gate. URL=<dev server> S=turn,pinch E=lost,outside node qa/touch-probe.mjs (CAR=0: single post)
 */
import { launch, openCard, addPhotos, URL_ } from './drafts-lib.mjs';
const mk=async()=>{
const { page, errors, close } = await launch({ w:360, h:640 });
const cdp = await page.context().newCDPSession(page);
const pause=(ms)=>page.waitForTimeout(ms);
let down=new Map();
const send=(type)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'||type==='touchCancel'?[]:[...down].map(([id,[x,y]])=>({id,x,y}))});
const put=async(id,x,y)=>{down.set(id,[x,y]);await send('touchStart')};
const mv=async(id,x,y)=>{down.set(id,[x,y]);await send('touchMove')};
const lift=async(id)=>{down.delete(id);await send(down.size?'touchMove':'touchEnd')};
const cancel=async()=>{down.clear();await send('touchCancel')};
const glide=async(id,dx,dy,n=8)=>{const [x,y]=down.get(id);for(let i=1;i<=n;i++){await mv(id,x+dx*i/n,y+dy*i/n);await pause(16)}};
const all=async()=>{for(const id of [...down.keys()])await lift(id)};
const st=()=>page.evaluate(()=>{const c=(e)=>{const r=e?.getBoundingClientRect();return r&&{x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,l:r.x,t:r.y}};const e=document.querySelector('.v2-outline.words');return {ring:c(e),r:Number(/rotate\(([-\d.]+)/.exec(e?.style.transform)?.[1]??0),turn:c(document.querySelector('.w-grip.turn')),size:c(document.querySelector('.w-grip.size')),moving:!!document.querySelector('.v2-outline.moving'),pv:c(document.querySelector('.preview')),slide:[...document.querySelectorAll('.pchip[aria-pressed]:not(.tog)')].findIndex(b=>b.classList.contains('on')),n:document.querySelectorAll('.pchip[aria-pressed]:not(.tog)').length,tool:[...document.querySelectorAll('.v2-bar .v2-tool')].findIndex(e=>e.classList.contains('on'))+1,badge:document.querySelector('.preview .badge')?.className}});
const tool=async(n)=>{if((await st()).tool!==n)await page.locator(`.v2-bar .v2-tool:nth-child(${n})`).click({timeout:2000});await pause(500)};
const blur=()=>page.evaluate(()=>document.activeElement?.blur());
const CAR=process.env.CAR!=='0';
const fresh=async()=>{down.clear();await page.goto('about:blank');await page.goto(URL_);await page.evaluate(()=>{localStorage.setItem('postique.dev.hooks','1')});await page.waitForSelector('.grid .card');await openCard(page,CAR?/^Album pages$/:/^Birthday wish$/);if(process.env.PH)await addPhotos(page,4)};
const goTo=async(i)=>{await page.locator('.pchip[aria-pressed]:not(.tog)').nth(i).click({timeout:2000});await pause(700)};
const pick=async()=>{await tool(2);let s=await st();if(!s.ring)return s;await put(0,s.ring.x,s.ring.y);await pause(40);await lift(0);await pause(450);await blur();await pause(500);return st()};
const alive=async()=>{const bad=[];
 try{
  if(CAR){await tool(1);let a=await st();const d=a.slide>=a.n-1?1:-1;await put(0,a.pv.x-60*d,a.pv.t+a.pv.h*.9);await glide(0,120*d,0);await lift(0);await pause(900);const b=await st();if(b.slide!==a.slide-d)bad.push(`swipe ${a.slide}->${b.slide}`);
   await goTo(0)}
  let s=await pick();if(!s.turn)bad.push('tap: no handles');else{
   const [R,a0]=[Math.hypot(s.turn.x-s.ring.x,s.turn.y-s.ring.y),Math.atan2(s.turn.y-s.ring.y,s.turn.x-s.ring.x)];await put(0,s.turn.x,s.turn.y);for(let i=1;i<=8;i++){const q=a0+i*.05;await mv(0,s.ring.x+R*Math.cos(q),s.ring.y+R*Math.sin(q));await pause(16)}await lift(0);await pause(450);const b=await st();if(Math.abs(b.r-s.r)<8)bad.push(`turn ${s.r}->${b.r}`)}
 }catch(e){bad.push('ERR '+String(e).split('\n')[0])}
 return bad};
const kill=(types=['pointerup','pointercancel','lostpointercapture'])=>page.evaluate((t)=>{window.__k=t.map(q=>{const f=(e)=>{e.stopImmediatePropagation()};addEventListener(q,f,true);return[q,f]})},types);
const unkill=()=>page.evaluate(()=>{for(const[q,f]of window.__k)removeEventListener(q,f,true)});
const lost=async()=>{await kill();await all();await unkill()};
const start={ // begins a gesture with finger 0 (and 1)
 swipe:async()=>{await tool(1);await goTo(1);const s=await st();await put(0,s.pv.x+50,s.pv.t+s.pv.h*.9);await glide(0,-60,0);return s},
 turn:async()=>{const s=await pick();await put(0,s.turn.x,s.turn.y);await glide(0,30,-20);return s},
 word:async()=>{const s=await pick();await put(0,s.ring.x,s.ring.y);await glide(0,20,30);return s},
 pinch:async()=>{const s=await pick();await put(0,s.ring.x-20,s.ring.y);await put(1,s.ring.x+20,s.ring.y);await glide(1,40,10);return s},
 hold:async()=>{await tool(1);const s=await st();await put(0,s.pv.x,s.pv.t+s.pv.h*.9);await pause(300);return s},
};
const ends={
 up:async()=>all(), cancel, lost,
 second:async(s)=>{await put(2,s.pv.x-30,s.pv.t+s.pv.h*.8);await glide(2,10,5);await lift(0);await glide(2,10,5);await all()},
 second2:async(s)=>{await put(2,s.pv.x-30,s.pv.t+s.pv.h*.8);await glide(2,10,5);await lift(2);await glide(0,5,5);await all()},
 hop:async(s)=>{await put(2,s.pv.x-30,s.pv.t+s.pv.h*.8);await lift(0);await put(0,s.pv.x+30,s.pv.t+s.pv.h*.7);await glide(0,20,10);await lift(2);await all()},
 outside:async(s)=>{await put(2,20,s.pv.t+30);await lift(0);await lift(2);await all()},
 back:async()=>{await page.evaluate(()=>history.back());await pause(400);await all()},
 toolgo:async()=>{await page.evaluate(()=>document.querySelector('.v2-bar .v2-tool:nth-child(3)').click());await pause(300);await all()},
 same:async()=>{await page.evaluate(()=>document.querySelector('.v2-bar .v2-tool.on')?.click());await pause(300);await all()},
 lostback:async()=>{await page.evaluate(()=>document.querySelector('.v2-bar .v2-tool.on')?.click());await pause(100);await lost()},
};

const direct=async(a)=>{ // the next touch, nothing else in between
 let s=await st();
 if(a==='swipe'||a==='hold'){if(!CAR||s.turn)return '';const d=s.slide>0?1:-1;await put(0,s.pv.x-60*d,s.pv.t+s.pv.h*.9);await glide(0,120*d,0);await lift(0);await pause(900);const b=await st();return b.slide===s.slide-d?'':`swipe ${s.slide}->${b.slide}`}
 if(!s.turn){return ''}
 const [R,a0]=[Math.hypot(s.turn.x-s.ring.x,s.turn.y-s.ring.y),Math.atan2(s.turn.y-s.ring.y,s.turn.x-s.ring.x)];await put(0,s.turn.x,s.turn.y);for(let i=1;i<=8;i++){const q=a0-i*.06;await mv(0,s.ring.x+R*Math.cos(q),s.ring.y+R*Math.sin(q));await pause(16)}await lift(0);await pause(450);const b=await st();let bad=Math.abs(b.r-s.r)<8?`turn ${s.r}->${b.r}`:'';
 s=b;if(!s.ring)return bad+' no ring';await put(0,s.ring.x,s.ring.y);await glide(0,0,s.ring.y>s.pv.y?-30:30);await lift(0);await pause(450);const c=await st();if(Math.hypot(c.ring.x-s.ring.x,c.ring.y-s.ring.y)<8)bad+=' word drag dead';return bad};
let dirty=true;const run=async(a,b)=>{const e0=errors.length;try{if(dirty)await fresh();dirty=true;const s=await start[a]();await ends[b](s);await pause(400);const z=await st();const dd=await direct(a);const r=await alive();dirty=!!(dd||r.length||z.moving);console.log(dd||r.length||z.moving||/show/.test(z.badge)?'DEAD':'ok  ',a,b,dd?'NEXT TOUCH: '+dd:'',r.join('; '),z.moving?'[ring still moving]':'',/show/.test(z.badge)?'[hold on]':'',errors.slice(e0).map(x=>x.slice(0,120)).join('|'))}catch(e){console.log('ERR ',a,b,String(e).split('\n')[0])}};
return {run,close};};

const jobs=[];const want=(process.env.S||'').split(',').filter(Boolean),we=(process.env.E||'').split(',').filter(Boolean);
const S0=['swipe','turn','word','pinch','hold'],E0=['up','cancel','lost','second','second2','hop','outside','back','toolgo','same','lostback'];
for(const a of S0)for(const b of E0){if(process.env.CAR==='0'&&a==='swipe')continue;if(want.length&&!want.includes(a)||we.length&&!we.includes(b))continue;jobs.push([a,b])}
const lane=async()=>{const w=await mk();for(let j;(j=jobs.shift());)await w.run(...j);await w.close()};
await Promise.all([lane(),lane(),lane(),lane()]);
