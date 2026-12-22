/*
 * Festival table (factory F2, D-094): NAMES AND WORDS ONLY. The checked days, used only to choose the opening greeting (R1 round 5), are in ./festivalDays.ts.
 * No lunar or solar calendar maths: dates vary by year, and a date the app computes is invented data (AC-B5). No date is printed: the person types or picks
 * the order day, and the order line only quotes what they gave.
 * Hindi spellings are for the Design DA to check before the owner sees them.
 */
export type FestivalMotif = 'diya' | 'jharokha' | 'kite';
export type Festival = {
  id: string;
  name: [string, string];
  /** The greeting words (Quick lines of the `greet` field): [English, Hindi]. */
  greet: [string, string];
  motif: FestivalMotif;
  /** The look the festival opens on: a deep ground (evening festivals) or paper. */
  look: 'deep' | 'paper';
};

/** Order of the chips: a fixed list, never sorted by today's date (only the greeting a post opens with follows it). */
export const FESTIVALS: Festival[] = [
  { id: 'diwali', name: ['Diwali', 'दिवाली'], greet: ['Happy Diwali', 'दिवाली की शुभकामनाएँ'], motif: 'diya', look: 'deep' },
  { id: 'dhanteras', name: ['Dhanteras', 'धनतेरस'], greet: ['Happy Dhanteras', 'धनतेरस की शुभकामनाएँ'], motif: 'diya', look: 'deep' },
  { id: 'bhaidooj', name: ['Bhai Dooj', 'भाई दूज'], greet: ['Happy Bhai Dooj', 'भाई दूज की शुभकामनाएँ'], motif: 'diya', look: 'paper' },
  { id: 'navratri', name: ['Navratri', 'नवरात्रि'], greet: ['Happy Navratri', 'नवरात्रि की शुभकामनाएँ'], motif: 'jharokha', look: 'deep' },
  { id: 'durgapuja', name: ['Durga Puja', 'दुर्गा पूजा'], greet: ['Happy Durga Puja', 'दुर्गा पूजा की शुभकामनाएँ'], motif: 'jharokha', look: 'paper' },
  { id: 'holi', name: ['Holi', 'होली'], greet: ['Happy Holi', 'होली की शुभकामनाएँ'], motif: 'kite', look: 'paper' },
  { id: 'eid', name: ['Eid', 'ईद'], greet: ['Eid Mubarak', 'ईद मुबारक'], motif: 'jharokha', look: 'deep' },
  { id: 'rakhi', name: ['Raksha Bandhan', 'रक्षा बंधन'], greet: ['Happy Raksha Bandhan', 'रक्षा बंधन की शुभकामनाएँ'], motif: 'jharokha', look: 'paper' },
  { id: 'ganesh', name: ['Ganesh Chaturthi', 'गणेश चतुर्थी'], greet: ['Ganpati Bappa Morya', 'गणपति बप्पा मोरया'], motif: 'jharokha', look: 'paper' },
  { id: 'sankranti', name: ['Makar Sankranti', 'मकर संक्रांति'], greet: ['Happy Makar Sankranti', 'मकर संक्रांति की शुभकामनाएँ'], motif: 'kite', look: 'paper' },
  { id: 'pongal', name: ['Pongal', 'पोंगल'], greet: ['Happy Pongal', 'पोंगल की शुभकामनाएँ'], motif: 'kite', look: 'paper' },
  { id: 'onam', name: ['Onam', 'ओणम'], greet: ['Happy Onam', 'ओणम की शुभकामनाएँ'], motif: 'jharokha', look: 'paper' },
  { id: 'christmas', name: ['Christmas', 'क्रिसमस'], greet: ['Merry Christmas', 'मेरी क्रिसमस'], motif: 'diya', look: 'deep' },
  { id: 'newyear', name: ['New Year', 'नया साल'], greet: ['Happy New Year', 'नया साल मुबारक'], motif: 'diya', look: 'deep' },
];

export const festivalOf = (id: string) => FESTIVALS.find((f) => f.id === id);
/** The greeting chips of the Words panel, in the post's language (a fixed order). */
export const greetChips = (hi: boolean): string[] => FESTIVALS.map((f) => f.greet[hi ? 1 : 0]);
/** "{festival} orders open till {date}": `date` is the person's own words, nothing computed. Empty date = no line. */
export const orderLine = (f: Festival, date: string, hi: boolean): string => {
  const d = date.trim();
  if (!d) return '';
  return hi ? `${f.name[1]} के ऑर्डर ${d} तक खुले हैं` : `${f.name[0]} orders open till ${d}`;
};
