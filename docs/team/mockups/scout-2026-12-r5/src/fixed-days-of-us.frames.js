// Shared frame builder for fixed-days-of-us (storyboard + video). Frames are 1080x1920.
const S='../../../../../public/samples/full/';
const CSS=`
.fr{position:absolute;top:0;width:1080px;height:1920px;overflow:hidden;background:#120E0F}
.ph{position:absolute;inset:0;background-size:cover;background-position:center}
.kb{transform-origin:50% 45%}
.veil{position:absolute;inset:0;background:linear-gradient(180deg,rgba(16,11,12,.38) 0%,rgba(16,11,12,0) 22%,rgba(16,11,12,0) 46%,rgba(16,11,12,.55) 70%,rgba(16,11,12,.82) 100%)}
.low{position:absolute;left:0;right:0;bottom:0;height:640px;background:linear-gradient(180deg,rgba(16,11,12,0),rgba(16,11,12,.35) 80px)}
.high{position:absolute;left:0;right:0;top:0;height:900px;background:linear-gradient(0deg,rgba(16,11,12,0),rgba(16,11,12,.35) 120px)}
.grain{position:absolute;inset:0;filter:url(#g);opacity:.10;mix-blend-mode:overlay}
.key{position:absolute;inset:48px;border:1.5px solid rgba(246,238,227,.5)}
.meta{position:absolute;top:262px;left:96px;right:96px;display:flex;justify-content:space-between;font-family:'DM Mono',monospace;font-size:30px;letter-spacing:.14em;color:#F6EEE3;opacity:.9;text-shadow:0 1px 12px rgba(0,0,0,.45)}
.num{position:absolute;left:84px;font-family:'Fraunces',serif;font-weight:300;font-variation-settings:'opsz' 144,'SOFT' 0;font-variant-numeric:tabular-nums lining-nums;color:#F6EEE3;line-height:.82;letter-spacing:-.02em}
.word{position:absolute;left:96px;font-family:'Instrument Serif',serif;font-style:italic;font-size:104px;line-height:1;color:#F6EEE3}
.fact{position:absolute;left:100px;font-family:'DM Mono',monospace;font-size:30px;line-height:1.5;letter-spacing:.14em;text-transform:uppercase;color:#F6EEE3;opacity:.82}
.slice{position:absolute;top:0;height:1920px;background-size:cover;background-position:center}
.slab{position:absolute;top:262px;width:356px;text-align:center}.slab span{display:inline-block;padding:10px 16px 9px 20px;background:rgba(16,11,12,.62);font-family:'DM Mono',monospace;font-size:30px;letter-spacing:.2em;color:#F6EEE3}
.blush{color:#E9B8AE}`;
function frames(){return [
`<div class="fr" data-k="days"><div class="ph kb" style="background-image:url(${S}friends-two-now.4f704b.jpg);background-position:44% 50%"></div><div class="veil"></div><div class="low"></div><div class="grain"></div><div class="key"></div>
 <div class="meta"><span>19.10.2023 — 14.02.2027</span><span>I / IV</span></div>
 <div class="num" id="days" style="top:1110px;font-size:330px">1,214</div>
 <div class="word" style="top:1400px">days of us</div>
 <div class="fact" style="top:1540px">and not one of them boring</div></div>`,
`<div class="fr" data-k="chai"><div class="ph kb" style="background-image:url(${S}kulhad-chai.8d6dc6.jpg);background-position:50% 50%"></div><div class="high"></div><div class="grain"></div><div class="key"></div>
 <div class="meta"><span>BY THE NUMBERS</span><span>II / IV</span></div>
 <div class="num" style="top:350px;font-size:330px">412</div>
 <div class="word" style="top:640px">chais</div>
 <div class="fact" style="top:778px">kulhad, cutting, and one<br>awful station chai</div></div>`,
`<div class="fr" data-k="cities">
 <div class="slice ph kb" style="left:0;width:356px;background-image:url(${S}jaipur-gate.60a57b.jpg)"></div>
 <div class="slice ph kb" style="left:362px;width:356px;background-image:url(${S}monsoon-rain.7db5cd.jpg)"></div>
 <div class="slice ph kb" style="left:724px;width:356px;background-image:url(${S}mumbai-seaface.8f932a.jpg);background-position:50% 30%"></div>
 <div class="veil"></div><div class="low"></div><div class="grain"></div><div class="key"></div>
 <div class="slab" style="left:0"><span>JAIPUR</span></div><div class="slab" style="left:362px"><span>DELHI</span></div><div class="slab" style="left:724px"><span>MUMBAI</span></div>
 <div class="num" style="top:1110px;font-size:330px">3</div>
 <div class="word" style="top:1400px">cities</div>
 <div class="fact" style="top:1540px">one suitcase,<br>zero complaints</div></div>`,
`<div class="fr" data-k="you"><div class="ph kb" style="background-image:url(${S}silhouette-window.94aaad.jpg);background-size:auto 150%;background-position:58% 0%"></div><div class="veil"></div><div class="low"></div><div class="grain"></div><div class="key"></div>
 <div class="meta"><span>14.02.2027</span><span>IV / IV</span></div>
 <div class="num" id="one" style="top:1110px;font-size:330px">1</div>
 <div class="word" id="w1" style="top:1400px">bad haircut.</div>
 <div class="word blush" id="w2" style="top:1400px;opacity:0">of you.</div>
 <div class="fact" id="f4" style="top:1540px;opacity:0">1 bad haircut, long forgiven</div></div>`];}
