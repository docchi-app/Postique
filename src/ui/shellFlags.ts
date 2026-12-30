/*
 * Shell flags (Music R1, W1). `musicTab()` switches the bottom tab bar (Templates | Music), the "Start with a song" card on Home and the
 * Music tab. Off since D-122 (Reels and music are hidden, not deleted): true brings them back.
 * QA / dev override: localStorage['postique.dev.music'] = '0' turns it off (W1's Home), '1' on; read once when the app starts (a reload applies a change).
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

/*
 * Reel templates (D-122, hidden for now): off takes every `kind: 'reel'` card off Home (ui/homeSplit.ts) and out of Share into Postique.
 * Old Reel drafts still open and save. QA / dev override: localStorage['postique.dev.reels'] = '1' on, '0' off; read once at start.
 */
const REELS_DEFAULT = false;

function readReels(): boolean {
  try {
    const v = localStorage.getItem('postique.dev.reels');
    if (v === '1') return true;
    if (v === '0') return false;
  } catch {
    // Storage blocked (or no storage, in the node QA scripts): the compiled-in default.
  }
  return REELS_DEFAULT;
}

const reelsOn = readReels();

/** Are the Reel templates offered? */
export const reelTemplates = (): boolean => reelsOn;

/*
 * Hindi (D-124, paused): off hides the language switch and shows the app in English. The saved `postique.lang` is never changed, so people get
 * Hindi back when this is on. Words typed in posts are untouched. QA / dev override: localStorage['postique.dev.hindi'] = '1' on, '0' off; read once at start.
 */
const HINDI_DEFAULT = false;

function readHindi(): boolean {
  try {
    const v = localStorage.getItem('postique.dev.hindi');
    if (v === '1') return true;
    if (v === '0') return false;
  } catch {
    // Storage blocked (or no storage, in the node QA scripts): the compiled-in default.
  }
  return HINDI_DEFAULT;
}

const hindiOn = readHindi();

/** Is Hindi offered? */
export const hindi = (): boolean => hindiOn;

/** The language the app's own words are in: the one place that reads the saved `postique.lang`. */
export function appLang(): 'en' | 'hi' {
  try {
    return hindiOn && localStorage.getItem('postique.lang') === 'hi' ? 'hi' : 'en';
  } catch {
    return 'en';
  }
}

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

/*
 * Template page (docs/team/features/template-page.md, D-133): a card opens a page of its own before the editor. On.
 * QA / dev override: localStorage['postique.dev.page'] = '0' gives the direct opening ('1' on), and on the dev server only so does
 * VITE_TPL_PAGE=0 (the old checks); a built site cannot be switched off by it. Read once at start.
 */
const PAGE_DEFAULT = true;

function readPage(): boolean {
  try {
    const v = localStorage.getItem('postique.dev.page');
    if (v === '1') return true;
    if (v === '0') return false;
  } catch {
    // Storage blocked (or no storage, in the node QA scripts).
  }
  try {
    if (import.meta.env.DEV && import.meta.env.VITE_TPL_PAGE === '0') return false;
  } catch {
    // Not run by Vite (the node QA scripts).
  }
  return PAGE_DEFAULT;
}

const pageOn = readPage();

/** Does a template card open the template's page? */
export const templatePage = (): boolean => pageOn;
