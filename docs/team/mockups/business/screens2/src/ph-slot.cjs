const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 900, height: 1200 } });
await p.setContent(`<body style="margin:0"><div id="x" style="width:900px;height:1200px;background:linear-gradient(#cdc5b8,#c3bbae);display:grid;place-items:center"><svg width="150" height="150" viewBox="0 0 24 24" fill="none" stroke="#8f877b" stroke-width="1.4" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/></svg></div></body>`);
await p.locator('#x').screenshot({ path: process.argv[2], type: 'jpeg', quality: 90 }); await b.close(); })();
