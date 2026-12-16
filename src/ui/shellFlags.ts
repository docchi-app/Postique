/*
 * Shell flags (Music R1, W1). `musicTab()` switches the bottom tab bar (Templates | Music), the "Start with a song" card on Home and the
 * Music tab. It is compiled in and off until the music work (W3) ships: users never see an empty tab, and OTA carries the change.
 * QA / dev override: localStorage['postique.dev.music'] = '1', read once when the app starts (a reload applies a change).
 */
const MUSIC_TAB_DEFAULT = false;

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
