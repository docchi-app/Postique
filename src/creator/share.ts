import type { Fmt } from './contract';

/**
 * Seam (owner: builder D): renders a saved draft in the format a target wants and returns the image blobs (one per frame; the Status variant of
 * New in is one frame, not slide 1: AC-D2). Builder B guarantees every format of a job draws. B0 STUB: rejects.
 */
export async function shareRender(draftId: string, fmt: Fmt): Promise<Blob[]> {
  void draftId;
  void fmt;
  throw new Error('shareRender: not built yet (builder D)');
}
