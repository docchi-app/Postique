// node first.cjs <url> [ids] [widths]: the FIRST opening of a template (its own browser each, 3 at a time): where the glide is headed before the editor mounts, against where the
// picture really ends up. FAIL when they are more than 2 px apart.
// Only Creator posts (cr-) are held to that; any other id is printed ("info") to compare between two builds. HI=1: Hindi. PL=1: the kit gets a price list first.
const L=require('./lib.cjs');const [,,url,ids='',ws='360,390,430']=process.argv;const H={360:740,390:844,430:932};
const one=async(id,w)=>{const {b,p}=await L.open(url,{w,h:H[w]||844,creator:id.startsWith('cr-'),settle:1500});try{
const l=p.locator(`[data-tid="${id}"]`).first();await l.scrollIntoViewIfNeeded();await p.waitForTimeout(400);
// style = the place it is headed for; the animation's transform is only the way there.
await p.evaluate(()=>{window.__s=[];document.addEventListener('click',()=>{const f=()=>{const a=document.querySelector('.arv-at'),e=!!document.querySelector('.editor');if(a){const s=a.style;__s.push({e,at:[s.left,s.top,s.width].map(parseFloat),w:a.getBoundingClientRect().width,h:a.querySelector('.bl-st')?.offsetHeight})}else if(__s.length)return void(window.__e=1);requestAnimationFrame(f)};requestAnimationFrame(f)},{capture:true,once:true})});
await l.tap();await p.waitForFunction(()=>window.__e);await p.waitForTimeout(700);
const r=await p.evaluate(()=>{const s=__s,first=s[0].at,last=s.at(-1).at,c=document.querySelector('.v2-prev.crop'),q=(c||document.querySelector('.preview-canvas')).getBoundingClientRect();
let back=0;for(let i=1,m=s[0].w;i<s.length;i++){m=Math.max(m,s[i].w);back=Math.max(back,m-s[i].w)}
return{first,last,back,real:[q.x,q.y,q.width,q.height],crop:!!c,sheet:document.querySelector('.v2-dock').getBoundingClientRect().top}});
const n=a=>a.map(v=>v.toFixed(1)).join(' ');
// a carousel's picture is its slide: as high as the crop box, centred in it
const off=Math.max(...r.first.map((v,i)=>Math.abs(v-r.last[i])),Math.abs(r.first[1]-r.real[1]),r.crop?0:Math.abs(r.first[2]-r.real[2]));
const cr=id.startsWith('cr-'),ok=(!cr||off<=2)&&!p.errs.length;console.log(!ok?'FAIL':cr?'ok  ':'info',id,w,'headed',n(r.first),'| landed',n(r.last),'| editor',n(r.real),'| off',off.toFixed(1),'shrank',r.back.toFixed(1),'dock',r.sheet.toFixed(1),p.errs.join());return ok}
catch(e){console.log('FAIL',id,w,e.message.slice(0,160));return false}finally{await b.close()}};
(async()=>{if(ids==='list'){const {b,p}=await L.open(url,{creator:true});console.log(await p.evaluate(()=>[...new Set([...document.querySelectorAll('[data-tid]')].map(e=>e.dataset.tid+':'+e.querySelector('.live')?.style.aspectRatio))].join(' ')));return b.close()}
const q=ids.split(',').flatMap(i=>ws.split(',').map(w=>[i,+w]));let bad=0;await Promise.all([0,1,2].map(async()=>{for(let c;(c=q.shift());)if(!await one(...c))bad++}));console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0)})()
