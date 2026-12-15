/**
 * How to use each template, in a few short lines a first-time user can follow.
 * `best` shows on the home card; `steps` show in the editor.
 */
export type Guide = { best: [string, string]; steps: [string, string][] };

export const GUIDES: Record<string, Guide> = {
  bento: {
    best: ['Weekly or monthly recaps', 'हफ़्ते या महीने की झलक'],
    steps: [
      ['Pick 4 to 6 photos. The layout changes by itself to fit how many you add.', '4 से 6 फ़ोटो चुनें। जितनी फ़ोटो डालेंगे, लेआउट अपने आप बदल जाएगा।'],
      ['Open Layout to try other bento shapes, spacing and rounded corners.', 'दूसरे बेंटो आकार, दूरी और गोल कोने देखने के लिए लेआउट खोलें।'],
      ['Photo 1 gets the biggest tile, so put your best one first.', 'फ़ोटो 1 को सबसे बड़ा टाइल मिलता है, इसलिए सबसे अच्छी फ़ोटो पहले रखें।'],
    ],
  },
  classic: {
    best: ['Photo collections', 'फ़ोटो कलेक्शन'],
    steps: [
      ['Pick 4, 6 or 9 photos of one event or trip.', 'एक इवेंट या ट्रिप की 4, 6 या 9 फ़ोटो चुनें।'],
      ['Tap Layout to switch between 2 × 2, 2 × 3 and 3 × 3.', '2 × 2, 2 × 3 और 3 × 3 के बीच बदलने के लिए लेआउट पर टैप करें।'],
      ['Write a title and your name or handle for the footer.', 'टाइटल और फ़ुटर के लिए अपना नाम या हैंडल लिखें।'],
    ],
  },
  mosaic: {
    best: ['Trips and big days', 'ट्रिप और ख़ास दिन'],
    steps: [
      ['Pick 5 or 7 photos. Photo 1 becomes the big hero tile.', '5 या 7 फ़ोटो चुनें। फ़ोटो 1 बड़ा हीरो टाइल बनती है।'],
      ['Mix wide and tall photos: the mosaic suits both.', 'चौड़ी और लंबी फ़ोटो मिलाएँ, मोज़ेक दोनों पर अच्छा लगता है।'],
      ['Write a bold title for the top.', 'ऊपर के लिए एक दमदार टाइटल लिखें।'],
    ],
  },
  sidebyside: {
    best: ['Before and after, then and now', 'पहले और बाद में, तब और अब'],
    steps: [
      ['Pick 2 or 3 photos. Two photos make a diptych, three a triptych.', '2 या 3 फ़ोटो चुनें। दो से डिप्टिक, तीन से ट्रिप्टिक बनता है।'],
      ['Use Layout to put them in columns or in rows.', 'लेआउट से उन्हें कॉलम या पंक्तियों में रखें।'],
      ['Write labels split with a slash, like then / now.', 'लेबल स्लैश से अलग करके लिखें, जैसे तब / अब।'],
    ],
  },
  strips: {
    best: ['A day or a trip in order', 'एक दिन या ट्रिप क्रम से'],
    steps: [
      ['Pick 3 or 4 photos, in the order things happened.', '3 या 4 फ़ोटो चुनें, उसी क्रम में जिसमें सब हुआ।'],
      ['Wide photos fit the bands best.', 'चौड़ी फ़ोटो पट्टियों में सबसे अच्छी लगती हैं।'],
      ['Add the date and a short title.', 'तारीख़ और एक छोटा टाइटल डालें।'],
    ],
  },
  magrid: {
    best: ['Your own magazine page', 'आपका अपना मैगज़ीन पेज'],
    steps: [
      ['Photo 1 is the big hero: use your strongest picture.', 'फ़ोटो 1 बड़ी हीरो फ़ोटो है, अपनी सबसे दमदार फ़ोटो रखें।'],
      ['Choose Hero + 2 or Hero + 3 in Layout.', 'लेआउट में हीरो + 2 या हीरो + 3 चुनें।'],
      ['Write a short headline and an issue line.', 'एक छोटी हेडलाइन और इश्यू लाइन लिखें।'],
    ],
  },
  scatter: {
    best: ['Friends and memories', 'दोस्त और यादें'],
    steps: [
      ['Pick 3 to 5 photos. The first one lies on top.', '3 से 5 फ़ोटो चुनें। पहली फ़ोटो सबसे ऊपर रहती है।'],
      ['Use Layout to change how many prints there are, and Border for thicker edges.', 'प्रिंट की गिनती बदलने के लिए लेआउट और मोटे किनारे के लिए बॉर्डर इस्तेमाल करें।'],
      ['Write a handwritten caption.', 'हाथ से लिखा कैप्शन लिखें।'],
    ],
  },
  puzzle: {
    best: ['A big picture on your profile', 'आपकी प्रोफ़ाइल पर एक बड़ी तस्वीर'],
    steps: [
      ['Pick one photo. It is cut into tiles that line up on your Instagram profile.', 'एक फ़ोटो चुनें। वह टाइल में कटती है जो आपकी Instagram प्रोफ़ाइल पर जुड़ी दिखती हैं।'],
      ['Choose 3, 6 or 9 posts in Layout, and tap Profile view to preview it.', 'लेआउट में 3, 6 या 9 पोस्ट चुनें, और देखने के लिए प्रोफ़ाइल व्यू पर टैप करें।'],
      ['Post the tiles in order: post 1 first, post 2 next, and so on. The last one lands top-left.', 'टाइल क्रम से पोस्ट करें: पहले पोस्ट 1, फिर पोस्ट 2, और ऐसे ही आगे। आख़िरी पोस्ट सबसे ऊपर बाएँ आती है।'],
    ],
  },
  puzzlemix: {
    best: ['A profile grid with variety', 'अलग-अलग तरह की प्रोफ़ाइल ग्रिड'],
    steps: [
      ['Pick up to 5 photos. Photo 1 spreads over a big 2 × 2 block.', '5 फ़ोटो तक चुनें। फ़ोटो 1 बड़े 2 × 2 ब्लॉक पर फैलती है।'],
      ['Write the words for the colour tile.', 'रंगीन टाइल के लिए शब्द लिखें।'],
      ['Post the tiles in order: post 1 first. The last post lands top-left.', 'टाइल क्रम से पोस्ट करें: पहले पोस्ट 1। आख़िरी पोस्ट सबसे ऊपर बाएँ आती है।'],
    ],
  },
  shoreline: {
    best: ['Trips and beach days', 'ट्रिप और बीच के दिन'],
    steps: [
      ['Photo 1 runs across the first slides: pick a wide view. Photos 2 to 4 are the small prints on the joins.', 'फ़ोटो 1 पहली स्लाइडों पर फैलती है: चौड़ा नज़ारा चुनें। फ़ोटो 2 से 4 जोड़ पर लगे छोटे प्रिंट हैं।'],
      ['Use Layout for 3, 4 or 5 slides. The last photo goes in the frame on the last slide.', 'लेआउट से 3, 4 या 5 स्लाइड चुनें। आख़िरी फ़ोटो आख़िरी स्लाइड के फ़्रेम में जाती है।'],
      ['Post all slides together: the photos cross the lines on purpose and join up.', 'सारी स्लाइड एक साथ पोस्ट करें: फ़ोटो लाइनों के पार जाती हैं और जुड़ जाती हैं।'],
    ],
  },
  frames: {
    best: ['A tidy gallery of moments', 'पलों की सजी हुई गैलरी'],
    steps: [
      ['Pick 4 or 5 photos: one for each slide, and one wide photo that lies across the last join.', '4 या 5 फ़ोटो चुनें: हर स्लाइड के लिए एक, और एक चौड़ी फ़ोटो जो आख़िरी जोड़ पर रहती है।'],
      ['Layout changes the backdrop: your first photo big, plain paper, or blurred.', 'लेआउट से बैकग्राउंड बदलता है: पहली फ़ोटो बड़ी, सादा काग़ज़, या ब्लर।'],
      ['Use Border to make the white frames thicker.', 'सफ़ेद फ़्रेम मोटे करने के लिए बॉर्डर इस्तेमाल करें।'],
    ],
  },
  gridrun: {
    best: ['A grid, then one big view', 'पहले ग्रिड, फिर एक बड़ा नज़ारा'],
    steps: [
      ['Pick 5 or 6 photos: a few for the grid, then a wide one and one small print that sits on the join.', '5 या 6 फ़ोटो चुनें: ग्रिड के लिए कुछ, फिर एक चौड़ी और जोड़ पर रखने के लिए एक छोटी प्रिंट।'],
      ['Open Layout to put the grid first or last, and to change spacing and corners.', 'ग्रिड को पहले या आख़िर में रखने, और दूरी व कोने बदलने के लिए लेआउट खोलें।'],
      ['Write a short headline. It sits on the wide photo.', 'एक छोटी हेडलाइन लिखें। वह चौड़ी फ़ोटो पर रहती है।'],
    ],
  },
  cutouts: {
    best: ['Portraits and main-character posts', 'पोर्ट्रेट और मेन कैरेक्टर पोस्ट'],
    steps: [
      ['Photo 1 is the background across every slide. The other photos are tall cut-outs: portraits work best.', 'फ़ोटो 1 हर स्लाइड के पीछे का बैकग्राउंड है। बाक़ी फ़ोटो लंबे कट-आउट हैं: पोर्ट्रेट सबसे अच्छे लगते हैं।'],
      ['Some cut-outs sit across the joins on purpose: they link the slides when people swipe.', 'कुछ कट-आउट जानबूझकर जोड़ पर रखे हैं: स्वाइप करने पर स्लाइड जुड़ी लगती हैं।'],
      ['Use Layout for 2 or 3 slides.', 'लेआउट से 2 या 3 स्लाइड चुनें।'],
    ],
  },
  dumpgrid: {
    best: ['Photo dumps', 'फ़ोटो डंप'],
    steps: [
      ['Pick 7 photos from one trip, week or night out.', 'एक ट्रिप, हफ़्ते या पार्टी की 7 फ़ोटो चुनें।'],
      ['Put your favourite first: it gets the biggest spot.', 'सबसे पसंदीदा फ़ोटो पहले रखें, उसे सबसे बड़ी जगह मिलती है।'],
      ['Post both slides together. When people swipe, the photos join up.', 'दोनों स्लाइड एक साथ पोस्ट करें। स्वाइप करने पर फ़ोटो जुड़ी दिखती हैं।'],
    ],
  },
  scrapbook: {
    best: ['Trips with friends', 'दोस्तों के साथ ट्रिप'],
    steps: [
      ['Pick 6 photos. Candid ones look best here.', '6 फ़ोटो चुनें। बिना पोज़ वाली फ़ोटो सबसे अच्छी लगती हैं।'],
      ['Write three tiny notes, like you would in a diary.', 'डायरी की तरह तीन छोटे नोट लिखें।'],
      ['Post all 3 slides as one carousel.', 'तीनों स्लाइड एक कैरोसेल में पोस्ट करें।'],
    ],
  },
  editorial: {
    best: ['Your year, magazine style', 'आपका साल, मैगज़ीन स्टाइल'],
    steps: [
      ['Photo 1 is the cover: use a portrait with space above your head.', 'फ़ोटो 1 कवर है: ऐसी फ़ोटो लें जिसमें सिर के ऊपर जगह हो।'],
      ['Write one big quote about your year.', 'अपने साल के बारे में एक बड़ा कोट लिखें।'],
      ['Give your magazine a name: your own, or a mood.', 'मैगज़ीन को नाम दें: अपना, या कोई मूड।'],
    ],
  },
  monthrecap: {
    best: ['Monthly recap', 'महीने का रीकैप'],
    steps: [
      ['Pick one photo for each week, then your two favourites.', 'हर हफ़्ते की एक फ़ोटो चुनें, फिर दो सबसे पसंदीदा।'],
      ['Change the month and year in Text.', 'टेक्स्ट में महीना और साल बदलें।'],
      ['Post at the end of the month as a carousel.', 'महीने के आख़िर में कैरोसेल की तरह पोस्ट करें।'],
    ],
  },
  booth: {
    best: ['Selfies with your people', 'अपनों के साथ सेल्फ़ी'],
    steps: [
      ['Pick 4 photos taken one after another: funny faces work great.', 'एक के बाद एक ली गई 4 फ़ोटो चुनें: मज़ेदार चेहरे बढ़िया लगते हैं।'],
      ['Write a short handwritten line.', 'हाथ से लिखी जैसी एक छोटी लाइन लिखें।'],
      ['Pick a pastel colour, or black for night photos.', 'हल्का रंग चुनें, या रात की फ़ोटो के लिए काला।'],
    ],
  },
  dayinlife: {
    best: ['A day, hour by hour', 'एक दिन, घंटे-घंटे'],
    steps: [
      ['Pick 5 photos from one day, in order.', 'एक दिन की 5 फ़ोटो क्रम से चुनें।'],
      ['In Text, set a time and a few words for each.', 'टेक्स्ट में हर फ़ोटो का समय और कुछ शब्द लिखें।'],
      ['Save as video: the day plays out moment by moment.', 'वीडियो सेव करें: दिन पल-पल चलता है।'],
    ],
  },
  bestie: {
    best: ['Best friend posts', 'बेस्ट फ़्रेंड पोस्ट'],
    steps: [
      ['Photo 1 is one of you, photo 2 the other (or both together).', 'फ़ोटो 1 एक की, फ़ोटो 2 दूसरे की (या दोनों साथ)।'],
      ['Write both names and since when.', 'दोनों के नाम और कब से, लिखें।'],
      ['Perfect for their birthday or friendship day.', 'उनके जन्मदिन या फ़्रेंडशिप डे के लिए बढ़िया।'],
    ],
  },
  polaroidwall: {
    best: ['Many small memories', 'कई छोटी यादें'],
    steps: [
      ['Pick 6 photos. Each one hangs like a polaroid.', '6 फ़ोटो चुनें। हर फ़ोटो पोलरॉइड की तरह टंगती है।'],
      ['Add up to three short captions.', 'तीन तक छोटे कैप्शन जोड़ें।'],
      ['Use the dark colour for evening photos.', 'शाम की फ़ोटो के लिए गहरा रंग लें।'],
    ],
  },
  flashcut: {
    best: ['High-energy Reels', 'तेज़ रील'],
    steps: [
      ['Pick 5 photos. Each one flashes on a beat.', '5 फ़ोटो चुनें। हर फ़ोटो एक बीट पर आती है।'],
      ['Write 5 words, one per photo, then an ending.', '5 शब्द लिखें, हर फ़ोटो के लिए एक, फिर आख़िरी लाइन।'],
      ['Save as video and add a song in Instagram.', 'वीडियो सेव करें और Instagram में गाना जोड़ें।'],
    ],
  },
  dump: {
    best: ['Photo dumps', 'फ़ोटो डंप'],
    steps: [
      ['Pick 4 photos from one week or one place.', 'एक हफ़्ते या एक जगह की 4 फ़ोटो चुनें।'],
      ['Write two short captions for the top photos.', 'ऊपर की दो फ़ोटो के लिए छोटे कैप्शन लिखें।'],
      ['Change the sticker to your own rating.', 'स्टिकर में अपनी रेटिंग लिखें।'],
    ],
  },
  panorama: {
    best: ['One big view', 'एक बड़ा नज़ारा'],
    steps: [
      ['Photo 1 runs across all 3 slides: a wide landscape works best.', 'फ़ोटो 1 तीनों स्लाइड पर फैली है: चौड़ा नज़ारा सबसे अच्छा।'],
      ['Photo 2 becomes the polaroid on the last slide.', 'फ़ोटो 2 आख़िरी स्लाइड पर पोलरॉइड बनती है।'],
      ['Post all slides together so they join up.', 'सारी स्लाइड एक साथ पोस्ट करें ताकि वे जुड़ जाएँ।'],
    ],
  },
  nowplaying: {
    best: ['Song of the moment', 'इस पल का गाना'],
    steps: [
      ['Pick one photo: it becomes the album cover.', 'एक फ़ोटो चुनें: वह एल्बम कवर बनती है।'],
      ['Write the song, the artist and your favourite line.', 'गाना, कलाकार और पसंदीदा लाइन लिखें।'],
      ['Save as video: the lyric types itself out.', 'वीडियो सेव करें: लाइन ख़ुद टाइप होती है।'],
    ],
  },
  cover: {
    best: ['Main-character moments', 'मेन कैरेक्टर पल'],
    steps: [
      ['Pick a portrait with some empty space at the top.', 'ऐसी फ़ोटो चुनें जिसके ऊपर ख़ाली जगह हो।'],
      ['Change the big word to your mood.', 'बड़े शब्द में अपना मूड लिखें।'],
    ],
  },
  filmroll: {
    best: ['Film-camera feel', 'फ़िल्म कैमरा जैसा'],
    steps: [
      ['Pick 5 photos: each becomes a frame of film.', '5 फ़ोटो चुनें: हर एक फ़िल्म का एक फ़्रेम बनती है।'],
      ['Set the date stamp and roll name.', 'डेट स्टैम्प और रोल का नाम लिखें।'],
      ['Try the Film filter for the full effect.', 'पूरा असर पाने के लिए Film फ़िल्टर आज़माएँ।'],
    ],
  },
  glitch: {
    best: ['Bold announcements', 'बोल्ड ऐलान'],
    steps: [
      ['Pick one strong photo, ideally at night.', 'एक दमदार फ़ोटो चुनें, हो सके तो रात की।'],
      ['Keep the title to one or two words.', 'टाइटल एक-दो शब्द का रखें।'],
      ['Save as video to see the glitches move.', 'ग्लिच चलते देखने के लिए वीडियो सेव करें।'],
    ],
  },
  ticket: {
    best: ['Trip announcements', 'ट्रिप का ऐलान'],
    steps: [
      ['Photo 1 goes on the ticket, photo 2 behind it.', 'फ़ोटो 1 टिकट पर, फ़ोटो 2 पीछे जाती है।'],
      ['Change the place, airport codes and your names.', 'जगह, एयरपोर्ट कोड और नाम बदलें।'],
    ],
  },
  moodboard: {
    best: ['Aesthetic mood', 'एस्थेटिक मूड'],
    steps: [
      ['Pick 4 photos with the same feeling or colours.', 'एक जैसे मूड या रंग की 4 फ़ोटो चुनें।'],
      ['The colour swatches come from your first photo.', 'रंग अपने-आप पहली फ़ोटो से आते हैं।'],
      ['Write two words that sum up the mood.', 'मूड बताने वाले दो शब्द लिखें।'],
    ],
  },
  journal: {
    best: ['Weekend getaways', 'वीकेंड ट्रिप'],
    steps: [
      ['Pick 3 photos in the order things happened.', '3 फ़ोटो उसी क्रम में चुनें जैसे हुआ।'],
      ['Write a title and one short note per photo.', 'टाइटल और हर फ़ोटो के लिए एक छोटा नोट लिखें।'],
    ],
  },
  countdown: {
    best: ['Big reveals', 'बड़ा खुलासा'],
    steps: [
      ['Pick the photo you want to reveal.', 'जो फ़ोटो दिखानी है, उसे चुनें।'],
      ['Write what is being revealed.', 'क्या दिखा रहे हैं, वह लिखें।'],
      ['Save as video: 3, 2, 1, then confetti.', 'वीडियो सेव करें: 3, 2, 1, फिर कंफ़ेटी।'],
    ],
  },
  filmstrip: {
    best: ['Little everyday things', 'रोज़ की छोटी चीज़ें'],
    steps: [
      ['Pick 4 photos: they roll past like film.', '4 फ़ोटो चुनें: वे फ़िल्म की तरह चलती हैं।'],
      ['Write a soft title at the bottom.', 'नीचे एक प्यारा-सा टाइटल लिखें।'],
    ],
  },
  chrome: {
    best: ['Y2K, party, birthday', 'Y2K, पार्टी, जन्मदिन'],
    steps: [
      ['Pick a portrait: it sits in the arch.', 'एक पोर्ट्रेट चुनें: वह मेहराब में आती है।'],
      ['Keep the title short: three to six letters look best.', 'टाइटल छोटा रखें: तीन से छह अक्षर सबसे अच्छे।'],
    ],
  },
  recap: {
    best: ['Year in numbers', 'साल, आँकड़ों में'],
    steps: [
      ['Pick 3 photos from the year.', 'साल की 3 फ़ोटो चुनें।'],
      ['Change the stats to your own numbers.', 'आँकड़े अपने हिसाब से बदलें।'],
    ],
  },
  birthday: {
    best: ['Birthday wishes', 'जन्मदिन की बधाई'],
    steps: [
      ['Pick one photo of the birthday person.', 'जिसका जन्मदिन है, उसकी एक फ़ोटो चुनें।'],
      ['Change the number, name and note.', 'नंबर, नाम और नोट बदलें।'],
    ],
  },
  frame: {
    best: ['One beautiful photo', 'एक ख़ूबसूरत फ़ोटो'],
    steps: [
      ['Pick your single best photo.', 'अपनी सबसे अच्छी एक फ़ोटो चुनें।'],
      ['Write where it was taken.', 'फ़ोटो कहाँ ली थी, लिखें।'],
    ],
  },
  split: {
    best: ['Then and now', 'तब और अब'],
    steps: [
      ['Photo 1 is the old one, photo 2 the new one.', 'फ़ोटो 1 पुरानी, फ़ोटो 2 नई।'],
      ['Set the two years and a line for the middle.', 'दोनों साल और बीच की लाइन लिखें।'],
    ],
  },
  drop: {
    best: ['Selling one product', 'एक प्रोडक्ट बेचना'],
    steps: [
      ['Photo 1 is the product, photo 2 it in use.', 'फ़ोटो 1 प्रोडक्ट, फ़ोटो 2 इस्तेमाल होते हुए।'],
      ['Add the price and how to order.', 'दाम और ऑर्डर का तरीका लिखें।'],
    ],
  },
  catalogue: {
    best: ['Selling with details', 'डिटेल के साथ बेचना'],
    steps: [
      ['Pick 3 product photos.', 'प्रोडक्ट की 3 फ़ोटो चुनें।'],
      ['Fill in details, price and the 3 order steps.', 'डिटेल, दाम और ऑर्डर के 3 स्टेप भरें।'],
    ],
  },
  'w0-dump': {
    best: ['A month or trip in photos', 'फ़ोटो में एक महीना या ट्रिप'],
    steps: [
      ['Pick your photos: slides are added to fit them (up to 10 slides). They are numbered 1, 2, 3… across the post.', 'अपनी फ़ोटो चुनें: उनके हिसाब से स्लाइड जुड़ती हैं (10 तक)। पोस्ट में उन पर 1, 2, 3… नंबर लगते हैं।'],
      ['Photo 1 is the cover, so put your best one first.', 'फ़ोटो 1 कवर बनती है, इसलिए सबसे अच्छी फ़ोटो पहले रखें।'],
      ['Tap + under the preview for another page, or Remove slide to take one out. Your photos are kept.', 'एक और पेज के लिए प्रीव्यू के नीचे + दबाएँ, या किसी को हटाने के लिए स्लाइड हटाएँ। आपकी फ़ोटो बची रहती हैं।'],
      ['The last slide asks friends to comment their favourite number.', 'आख़िरी स्लाइड दोस्तों से उनका फ़ेवरेट नंबर कमेंट करने को कहती है।'],
    ],
  },
  'w0-wrapped': {
    best: ['Your year in 5 slides', '5 स्लाइड में आपका साल'],
    steps: [
      ['Pick 4 photos. Photo 1 goes on the CD on the cover.', '4 फ़ोटो चुनें। फ़ोटो 1 कवर की सीडी पर लगती है।'],
      ['Open Text: set your big number, top 3 moments and word of the year.', 'टेक्स्ट खोलें: बड़ा नंबर, टॉप 3 पल और साल का शब्द लिखें।'],
      ['The last slide asks for a comment: change the question if you like.', 'आख़िरी स्लाइड कमेंट माँगती है: चाहें तो सवाल बदल दें।'],
    ],
  },
  'w0-tips': {
    best: ['Tips and how-tos for creators', 'क्रिएटर्स के लिए टिप्स'],
    steps: [
      ['Add one photo: your face or logo, for the cover and the follow card.', 'एक फ़ोटो जोड़ें: आपका चेहरा या लोगो, कवर और फ़ॉलो कार्ड के लिए।'],
      ['Open Text: write the cover statement and your tips. Add your @handle if you like.', 'टेक्स्ट खोलें: कवर की बात और अपनी टिप्स लिखें। चाहें तो अपना @हैंडल जोड़ें।'],
      ['Tap + under the preview for more tips (up to 8), or Remove slide for fewer.', 'ज़्यादा टिप्स (8 तक) के लिए प्रीव्यू के नीचे + दबाएँ, या कम के लिए स्लाइड हटाएँ।'],
      ['Pick your brand colour in Colour.', 'रंग में अपना ब्रांड कलर चुनें।'],
    ],
  },
};
