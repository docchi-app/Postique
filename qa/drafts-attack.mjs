import { launch, home, openCard, addPhotos, readDb, seed, URL_ } from './drafts-lib.mjs';
const F='.a-sheet .fields [data-key]';
const words=async p=>{ if(!(await p.locator(F).first().isVisible().catch(()=>false))) await p.locator('.v2-bar .v2-tool:nth-child(2)').click(); await p.locator(F).first().waitFor(); };
const type=(p,t)=>p.evaluate(([t])=>{const i=document.querySelector('.a-sheet .fields [data-key]');Object.getOwnPropertyDescriptor(Object.getPrototypeOf(i),'value').set.call(i,t);i.dispatchEvent(new Event('input',{bubbles:true}));},[t]);
const reload=async p=>{const n=p.waitForEvent('load');await p.evaluate(()=>void location.reload());await n;await p.waitForSelector('.grid .card');await p.waitForTimeout(900);};
const typeReload=async(p,t)=>{const n=p.waitForEvent('load');await p.evaluate(t=>{const i=document.querySelector('.a-sheet .fields [data-key]');Object.getOwnPropertyDescriptor(Object.getPrototypeOf(i),'value').set.call(i,t);i.dispatchEvent(new Event('input',{bubbles:true}));location.reload();},t);await n;await p.waitForSelector('.grid .card');await p.waitForTimeout(900);};
const ls=p=>p.evaluate(()=>Object.keys(localStorage).filter(k=>/^pq\.(last|gone)/.test(k)).join());
const leaveE=async p=>{for(let i=0;i<5&&await p.locator('.editor.v2').count();i++){await p.goBack();await p.waitForTimeout(900);}};
const T=d=>d.map(x=>x.id.slice(0,8)+':'+(['newer','older','lastwords','base','tabA','tabB','LEFT','after'].filter(w=>x.json.includes(w)).join('+')||'-')).join(' ')||'none';
const hide=p=>p.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'});document.dispatchEvent(new Event('visibilitychange'));});
const show=p=>p.evaluate(()=>{delete document.visibilityState;document.dispatchEvent(new Event('visibilitychange'));});
const remove=async p=>{await p.locator('.dc-m').first().click();await p.locator('.dc-menu [role=menuitem]').first().click();};
const openD=async p=>{await p.locator('.dc-open').first().click();await p.waitForSelector('.editor.v2 .a-sheet');await p.waitForTimeout(800);await words(p);};
const tpl=async p=>{await openCard(p,0);await words(p);await type(p,'base');await p.waitForTimeout(1500);const d=(await readDb(p)).drafts[0];await reload(p);return d;};
const C={
 async deleteTabClosedOtherEdits(p,ctx){await tpl(p);await openD(p);const q=await ctx.newPage();await home(q);await remove(q);await q.waitForTimeout(100);
  await q.close();await p.bringToFront();const g=await ls(p);await type(p,'after');await p.waitForTimeout(1500);const b=T((await readDb(p)).drafts);await p.goto(URL_);await p.waitForTimeout(3000);return `gone mark after tab closed [${g}]; edited in tab 1: ${b}; next visit: ${T((await readDb(p)).drafts)}`;},
 async twoTabsNewerWins(p,ctx){await tpl(p);await openD(p);const q=await ctx.newPage();await home(q);await openD(q);await type(p,'tabA');await p.waitForTimeout(1500);await q.bringToFront();await type(q,'tabB');await q.waitForTimeout(1500);await p.bringToFront();await reload(p);return 'expect tabB: '+T((await readDb(p)).drafts);},
 async twoTabsBothUnsaved(p,ctx){await tpl(p);await openD(p);const q=await ctx.newPage();await home(q);await openD(q);await type(q,'tabB');await q.waitForTimeout(20);await typeReload(p,'tabA');await q.waitForTimeout(1500);await reload(q);return 'last typed=tabA: '+T((await readDb(p)).drafts)+' left['+await ls(p)+']';},
 async undoDeleteThenReload(p){await tpl(p);await remove(p);await p.waitForTimeout(300);await p.getByRole('button',{name:/undo/i}).first().click();await reload(p);return 'expect base: '+T((await readDb(p)).drafts)+' left['+await ls(p)+']';},
 async deleteHideShowUndo(p){await tpl(p);await remove(p);await p.waitForTimeout(200);await hide(p);await p.waitForTimeout(300);await show(p);const u=p.getByRole('button',{name:/undo/i}).first();const vis=await u.isVisible().catch(()=>false);if(vis)await u.click();await p.waitForTimeout(400);return 'undo button still shown='+vis+' after it: '+T((await readDb(p)).drafts);},
 async typeDeleteAtOnce(p){await openCard(p,0);await words(p);await type(p,'lastwords');await hide(p);await show(p);await p.waitForTimeout(1300);const left=await ls(p);await leaveE(p);await remove(p);await reload(p);return 'expect none: '+T((await readDb(p)).drafts)+' leftBefore['+left+'] after['+await ls(p)+']';},
 async changedBackReload(p){await openCard(p,0);await words(p);const o=await p.locator(F).first().inputValue();await type(p,'lastwords');await p.waitForTimeout(1500);await type(p,o);await leaveE(p);await reload(p);return 'expect none: '+T((await readDb(p)).drafts)+' left['+await ls(p)+']';},
 async oldDraftFormat(p){const d=await tpl(p);await seed(p,[{id:'legacy',tplId:d.tplId,updatedAgo:0,photoIds:[]}]);await home(p);await openD(p);await typeReload(p,'lastwords');return 'expect legacy:lastwords: '+T((await readDb(p)).drafts);},
 async clockBack(p){const d=await tpl(p);await seed(p,[{id:d.id,tplId:d.tplId,updatedAgo:-60,photoIds:[],json:d.json}]);await home(p);await openD(p);await typeReload(p,'lastwords');return 'record 1 h in the future, typed+reload: '+T((await readDb(p)).drafts);},
 async goneThenAbortThenEdit(p){const d=await tpl(p);
  await p.evaluate(()=>{localStorage.setItem("pq.gone","{}");});
  // first visit: finishing fails (no room), the draft shows, the person goes on with it; the next visit works
  await p.evaluate(id=>localStorage.setItem('pq.gone',JSON.stringify({[id]:Date.now()})),d.id);await p.evaluate(()=>localStorage.setItem('__fail','1'));
  await reload(p);const a=T((await readDb(p)).drafts);const n=await p.locator('.dc-open').count();if(!n)return 'not listed '+a;
  await openD(p);await type(p,'after');await p.waitForTimeout(1500);const b=T((await readDb(p)).drafts);await p.evaluate(()=>localStorage.removeItem('__fail'));await reload(p);return `after failed finish: ${a}; edited: ${b}; next visit: ${T((await readDb(p)).drafts)}`;},
 async fullTenReload(p){const d=await tpl(p);await seed(p,Array.from({length:9},(_,i)=>({id:'s'+i,tplId:d.tplId,bytes:1000,photoIds:[]})));await home(p);await openCard(p,1);await words(p);await type(p,'lastwords');await p.waitForTimeout(700);const cap=await p.locator('[role=dialog],[role=alertdialog]').count();await reload(p);const x=(await readDb(p)).drafts;return `dialogs ${cap}; drafts ${x.length}, words ${x.some(y=>y.json.includes('lastwords'))}, left[${await ls(p)}]`;},
 async blockedLs(p){await openCard(p,0);await words(p);await type(p,'lastwords');await p.waitForTimeout(1500);await leaveE(p);await remove(p);await p.waitForTimeout(5600);return 'expect none: '+T((await readDb(p)).drafts);},
};
const init={goneThenAbortThenEdit:()=>{if(localStorage.getItem('__fail')){const o=IDBDatabase.prototype.transaction;let first=true;IDBDatabase.prototype.transaction=function(...a){const t=o.apply(this,a);if(first&&a[1]==='readwrite'){first=false;t.abort();}return t;};}},
 blockedLs:()=>{for(const k of ['getItem','setItem','removeItem']){const f=Storage.prototype[k];Storage.prototype[k]=function(a,...r){if(/^pq\.(last|gone)/.test(a))throw new DOMException('no','SecurityError');return f.call(this,a,...r);};}}};
const todo=Object.keys(C).filter(k=>!process.env.ONLY||process.env.ONLY.split(',').includes(k));
await Promise.all([0,1,2].map(async()=>{for(let k=todo.shift();k;k=todo.shift()){const l=await launch({init:init[k]});l.ctx.setDefaultTimeout(7000);let r;try{await home(l.page);r=await C[k](l.page,l.ctx);}catch(e){r='ERR '+String(e).split('\n').slice(0,3).join(' | ');}console.log(k,'=>',r,l.errors.length?'errors: '+l.errors[0]:'');await l.close();}}));
