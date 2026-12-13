import { styledFont, type Role } from '../engine/typestyle';

// Every stack ends with Anek Devanagari, so Hindi text typed into a template still looks good.
export const ANTON = 'Anton, "Anek Devanagari", Impact, sans-serif';
export const SERIF = '"Instrument Serif", "Anek Devanagari", Georgia, serif';
export const HAND = 'Caveat, "Anek Devanagari", cursive';
export const MONO = '"Space Mono", "Anek Devanagari", ui-monospace, monospace';
export const SANS = '"Inter Tight", Geist, "Anek Devanagari", system-ui, sans-serif';
export const DISPLAY = 'Unbounded, "Anek Devanagari", system-ui, sans-serif';

/** Which type-style role each stack stands for. A type style swaps the face behind a role. */
const ROLES = new Map<string, Role>([
  [ANTON, 'display'],
  [DISPLAY, 'display'],
  [SERIF, 'serif'],
  [HAND, 'hand'],
  [SANS, 'sans'],
  [MONO, 'mono'],
]);

/** A CSS font shorthand for a role. With the Original type style this is exactly the stack given. */
export const f = (weight: string | number, size: number, family: string, italic = false) => {
  const role = ROLES.get(family);
  return role ? styledFont(role, weight, size, italic, family) : `${italic ? 'italic ' : ''}${weight} ${size}px ${family}`;
};
