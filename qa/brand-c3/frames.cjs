// frames by CDP screencast; strip of the wanted times
const L=require('./lib.cjs'),fs=require('fs');(async()=>{const [,,url,id,out,cpu]=process.argv;const {b,p}=await L.open(url,{cpu:+cpu||0});
const l=p.locator(`[data-tid="${id}"]`).first();await l.scrollIntoViewIfNeeded();await p.waitForTimeout(400);
const fr=[];p.cdp.on('Page.screencastFrame',f=>{fr.push({t:f.metadata.timestamp*1000,d:f.data});p.cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId})});
await p.evaluate(()=>document.addEventListener('click',()=>window.__t=Date.now(),{capture:true,once:true}));await p.cdp.send('Page.startScreencast',{format:'jpeg',quality:60,maxWidth:195,maxHeight:422});await l.tap();await p.waitForTimeout(cpu>1?3500:1300);const t0=await p.evaluate(()=>window.__t);await p.cdp.send('Page.stopScreencast');
const want=cpu>1?[60,150,300,450,700,900,1200,1500,2000,3000]:[30,90,150,210,270,330,400,480,560,700,1000];
const pick=want.map(w=>({w,f:fr.filter(f=>f.t-t0<=w).pop()||fr[0]}));
const q=await b.newPage({viewport:{width:pick.length*150,height:345}});await q.setContent('<body style="margin:0;display:flex;background:#444;color:#fff;font:12px sans-serif">'+pick.map(x=>`<div style="width:150px">${x.w} (${Math.round(x.f.t-t0)})<img width=148 src="data:image/jpeg;base64,${x.f.d}"></div>`).join(''));await q.screenshot({path:out});console.log(id,fr.length,'frames',p.errs.join());await b.close()})()
