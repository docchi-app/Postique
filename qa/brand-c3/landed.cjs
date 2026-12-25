// node landed.cjs <url> [cpus=1,4] [times=3]: Back while the cover fades but the tools already take taps (review SHOULD 1).
// A run in which the cover had already gone at Back (busy machine) proves nothing: it is done again, 3 times at most.
// Taps Preview (or the second tool) the moment the editor mounts, Back 60 ms later: that must close, the editor must stay.
const L=require('./lib.cjs');const [,,url,cpus='1,4',times=3]=process.argv;
(async()=>{let bad=0;const jobs=[];for(const cpu of cpus.split(','))for(const what of['preview','tool'])for(const c of['native','browser','native rm','browser rm'])jobs.push([+cpu,what,c]);
const run=async([cpu,what,c])=>{const {b,p}=await L.open(url,{cpu,rm:/rm/.test(c),to:15000});const out=[];let good=0,missed=0;
for(let i=0;i<+times;i++){try{const l=p.locator('[data-tid="d-just-one-photo"]').first();await l.scrollIntoViewIfNeeded();await p.waitForTimeout(300);
await p.evaluate(([what,c])=>{window.__r=null;const f=()=>{if(!document.querySelector('.editor'))return void requestAnimationFrame(f);
const t=what==='preview'?document.querySelector('.v2-preview'):document.querySelectorAll('.v2-tool')[1],q=t.getBoundingClientRect(),h=document.elementFromPoint(q.x+q.width/2,q.y+q.height/2);const hit=t.contains(h);(h||t).dispatchEvent(new MouseEvent('click',{bubbles:true}));
setTimeout(()=>{window.__r={hit,open:!!document.querySelector(what==='preview'?'.pv':'.a-sheet'),cover:!!document.querySelector('.arv')};/native/.test(c)?window.__capApp.backButton():history.back()},60)};f()},[what,c]);
await l.tap();await p.waitForFunction(()=>window.__r);await p.waitForTimeout(1500);
const s=await p.evaluate(()=>({...window.__r,editor:!!document.querySelector('.editor'),pv:!!document.querySelector('.pv'),left:!!document.querySelector('.arv')}));
if(!s.cover&&missed<3){missed++;i--;await L.home(p);await p.waitForTimeout(1200);continue}
const ok=s.hit&&s.open&&s.cover&&s.editor&&!s.pv&&!s.left;if(ok)good++;else out.push(JSON.stringify(s));await L.home(p);await p.waitForTimeout(1200)}catch(e){out.push(e.message.slice(0,80))}}
if(good<+times||p.errs.length)bad++;console.log(good===+times&&!p.errs.length?'ok  ':'FAIL',cpu+'x',what,c,good+'/'+times+(missed?' ('+missed+' again)':''),out[0]||'',p.errs.join());await b.close()};
// Two at a time: more would slow each other down.
await Promise.all([0,1].map(async()=>{for(let j;(j=jobs.shift());)await run(j)}));console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0)})()
