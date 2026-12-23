import {open,hard,HARD,IDS} from './lib.mjs';
const ids=(process.argv[3]||'inset,tone,over,gutter,torn').split(',').map(x=>'w5-'+x);
const {b,p}=await open(+process.argv[2]); await hard(p);
const r=await p.evaluate(([ids,HARD])=>{
 const P=CanvasRenderingContext2D.prototype,real=P.drawImage;let rec=null;
 P.drawImage=function(el,...a){ if(rec&&a.length===4&&this.canvas.height===225){const r=el.width/el.height;let i=HARD.findIndex(h=>Math.abs(h[1]/h[2]-r)<.006*r);if(i>=0){const m=this.getTransform(),[x,y,w,h]=a,[cx,cy,fw]=HARD[i][3][0];const X=x+cx*w,Y=y+cy*h;rec.push([i,(m.a*X+m.c*Y+m.e)*2,fw*w*Math.hypot(m.a,m.b)*2])}}return real.call(this,el,...a)};
 const out={};
 for(const id of ids){const n=window.qa.seqInfo(id).def+2;const per={};
  for(let o=0;o<8;o++){rec=[];window.qa.shot({id,scale:.5,use:Array.from({length:40},(_,i)=>'h'+(i*3+o)%8)});
   rec.forEach(([i,x,w],j)=>{for(let k=1;k<n;k++){const J=k*360,ins=Math.min(J-(x-w/2),x+w/2-J)/w;if(ins>.06)((per[j]??=[k,0,[]])[1]++,per[j][2].push(i+':'+ins.toFixed(2)))}});rec=null}
  out[id]=per}
 return out},[ids,HARD]);
let tot=0;for(const id in r){let t=0;for(const j in r[id])t+=r[id][j][1];tot+=t;console.log(id,'cut',t,Object.entries(r[id]).map(([j,v])=>`#${j}@join${v[0]}:${v[1]}[${v[2]}]`).join(' '))}
console.log('total',tot);await b.close();
