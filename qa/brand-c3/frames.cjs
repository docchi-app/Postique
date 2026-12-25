// node frames.cjs <url> <template id> <out.png> <cpu> [w] [h] [rm]: a strip of frames (CDP screencast): the opening at fixed times, then every frame round the handover. OFF=1: taps a carousel's card once it shows another slide than its first
const L=require('./lib.cjs');(async()=>{const [,,url,id,out,cpu,w=390,h=844,rm]=process.argv;const {b,p}=await L.open(url,{cpu:+cpu||0,w:+w,h:+h,rm:!!rm,creator:id.startsWith('cr-')});
const l=p.locator(`[data-tid="${id}"]`).first();await l.scrollIntoViewIfNeeded();await p.waitForTimeout(400);
if(process.env.OFF)await p.waitForFunction(id=>document.querySelector(`[data-tid="${id}"] canvas:not(.ghost)`)?.dataset.off==='1',id),await p.waitForTimeout(700);
const fr=[];p.cdp.on('Page.screencastFrame',f=>{fr.push({t:f.metadata.timestamp*1000,d:f.data});p.cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId})});
await p.evaluate(()=>{document.addEventListener('click',()=>{window.__t=Date.now();const f=()=>{const a=document.querySelector('.arv');if(a?.classList.contains('landed'))window.__l??=Date.now();if(window.__l&&!a)window.__e=Date.now();else requestAnimationFrame(f)};requestAnimationFrame(f)},{capture:true,once:true})});
await p.cdp.send('Page.startScreencast',{format:'jpeg',quality:70,maxWidth:300,maxHeight:650});await l.tap();await p.waitForTimeout(cpu>1?4000:1600);
const [t0,tl,te]=await p.evaluate(()=>[window.__t,window.__l,window.__e]);await p.cdp.send('Page.stopScreencast');
const L1=tl-t0,E=te-t0;const want=[0,60,140,220,300,380,...(L1>700?[600,L1-50]:[]),E-240,E-160,E-100,E-60,E-20,E+30,E+400];
return strip(want.map(w=>({w,t:t0})),L1,E);
async function strip(want,L1,E){const W=150,H=Math.round(W*h/w);const pick=want.map(x=>({w:Math.round(x.w),t:x.t,f:fr.filter(f=>f.t-x.t<=x.w).pop()||fr[0]}));
const q=await b.newPage({viewport:{width:pick.length*W,height:H+16}});await q.setContent('<body style="margin:0;display:flex;background:#444;color:#fff;font:12px sans-serif">'+pick.map(x=>`<div style="width:${W}px">${x.w} (${Math.round(x.f.t-x.t)})<img width=${W-2} src="data:image/jpeg;base64,${x.f.d}"></div>`).join(''));await q.screenshot({path:out});console.log(id,w,fr.length,'frames landed',L1,'gone',E,p.errs.join());await b.close()}})().catch(e=>{console.log('FAIL',process.argv.slice(3).join(' '),e.message.slice(0,150));process.exit(1)})
