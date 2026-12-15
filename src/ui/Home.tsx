import {
  memo,
  useCallback,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { loadSamples, sampleImgs } from "../engine/samples";
import { defaultGrid, layoutOf } from "../engine/layout";
import {
  isCarousel,
  isPuzzle,
  pagesOf,
  type Category,
  type Template,
} from "../engine/types";
import type { Lang, Strings } from "../i18n";
import { HOME_TEMPLATES } from "../templates";
import { GUIDES } from "../templates/guides";
import { flags } from "../platform/flags";
import { VersionLabel } from "../platform/MeasurePanel";
import { Credits } from "./Credits";
import type { RenderInput } from "../engine/render";
import { LiveCanvas } from "./LiveCanvas";
import { isScrolling } from "./scrolling";
import { haptic, transition } from "./motion";
import { HOME_SPLIT, SPLIT, type MockCard, type Side } from "./homeSplit";

/** Cards rise in on the first visit only; coming back from the editor should feel instant. */
let firstVisit = true;
/** The chosen category survives a trip to the editor and back. */
let lastCat: "all" | Category = "all";
/** Branch-only preview (?mock=home-split): the chosen side survives a trip to the editor and back. */
let lastSide: Side = "personal";

const CATS: ("all" | Category)[] = [
  "all",
  "carousel",
  "grids",
  "flashy",
  "friends",
  "travel",
  "birthday",
  "shops",
  "recap",
];

type Props = {
  s: Strings;
  lang: Lang;
  setLang: (l: Lang) => void;
  onPick: (t: Template) => void;
};

export function Home(props: Props) {
  return HOME_SPLIT ? <HomeSplit {...props} /> : <HomeCats {...props} />;
}

/**
 * BRANCH-ONLY PREVIEW (design/wave1, ?mock=home-split): Home split into Personal | Creator with a segmented control
 * under the top bar, no category chips, and the wave-0 + wave-1 drafts on the cards. See homeSplit.ts.
 */
function HomeSplit({ s, lang, setLang, onPick }: Props) {
  const [side, setSideState] = useState<Side>(lastSide);
  const [intro] = useState(() => {
    const v = firstVisit;
    firstVisit = false;
    return v;
  });
  const pickRef = useRef(onPick);
  pickRef.current = onPick;
  const pick = useCallback((t: Template) => pickRef.current(t), []);
  const set = (v: Side) => {
    if (v === side) return;
    haptic();
    lastSide = v;
    transition(() => setSideState(v));
    window.scrollTo({ top: 0 });
  };
  const hi = lang === "hi";
  return (
    <div className={"home" + (intro ? " intro" : "")}>
      <header className="top">
        <div className="brand">
          <span className="logo">Postique</span>
          <span className="dot" />
        </div>
        <LangSwitch lang={lang} setLang={setLang} />
      </header>
      <div
        className={"seg " + side}
        role="tablist"
        aria-label="Personal or Creator"
      >
        <span className="seg-pill" />
        {(["personal", "creator"] as Side[]).map((v) => (
          <button
            key={v}
            role="tab"
            aria-selected={v === side}
            className={v === side ? "on" : ""}
            onClick={() => set(v)}
          >
            {v === "personal"
              ? hi
                ? "पर्सनल"
                : "Personal"
              : hi
                ? "क्रिएटर"
                : "Creator"}
            <small>{SPLIT[v].length}</small>
          </button>
        ))}
      </div>
      <p className="tagline">
        {side === "personal"
          ? s.tagline
          : hi
            ? "आपके पेज के लिए: टिप्स, ड्रॉप, पहले / बाद।"
            : "Posts for your page: tips, drops, before / after."}
      </p>
      <div className="grid" key={side}>
        {SPLIT[side].map((c, i) => (
          <Card
            key={c.t.id}
            t={c.t}
            i={i}
            s={s}
            lang={lang}
            onPick={pick}
            mock={c}
          />
        ))}
      </div>
      <footer className="foot">
        <Credits s={s} />
        <VersionLabel />
      </footer>
    </div>
  );
}

function HomeCats({ s, lang, setLang, onPick }: Props) {
  const [cat, setCatState] = useState<"all" | Category>(lastCat);
  const setCat = (c: "all" | Category) => {
    lastCat = c;
    setCatState(c);
  };
  const [intro] = useState(() => {
    const v = firstVisit;
    firstVisit = false;
    return v;
  });
  // Cards only re-render when their own props change (a category switch keeps the cards it shares), so a Home re-render never touches a canvas.
  const pickRef = useRef(onPick);
  pickRef.current = onPick;
  const pick = useCallback((t: Template) => pickRef.current(t), []);
  const list = useMemo(
    () =>
      cat === "all"
        ? HOME_TEMPLATES
        : HOME_TEMPLATES.filter((t) => t.categories.includes(cat)),
    [cat],
  );

  return (
    <div className={"home" + (intro ? " intro" : "")}>
      <header className="top">
        <div className="brand">
          <span className="logo">Postique</span>
          <span className="dot" />
        </div>
        <LangSwitch lang={lang} setLang={setLang} />
      </header>
      <p className="tagline">{s.tagline}</p>
      <nav className="chips" aria-label="Categories">
        {CATS.map((c) => (
          <button
            key={c}
            className={"chip" + (c === cat ? " on" : "")}
            onClick={() => {
              if (c === cat) return;
              haptic();
              transition(() => setCat(c));
            }}
          >
            {s[c]}
          </button>
        ))}
      </nav>
      <div className="grid">
        {list.map((t, i) => (
          <Card key={t.id} t={t} i={i} s={s} lang={lang} onPick={pick} />
        ))}
      </div>
      <footer className="foot">
        <Credits s={s} />
        <VersionLabel />
      </footer>
    </div>
  );
}

/*
 * Thumbnails are fetched only for cards that come near the screen (a wide margin, so they have usually arrived before the card is in view).
 * Until a photo has loaded, the card shows its cartoon stand-in, which is the same shape, so nothing jumps.
 * One observer serves all the cards (not one per card).
 */
const toLoad = new WeakMap<Element, Template>();
let feedIO: IntersectionObserver | undefined;
function watchCard(el: HTMLElement, t: Template) {
  feedIO ??= new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const tpl = toLoad.get(e.target);
        if (!e.isIntersecting || !tpl) continue;
        toLoad.delete(e.target);
        feedIO!.unobserve(e.target);
        // A card still out of view, or the list in motion, gets its photo at once: no fade to draw while the page scrolls.
        const r = e.boundingClientRect;
        const shown = r.bottom > 0 && r.top < innerHeight;
        void loadSamples(tpl.samples, "thumb", !shown || isScrolling());
      }
    },
    { rootMargin: "700px 0px" },
  );
  toLoad.set(el, t);
  feedIO.observe(el);
  return () => {
    toLoad.delete(el);
    feedIO?.unobserve(el);
  };
}

type CardProps = {
  t: Template;
  i: number;
  s: Strings;
  lang: Lang;
  onPick: (t: Template) => void;
  mock?: MockCard;
};

const Card = memo(function Card({ t, i, s, lang, onPick, mock }: CardProps) {
  const ref = useCallback(
    (el: HTMLButtonElement | null) => (el ? watchCard(el, t) : undefined),
    [t],
  );
  // The same object every render, so the canvas is not asked to look again.
  const input = useMemo<RenderInput>(
    () => ({
      template: t,
      photos: sampleImgs(t.samples, "thumb"),
      text: Object.fromEntries(t.fields.map((f) => [f.key, f.value])),
      accent: t.accents[0],
      watermark: false,
      grid: defaultGrid(t),
    }),
    [t],
  );
  const style = useMemo(() => ({ "--i": i }) as CSSProperties, [i]);
  return (
    <button ref={ref} className="card" style={style} onClick={() => onPick(t)}>
      <span className="card-frame">
        <LiveCanvas
          className="card-canvas"
          vtName={`card-${t.id}`}
          autoPan
          pauseOnScroll
          maxDpr={flags.feedLowDpr ? 2 : 3}
          maxFps={flags.feedLowDpr ? 30 : undefined}
          input={input}
        />
        {mock ? (
          <>
            {mock.badge && <span className="card-badge">⇆ {mock.badge}</span>}
            {mock.isNew && (
              <span className="card-new">{lang === "hi" ? "नया" : "New"}</span>
            )}
          </>
        ) : (
          <>
            {isCarousel(t) && (
              <span className="card-badge">⇆ {s.carouselBadge}</span>
            )}
            {t.layouts && (
              <span className="card-badge low">
                ▦ {s.layoutsBadge(t.layouts.length)}
              </span>
            )}
          </>
        )}
      </span>
      {mock ? (
        <span className="card-meta">
          <span className="card-name">
            {lang === "hi" ? mock.nameHi : mock.name}
          </span>
          {!(lang === "hi") && <span className="card-best">{mock.best}</span>}
          <span className="card-sub">{mock.sub}</span>
        </span>
      ) : (
        <span className="card-meta">
          <span className="card-name">{lang === "hi" ? t.nameHi : t.name}</span>
          {GUIDES[t.id] && (
            <span className="card-best">
              {GUIDES[t.id].best[lang === "hi" ? 1 : 0]}
            </span>
          )}
          <span className="card-sub">
            {isCarousel(t)
              ? `${s.slides(pagesOf(t, layoutOf(t)))} · ${s.photos(t.slots)}`
              : isPuzzle(t)
                ? `${s.tiles((t.puzzle?.cols ?? 3) * Math.max(...(t.layouts ?? []).map((l) => l.rows ?? 3)))} · ${s.photos(t.slots)}`
                : `${s.photos(t.slots)} · ${s.seconds(t.duration)}`}
          </span>
        </span>
      )}
    </button>
  );
});

export function LangSwitch({
  lang,
  setLang,
}: {
  lang: Lang;
  setLang: (l: Lang) => void;
}) {
  return (
    <div className="lang" role="group" aria-label="Language">
      <span
        className="lang-pill"
        style={{ transform: lang === "hi" ? "translateX(100%)" : "none" }}
      />
      <button
        className={lang === "en" ? "on" : ""}
        onClick={() => setLang("en")}
      >
        EN
      </button>
      <button
        className={"hi" + (lang === "hi" ? " on" : "")}
        onClick={() => setLang("hi")}
      >
        हिं
      </button>
    </div>
  );
}
