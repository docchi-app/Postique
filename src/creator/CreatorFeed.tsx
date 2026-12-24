/*
 * The Creator side of Home once there is a kit (AC-A5, AC-A6): the Today card, the chips (Today · New in · Offers · Prices · Restock) and the
 * feed of cards, every one drawn with the shop's kit and photos (no sample people or foods once the kit has photos).
 * Thumbs go through one queue and cache (thumbs.ts); a card is an <img> of its still, so scrolling with 3 real photos in ~10 cards stays light.
 */
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Lang } from '../i18n';
import type { Template } from '../engine/types';
import type { Img } from '../engine/types';
import { templateOf } from '../drafts/codec';
import { toast } from '../platform/toast';
import { haptic } from '../ui/motion';
import { cardThumb } from './cardThumb';
import { openingGreet } from './festivalDays';
import { loadCreatorFonts } from './fonts';
import { dotted, Sep } from './Dot';
import { ColourSheet } from './ColourSheet';
import { ActionSheet } from '../ui/ActionSheet';
import { colourFromPhotos } from './kitActions';
import { ownPhotosOnly } from './panels/model';
import { buildCreatorDraft, createCreatorDraft, todayDraftOf } from './draft';
import { bus as draftsBus } from '../drafts/bus';
import type { Draft } from '../ui/Editor';
import { JOBS, templateFor } from './jobs';
import { JOB_IDS, type Fmt, type JobId, type Kit } from './contract';
import { kitImgs, placeholderImg } from './kitImgs';
import { loadSamples, sampleImgs, samplesLoaded, SAMPLES } from '../engine/samples';
import { beforeAfterTpl } from '../templates/wave1/beforeafter';
import { NEUTRAL_KIT } from './neutral';
import { kitPhoto, kitStore } from './kitStore';
import * as kdb from './kitDb';
import { openShare } from './Intake';
import { rehearseRoom } from '../brand/creatorRoom';
import { STRINGS_A } from './strings-a';
import { dStrings } from './strings-d';
import { PriceListSheet } from './KitPage';
import { cancelThumb, cachedThumb, hashOf, thumb } from './thumbs';
import { pickToday, skipped, dayKey, type TodayJob, type Today, type TodayPhoto, type TodayState } from './todayPick';
import './creator.css';

/** What a kit looks like to a drawing: everything but its photo list (photos are part of each card's own key). */
export const kitHash = (k: Kit) => hashOf({ n: k.name, k: k.kind, l: k.lang, c: k.colour, s: k.signature, w: k.wa?.number, h: k.handle, y: k.city, p: k.priceLists, g: k.logoId, f: openingGreet(false) });

const hasPriceList = (k: Kit) => k.priceLists.some((l) => l.items.some((i) => i.name.trim()));
/** The jobs the Creator side lists for this kit: the price-list card is always there once there is a shop ("Add your prices" until it has a list). */
const jobsFor = (_k: Kit, real = true) => JOB_IDS.filter((j) => templateFor(j, JOBS[j].formats[0]) && (j !== 'cr-prices' || real));
/** The jobs a post can be made of today (a price-list post with no list would be empty). */
const postable = (k: Kit, jobs: JobId[]) => jobs.filter((j) => j !== 'cr-prices' || hasPriceList(k));
/** Today's pick cycles the four everyday jobs; Customer love and Before / after are made on purpose, never suggested. */
/*
 * The Before / after card shows a sample pair (the same two photos as w1-beforeafter), never the kit's photos: a kit has no before/after photos,
 * and two of the shop's product shots side by side would read as a change that never happened. Card only: a new post still opens with empty boxes.
 * Until both are in (and offline) the card keeps the photo-slot placeholder.
 */
const BA_IDS = beforeAfterTpl.samples.slice(0, 2);
let noPhoto: Img[] | null = null;
const NO_PHOTO = () => (noPhoto ??= [placeholderImg()]);

function useBaSamples(): Img[] | null {
  const [imgs, setImgs] = useState<Img[] | null>(null);
  useEffect(() => {
    let live = true;
    const load = () =>
      void loadSamples(BA_IDS, 'thumb', true).then(() => {
        if (!live || samplesLoaded(BA_IDS, 'thumb') < BA_IDS.length) return;
        // Drawn as plain photos (no sample mark), so the card is composed like a shop's own pair.
        setImgs(sampleImgs(BA_IDS, 'thumb').map((s, i) => ({ el: s.el, w: s.w, h: s.h, info: { ow: s.w, oh: s.h, state: 'done', refine: 'none', kind: 'none', faces: [], focus: SAMPLES[BA_IDS[i]].focus } }) as Img));
      });
    load();
    window.addEventListener('online', load);
    return () => {
      live = false;
      window.removeEventListener('online', load);
    };
  }, []);
  return imgs;
}

const isToday = (j: JobId): j is TodayJob => j !== 'cr-love' && j !== 'cr-ba';
/** How many cards the Creator side lists: its count on the Personal | Creator control. */
export const creatorCount = (k: Kit | null) => jobsFor(k ?? NEUTRAL_KIT, !!k).length;

type ChipId = 'today' | 'newin' | 'offers' | 'prices' | 'restock';
const CHIP_JOB: Partial<Record<ChipId, JobId>> = { newin: 'cr-newin', offers: 'cr-offer', prices: 'cr-prices', restock: 'cr-restock' };
const CHIP_ORDER: ChipId[] = ['today', 'newin', 'offers', 'prices', 'restock'];

type Props = {
  lang: Lang;
  /** The shop's kit; null before one exists: the cards then carry the neutral "Your shop" and a photo-slot placeholder. */
  kit: Kit | null;
  onOpenDraft: (id: string) => Promise<void> | void;
  /** Opens a post made in memory: it is written as a draft only on the first change (no empty drafts). */
  onOpenNew: (d: Draft, resume?: boolean) => Promise<void> | void;
  /** The first-run card is up (name / photos step): no Today card yet. */
  hideToday?: boolean;
};

const TODAY_KEY = 'postique.creator.today';
const readToday = (): TodayState | null => {
  try {
    const v = JSON.parse(localStorage.getItem(TODAY_KEY) ?? 'null') as TodayState | null;
    return v && typeof v.day === 'string' ? v : null;
  } catch {
    return null;
  }
};
export const clearToday = () => {
  try {
    localStorage.removeItem(TODAY_KEY);
  } catch {
    // nothing to clear
  }
};
const saveToday = (v: TodayState) => {
  try {
    localStorage.setItem(TODAY_KEY, JSON.stringify(v));
  } catch {
    // Not remembered: Today is picked again.
  }
};

const loc = (lang: Lang) => (lang === 'hi' ? 'hi-IN' : 'en-IN');
const weekday = (lang: Lang, d = new Date()) => d.toLocaleDateString(loc(lang), { weekday: 'long' });
export function CreatorFeed({ lang, kit: realKit, onOpenDraft, onOpenNew, hideToday }: Props) {
  const t = STRINGS_A[lang];
  const kit = realKit ?? NEUTRAL_KIT;
  const [chip, setChip] = useState<ChipId | null>(null);
  // The kit's photos as pictures, and for which photo ids they were loaded: cards draw only when the two agree (never with the previous set).
  const [loaded, setLoaded] = useState<{ ids: string; imgs: Img[] }>({ ids: '', imgs: [] });
  const photos = loaded.imgs;
  const [recent, setRecent] = useState<TodayPhoto[]>([]);
  const [tick, setTick] = useState(0);
  const [st, setSt] = useState(readToday);
  const [colour, setColour] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  // The Creator fonts arrive lazily (and not at all offline until a retry): stills drawn without them are drawn again once they are in (key suffix).
  const [fonts, setFonts] = useState(false);
  useEffect(() => {
    let live = true;
    void loadCreatorFonts().then((ok) => live && ok && setFonts(true));
    return () => void (live = false);
  }, []);
  const hash = kitHash(kit) + (fonts ? 'f' : '');
  const ids = kit.photoIds.join(',');
  // The kit's photos as drawable pictures, and Recent (newest first) for Today.
  useEffect(() => {
    let live = true;
    void kitImgs(kit.photoIds).then((imgs) => live && setLoaded({ ids, imgs }));
    return () => void (live = false);
  }, [ids]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let live = true;
    void kdb.listRecentIds('creator').then((r) => live && setRecent(r.map((x) => ({ id: x.id, ts: x.ts }))));
    return () => void (live = false);
  }, [ids, tick]);
  // Once the fonts and photos are in: warms up what the first tap on a card needs.
  useEffect(() => {
    if (fonts && loaded.imgs.length) return rehearseRoom(() => buildCreatorDraft({ job: 'cr-newin', fmt: JOBS['cr-newin'].formats[0] as Fmt, photos: loaded.imgs.map((img) => ({ blob: new Blob(), img })) }), lang);
  }, [fonts, loaded, lang]);
  // A price-list post with no price list would be an empty post: its card then reads "Add your prices" and Today skips it.
  const jobs = useMemo(() => jobsFor(kit, !!realKit), [kit, realKit]);
  const todayJobs = useMemo(() => postable(kit, jobs).filter(isToday), [kit, jobs]);
  // Recent forgets old photos: the shop's own photos still stand in, so Today is never photo-free while there is one.
  const own = useMemo(() => (recent.length ? recent : kit.photoIds.map((id) => ({ id, ts: 0 }))), [recent, ids]); // eslint-disable-line react-hooks/exhaustive-deps
  const today = useMemo<Today>(() => pickToday(new Date(), own, st, todayJobs), [own, st, todayJobs]);
  // A template card whose post is already started: ask before reopening it.
  const [ask, setAsk] = useState<JobId | null>(null);
  const [pl, setPl] = useState(false);
  const chips = CHIP_ORDER.filter((c) => c === 'today' || jobs.includes(CHIP_JOB[c]!));

  // Jobs that already have an unfinished draft from today: opening one continues it; "Start new" makes a fresh one.
  const [have, setHave] = useState<Record<string, string>>({});
  useEffect(() => {
    let live = true;
    const look = () => void Promise.all([...JOB_IDS.map(async (j) => [j, await todayDraftOf(j)] as const), ...JOB_IDS.map(async (j) => ['t:' + j, await todayDraftOf(j, 'today')] as const)]).then((r) => live && setHave(Object.fromEntries(r.filter(([, id]) => id)) as Record<string, string>));
    look();
    draftsBus.addEventListener('change', look);
    return () => {
      live = false;
      draftsBus.removeEventListener('change', look);
    };
  }, []);

  // Open a job's post: today's draft of it if there is one (and `fresh` is not asked), else a new post from the kit's photos. A new post is not
  // written until the first change; Share needs a saved draft at once, so only that path writes on open. Share also asks for the Share sheet.
  const make = useCallback(
    async (job: JobId, photoIds: string[], share = false, key: string = job, fresh = false, resume = true) => {
      if (busy) return;
      setBusy(key);
      haptic();
      try {
        const src = key === 'today' ? 'today' : undefined;
        const ex = fresh ? null : await todayDraftOf(job, src);
        if (ex) {
          await onOpenDraft(ex);
          if (share) openShare(ex);
          return;
        }
        const ps = (await Promise.all(photoIds.map((id) => kitPhoto(id)))).filter((p): p is NonNullable<typeof p> => !!p);
        const o = { job, fmt: JOBS[job].formats[0] as Fmt, photos: ps, src } as const;
        if (share) {
          const id = await createCreatorDraft(o);
          await onOpenDraft(id);
          openShare(id);
        }
        // Not on "Start new", over the photo the Today card is showing, or over prices just typed.
        else await onOpenNew(await buildCreatorDraft(o), resume && !fresh && !(src && ps.length));
      } catch {
        toast(t.photoFail);
      } finally {
        setBusy(null);
      }
    },
    [busy, onOpenDraft, onOpenNew, t.photoFail],
  );
  const cardPhotos = (j: JobId) => (ownPhotosOnly(j) ? [] : kit.photoIds.slice(0, 3));
  // Only a change writes a post opened from a card, so a stored one has the person's work in it.
  const tapCard = async (j: JobId) => {
    if (busy || ask) return;
    if (!(await todayDraftOf(j))) return make(j, cardPhotos(j), false, j);
    // The sheet's own history entry (pushed before the page is locked), so the browser's Back closes it and nothing more.
    history.pushState({ creatorAsk: true }, '');
    setAsk(j);
  };
  useEffect(() => {
    if (!ask) return;
    const back = () => setAsk(null);
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, [ask]);
  const closeAsk = useCallback(() => history.back(), []);
  const answer = (fresh: boolean) => {
    const j = ask!;
    setAsk(null);
    // Its entry goes first: opening the post pushes the editor's.
    window.addEventListener('popstate', () => void make(j, cardPhotos(j), false, j, fresh), { once: true });
    history.back();
  };
  const todayIds = today.photo ? [today.photo.id] : [];
  const addToday = async (files: File[]) => {
    if (!files.length) return;
    const got = await kitStore.addPhotos(files.slice(0, 1), 'creator');
    if (!got.length) return toast(t.photoFail);
    const fresh = { day: dayKey(), skips: 0, at: 0 };
    saveToday(fresh);
    setSt(fresh);
    setTick((n) => n + 1);
  };
  const doSkip = () => {
    haptic();
    const next = skipped(new Date(), st, own.length);
    saveToday(next);
    setSt(next);
  };
  const ready = loaded.ids === ids;
  // No photo yet: every card shows the photo-slot placeholder.
  const drawPhotos = useMemo(() => (photos.length ? photos : [placeholderImg()]), [photos]);
  const ba = useBaSamples();
  const shown = chip === null ? jobs : chip === 'today' ? [today.job] : jobs.filter((j) => j === CHIP_JOB[chip]);
  return (
    <>
      {realKit && !hideToday && <TodayCard lang={lang} kit={kit} hash={hash} today={today} busy={busy} canSkip={own.length > 1} onShare={() => void make(today.job, todayIds, true, 'today')} onEdit={() => void make(today.job, todayIds, false, 'today')} onNew={have['t:' + today.job] ? () => void make(today.job, todayIds, false, 'today', true) : undefined} onSkip={doSkip} onAdd={(f) => void addToday(f)} onColour={() => setColour(true)} />}
      <div className="cr-chips" role="group" aria-label={t.chips.today}>
        {chips.map((c) => (
          <button key={c} className={'chip' + (c === chip ? ' on' : '')} aria-pressed={c === chip} onClick={() => setChip(c === chip ? null : c)}>
            {t.chips[c]}
          </button>
        ))}
      </div>
      <div className="grid cr-grid" key={chip}>
        {shown.map((j, i) => (
          j === 'cr-prices' && !hasPriceList(kit) ? (
            <AddPricesCard key={j} lang={lang} i={i} onTap={() => setPl(true)} />
          ) : (
            <div className="cr-cell" key={j}>
            <KitCard ready={ready} tpl={templateOf(templateFor(j, JOBS[j].formats[0])!)!} jobId={j} kit={kit} hash={hash} photos={j === 'cr-ba' ? (ba ?? NO_PHOTO()) : drawPhotos} photoKey={j === 'cr-ba' ? (ba ? 'ba-sample' : 'ba-wait') : ids} lang={lang} i={i} busy={busy === j} onTap={() => void tapCard(j)} />
            {have[j] && (
              <button className="cr-startnew" disabled={!!busy} aria-label={t.startNewAria(t.jobs[j].name)} onClick={() => void make(j, ownPhotosOnly(j) ? [] : kit.photoIds.slice(0, 3), false, j, true)}>
                {t.startNew}
              </button>
            )}
          </div>
          )
        ))}
      </div>
      {ask && (
        <ActionSheet title={t.jobs[ask].name} cancel={dStrings(lang).askCancel} menuClass="cr-askdraft" onClose={closeAsk}>
          <button role="menuitem" onClick={() => answer(false)}>
            {dStrings(lang).askContinue}
          </button>
          <button role="menuitem" onClick={() => answer(true)}>
            {t.startNew}
          </button>
        </ActionSheet>
      )}
      {pl && realKit && (
        <PriceListSheet
          lang={lang}
          kit={realKit}
          onClose={() => {
            setPl(false);
            // A list was made: open the post.
            const k = kitStore.peek();
            if (k && hasPriceList(k)) void make('cr-prices', k.photoIds.slice(0, 3), false, 'cr-prices', false, false);
          }}
        />
      )}
      {colour && <ColourSheet kit={kit} lang={lang} onClose={() => setColour(false)} />}
    </>
  );
}

/** The Price list card while the shop has no list: a dashed frame that opens the list editor (then the post). */
function AddPricesCard({ lang, i, onTap }: { lang: Lang; i: number; onTap: () => void }) {
  const t = STRINGS_A[lang];
  const d = dStrings(lang);
  return (
    <button className="card cr-add-card" data-tid="cr-prices" style={{ ['--i' as string]: i }} onClick={onTap}>
      <span className="card-frame" style={{ aspectRatio: String(360 / 450) }}>
        <span>
          <b aria-hidden>＋</b>
          {d.pricesAdd}
        </span>
      </span>
      <span className="card-meta">
        <span className="card-name">{t.jobs['cr-prices'].name}</span>
        {lang !== 'hi' && <span className="card-best">{t.jobs['cr-prices'].best}</span>}
        <span className="card-sub">{dotted(d.pricesAddSub)}</span>
      </span>
    </button>
  );
}

const Share = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <circle cx="18" cy="5" r="3" />
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="19" r="3" />
    <path d="m8.600 13.500 6.800 4M15.400 6.500l-6.800 4" />
  </svg>
);
const Cam = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M4 8h3l1.500-2h7L17 8h3v11H4z" />
    <circle cx="12" cy="13" r="3.500" />
  </svg>
);

type TodayProps = {
  lang: Lang;
  kit: Kit;
  hash: string;
  today: Today;
  /** There is more than one photo to suggest. */
  canSkip: boolean;
  busy: string | null;
  onShare: () => void;
  onEdit: () => void;
  /** Set when today's draft of this post exists: a small "Start new" beside it. */
  onNew?: () => void;
  onSkip: () => void;
  onAdd: (f: File[]) => void;
  onColour: () => void;
};

function TodayCard({ lang, kit, hash, today, canSkip, busy, onShare, onEdit, onNew, onSkip, onAdd, onColour }: TodayProps) {
  const t = STRINGS_A[lang];
  const file = useRef<HTMLInputElement>(null);
  const tplId = templateFor(today.job, JOBS[today.job].formats[0])!;
  const tpl = useMemo(() => templateOf(tplId), [tplId]);
  const key = `today|${hash}|${today.photo?.id ?? '-'}|${tplId}`;
  const [url, setUrl] = useState<string | null>(() => cachedThumb(key));
  useEffect(() => {
    let live = true;
    setUrl(cachedThumb(key));
    if (!tpl) return;
    void thumb(
      key,
      async () => {
        const imgs = today.photo ? await kitImgs([today.photo.id]) : [];
        return cardThumb(tpl, kit, imgs);
      },
      -1,
    ).then((u) => live && u && setUrl(u));
    return () => void (live = false);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const free = !today.photo;
  const fromPhotos = colourFromPhotos(kit);
  return (
    <section className="cr-today" aria-label={t.todayWord}>
      <span className="cr-today-pic">{url ? <img src={url} alt="" decoding="async" /> : <span className="card-skel" aria-hidden />}</span>
      <div className="cr-today-tx">
        <span className="cr-today-day">
          <i aria-hidden />
          <span>{dotted(t.todayDay(weekday(lang)))}</span>
        </span>
        <b>{free && today.job === 'cr-newin' ? t.todayTitleNoPhoto : t.todayTitles[today.job]}</b>
        <span className="cr-today-sub">
          {fromPhotos ? t.colourLine : t.colourKind}
          <Sep />
          <button onClick={onColour}>{t.colourChange}</button>
        </span>
        <div className="cr-today-btns">
          {!free && (
            <button className="cr-share" disabled={!!busy} onClick={onShare}>
              <Share />
              {busy === 'today' ? '…' : t.share}
            </button>
          )}
          <button className="cr-edit2" disabled={!!busy} onClick={onEdit}>
            {t.editPost}
          </button>
        </div>
        {onNew && (
          <button className="cr-startnew" disabled={!!busy} onClick={onNew}>
            {t.startNew}
          </button>
        )}
      </div>
      <div className="cr-today-more">
        <input
          ref={file}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const f = Array.from(e.target.files ?? []);
            e.target.value = '';
            onAdd(f);
          }}
        />
        <button className="cr-pill" onClick={() => file.current?.click()}>
          <Cam />
          {t.addToday}
        </button>
        {!free && canSkip && (
          <button className="cr-pill ghost" onClick={onSkip}>
            {dStrings(lang).another}
          </button>
        )}
      </div>
    </section>
  );
}

type CardP = { /** The kit's photos are decoded (or there are none): safe to draw. */ ready: boolean; tpl: Template; jobId?: JobId; kit: Kit; hash: string; photos: Img[]; photoKey: string; lang: Lang; i: number; busy?: boolean; onTap: () => void; title?: [string, string]; sub?: string; best?: string; reel?: boolean };

/** One kit card: shimmer until its still is drawn, then the <img>. A card that leaves the screen before its turn is not drawn. */
const KitCard = memo(function KitCard({ ready, tpl, jobId, kit, hash, photos, photoKey, lang, i, busy, onTap, title, sub, best, reel }: CardP) {
  const t = STRINGS_A[lang];
  const job = jobId ? t.jobs[jobId] : null;
  const key = `${hash}|${photoKey}|${tpl.id}`;
  const [url, setUrl] = useState<string | null>(() => cachedThumb(key));
  const el = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setUrl(cachedThumb(key));
  }, [key]);
  useEffect(() => {
    const node = el.current;
    if (!node || url || !ready) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          void thumb(key, async () => cardThumb(tpl, kit, photos), i, node).then((u) => u && setUrl(u));
        } else cancelThumb(key, node);
      },
      { rootMargin: '600px 0px' },
    );
    io.observe(node);
    return () => {
      io.disconnect();
      cancelThumb(key, node);
    };
  }, [key, url, ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const f = tpl.format === 'story' ? 9 / 16 : tpl.format === 'carousel' ? 360 / 450 : 1;
  return (
    <button ref={el} className="card" data-tid={tpl.id} style={{ ['--i' as string]: i }} onClick={onTap} disabled={busy}>
      <span className="card-frame" style={{ aspectRatio: String(f) }}>
        {url ? <img className="cr-thumb" src={url} alt="" decoding="async" draggable={false} /> : <span className="card-skel" aria-hidden />}
        {reel && <span className="card-badge">▶ {lang === 'hi' ? 'रील' : 'Reel'}</span>}
      </span>
      <span className="card-meta">
        <span className="card-name">{job?.name ?? title?.[lang === 'hi' ? 1 : 0]}</span>
        {lang !== 'hi' && <span className="card-best">{job?.best ?? best}</span>}
        <span className="card-sub">{dotted(job?.sub ?? sub ?? '')}</span>
      </span>
    </button>
  );
});
