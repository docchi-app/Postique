/*
 * A drawn separator dot. The app's fonts (Geist, Anek Devanagari) put the "·" glyph hard against the NEXT letter ("आज ·शनिवार", "Today ·Saturday"),
 * so Creator screens never type it: strings keep " · " and `dotted()` turns each into a 3 px circle with even space on both sides.
 */
import { Fragment, type ReactNode } from 'react';

export const Sep = () => <i className="cr-dot" aria-hidden />;

export function dotted(text: string): ReactNode {
  const parts = text.split(' · ');
  return parts.map((p, i) => (
    <Fragment key={i}>
      {i > 0 && <Sep />}
      {p}
    </Fragment>
  ));
}
