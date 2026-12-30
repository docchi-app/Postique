/**
 * What Home's drafts row was last: '0' no row, '1' a row with progress bars, '2' a row without them (no draft is unfinished). It is read at
 * the first draw, so the row's space can be kept while the list is read. Nothing about the drafts themselves is stored.
 */
export type RowNote = '0' | '1' | '2';
const KEY = 'pq.draftrow.v1';

export const rowNote = (): string | null => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

export const noteRow = (v: RowNote) => {
  try {
    localStorage.setItem(KEY, v);
  } catch {
    // Storage blocked: the row comes in when the list does.
  }
};
