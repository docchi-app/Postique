/* Flow boards: phone PNGs (../<id>.png) at 0.8 with numbered tap rings from taps.json. */
const TAPS = window.TAPS, SC = 0.8;
const ph = (id, cap, o = {}) => {
  const t = (TAPS[id] || []).filter((x) => !o.only || o.only.includes(String(x.n)));
  const w = (o.w || 390) * SC;
  return `<div class="st" style="width:${w}px">${o.tag ? `<div class="outside" style="position:static;margin-bottom:8px">${o.tag}</div>` : ''}<div class="ph2" style="width:${w}px"><img src="../${id}.png">${t.map((x) => `<span class="tap" style="left:${x.x * SC}px;top:${x.y * SC}px"><b>${x.n}</b></span>`).join('')}</div><div class="cap2">${cap}</div></div>`;
};
const ar = '<svg class="arrow" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const strip = (...a) => `<div class="strip">${a.join(ar)}</div>`;
const sum = (...a) => `<div class="sum">${a.map(([b, t]) => `<div><b>${b}</b>${t}</div>`).join('')}</div>`;
const B = [];
B.push(['00-board-1-first-run', `<h1>First run to the aha: <em>7 taps</em> + the name, about 25 s</h1>
<p class="bs">One card on Home, no wizard. Creator → name (kind guessed) → 3 photos → the feed repaints with their name, photos and a colour taken from the photos. No logo, number, price or city is asked yet, and no card shows one: those slots collapse or say “Add your offer”.</p>
<div class="lane">Gulmohar Bakes <span>Pune, English app</span></div>
${strip(ph('01-k1-first-run', '<b>Who’s this for?</b>The song card’s place on Home. Personal keeps Home as it is.'), ph('02-k1-name', '<b>Name, keyboard already up</b>“Bakes” → Food. Their name is on every card behind the keyboard.'), ph('03-k1-photos', '<b>3 photos</b>Cards already carry “Gulmohar Bakes”; photo slots wait.'), ph('04-k1-picker', '<b>Android Photo Picker</b>No gallery permission. Pick 3, Add.'), ph('05-k1-aha', '<b>The aha</b>Same Home, now theirs. Today = New in from their cake. Colour from the photos.'))}
<div class="lane">मेहर स्टूडियो <span>Lucknow, Hindi app, name typed in Devanagari → posts in Hindi</span></div>
${strip(ph('06-k3-first-run', '<b>ये किसके लिए है?</b>Same card, Hindi app.'), ph('07-k3-name', '<b>नाम</b>“स्टूडियो” → ब्यूटी. Devanagari name = Hindi posts.'), ph('08-k3-photos', '<b>3 फ़ोटो</b>Name-only cards, Hindi copy.'), ph('09-k3-picker', '<b>Picker</b>The phone’s own language.'), ph('10-k3-aha', '<b>Aha</b>Henna green from the photos, Hindi everywhere, matras clear.'))}
${sum(['7', 'taps (+ typing the name)'], ['≈25 s', 'on a ₹10K phone'], ['0', 'invented prices, numbers or offers on screen'], ['1', 'card, in place: no wizard screens'])}`]);
B.push(['00-board-2-today-share', `<h1>Today to WhatsApp Status: <em>3 taps</em> the first time, <em>2</em> after</h1>
<p class="bs">The number is asked once, inside Share, where it pays off: the 9:16 Status re-renders with “Order on WhatsApp 98765 43210” before they choose. With two WhatsApps on the phone, the two buttons ARE the choice (no separate toggle), and it is remembered.</p>
${strip(ph('11-k1-today-share', '<b>Share on the Today card</b>Right after the aha.'), ph('12-k1-share-ask', '<b>Asked once</b>Number pad up. “Not now” waits 7 days.'), ph('13-k1-share-which', '<b>Number on the post</b>Pick the WhatsApp that gets Status. Remembered.'), ph('14-wa-status', '<b>Their WhatsApp Business</b>Post opens in Status; caption on the clipboard.', { tag: 'Outside Postique' }), ph('15-k1-share-next', '<b>Every day after</b>Share → WhatsApp Business. No questions.'))}
${sum(['3', 'taps + 10 digits, first time'], ['2', 'taps every day after'], ['+1', 'send tap inside WhatsApp'], ['1', 'question, asked once, never on the post'])}`]);
B.push(['00-board-3-share-into', `<h1>Share → Postique from the Gallery: <em>4 taps</em>, no picker</h1>
<p class="bs">Day 14. The baker shoots today’s cookies, shares the photo to Postique, and gets 3 posts already in her look. The photo can’t tell us what it is, so posts say “Fresh today” until she taps an item from her own price list (optional, +1). Shared photos go to Recent, on the phone only.</p>
${strip(ph('16-gallery-share', '<b>Gallery → Share</b>Android share sheet. Postique.'), ph('17-k1-intake', '<b>Make a post with this photo</b>3 posts, rendered in her kit. Today’s job first.'), ph('18-k1-editor-filled', '<b>Editor, filled</b>Optional: name it from the price list (+1).'), ph('18b-k1-editor-named', '<b>Named</b>Name + price on all 5 slides and the caption.'), ph('19-k1-share-status', '<b>Share → Status</b>Last target leads.'))}
<div class="lane">Same door on the Personal side <span>a Personal-only person shares 5 photos</span></div>
${strip(ph('20-personal-intake', '<b>Personal: dump, beat dump, trip</b>No kit, no labels. (Mock shows template covers; the app shows them with the 5 photos.)'))}
${sum(['4', 'taps Gallery → Status'], ['+1', 'optional: name it from the price list'], ['0', 'pickers or notifications needed'], ['3', 'choices max, first is today’s job'])}`]);
B.push(['00-board-4-look', `<h1>Look sheet on Offer: <em>4 rows</em>, nothing can look broken</h1>
<p class="bs">Only D-A3’s checked presets: Elegant / Bold · photo size S / M / L · the template’s own frames (Offer: scalloped circle, circle, ticket, stamp) · the kit’s 5 colour swatches. All 2,880 combinations passed round2-check. No sliders, no free drag. Choices stick per template per shop.</p>
${strip(ph('21-look-offer-m', '<b>Default: M, scallop, tint</b>Number kisses the ring.'), ph('22-look-offer-l', '<b>Photo size L</b>Text steps down to one line.'), ph('23-look-offer-s', '<b>Photo size S</b>End date joins the kicker.'), ph('24-look-offer-ticket', '<b>Frame: ticket</b>Date on the stub.'), ph('25-look-offer-deep', '<b>Colour: deep</b>Pairs are contrast-checked.'), ph('26-look-offer-bold', '<b>Bold</b>Brand colour ground.'))}
${sum(['4', 'rows, no scrolling at half height'], ['1', 'tap per change'], ['2,880', 'combinations checked by D-A3'], ['0', 'sliders or free resize'])}`]);
B.push(['00-board-5-words', `<h1>Changing words with the keyboard up: <em>no zoom</em></h1>
<p class="bs">The post stays at normal scale above the keyboard, with an outline and a pointer on the line. The input does the reading: the template’s own font, the post’s own line breaks, “line n of m”, and a Fits meter. Slide chips hide while typing. ‹ › step lines; stepping to another slide moves the strip once, never per keystroke.</p>
${strip(ph('27-words-list', '<b>Words</b>3 lines on slide 1. Tap Name.'), ph('28-words-kb-390', '<b>390×844</b>Card 261 px wide. Fits ✓.'), ph('29-words-kb-360x640', '<b>360×640</b>Card 92 px wide: the input carries it.', { w: 360 }), ph('30-words-too-long', '<b>Too long</b>Red meter; the post keeps the last text that fit.'), ph('31-words-price-390', '<b>Price line</b>Outline on the pill.'), ph('32-words-k3-hi', '<b>Hindi</b>Tiro Devanagari in the input, no clipped matras.'))}
${sum(['0', 'zoom or re-centring while typing'], ['+48 px', 'for the card: slide chips hidden'], ['3', 'states: Fits, Too long, (Smaller text)'], ['1', 'font: the post’s own, in the input'])}`]);
B.push(['00-board-6-brand-deal', `<h1>Creator brand deal: <em>@riya.wears</em> × @neel.threads</h1>
<p class="bs">Creators live on the Creator side with shops. “Brand deal” is a chip on Home and the first row of Look: No · Free gift · Paid. The label stays on every slide and frame, and the caption starts “Ad · @neel.threads (free gift)” (kits.md). Paid adds one honest note: Instagram’s own Paid partnership label is theirs to switch on.</p>
${strip(ph('33-c1-home-brand-deal', '<b>Brand deal chip</b>Templates that carry the label.'), ph('34-c1-look-none', '<b>Look: No deal</b>No label, no brand row.'), ph('35-c1-look-free-gift', '<b>Free gift</b>Label on every slide. Brand from Recent.'), ph('36-c1-look-paid', '<b>Paid</b>Label changes; one note about Instagram’s tool.'), ph('37-c1-share', '<b>Share</b>Caption starts with the label. Her last target leads.'))}
${sum(['5', 'taps chip → Instagram post'], ['1', 'tap to switch the label'], ['every', 'slide and frame carries it'], ['0', 'Personal twins of Creator templates'])}`]);
B.push(['00-board-7-personal', `<h1>Personal side: <em>Home as it is today</em> + its own Today card</h1>
<p class="bs">Shot from the running app (main @ b72dce6). The only addition is a Today card under the Personal | Creator control: Fri–Sun “Your week, as a dump”, 1st of the month “Month recap”, a festival ≤7 days away “Festive”, else the newest template. No shop templates, no kit, no twins.</p>
${strip(ph('38-personal-home-today-app', '<b>Today’s app</b>Untouched.'), ph('39-personal-home-today-card', '<b>+ Today card</b>Saturday: Your week, as a dump.'), ph('40-personal-home-today-card-hi', '<b>Hindi</b>आपका हफ़्ता, एक डंप में।'))}
${sum(['1', 'card added, nothing removed'], ['2', 'taps: Pick photos → Add'], ['0', 'Creator templates on this side'])}`]);
B.push(['00-board-8-r11-video', `<h1>Video in a slot <span class="r11">R1.1</span></h1>
<p class="bs">Not in R1 (D-066: R1 photo-only; video in any slot ships in R1.1 with the new APK). One picker for photos and videos; the best moment is picked; drag one fixed-length window, no trim handles; Sound is one row. A post with a video says so in its header and shares as video. Filmstrip frames here are stills: mock only.</p>
${strip(ph('41-r11-picker-video', '<b>Photos and videos</b>Same picker, durations shown.', { tag: 'R1.1' }), ph('42-r11-video-slot', '<b>Video in the Offer circle</b>“Moving post · 8 s video”. Clip panel.', { tag: 'R1.1' }), ph('43-r11-share-video', '<b>Share as video</b>Each target says what it gets.', { tag: 'R1.1' }))}
${sum(['1', 'gesture: drag the window'], ['3', 'sound choices, no sliders'], ['≤2', 'clips playing in preview'])}`]);
document.body.innerHTML = B.map(([id, h]) => `<section class="board" id="${id}">${h}</section>`).join('');
window.BOARDS = B.map((b) => b[0]);
