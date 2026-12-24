/* opening: one object, the lime dot, carries the eye from the first frame to Home. Every place is worked out once, then the browser plays it (transform and opacity only), so a busy page cannot stop it. */
const op=$('#op'),SETS=$('#wm path').getAttribute('d').match(/M[^M]+/g),LET={p:[0,1],o:[2,3],s:[4],t:[5],i:[6],q:[7,8],u:[9],e:[10,11]};
const bez=(x1,y1,x2,y2)=>x=>{if(x<=0)return 0;if(x>=1)return 1;let a=0,b=1,u;for(let i=0;i<22;i++){u=(a+b)/2;3*u*(1-u)*(1-u)*x1+3*u*u*(1-u)*x2+u*u*u<x?a=u:b=u}return 3*u*(1-u)*(1-u)*y1+3*u*u*(1-u)*y2+u*u*u};
const mix=(a,b,u)=>a+(b-a)*u,at=(x,y,sx=1,sy=sx)=>({transform:`translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${sx.toFixed(4)},${sy.toFixed(4)})`});
const frames=(ms,f)=>Array.from({length:Math.round(ms/8)+1},(_,i,)=>f(i*8>=ms?1:i*8/ms));
/* when each part starts and how long it takes, ms */
const TM={chip:[0,120],name:[120,430],still:[550,330],fold:[880,270],breath:[1150,70],dip:[1220,120],up:[1340,360],end:1760};
const GO=bez(.6,0,.12,1),IN=bez(.55,0,.75,.35),SINK=bez(.4,0,.5,1);
let opRun=0,opEnd=null;
function measure(){const W=op.clientWidth,NW=Math.min(268,W*.62),K=NW/4929,M=135/480,x=v=>(v-2533.1)*K,y=v=>(v+264)*K;return{W,H:op.clientHeight,NW,K,M,x,y,dot:[x(2723.95),y(-705.95)],dw:156.7*K,dh:195.9*K,chip:[134*M,207.5*M],cw:52*M,ch:65*M}}
const word=(g,ls)=>`<svg class="wd" viewBox="68.6 -803.9 4929 993.1" style="left:${g.x(68.6)}px;top:${g.y(-803.9)}px;width:${g.NW}px;height:${993.1*g.K}px"><path d="${[...ls].flatMap(l=>LET[l]).map(i=>SETS[i]).join('')}"/></svg>`;
/* a box that hides everything past one edge; what is inside slides, the box does not */
const slot=(g,cls,l,t,w,h,ls)=>`<div class="bx ${cls}" style="left:${l}px;top:${t}px;width:${w}px;height:${h}px"><div style="position:absolute;left:${-l}px;top:${-t}px"><div class="in">${word(g,ls)}</div></div></div>`;
function stageHTML(g){const{x,y,K,M}=g,c=x(2723.95),T=y(-560),B=y(200)-T,w0=x(640);
 return `<div class="splash"><div class="ink"></div><div class="c0"><div class="one">${slot(g,'out',w0,T,x(5010)-w0,B,'ostique')}<div class="pl">${word(g,'p')}</div><svg class="mk0" viewBox="352 272 320 480" style="left:${-160*M}px;top:${-240*M}px;width:${320*M}px;height:${480*M}px"><path fill-rule="evenodd" d="${P}"/></svg></div>
 <div class="two2">${slot(g,'le',x(60),T,c-x(60),B,'post')}${slot(g,'ri',c,T,x(5010)-c,B,'que')}${slot(g,'st',x(2600),y(-706),x(2850)-x(2600),y(10)-y(-706),'i')}</div><i class="fd" style="left:${-g.cw/2}px;top:${-g.ch/2}px;width:${g.cw}px;height:${g.ch}px"></i></div></div>`}
/* part one: the mark turns into the name. Needs nothing from Home. */
function partOne(g,add){const s=$('.splash',op),{x,y,M,K,NW}=g,[t0,d]=TM.name,w0=x(640),pw=627.8*K,ph=728*K,px=x(382.5),py=y(-175),far=x(5010)-w0,start=134*M;
 add($('.fd',s),frames(120,u=>{const k=bez(.2,0,.1,1)(u);return at(g.chip[0]+(1-k)*g.cw/2,g.chip[1]+(1-k)*g.ch/2,Math.max(k,.001))}),{duration:120,delay:0});
 /* the mark is drawn to the same bones as the p, so squeezed to its size it is the p */
 add($('.mk0',s),frames(d,u=>{const k=GO(u);return at(mix(0,px,k),mix(0,py,k),mix(1,pw/(320*M),k),mix(1,ph/(480*M),k))}),{duration:d,delay:t0});
 add($('.mk0',s),[{opacity:1},{opacity:0}],{duration:70,delay:t0+d-70});add($('.pl',s),[{opacity:0},{opacity:1}],{duration:90,delay:t0+d-160});
 /* the letter p travels inside the mark's outline, so the change from one to the other has no double edge */
 add($('.pl',s),frames(d,u=>{const k=GO(u),a=mix(320*M/pw,1,k),b=mix(480*M/ph,1,k);return at(mix(0,px,k)-px*a,mix(0,py,k)-py*b,a,b)}),{duration:d,delay:t0});
 add($('.out',s),frames(d,u=>at(mix(start-w0,0,GO(u)),0)),{duration:d,delay:t0});add($('.out .in',s),frames(d,u=>at(mix(-far,0,GO(u)),0)),{duration:d,delay:t0});
 /* the dot hops round the bowl, over the letters, and is there when its i arrives */
 const a=g.chip,z=g.dot,b=[a[0]+34,a[1]-34],e=[z[0]+46,z[1]-74],q=bez(.42,0,.35,1),dd=d-10;
 add($('.fd',s),frames(dd,u=>{const v=q(u),w=1-v,f=n=>w*w*w*a[n]+3*w*w*v*b[n]+3*w*v*v*e[n]+v*v*v*z[n],k=mix(1,g.dw/g.cw,v);return at(f(0),f(1),k)}),{duration:dd,delay:t0-10},1)}
