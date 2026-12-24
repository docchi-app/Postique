// node strip.js mode out times W H cols scale : draws chosen moments of the opening side by side
const {chromium}=require('playwright');
const [,,mode,out,times,W=390,H=844,cols=8,sc=.5,file='dev.html']=process.argv;
(async()=>{
  const b=await chromium.launch(),p=await b.newPage({viewport:{width:+W,height:+H},deviceScaleFactor:1});
  p.on('pageerror',e=>console.log('ERR',e.message));
  await p.goto('file://'+__dirname+'/'+file+'#opening');
  const ts=times.split(',').map(Number);
  await p.evaluate(m=>{MODE=m;play()},mode);
  const im=[];
  for(const t of ts){
    await p.evaluate(t=>new Promise(r=>{op.seek(t);requestAnimationFrame(()=>requestAnimationFrame(r))}),t);
    im.push((await p.screenshot()).toString('base64'));
  }
  const w=W*sc,q=await b.newPage({viewport:{width:Math.ceil((w+6)*cols),height:100}});
  await q.setContent('<body style="margin:0;background:#555;display:grid;grid-template-columns:repeat('+cols+','+w+'px);gap:6px">'+im.map((d,i)=>'<div style="font:13px sans-serif;color:#fff"><img src="data:image/png;base64,'+d+'" style="width:'+w+'px;display:block">'+ts[i]+'</div>').join(''));
  await q.waitForTimeout(150);
  await q.screenshot({path:out,fullPage:true});
  await b.close();
})();
