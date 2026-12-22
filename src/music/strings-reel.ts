/**
 * Words of the editor's Music tool, the sound pill, the save sheet's music lines and the licence notice (music R1, W3b). English and Hindi.
 * The lead folds this into i18n.ts after W3a and W3b have merged. Code outside React reads the language with `mr()`.
 */
import type { Lang } from '../i18n';

const mmss = (s: number) => {
  const t = Math.max(0, Math.floor(s + 1e-6));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};

const en = {
  tool: 'Music',
  addMusic: 'Add music',
  suggestedFor: (name: string) => `Suggested for ${name}`,
  noMusicHint: 'Without music, photos change on a fixed 0.8 s timer.',
  feedOnly: 'Music plays in Reel and Story',
  change: 'Change',
  postiqueBeat: (bpm: number) => (bpm > 0 ? `Postique beat · ${bpm} BPM` : 'Postique beat'),
  yourSong: (bpm: number, guess = false) => (bpm > 0 ? `Your song · ${guess ? '~' : ''}${bpm} BPM` : 'Your song'),
  beatUnclear: (sync: boolean): string => (sync ? 'Beat unclear: cuts follow a guessed beat. Turn off Synced to beat for steady 0.8 s cuts.' : 'Beat unclear: cuts use the fixed 0.8 s timer.'),
  startsAt: (s: number) => `Starts at ${mmss(s)}`,
  planLine: (secs: number, beats: number, sync: boolean) => `${secs.toFixed(1)} s · ${beats} beats${sync ? ' · on the bar' : ''}`,
  lenBeats: (secs: number, beats: number) => `${secs.toFixed(1)} s · ${beats} beats`,
  lenFixed: (secs: number) => `${secs.toFixed(1)} s · fixed cuts`,
  longDisabled: 'Song too short',
  onlyShortFits: (len: number) => `This song is ${mmss(len)}: only Short fits.`,
  dragHint: 'Drag the box to choose the part of the song.',
  sectionLabel: 'Part of the song',
  sectionValue: (s: number) => `Starts at ${mmss(s)}`,
  syncTitle: 'Synced to beat',
  syncOn: 'Cuts land on the beat.',
  syncOff: 'Music plays from the start point; cuts keep the fixed 0.8 s timer.',
  volume: 'Volume',
  muted: 'Muted: the Reel is saved without sound.',
  missing: "This song isn't on this phone any more.",
  loading: 'Loading the song…',
  findingBeat: 'Finding the beat…',
  added: (title: string) => `Added ${title}`,
  play: '♪ Play with music',
  playing: (title: string) => `♪ Playing with ${title}`,
  playingShort: '♪ Playing',
  previewWith: (title: string) => `Playing with ${title}`,
  previewNone: 'No music',
  soundFailed: "Couldn't play the song.",
  // Save sheet
  saveWith: 'with music',
  saveWithout: 'without music',
  saveWithoutNoH264: "without music: this phone can't add music to videos yet",
  // The result card says what happened: made (nothing is kept yet) until Download has worked, then saved.
  madeWith: 'Made with music',
  madeWithSub: (title: string) => `${title} is inside your Reel. Tap Download to keep it, or Share.`,
  madeWithout: 'Made without music',
  savedWith: 'Saved with music',
  savedWithSub: (title: string) => `Your Reel is saved with ${title} inside it.`,
  savedWithout: 'Saved without music',
  whyNoH264: "This phone can't put music into videos yet. Add the song in Instagram when you post.",
  getAppForMusic: 'Get the app for music',
  whyEncoder: 'Something went wrong adding the song.',
  whyOffline: (title: string) => `${title} needs the internet once and could not be loaded. Check your connection and try again.`,
  tryAgain: 'Try again',
  badgeWith: '♪ With music',
  badgeWithout: 'No music',
  needNet: (title: string) => `${title} needs the internet once.`,
  saveWithoutBtn: 'Save without music',
  cancel: 'Cancel',
  silentCopy: 'Also save a silent copy',
  silentCopyFine: 'Instagram may mute some well-known songs.',
  silentMaking: 'Making a silent copy',
  silentDone: 'Silent copy saved',
  slowPhone: (secs: number) => `This phone takes a little longer: about ${secs < 90 ? Math.max(10, Math.round(secs / 5) * 5) + ' s' : Math.round(secs / 60) + ' min'}.`,
  // About
  licences: 'Open-source licences',
  licencesTitle: 'Open-source licences',
  licMediabunny: 'Mediabunny (MPL-2.0): reads and writes the video and audio files.',
  licAac: 'AAC encoder from FFmpeg, licensed under the GNU LGPL v2.1 or later. Postique loads it as a separate file; you can replace it.',
  licMedia3: "Media3 (Apache-2.0), from Google: finishes Reels with music into an MP4 on the phones that can't make H.264 in the browser. App only.",
  licSource: 'Source',
  licText: 'LGPL 2.1 text',
  licCredits: 'Photos and fonts: see Credits.',
  aboutMusic: 'Postique beats download from our website the first time you play them. Your own songs never leave this phone.',
};

const hi: typeof en = {
  tool: 'संगीत',
  addMusic: 'संगीत जोड़ें',
  suggestedFor: (name) => `${name} के लिए सुझाव`,
  noMusicHint: 'बिना संगीत के फ़ोटो हर 0.8 सेकंड में बदलती हैं।',
  feedOnly: 'संगीत रील और स्टोरी में चलता है',
  change: 'बदलें',
  postiqueBeat: (bpm) => (bpm > 0 ? `Postique बीट ∙ ${bpm} BPM` : 'Postique बीट'),
  yourSong: (bpm, guess) => (bpm > 0 ? `आपका गाना ∙ ${guess ? '~' : ''}${bpm} BPM` : 'आपका गाना'),
  beatUnclear: (sync) => (sync ? "बीट साफ़ नहीं: कट अंदाज़े वाली बीट पर लगेंगे। हर 0.8 सेकंड पर कट के लिए 'बीट के साथ' बंद करें।" : 'बीट साफ़ नहीं: कट 0.8 सेकंड के तय समय पर हैं।'),
  startsAt: (s) => `${mmss(s)} से शुरू`,
  planLine: (secs, beats, sync) => `${secs.toFixed(1)} सेकंड ∙ ${beats} बीट${sync ? ' ∙ बार पर' : ''}`,
  lenBeats: (secs, beats) => `${secs.toFixed(1)} सेकंड ∙ ${beats} बीट`,
  lenFixed: (secs) => `${secs.toFixed(1)} सेकंड ∙ तय कट`,
  longDisabled: 'गाना बहुत छोटा है',
  onlyShortFits: (len) => `यह गाना ${mmss(len)} का है: सिर्फ़ छोटी रील आएगी।`,
  dragHint: 'गाने का हिस्सा चुनने के लिए बॉक्स खींचें।',
  sectionLabel: 'गाने का हिस्सा',
  sectionValue: (s) => `${mmss(s)} से शुरू`,
  syncTitle: 'बीट के साथ',
  syncOn: 'कट बीट पर पड़ते हैं।',
  syncOff: 'संगीत शुरुआती जगह से बजता है; कट 0.8 सेकंड के तय समय पर रहते हैं।',
  volume: 'आवाज़',
  muted: 'म्यूट: रील बिना आवाज़ के सेव होगी।',
  missing: 'यह गाना अब इस फ़ोन पर नहीं है।',
  loading: 'गाना खुल रहा है…',
  findingBeat: 'बीट खोज रहे हैं…',
  added: (title) => `${title} जोड़ा गया`,
  play: '♪ संगीत के साथ चलाएँ',
  playing: (title) => `♪ ${title} के साथ चल रहा है`,
  playingShort: '♪ चल रहा है',
  previewWith: (title) => `${title} के साथ चल रहा है`,
  previewNone: 'संगीत नहीं',
  soundFailed: 'गाना नहीं चल सका।',
  saveWith: 'संगीत के साथ',
  saveWithout: 'बिना संगीत',
  saveWithoutNoH264: 'बिना संगीत: यह फ़ोन अभी वीडियो में संगीत नहीं जोड़ सकता',
  madeWith: 'संगीत के साथ बनी',
  madeWithSub: (title) => `${title} आपकी रील के अंदर है। रखने के लिए डाउनलोड दबाएँ, या शेयर करें।`,
  madeWithout: 'बिना संगीत के बनी',
  savedWith: 'संगीत के साथ सेव हुई',
  savedWithSub: (title) => `आपकी रील ${title} के साथ सेव हो गई है।`,
  savedWithout: 'बिना संगीत के सेव हुई',
  whyNoH264: 'यह फ़ोन अभी वीडियो में संगीत नहीं डाल सकता। पोस्ट करते समय Instagram में गाना जोड़ें।',
  getAppForMusic: 'संगीत के लिए ऐप लें',
  whyEncoder: 'गाना जोड़ते समय कुछ गड़बड़ हो गई।',
  whyOffline: (title) => `${title} के लिए एक बार इंटरनेट चाहिए, पर वह लोड नहीं हो सका। कनेक्शन जाँचकर फिर कोशिश करें।`,
  tryAgain: 'फिर कोशिश करें',
  badgeWith: '♪ संगीत के साथ',
  badgeWithout: 'संगीत नहीं',
  needNet: (title) => `${title} के लिए एक बार इंटरनेट चाहिए।`,
  saveWithoutBtn: 'बिना संगीत सेव करें',
  cancel: 'रद्द करें',
  silentCopy: 'बिना आवाज़ की कॉपी भी सेव करें',
  silentCopyFine: 'Instagram जाने-माने गाने म्यूट कर सकता है।',
  silentMaking: 'बिना आवाज़ की कॉपी बन रही है',
  silentDone: 'बिना आवाज़ की कॉपी सेव हुई',
  slowPhone: (secs) => `इस फ़ोन में थोड़ा ज़्यादा समय लगता है: लगभग ${secs < 90 ? Math.max(10, Math.round(secs / 5) * 5) + ' सेकंड' : Math.round(secs / 60) + ' मिनट'}।`,
  licences: 'ओपन-सोर्स लाइसेंस',
  licencesTitle: 'ओपन-सोर्स लाइसेंस',
  licMediabunny: 'Mediabunny (MPL-2.0): वीडियो और ऑडियो फ़ाइलें पढ़ता और लिखता है।',
  licAac: 'FFmpeg का AAC एन्कोडर, GNU LGPL v2.1 या नए के तहत। Postique इसे अलग फ़ाइल के रूप में लोड करता है; आप इसे बदल सकते हैं।',
  licMedia3: 'Media3 (Apache-2.0), Google से: जिन फ़ोन के ब्राउज़र में H.264 नहीं बनता, उनमें संगीत वाली रील को MP4 में बदलता है। सिर्फ़ ऐप में।',
  licSource: 'सोर्स',
  licText: 'LGPL 2.1 पाठ',
  licCredits: 'फ़ोटो और फ़ॉन्ट: क्रेडिट्स देखें।',
  aboutMusic: 'Postique बीट पहली बार बजाने पर हमारी वेबसाइट से डाउनलोड होती हैं। आपके अपने गाने इस फ़ोन से बाहर नहीं जाते।',
};

export const MUSIC_REEL_STRINGS: Record<Lang, typeof en> = { en, hi };
export type MusicReelStrings = typeof en;
export { mmss };

/** The words for the language the app is in now (for code that is not a component). */
export const mr = (): MusicReelStrings => {
  try {
    return localStorage.getItem('postique.lang') === 'hi' ? hi : en;
  } catch {
    return en;
  }
};
