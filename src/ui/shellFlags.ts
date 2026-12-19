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
 * Creator R1 (docs/team/features/creator-r1.md, B0 seam 7). One flag gates everything of the Creator build: the kit and Home's Creator branch,
 * the shop templates in Home's lists, the Look / Words / Share tools, Share → Postique (and the Android activity-alias that receives it).
 * Off (the default until the owner says go) the app is pixel-identical to today (X5): the 4 shop templates are registered but listed nowhere,
 * no font or index.html change. QA / dev override: localStorage['postique.dev.creator'] = '1' turns it on, '0' off; read once at start.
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

const creatorOn = readCreator();

/** Is Creator R1 on? Every builder gates on this. */
export const creatorR1 = (): boolean => creatorOn;
