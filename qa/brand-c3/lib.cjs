const {chromium}=require('/opt/node22/lib/node_modules/playwright'),fs=require('fs'),path=require('path');
const F=path.join(__dirname,'../../public/samples/full/'),PHOTOS=['cake-candles.dc1616.jpg','biryani.66f779.jpg','chaat.f3d2e7.jpg'].map(n=>({name:n,mimeType:'image/jpeg',buffer:fs.readFileSync(F+n)}));
exports.PHOTOS=PHOTOS;
/** A page on Home. o: w, h, cpu, rm (reduced motion), creator (makes a kit first), native: settle ms, dpr */
exports.open=async(url,o={})=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:o.w||390,height:o.h||844},deviceScaleFactor:o.dpr||1,hasTouch:true,isMobile:true,reducedMotion:o.rm?'reduce':'no-preference'});
if(o.creator)await c.addInitScript(()=>localStorage.setItem('postique.dev.creator','1'));
if(process.env.HI)await c.addInitScript(()=>localStorage.setItem('postique.lang','hi'));
const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.setDefaultTimeout(o.to||12000);
await p.goto(url);
if(o.creator){await p.click('.cr-tile-c');await p.fill('.cr-field input','Gulmohar Bakes');await p.click('.cr-go');const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('.cr-add')]);await fc.setFiles(PHOTOS);await p.waitForSelector('.cr-today')}
else await p.waitForSelector('[data-tid]');
await p.waitForTimeout(o.settle||3200);p.cdp=await c.newCDPSession(p);if(o.cpu)await p.cdp.send('Emulation.setCPUThrottlingRate',{rate:o.cpu});return{b,c,p}};
/** Back presses until Home shows */
exports.home=async(p)=>{for(let k=0;k<5&&await p.evaluate(()=>!!document.querySelector('.editor'));k++){await p.evaluate(()=>history.back());await p.waitForTimeout(600)}};
