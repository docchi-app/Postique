/** Strings for the Creator Look panel, the Words fit meter and the New in / Restock copy (English | Hindi). Slice B owns this file. */
export type Lang = 'en' | 'hi';

export const LOOK_STR = {
  en: {
    look: 'Look',
    style: 'Style',
    size: 'Photo size',
    frame: 'Frame',
    colour: 'Colours',
    elegant: 'Elegant',
    bold: 'Bold',
    fromKit: 'from your kit',
    boldUses: 'Bold uses the brand colour',
    tint: 'Tint',
    mid: 'Mid',
    deep: 'Deep',
    S: 'S',
    M: 'M',
    L: 'L',
    sharperHint: 'Full bleed needs a sharper photo',
    framedSharper: 'Framed to look sharper',
    auto: 'auto',
    frames: {
      bleed: 'Full bleed', scallop: 'Scallop', scallopc: 'Scallop', circle: 'Circle', cameo: 'Cameo', deckle: 'Torn', print: 'Print', stack: 'Stack', ticket: 'Ticket', stamp: 'Stamp',
    } as Record<string, string>,
  },
  hi: {
    look: 'लुक',
    style: 'स्टाइल',
    size: 'फ़ोटो का साइज़',
    frame: 'फ़्रेम',
    colour: 'रंग',
    elegant: 'सादा',
    bold: 'गहरा',
    fromKit: 'आपकी किट से',
    boldUses: 'गहरा में ब्रांड का रंग',
    tint: 'हल्का',
    mid: 'मध्यम',
    deep: 'गहरा',
    S: 'S',
    M: 'M',
    L: 'L',
    sharperHint: 'फ़ुल ब्लीड के लिए साफ़ फ़ोटो चाहिए',
    framedSharper: 'साफ़ दिखने के लिए फ़्रेम किया',
    auto: 'ऑटो',
    frames: {
      bleed: 'फ़ुल', scallop: 'स्कैलप', scallopc: 'स्कैलप', circle: 'गोल', cameo: 'कैमियो', deckle: 'फटा किनारा', print: 'प्रिंट', stack: 'स्टैक', ticket: 'टिकट', stamp: 'स्टैम्प',
    } as Record<string, string>,
  },
};

export const METER_STR = {
  en: { fits: 'Fits', smaller: 'Smaller text', long: 'Too long', over: (n: number) => `${n} word${n === 1 ? '' : 's'} over`, keeps: 'Post keeps the last fit' },
  hi: { fits: 'फ़िट', smaller: 'छोटे अक्षर', long: 'बहुत लंबा', over: (n: number) => `${n} शब्द ज़्यादा`, keeps: 'पोस्ट में आख़िरी फ़िट रहेगा' },
};

/** Words on the posts that are always true (X2): no invented price, date or order line. */
export const COPY_B = {
  en: {
    newThisWeek: 'New this week',
    newIn: 'New in',
    freshToday: 'Fresh today',
    addPrice: 'Add price',
    addName: 'Add the name',
    howToOrder: 'How to order',
    whatsapp: 'Message us on WhatsApp',
    addNumber: 'Add your number',
    addHow: 'Add how to pay',
    addDelivery: 'Add where you deliver',
    orderOn: 'Order on WhatsApp',
    back: 'BACK',
    restockSub: 'Back in stock',
    backInStock: 'BACK IN STOCK',
    left: (n: number) => `${n} LEFT`,
  },
  hi: {
    newThisWeek: 'इस हफ़्ते नया',
    newIn: 'नया',
    freshToday: 'आज ताज़ा',
    addPrice: 'क़ीमत जोड़ें',
    addName: 'नाम जोड़ें',
    howToOrder: 'ऑर्डर कैसे करें',
    whatsapp: 'व्हाट्सऐप पर मैसेज करें',
    addNumber: 'अपना नंबर जोड़ें',
    addHow: 'पेमेंट का तरीक़ा जोड़ें',
    addDelivery: 'डिलीवरी कहाँ तक जोड़ें',
    orderOn: 'व्हाट्सऐप करें',
    back: 'वापस',
    restockSub: 'फिर से स्टॉक में',
    backInStock: 'फिर से स्टॉक में',
    left: (n: number) => `सिर्फ़ ${n} बचे`,
  },
};
