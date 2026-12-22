/** Strings for the Creator Look panel, the Words fit meter and the New in / Restock copy (English | Hindi). Slice B owns this file. */
export const LOOK_STR = {
  en: {
    style: 'Style',
    size: 'Photo size',
    layout: 'Layout',
    frame: 'Frame',
    colour: 'Colours',
    motion: 'Motion',
    calm: 'Calm',
    lively: 'Lively',
    bold2: 'Bold',
    none: 'None',
    playMotion: 'Play motion',
    stopMotion: 'Stop',
    paper: 'Paper',
    ink: 'Ink',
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
    style: 'स्टाइल',
    size: 'फ़ोटो का साइज़',
    layout: 'लेआउट',
    frame: 'फ़्रेम',
    colour: 'रंग',
    motion: 'मोशन',
    calm: 'शांत',
    lively: 'जोशीला',
    bold2: 'दमदार',
    none: 'कोई नहीं',
    playMotion: 'मोशन चलाएँ',
    stopMotion: 'रोकें',
    paper: 'काग़ज़',
    ink: 'स्याही',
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

/** A middle dot between two words with air on both sides: next to Devanagari a plain " · " sits tight against the next word (Design DA N1). */
export const SEP = ' \u2009·\u2009 ';

export const METER_STR = {
  en: { fits: 'Fits', smaller: 'Smaller text', long: 'Too long', over: (n: number) => `${n} word${n === 1 ? '' : 's'} over` },
  hi: { fits: 'फ़िट', smaller: 'छोटे अक्षर', long: 'बहुत लंबा', over: (n: number) => `${n} शब्द ज़्यादा` },
};

/** Words on the posts that are always true (X2): no invented price, date or order line. */
export const COPY_B = {
  en: {
    newThisWeek: 'New this week',
    newIn: 'New in',
    addPrice: 'Add price',
    howToOrder: 'How to order',
    howToOrderHg: 'Order kaise karein',
    whatsapp: 'Message us on WhatsApp',
    whatsappHg: 'WhatsApp karo',
    addNumber: 'Add your number',
    orderOn: 'Order on WhatsApp',
    back: 'BACK',
    restockSub: 'Back in stock',
    backInStock: 'BACK IN STOCK',
  },
  hi: {
    newThisWeek: 'इस हफ़्ते नया',
    newIn: 'नया डिज़ाइन',
    addPrice: 'क़ीमत जोड़ें',
    howToOrder: 'ऑर्डर कैसे करें',
    howToOrderHg: 'ऑर्डर कैसे करें',
    whatsapp: 'व्हाट्सऐप पर मैसेज करें',
    whatsappHg: 'व्हाट्सऐप पर मैसेज करें',
    addNumber: 'अपना नंबर जोड़ें',
    orderOn: 'व्हाट्सऐप करें',
    back: 'वापस',
    restockSub: 'फिर से स्टॉक में',
    backInStock: 'फिर से स्टॉक में',
  },
};

/** Examples inside an empty Words box where the post shows nothing (in the app's language). */
export const HINT_B = {
  en: { name: 'What is back', price: 'e.g. ₹450 / box', step: 'e.g. Pay by UPI or cash', line: 'A short line' },
  hi: { name: 'क्या वापस आया', price: 'जैसे ₹450 / डिब्बा', step: 'जैसे UPI या नकद', line: 'एक छोटी लाइन' },
};
