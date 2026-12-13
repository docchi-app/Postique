// Every stack ends with Anek Devanagari, so Hindi text typed into a template still looks good.
export const ANTON = 'Anton, "Anek Devanagari", Impact, sans-serif';
export const SERIF = '"Instrument Serif", "Anek Devanagari", Georgia, serif';
export const HAND = 'Caveat, "Anek Devanagari", cursive';
export const MONO = '"Space Mono", "Anek Devanagari", ui-monospace, monospace';
export const SANS = '"Inter Tight", Geist, "Anek Devanagari", system-ui, sans-serif';

export const f = (weight: string | number, size: number, family: string, italic = false) =>
  `${italic ? 'italic ' : ''}${weight} ${size}px ${family}`;
export const DISPLAY = 'Unbounded, "Anek Devanagari", system-ui, sans-serif';
