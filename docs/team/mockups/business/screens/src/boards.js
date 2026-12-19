/* Flow boards: phone shots (../NN.png) at 0.6 scale with numbered tap rings from taps.json. */
const TAPS = window.TAPS;
const SC = 0.6;
function phone(id, tapKey, n, caption) {
  const t = tapKey && (TAPS[id] || []).find((x) => x.k === tapKey);
  return `<div class="st"><div class="ph"><img src="../${id}.png">${t ? `<span class="tap" style="left:${t.x * SC}px;top:${t.y * SC}px"><b>${n}</b></span>` : ''}</div><div class="cap2">${caption}</div></div>`;
}
const arrow = '<svg class="arrow" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const end = (txt) => `<div class="st"><div class="ph" style="background:#1a1a1d;display:grid;place-items:center;text-align:center;padding:24px;color:#a1a1a6;font-size:16px;line-height:23px">${txt}</div><div class="cap2"><b>Outside Postique</b>Their own app, their own send.</div></div>`;
const boards = [];
boards.push(['31-flow-today-5-taps', `<div class="board"><h1>Today: <em>5 taps</em>, about 15–20 s</h1>
  <p class="bs">Morning notification to WhatsApp Status, with a fresh photo. Tapping Share without a photo uses Tue’s photo: 3 taps (notification, Share, Status), with “Using your photo from Tue” under the post.</p>
  <div class="strip">${phone('15-today-notification', 'noti', 1, '<b>Notification</b>≤3 a week. Tap it.')}${arrow}
  ${phone('16-today-editor', 'add', 2, '<b>Editor, filled</b>Slot 1 asks for today’s photo.')}${arrow}
  ${phone('17-today-photo-picker', 'pick', 3, '<b>Android Photo Picker</b>Newest first, no gallery permission.')}${arrow}
  ${phone('18-today-editor-photo-added', 'share', 4, '<b>Photo in</b>Tap Share.')}${arrow}
  ${phone('20-share-k1', 'target', 5, '<b>Share by target</b>Caption copied as it opens.')}${arrow}
  ${end('WhatsApp opens on the Status screen with the post and caption ready.')}</div>
  <div class="sum"><div><b>5</b>taps in Postique</div><div><b>+1</b>send tap in WhatsApp</div><div><b>3</b>taps if they skip the photo</div></div></div>`]);
boards.push(['32-flow-setup', `<div class="board"><h1>Make it yours: <em>about 60 s</em>, every step skippable</h1>
  <p class="bs">13 taps plus typing the name and number, +1 if they tap what they sell. Skipping everything is 2 taps (For my shop, Skip). Logo and photos open the same Photo Picker.</p>
  <div class="strip">${phone('01-first-run', 'shop', 1, '<b>First run</b>For my shop.')}${arrow}
  ${phone('02-setup-1-name', 'next', 2, '<b>Name</b>Type it, Next. (Optional: what they sell.)')}${arrow}
  ${phone('03-setup-2-logo', 'logo', '3–4', '<b>Logo</b>Add logo, pick it.')}${arrow}
  ${phone('04-setup-3-colour', 'next', 5, '<b>Colour</b>From the logo. 4 more swatches.')}${arrow}
  ${phone('05-setup-4-whatsapp', 'next', 6, '<b>WhatsApp</b>Number pad open.')}${arrow}
  ${phone('06-setup-5-photos', 'addphotos', '7–11', '<b>3 photos</b>Add photos, pick 3, Add.')}${arrow}
  ${phone('06b-setup-5-photos-added', 'next', 12, '<b>Photos in</b>The post gets them. Next.')}${arrow}
  ${phone('07-setup-6-done', 'next', 13, '<b>Ready</b>See my posts.')}</div>
  <div class="sum"><div><b>13</b>taps plus typing</div><div><b>+1</b>optional: what they sell</div><div><b>2</b>taps to skip it all</div></div></div>`]);
boards.push(['33-flow-new-post-4-taps', `<div class="board"><h1>A new post from a chip: <em>4 taps</em></h1>
  <p class="bs">Chip, card, Share, target. The words come from the kit’s price lists, and the Status gets its own 9:16 version.</p>
  <div class="strip">${phone('21-home-chips-prices', 'chip', 1, '<b>Home chips</b>Prices.')}${arrow}
  ${phone('21-home-chips-prices', 'pcard', 2, '<b>Card</b>Already in their look.')}${arrow}
  ${phone('29-editor-price-list', 'share', 3, '<b>Editor</b>Filled from the list. Share.')}${arrow}
  ${phone('29b-share-price-list', 'target', 4, '<b>Target</b>Status (2 frames) or Instagram.')}</div></div>`]);
boards.push(['30-aha-before-after', `<div class="cmp"><h1>The aha: same feed, before and after the kit</h1>
  <p class="bs">Day 1, right after setup: their name, logo, colour, number, 3 photos and language in the real templates. No invented price, offer, date or review: those slots ask for them.</p>
  <div class="row4"><div class="col"><div class="ph"><img src="../08-feed-before.png"></div><b>Before</b><span>Business side, no kit</span></div><span class="vs">then</span>
  <div class="col"><div class="ph"><img src="../09-feed-after-k1.png"></div><b>Gulmohar Bakes</b><span>Pune · Hinglish posts</span></div>
  <div class="col"><div class="ph"><img src="../10-feed-after-k2.png"></div><b>Neel Threads</b><span>Jaipur · English</span></div>
  <div class="col"><div class="ph"><img src="../11-feed-after-k3-hi.png"></div><b>Mehr Studio</b><span>Lucknow · Hindi app and posts</span></div></div></div>`]);
document.body.innerHTML = boards.map(([id, h]) => `<div class="phone board-wrap" id="${id}" style="width:auto;height:auto;background:none">${h}</div>`).join('');
window.__ready = true;
