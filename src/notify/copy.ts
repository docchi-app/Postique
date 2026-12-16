/**
 * The words of the notifications: English only, whatever the app language (owner decision, drafts.md "R2 plan"). Pure, so CI can check the lengths
 * (qa/notify-copy.mjs): titles at most 40 characters, bodies at most 70, counted as people see them ([...s].length, so an emoji is one).
 * `name` is what the template is called in a sentence: its name on Home, or "post" when that name does not read as a thing ("Besties", "You & me").
 */
export const MAX_TITLE = 40;
export const MAX_BODY = 70;

export type Copy = { title: string; body: string };

/** What the lock screen shows (the notification is private): nothing about the template, the photos or the count. */
export const PUBLIC_DRAFT: Copy = { title: 'Your draft is still buffering 👀', body: 'Tap to pick it back up.' };
export const PUBLIC_NEW: Copy = { title: 'New designs just dropped', body: 'Tap to see them.' };

const photos = (n: number) => (n === 1 ? '1 photo' : `${n} photos`);

/** The three wordings a draft can get (A, B, C); a draft keeps its own, picked from its id, so repeats read differently. */
export const ROTATIONS = 3;

export function rotationOf(draftId: string): number {
  let h = 5381;
  for (let i = 0; i < draftId.length; i++) h = ((h << 5) + h + draftId.charCodeAt(i)) | 0;
  return Math.abs(h) % ROTATIONS;
}

/** `left` = photos still missing, or 0 when all are in; `total` 0 = not known. */
export function draftCopy(name: string, left: number, total: number, rotation: number): Copy {
  if (total > 0 && left <= 0) return { title: `Your ${name} is ready to post`, body: 'All photos are in. One tap to export.' };
  if (total <= 0) return { title: `Your ${name} is still buffering 👀`, body: PUBLIC_DRAFT.body };
  switch (rotation % ROTATIONS) {
    case 0:
      return { title: `Your ${name} is still buffering 👀`, body: `So close. ${left === 1 ? '1 more photo' : `${left} more photos`} and it's ready to post.` };
    case 1:
      return { title: `Chai still hot? Finish your ${name}`, body: `${photos(left)} to go. Beat the chai going cold ☕` };
    default:
      return { title: `Plot twist: your ${name} isn't done`, body: `${photos(left)} left. Tap to write the ending.` };
  }
}

/** `names` = the new templates by their Home names, the first being the one to point at. */
export function newCopy(names: string[]): Copy {
  if (names.length === 1) return { title: 'Your feed is about to get a glow-up', body: `${names[0]} just dropped. Tap to try it with your photos.` };
  return { title: `${names.length} new designs just dropped`, body: `${names[0]} and more. Tap to see them.` };
}
