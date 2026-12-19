/*
 * Shell flags (Music R1, W1). `musicTab()` switches the bottom tab bar (Templates | Music), the "Start with a song" card on Home and the
 * Music tab. It is on now that the music work (W3) has shipped, and OTA carries the change.
 * QA / dev override: localStorage['postique.dev.music'] = '0' turns it off (W1's Home), '1' on; read once when the app starts (a reload applies a change).
 */
const MUSIC_TAB_DEFAULT = true;

function read(): boolean {
  try {
    const v = localStorage.getItem('postique.dev.music');
    if (v === '1') return true;
    if (v === '0') return false;
  } catch {
    // Storage blocked: the compiled-in default.
  }
  return MUSIC_TAB_DEFAULT;
}

const musicTabOn = read();

/** Is the Music tab (tab bar, hero card, Music screen) on? */
export const musicTab = (): boolean => musicTabOn;

/*
 * Creator R1 (docs/team/features/creator-r1.md). Off by default: with it off the app is today's app, pixel for pixel, and Postique is in no Android share sheet
 * (the share-in entry, ShareKit's activity-alias, is switched with this flag: src/platform/shareKit.ts syncShareIn).
 * QA / dev override: localStorage['postique.dev.creator'] = '1' turns it on, '0' off; read once when the app starts (a reload applies a change).
 */
const CREATOR_R1_DEFAULT = false;

function readCreator(): boolean {
  try {
    const v = localStorage.getItem('postique.dev.creator');
    if (v === '1') return true;
    if (v === '0') return false;
  } catch {
    // Storage blocked: the compiled-in default.
  }
  return CREATOR_R1_DEFAULT;
}

const creatorR1On = readCreator();

/** Is Creator R1 (Creator side of Home, shop templates, Share by target, Share -> Postique) on? */
export const creatorR1 = (): boolean => creatorR1On;
