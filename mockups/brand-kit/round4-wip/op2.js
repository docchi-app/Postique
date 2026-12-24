/* part two: the name folds into the dot, the dot dips, springs up and becomes the lime button on Home; Home rises behind it. Starts only when Home is there to be measured. */
const OUT=bez(.16,.84,.3,1);
const cutter=add=>(e,v,t)=>add(e,[{opacity:1-v},{opacity:v}],{duration:1,delay:t,easing:'step-end'});
function partTwo(g,add){const s=$('.splash',op),[tf,df]=TM.fold,[td,dd]=TM.dip,[tu,du]=TM.up,[cx,cy]=g.dot,{x,y}=g,o=op.getBoundingClientRect(),cut=cutter(add);
 cut($('.one',s),0,tf);cut($('.two2',s),1,tf);
 const wl=g.dot[0]-x(60),wr=x(5010)-g.dot[0];
 add($('.le .in',s),frames(df-50,u=>at(wl*IN(u),0)),{duration:df-50,delay:tf});add($('.ri .in',s),frames(df-50,u=>at(-wr*IN(u),0)),{duration:df-50,delay:tf});
 add($('.st .in',s),frames(110,u=>at(0,-(y(0)-y(-706)+2)*IN(u))),{duration:110,delay:tf+df-110});
 /* the dot takes the name in and is a little bigger for it, then sinks and flattens a hair: the wind-up */
 const k0=g.dw/g.cw,k1=1,DIP=15;
 add($('.fd',s),frames(df,u=>at(cx,cy,mix(k0,k1,IN(u)))),{duration:df,delay:tf},1);
 add($('.fd',s),frames(dd,u=>{const k=SINK(u);return at(cx,cy+DIP*k,1+.1*k,1-.1*k)}),{duration:dd,delay:td},1);
 OPT[MODE](g,add,s,{o,x0:cx,y0:cy+DIP,tu,du,cut})}
/* Home comes up in the wake: nearest the dot first, the two columns at two speeds */
function rise(g,add,s,tu,near=0){const h=$('.scr',op),L=[['.hd',26,40,300],['.start.sg',60,60,320],['.pc',90,80,340],['.sec',110,100,340]];
 const go=(e,dy,dl,d)=>{if(!e)return;add(e,frames(d,u=>({transform:`translateY(${(dy*(1-OUT(u))).toFixed(2)}px)`})),{duration:d,delay:tu+dl+near});add(e,[{opacity:0},{opacity:1}],{duration:130,delay:tu+dl+near})};
 L.forEach(([q,dy,dl,d])=>go($(q,h),dy,dl,d));$$('.card',h).forEach((c,i)=>go(c,i%2?230:150,110+(i>>1)*30,i%2?370:330));go($('.bar',h),50,150,270)}
const OPT={
 card(g,add,s,{o,x0,y0,tu,du,cut}){const b=$('.scr .start',op),r=b.getBoundingClientRect(),w=r.width,h=r.height,X=r.left-o.left-op.clientLeft+w/2-g.W/2,Y=r.top-o.top-op.clientTop+h/2-g.H/2,t=document.createElement('i');
  t.className='tile';t.style.cssText=`left:${-w/2}px;top:${-h/2}px;width:${w}px;height:${h}px`;$('.c0',s).append(t);
  cut($('.fd',s),0,tu);cut(t,1,tu);cut(b,1,tu+du-1);
  const py=bez(.3,0,.2,1),qx=bez(.55,0,.2,1),qw=bez(.5,0,.2,1);
  add(t,frames(du,u=>{const H=mix(g.ch*.9,h,py(u)),W=mix(H*.8,w,qw(Math.max(0,(u-.3)/.7)))+(g.cw*1.1-g.ch*.72)*(1-u);return at(mix(x0,X,qx(u)),mix(y0,Y,py(u)),W/w,H/h)}),{duration:du,delay:tu},1);
  add(t,[{opacity:1},{opacity:0}],{duration:90,delay:tu+du},1);
  add($('.ink',s),[{opacity:1},{opacity:0}],{duration:160,delay:tu},1);rise(g,add,s,tu,50)},
 win(g,add,s,{x0,y0,tu,du,cut},round){const W=g.W,H=g.H,S=round?Math.hypot(W,H)*1.02:Math.max(W*1.02,H*.8*1.02),SH=round?S:S/.8,b=document.createElement('div'),d=du+80;b.className='win';b.style.cssText=`position:absolute;overflow:hidden;left:${-S/2}px;top:${-SH/2}px;width:${S}px;height:${SH}px;border-radius:${round?'50%':'0'};background:#0b0b0c`;
  b.innerHTML=`<div class="un" style="position:absolute;left:0;top:0;width:${S}px;height:${SH}px"><div style="position:absolute;left:${S/2-W/2}px;top:${SH/2-H/2}px;width:${W}px;height:${H}px">${homeHTML('Personal')}</div></div><i style="position:absolute;inset:0;background:var(--sig)"></i>`;$('.c0',s).append(b);
  cut($('.fd',s),0,tu);cut(b,1,tu);const q=bez(.55,0,.25,1),e=u=>Math.exp(mix(Math.log(g.cw/S),0,q(u))),px=u=>mix(x0,0,u),py=u=>mix(y0,0,u)-90*Math.sin(Math.PI*u)*(1-u);
  add(b,frames(d,u=>at(px(u),py(u),e(u))),{duration:d,delay:tu},1);
  add($('.un',b),frames(d,u=>at(-px(u)/e(u),-py(u)/e(u),1/e(u))),{duration:d,delay:tu});
  add(b.lastChild,[{opacity:1},{opacity:0}],{duration:200,delay:tu+90})},
 round(...a){OPT.win(...a,1)},slide(...a){OPT.win(...a,0)},
 fly(g,add,s,{x0,y0,tu,du,cut}){add($('.fd',s),frames(du-60,u=>{const k=u*u*.7+u*.3;return at(x0,mix(y0,-g.H/2-120,k),mix(1.1,3.4,k),mix(.9,4.4,k))}),{duration:du-60,delay:tu},1);add($('.ink',s),[{opacity:1},{opacity:0}],{duration:160,delay:tu},1);rise(g,add,s,tu,60)}
};let MODE='card';
function play(){++opRun;const g=measure(),all=[];op.innerHTML=homeHTML('Personal')+stageHTML(g);
 const add=(e,k,o,late)=>{const a=e.animate(k,{...o,fill:late?'forwards':'both'});all.push(a);return a};
 partOne(g,add);partTwo(g,add);op.seek=t=>all.forEach(a=>{a.pause();a.currentTime=t});return all}
