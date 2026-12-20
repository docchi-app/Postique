// Re-shoot the mockups: node docs/team/mockups/r1-fix2/shoot.mjs
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const b = await chromium.launch(); const D=new URL('./', import.meta.url).pathname;
const names={1:'items',2:'words',3:'look',4:'personal-view-pills',5:'share-trust'};
for (const [w,h] of [[360,640],[390,844]]) { const pg = await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:2});
 for (const s of [1,2,3,4,5]) { await pg.goto(`file://${D}mock.html?s=${s}`); await pg.waitForTimeout(400); await pg.screenshot({path:`${D}${s}-${names[s]}-${w}x${h}.png`}); } }
await b.close();
