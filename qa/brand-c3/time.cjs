// node time.cjs <url> <cpu> <template id,...; ids that start with cr- make a kit first> [opens] : per template the median time from tap to each step, and the long tasks
const L=require('./lib.cjs');(async()=>{const [,,url,cpu,ids='d-just-one-photo',n='5']=process.argv;
const {b,p}=await L.open(url,{cpu:+cpu,creator:ids.startsWith('cr-')});
for(const id of ids.split(',')){const all=[],long=[];
for(let i=0;i<+n;i++){const l=p.locator(`[data-tid="${id}"]`).first();await l.scrollIntoViewIfNeeded();await p.waitForTimeout(500);
await p.evaluate(()=>{window.__r=null;document.addEventListener('click',()=>{const t=performance.now(),m={},at=(k)=>{m[k]??=Math.round(performance.now()-t)};const lt=[];const po=new PerformanceObserver(o=>o.getEntries().forEach(e=>lt.push([Math.round(e.startTime-t),Math.round(e.duration)])));po.observe({type:'longtask'});
const f=()=>{const ed=document.querySelector('.editor'),a=document.querySelector('.arv');if(a)at('cover');if(ed)at('editor');if(document.querySelector('.arv.landed'))at('landed');if(a?.querySelector('.bl-st.off'))at('off');
if(ed&&!a&&!document.getAnimations().some(x=>String(x.effect?.pseudoElement||'').includes('view-transition'))){at('settled');setTimeout(()=>{po.disconnect();window.__r={m,lt}},300)}else requestAnimationFrame(f)};requestAnimationFrame(f)},{capture:true,once:true})});
await l.tap();await p.waitForFunction(()=>window.__r,null,{timeout:20000});const x=await p.evaluate(()=>window.__r);all.push(x.m);long.push(x);
await L.home(p)}
const keys=[...new Set(all.flatMap(Object.keys))];const med=k=>{const a=all.map(m=>m[k]).filter(v=>v!=null).sort((x,y)=>x-y);return a[a.length>>1]};
console.log(new URL(url).port,'cpu',cpu,id,keys.map(k=>k+' '+med(k)).join(' | '),'| settled all',all.map(m=>m.settled).join(),process.env.LONG?long.map(x=>'\n   '+JSON.stringify(x.m)+' long '+x.lt.filter(y=>y[1]>80).map(y=>y.join('+')).join(' ')).join(''):'',p.errs.join())}
await b.close()})().catch(e=>{console.log('FAIL',process.argv.slice(2).join(' '),e.message.slice(0,200));process.exit(1)})
