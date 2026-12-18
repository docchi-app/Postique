// Abeer: grey photo, a gulaal bloom reveals colour. Canvas 2D only.
const AB_P='../../../../../public/samples/full/';
const AB_SHOTS=[
 {img:'holi-colour.e0d336',c:'#E8288C',dev:'गुलाबी',en:'GULAABI · PINK',cx:.30,cy:.70,fx:.5},
 {img:'friends-dhaba.ad410b',c:'#F2B705',dev:'पीला',en:'PEELA · YELLOW',cx:.72,cy:.66,fx:.5},
 {img:'friends-two-now.4f704b',c:'#2F5BD3',dev:'नीला',en:'NEELA · BLUE',cx:.40,cy:.74,fx:.5},
 {img:'friends-sunset-backs.8089bf',c:'#1FA36B',dev:'हरा',en:'HARA · GREEN',cx:.62,cy:.70,fx:.55},
];
function abLoad(){return Promise.all(AB_SHOTS.map(s=>new Promise(r=>{const i=new Image();i.onload=()=>{s.im=i;r()};i.src=AB_P+s.img+'.jpg'})))}
function abCover(c,im,W,H,fx){const sc=Math.max(W/im.width,H/im.height)*1.04;const w=im.width*sc,h=im.height*sc;c.drawImage(im,(W-w)*fx,(H-h)/2,w,h)}
function abRand(n){const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)}
function abBlob(c,cx,cy,R,s){c.beginPath();for(let a=0;a<=Math.PI*2+0.01;a+=0.04){
  const r=R*(1+0.16*Math.sin(3*a+s)+0.09*Math.sin(5*a+2.1*s)+0.05*Math.sin(11*a+s*3));
  const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r*0.92;a?c.lineTo(x,y):c.moveTo(x,y)}c.closePath()}
function hexA(h,a){const n=parseInt(h.slice(1),16);return `rgba(${n>>16},${n>>8&255},${n&255},${a})`}
// p: 0..1 bloom progress (0 = grey, 1 = full colour). drift: 0..1 for grain fade
function abDraw(c,W,H,i,p,drift){
  const s=AB_SHOTS[i],im=s.im;
  c.save();c.filter='grayscale(1) contrast(1.06) brightness(1.04)';abCover(c,im,W,H,s.fx);c.restore();
  if(p<=0)return;
  const cx=s.cx*W,cy=s.cy*H,Rmax=Math.hypot(W,H)*0.85,R=Rmax*(1-Math.pow(1-p,2));
  const k=W/1080;
  const m=document.createElement('canvas');m.width=W;m.height=H;const mc=m.getContext('2d');
  mc.filter=`blur(${18*k}px)`;mc.fillStyle='#000';abBlob(mc,cx,cy,R,i*1.7);mc.fill();mc.filter='none';
  mc.globalCompositeOperation='source-in';mc.filter='saturate(1.12) contrast(1.03)';abCover(mc,im,W,H,s.fx);
  c.drawImage(m,0,0);
  // pigment wash at the rim (strong while blooming, fades after)
  const wash=(1-p)*0.42+0.06*(1-drift);
  if(wash>0.01){c.save();abBlob(c,cx,cy,R*1.02,i*1.7);c.clip();
    const g=c.createRadialGradient(cx,cy,R*0.55,cx,cy,R*1.05);g.addColorStop(0,hexA(s.c,0));g.addColorStop(1,hexA(s.c,wash));
    c.globalCompositeOperation='source-over';c.fillStyle=g;c.fillRect(0,0,W,H);c.restore();}
  // powder grains drifting outward around the rim
  const ga=Math.max(0,(1-drift))*(p<1?1:0.8);
  if(ga>0.01){c.save();c.globalCompositeOperation='source-over';
    for(let n=0;n<1400;n++){const a=abRand(n+i*1000)*Math.PI*2,rr=R*(0.86+abRand(n*3.3+i)*0.42)+drift*60*k*abRand(n*7.1);
      const x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr*0.92-drift*40*k*abRand(n*1.9);
      if(x<-10||y<-10||x>W+10||y>H+10)continue;
      const sz=(0.8+abRand(n*5.7)*2.6)*k;c.fillStyle=hexA(s.c,ga*(0.25+0.6*abRand(n*9.2)));
      c.beginPath();c.arc(x,y,sz,0,7);c.fill()}
    c.restore();}
}

// end frame: all four colours return as soft pigment clouds at the edges (centre stays clear for the line)
const AB_END=[[.0,.12,0],[1.0,.2,1],[.0,.66,2],[1.0,.74,3]];
function abEnd(c,W,H,q){ // q: 0..1 per-cloud stagger handled by caller via array
  const k=W/1080;
  AB_END.forEach(([x,y,ci],n)=>{const a=q[n];if(a<=0)return;const col=AB_SHOTS[ci].c,R=W*0.42*(0.6+0.4*a);
    c.save();c.filter=`blur(${26*k}px)`;abBlob(c,x*W,y*H,R,n*2.3);const g=c.createRadialGradient(x*W,y*H,0,x*W,y*H,R*1.1);
    g.addColorStop(0,hexA(col,0.55*a));g.addColorStop(.7,hexA(col,0.3*a));g.addColorStop(1,hexA(col,0));c.fillStyle=g;c.fill();c.restore();
    c.save();for(let m=0;m<260;m++){const an=abRand(m+n*77)*6.283,rr=R*(0.7+abRand(m*2.7+n)*0.6);
      c.fillStyle=hexA(col,a*(0.3+0.6*abRand(m*4.1)));c.beginPath();c.arc(x*W+Math.cos(an)*rr,y*H+Math.sin(an)*rr,(0.8+abRand(m*6.3)*2.4)*k,0,7);c.fill()}c.restore();});
}

// soft bottom scrim so the end type sits on calm ground
function abScrim(c,W,H,a){if(a<=0)return;const g=c.createLinearGradient(0,H*.56,0,H);g.addColorStop(0,'rgba(24,14,10,0)');g.addColorStop(.45,`rgba(24,14,10,${.62*a})`);g.addColorStop(1,`rgba(24,14,10,${.86*a})`);c.fillStyle=g;c.fillRect(0,H*.56,W,H*.44)}
