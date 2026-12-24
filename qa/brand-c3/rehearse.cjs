// node rehearse.cjs <url> [cpus=1,6] [times=3]: Creator Home in a new tab. The rehearsal of the first measurement must come after the opening has gone.
const L=require('./lib.cjs');const [,,url,cpus='1,6',times=3]=process.argv;
(async()=>{let bad=0;const {b,c}=await L.open(url,{creator:true});for(const cpu of cpus.split(','))for(let i=0;i<+times;i++){const p=await c.newPage();
await p.addInitScript(()=>{const w=window.__w={};new MutationObserver(ms=>{for(const m of ms){for(const n of m.addedNodes)if(n.nodeType===1){if(n.id==='opening'||n.querySelector?.('#opening'))w.seen=1;if(n.parentNode===document.body&&n.querySelector?.('.editor')||n.matches?.('.editor'))w.rehearsed??=performance.now()}for(const n of m.removedNodes)if(n.id==='opening')w.gone??=performance.now()}}).observe(document,{childList:true,subtree:true})});
await(await c.newCDPSession(p)).send('Emulation.setCPUThrottlingRate',{rate:+cpu});await p.goto(url);await p.waitForFunction(()=>window.__w.rehearsed,null,{timeout:25000}).catch(()=>{});await p.waitForTimeout(1500);
const w=await p.evaluate(()=>window.__w);const ok=w.seen&&w.gone&&w.rehearsed>w.gone;if(!ok)bad++;console.log(ok?'ok  ':'FAIL',cpu+'x opening gone',Math.round(w.gone),'rehearsal',Math.round(w.rehearsed));await p.close()}
await b.close();console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0)})()
