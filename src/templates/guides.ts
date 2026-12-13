/**
 * How to use each template, in a few short lines a first-time user can follow.
 * `best` shows on the home card; `steps` show in the editor.
 */
export type Guide = { best: [string, string]; steps: [string, string][] };

export const GUIDES: Record<string, Guide> = {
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
};
