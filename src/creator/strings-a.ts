/*
 * Strings of builder A's screens (first run, name, photos, aha, Creator Home, Today, Settings kit row). English and Hindi; copy follows
 * design/creator-screens screens2 01–10 and the "Rules kept": only true, neutral lines (X2).
 */
import type { Lang } from '../i18n';
import type { ShopKind } from './colourCore';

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
  todayTitle: string;
  todayTitleNoPhoto: string;
  colourLine: string;
  colourChange: string;
  share: string;
  editPost: string;
  addToday: string;
  /** "Using your photo from Tue" */
  usingFrom: (d: string) => string;
  skip: string;
  chips: { all: string; today: string; newin: string; offers: string; prices: string; restock: string };
  forMe: string;
  forMeAria: string;
  kitRow: string;
  kitRowSub: (name: string) => string;
  kitSetup: string;
  kitSetupSub: string;
  kitTitle: string;
  fName: string;
  fKind: string;
  fColour: string;
  fColourAuto: string;
  fColourPick: string;
  fNumber: string;
  fNumberHint: string;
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
  swatch: { tint: string; mid: string; deep: string };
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
  todayTitle: 'New in, from your photos',
  todayTitleNoPhoto: 'Add today’s photo',
  colourLine: 'Colour from your photos',
  colourChange: 'Change',
  share: 'Share',
  editPost: 'Edit',
  addToday: 'Add today’s photo',
  usingFrom: (d) => `Using your photo from ${d}`,
  skip: 'Skip',
  chips: { all: 'All', today: 'Today', newin: 'New in', offers: 'Offers', prices: 'Prices', restock: 'Restock' },
  forMe: 'Not for the shop? For me',
  forMeAria: 'Switch to Personal',
  kitRow: 'Your shop',
  kitRowSub: (n) => n,
  kitSetup: 'Set up your shop',
  kitSetupSub: 'Name and 3 photos, about 25 seconds',
  kitTitle: 'Your shop',
  fName: 'Name',
  fKind: 'Kind',
  fColour: 'Colour',
  fColourAuto: 'From your photos',
  fColourPick: 'Pick a colour',
  fNumber: 'WhatsApp number',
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
  swatch: { tint: 'Light', mid: 'Mid', deep: 'Deep' },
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
  todayTitle: 'नया, आपकी फ़ोटो से',
  todayTitleNoPhoto: 'आज की फ़ोटो जोड़ें',
  colourLine: 'रंग आपकी फ़ोटो से',
  colourChange: 'बदलें',
  share: 'शेयर',
  editPost: 'बदलें',
  addToday: 'आज की फ़ोटो जोड़ें',
  usingFrom: (d) => `${d} की आपकी फ़ोटो`,
  skip: 'छोड़ें',
  chips: { all: 'सब', today: 'आज', newin: 'नया', offers: 'ऑफ़र', prices: 'रेट कार्ड', restock: 'रीस्टॉक' },
  forMe: 'दुकान के लिए नहीं? मेरे लिए',
  forMeAria: 'पर्सनल पर जाएँ',
  kitRow: 'आपकी दुकान',
  kitRowSub: (n) => n,
  kitSetup: 'अपनी दुकान सेट करें',
  kitSetupSub: 'नाम और 3 फ़ोटो, लगभग 25 सेकंड',
  kitTitle: 'आपकी दुकान',
  fName: 'नाम',
  fKind: 'किस तरह की',
  fColour: 'रंग',
  fColourAuto: 'आपकी फ़ोटो से',
  fColourPick: 'रंग चुनें',
  fNumber: 'व्हाट्सऐप नंबर',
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
  swatch: { tint: 'हल्का', mid: 'मध्यम', deep: 'गहरा' },
};

export const STRINGS_A: Record<Lang, StringsA> = { en, hi };
