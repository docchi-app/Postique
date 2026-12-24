/*
 * Strings of builder A's screens (first run, name, photos, aha, Creator Home, Today, Settings kit row). English and Hindi; copy follows
 * design/creator-screens screens2 01–10 and the "Rules kept": only true, neutral lines (X2).
 */
import type { Lang } from '../i18n';
import type { ShopKind } from './colourCore';
import type { JobId } from './contract';

type KindNames = Record<ShopKind, string>;

export type StringsA = {
  whoFor: string;
  personal: string;
  personalSub: string;
  creator: string;
  creatorSub: string;
  nameTitle: string;
  namePlaceholder: string;
  nameGo: string;
  /** "Guessed from “Bakes”. Tap to change." */
  guessed: (word: string) => string;
  guessedNone: string;
  /** The line under the chips once the name is Devanagari. */
  hindiNote: string;
  kinds: KindNames;
  photosTitle: string;
  photosSub: string;
  addPhotos: string;
  later: string;
  edit: string;
  working: string;
  todayWord: string;
  /** "Today · Saturday" */
  todayDay: (day: string) => string;
  todayTitleNoPhoto: string;
  colourLine: string;
  colourChange: string;
  share: string;
  editPost: string;
  addToday: string;
  /** "Using your photo from Tue" */
  skip: string;
  chips: { all: string; today: string; newin: string; offers: string; prices: string; restock: string };
  kitRow: string;
  kitRowSub: (name: string) => string;
  kitSetup: string;
  kitSetupSub: string;
  kitTitle: string;
  fName: string;
  fKind: string;
  fColour: string;
  fColourAuto: string;
  /** The ten colours of the colour sheet, in its order. */
  colourNames: string[];
  fNumber: string;
  fNumberHint: string;
  fNumberUnsaved: string;
  fPhotos: string;
  fPrices: string;
  fPricesNone: string;
  save: string;
  deleteKit: string;
  deleteBody: string;
  deleteYes: string;
  cancel: string;
  avatarAria: string;
  noPhotosYet: string;
  photoFail: string;
  /** Small text button: make a fresh post instead of continuing today's. */
  startNew: string;
  startNewAria: (job: string) => string;
  /** Home cards of the four jobs. */
  jobs: Record<JobId, { name: string; best: string; sub: string }>;
  todayTitles: Record<JobId, string>;
  colourKind: string;
  colourSheet: string;
  colourPhotos: string;
  done: string;
  /** "Using photo from Tue" chip next to Skip */
  using: (d: string) => string;
  previewTitle: string;
  previewOn: string;
  previewOff: string;
  previewNote: string;
  addItem: string;
  deleteList: string;
  newList: string;
  setUpRow: string;
};

const en: StringsA = {
  whoFor: 'Who’s this for?',
  personal: 'Personal',
  personalSub: 'Trips, friends, Reels',
  creator: 'Creator',
  creatorSub: 'Your shop or your page. Your name on every post.',
  nameTitle: 'Your shop or page name',
  namePlaceholder: 'Shop or page name',
  nameGo: 'Next',
  guessed: (w) => `Guessed from “${w}”. Tap to change.`,
  guessedNone: 'Pick what you make or sell. Tap to change.',
  hindiNote: '',
  kinds: { food: 'Food', clothes: 'Clothes', beauty: 'Beauty', jewellery: 'Jewellery', creator: 'Creator', other: 'Other' },
  photosTitle: 'Add 3 photos of what you sell',
  photosSub: 'Your posts start with these. Camera or WhatsApp photos are fine.',
  addPhotos: 'Add photos',
  later: 'Later',
  edit: 'Edit',
  working: 'Making your posts…',
  todayWord: 'Today',
  todayDay: (d) => `Today · ${d}`,
  todayTitleNoPhoto: 'Add today’s photo',
  colourLine: 'Colour from your photos',
  colourChange: 'Change',
  share: 'Share',
  editPost: 'Edit',
  addToday: 'Add today’s photo',
  skip: 'Skip',
  chips: { all: 'All', today: 'Today', newin: 'New in', offers: 'Offers', prices: 'Prices', restock: 'Restock' },
  kitRow: 'Your shop',
  kitRowSub: (n) => n,
  kitSetup: 'Set up your shop',
  kitSetupSub: 'Name and 3 photos, about 25 seconds',
  kitTitle: 'Your shop',
  fName: 'Name',
  fKind: 'Kind',
  fColour: 'Colour',
  fColourAuto: 'From your photos',
  colourNames: ['Rose', 'Red', 'Orange', 'Mustard', 'Olive', 'Green', 'Teal', 'Blue', 'Purple', 'Pink'],
  fNumber: 'WhatsApp number',
  fNumberUnsaved: 'Not saved yet.',
  fNumberHint: 'Optional. Goes on your posts as “Order on WhatsApp”.',
  fPhotos: 'Photos',
  fPrices: 'Price lists',
  fPricesNone: 'None yet',
  save: 'Save',
  deleteKit: 'Delete my shop',
  deleteBody: 'Your name, photos, colour and recent posts are removed from this phone. Posts you saved to your gallery stay there.',
  deleteYes: 'Delete shop',
  cancel: 'Cancel',
  avatarAria: 'Your shop',
  noPhotosYet: 'No photos yet',
  photoFail: 'That photo could not be opened',
  startNew: 'Start new',
  startNewAria: (job) => `Start a new ${job} post`,
  jobs: {
    'cr-newin': { name: 'New in', best: 'Show off what just arrived', sub: '4:5 post · Status' },
    'cr-offer': { name: 'Offer', best: 'An offer, loud and clear', sub: 'Status · Reel · 4:5' },
    'cr-restock': { name: 'Restock', best: 'Back in stock, a few left', sub: 'Status · 4:5' },
    'cr-prices': { name: 'Price list', best: 'Your menu or rate card', sub: '4:5 post · Status' },
    'cr-love': { name: 'Customer love', best: 'Show what customers said', sub: '4:5 post · Status' },
    'cr-ba': { name: 'Before / after', best: 'Show the difference', sub: '4:5 post · Reel' },
    'cr-reel': { name: 'Product reel', best: 'One product, shown off in a Reel', sub: 'Reel · Status' },
    'cr-fest': { name: 'Festival', best: 'Festival wishes with your products', sub: '4:5 post · Status' },
  },
  todayTitles: {
    'cr-newin': 'New in, from your photos',
    'cr-offer': 'An offer post, in your colours',
    'cr-restock': 'A restock post, in your colours',
    'cr-prices': 'Your price list, in your colours',
    'cr-love': 'Kind words from customers, in your colours',
    'cr-ba': 'A before and after, in your colours',
    'cr-reel': 'A product reel, in your colours',
    'cr-fest': 'Festival wishes, in your colours',
  },
  colourKind: 'Colour for your shop',
  colourSheet: 'Your colour',
  colourPhotos: 'From your photos',
  done: 'Done',
  using: (d) => `Using photo from ${d}`,
  previewTitle: 'Creator preview',
  previewOn: 'On',
  previewOff: 'Off',
  previewNote: 'The app restarts to switch. Your photos and drafts stay.',
  addItem: 'Add item',
  deleteList: 'Delete list',
  newList: 'New price list',
  setUpRow: 'Set up your shop: name and 3 photos',
};

const hi: StringsA = {
  whoFor: 'ये किसके लिए है?',
  personal: 'पर्सनल',
  personalSub: 'ट्रिप, दोस्त, रील',
  creator: 'क्रिएटर',
  creatorSub: 'आपकी दुकान या पेज। हर पोस्ट पर आपका नाम।',
  nameTitle: 'दुकान या पेज का नाम',
  namePlaceholder: 'दुकान या पेज का नाम',
  nameGo: 'आगे',
  guessed: (w) => `“${w}” से अंदाज़ा। बदलने के लिए टैप करें।`,
  guessedNone: 'चुनें कि आप क्या बनाते या बेचते हैं। बदलने के लिए टैप करें।',
  hindiNote: 'हिंदी में टाइप किया, तो पोस्ट हिंदी में।',
  kinds: { food: 'खाना', clothes: 'कपड़े', beauty: 'ब्यूटी', jewellery: 'ज्वेलरी', creator: 'क्रिएटर', other: 'कुछ और' },
  photosTitle: 'अपने काम की 3 फ़ोटो जोड़ें',
  photosSub: 'आपकी पोस्ट इन्हीं से बनेंगी। कैमरा या व्हाट्सऐप वाली फ़ोटो भी चलेंगी।',
  addPhotos: 'फ़ोटो जोड़ें',
  later: 'बाद में',
  edit: 'बदलें',
  working: 'आपकी पोस्ट बन रही हैं…',
  todayWord: 'आज',
  todayDay: (d) => `आज · ${d}`,
  todayTitleNoPhoto: 'आज की फ़ोटो जोड़ें',
  colourLine: 'रंग आपकी फ़ोटो से',
  colourChange: 'रंग बदलें',
  share: 'शेयर',
  editPost: 'एडिट करें',
  addToday: 'आज की फ़ोटो जोड़ें',
  skip: 'छोड़ें',
  chips: { all: 'सब', today: 'आज', newin: 'नया', offers: 'ऑफ़र', prices: 'रेट कार्ड', restock: 'रीस्टॉक' },
  kitRow: 'आपकी दुकान',
  kitRowSub: (n) => n,
  kitSetup: 'अपनी दुकान सेट करें',
  kitSetupSub: 'नाम और 3 फ़ोटो, लगभग 25 सेकंड',
  kitTitle: 'आपकी दुकान',
  fName: 'नाम',
  fKind: 'किस तरह की',
  fColour: 'रंग',
  fColourAuto: 'आपकी फ़ोटो से',
  colourNames: ['गुलाबी लाल', 'लाल', 'नारंगी', 'सरसों', 'ऑलिव', 'हरा', 'फ़िरोज़ी', 'नीला', 'बैंगनी', 'गुलाबी'],
  fNumber: 'व्हाट्सऐप नंबर',
  fNumberUnsaved: 'अभी सेव नहीं हुआ।',
  fNumberHint: 'ज़रूरी नहीं। पोस्ट पर “व्हाट्सऐप पर ऑर्डर” के साथ दिखेगा।',
  fPhotos: 'फ़ोटो',
  fPrices: 'रेट लिस्ट',
  fPricesNone: 'अभी कोई नहीं',
  save: 'सेव करें',
  deleteKit: 'मेरी दुकान हटाएँ',
  deleteBody: 'आपका नाम, फ़ोटो, रंग और हाल की पोस्ट इस फ़ोन से हट जाएँगी। गैलरी में सेव की हुई पोस्ट वहीं रहेंगी।',
  deleteYes: 'दुकान हटाएँ',
  cancel: 'रद्द करें',
  avatarAria: 'आपकी दुकान',
  noPhotosYet: 'अभी कोई फ़ोटो नहीं',
  photoFail: 'वह फ़ोटो खुल नहीं सकी',
  startNew: 'नया शुरू करें',
  startNewAria: (job) => `नया ${job} पोस्ट शुरू करें`,
  jobs: {
    'cr-newin': { name: 'नया आया', best: 'अभी आया माल दिखाएँ', sub: '4:5 पोस्ट · स्टेटस' },
    'cr-offer': { name: 'ऑफ़र', best: 'ऑफ़र, साफ़ और बड़ा', sub: 'स्टेटस · रील · 4:5' },
    'cr-restock': { name: 'फिर से आ गया', best: 'माल लौट आया, कुछ ही बचे', sub: 'स्टेटस · 4:5' },
    'cr-prices': { name: 'रेट लिस्ट', best: 'आपका मेन्यू या रेट कार्ड', sub: '4:5 पोस्ट · स्टेटस' },
    'cr-love': { name: 'ग्राहकों का प्यार', best: 'ग्राहकों के शब्द दिखाएँ', sub: '4:5 पोस्ट · स्टेटस' },
    'cr-ba': { name: 'पहले / बाद में', best: 'फ़र्क़ दिखाएँ', sub: '4:5 पोस्ट · रील' },
    'cr-reel': { name: 'प्रोडक्ट रील', best: 'एक प्रोडक्ट, रील में', sub: 'रील · स्टेटस' },
    'cr-fest': { name: 'त्योहार', best: 'त्योहार की शुभकामनाएँ, आपके प्रोडक्ट के साथ', sub: '4:5 पोस्ट · स्टेटस' },
  },
  todayTitles: {
    'cr-newin': 'नया, आपकी फ़ोटो से',
    'cr-offer': 'ऑफ़र पोस्ट, आपके रंग में',
    'cr-restock': 'रीस्टॉक पोस्ट, आपके रंग में',
    'cr-prices': 'आपकी रेट लिस्ट, आपके रंग में',
    'cr-love': 'ग्राहकों के प्यारे शब्द, आपके रंग में',
    'cr-ba': 'पहले और बाद में, आपके रंग में',
    'cr-reel': 'प्रोडक्ट रील, आपके रंग में',
    'cr-fest': 'त्योहार की शुभकामनाएँ, आपके रंग में',
  },
  colourKind: 'रंग आपकी दुकान का',
  colourSheet: 'आपका रंग',
  colourPhotos: 'आपकी फ़ोटो से',
  done: 'हो गया',
  using: (d) => `${d} की फ़ोटो`,
  previewTitle: 'क्रिएटर प्रीव्यू',
  previewOn: 'चालू',
  previewOff: 'बंद',
  previewNote: 'बदलने के लिए ऐप फिर से खुलेगा। आपकी फ़ोटो और ड्राफ़्ट रहेंगे।',
  addItem: 'आइटम जोड़ें',
  deleteList: 'लिस्ट हटाएँ',
  newList: 'नई रेट लिस्ट',
  setUpRow: 'अपनी दुकान सेट करें: नाम और 3 फ़ोटो',
};

export const STRINGS_A: Record<Lang, StringsA> = { en, hi };
