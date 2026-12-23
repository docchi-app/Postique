import {open,hard,fs} from './lib.mjs';
const [,,port,id,out,o=0,n]=process.argv;const {b,p}=await open(+port);await hard(p);
const u=await p.evaluate(([id,o,n])=>window.qa.shot({id,scale:.75,bodies:n?+n:undefined,use:Array.from({length:40},(_,i)=>'h'+(i*3+ +o)%8)}),[id,o,n]);
fs.writeFileSync(out,Buffer.from(u.split(',')[1],'base64'));await b.close();
