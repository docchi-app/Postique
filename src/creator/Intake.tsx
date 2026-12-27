/*
 * MOUNT POINT (owner: builder D). App.tsx renders `<ShareIntake/>` once, gated on `creatorR1()`:
 *  - "Make a post with this photo" (AC-D5, screens 17/18/20), fed by ShareKit `getPending()`;
 *  - hosts the Share sheet for a draft shared from outside the editor (the Today card): `openShare(draftId)`.
 */
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Lang } from '../i18n';
import { useBack } from '../platform/back';
import { toast } from '../platform/toast';
import { haptic } from '../ui/motion';
import { useScrollLock } from '../ui/useScrollLock';
import { useToastHold } from '../ui/useToastHold';
import { reelTemplates } from '../ui/shellFlags';
import { renderFrame, STILL_TIME } from '../engine/render';
import { isCarousel, SLIDE_W, type Img } from '../engine/types';
import { templateOf } from '../drafts/codec';
import { templateName } from '../drafts/store';
import type { Draft } from '../ui/Editor';
import { sharedNotice, type SharedBatch } from '../platform/shareKit';
import { createCreatorDraft } from './draft';
import { ownPhotosOnly } from './panels/model';
import { JOBS, templateFor } from './jobs';
import { useKit } from './live';
import { kitStore } from './kitStore';
import { dStrings, type DStrings } from './strings-d';
import type { JobId, Kit } from './contract';
import { shareKit } from './share/kit';
import { freshText, headlineKeyIn, postLang } from './share/headline';
import { skipOpening } from '../brand/opening';
import { createPersonalDraft, MAX_PHOTOS, readPending, type Shared } from './share/intake';
import { CreatorShare } from './share/CreatorShare';
import { loadDraft } from './share/render';
import './share/share.css';

/** Today card (A) and anything else outside the editor: opens the Share sheet for a saved Creator draft. */
const bus = new EventTarget();
export const openShare = (draftId: string) => bus.dispatchEvent(new CustomEvent('share', { detail: draftId }));

/** The photo-led jobs a shared photo can become, in the order shown (the first is today's pick). Price list needs no photo, so it is not offered here. */
const CREATOR_CARDS: { job: JobId; title: 'jobNewin' | 'jobOffer' | 'jobRestock'; sub: 'freshToday' | 'jobOfferSub' | 'jobRestockSub' }[] = [
  { job: 'cr-newin', title: 'jobNewin', sub: 'freshToday' },
  { job: 'cr-offer', title: 'jobOffer', sub: 'jobOfferSub' },
  { job: 'cr-restock', title: 'jobRestock', sub: 'jobRestockSub' },
];
const PERSONAL_CARDS: { tplId: string; sub: 'dumpSub' | 'dumpReelSub' | 'tripSub' }[] = [
  { tplId: 'w5-album', sub: 'dumpSub' },
  { tplId: 'w2-beatdump', sub: 'dumpReelSub' },
  { tplId: 'd-two-days-udaipur-b', sub: 'tripSub' },
];
/** No Reel is offered while they are hidden (D-122). */
const personalCards = () => PERSONAL_CARDS.filter((c) => reelTemplates() || !templateOf(c.tplId)?.beat);

type Card = { key: string; tplId: string; job?: JobId; text?: Record<string, string>; title: string; sub: string; pick: () => Promise<string> };

/** A small preview of a post made from the shared photo, drawn like the app draws any card. */
const Preview = memo(function Preview({ card, photos, kit }: { card: Pick<Card, 'tplId' | 'job' | 'text'>; photos: Img[]; kit: Kit | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    const t = templateOf(card.tplId);
    if (!c || !t || !photos.length) return;
    const carousel = isCarousel(t);
    const [w, h] = carousel ? [480, 600] : [480, 854];
    if (c.width !== w) (c.width = w), (c.height = h);
    const slots = Array.from({ length: Math.max(1, t.slots) }, (_, i) => photos[i % photos.length]);
    // A frame later, so the cards never block the sheet's own animation.
    const id = requestAnimationFrame(() => {
      try {
        renderFrame(
          c,
          {
            template: t,
            photos: slots,
            text: { ...Object.fromEntries(t.fields.map((f) => [f.key, f.value])), ...card.text },
            accent: t.accents[0],
            watermark: false,
            creator: card.job && kit ? { kit, look: JOBS[card.job].defaults(kit), fmt: carousel ? 'feed45' : 'status916', sharp: slots.map(() => false) } : undefined,
          },
          STILL_TIME,
          carousel ? { x: 0, w: SLIDE_W } : undefined,
        );
      } catch (e) {
        console.warn('[postique] intake preview', e);
      }
    });
    return () => cancelAnimationFrame(id);
  }, [card.tplId, card.job, card.text, photos, kit]);
  return <canvas ref={ref} aria-hidden />;
});

function IntakeSheet({ t, cards, count, kit, personal, onMode, onClose, busy, error, photos }: {
  t: DStrings;
  cards: Card[];
  count: number;
  /** The shop's kit; null = Personal only (no "For me" row, no shop name). */
  kit: Kit | null;
  personal: boolean;
  onMode: (personal: boolean) => void;
  onClose: () => void;
  busy: string | null;
  error: boolean;
  photos: Img[];
}) {
  const [closing, setClosing] = useState(false);
  const close = () => !busy && setClosing(true);
  useBack(true, close);
  useScrollLock();
  useToastHold();
  const head = count > 1 ? t.intakeHeadMany(count) : t.intakeHead;
  const sub = personal ? t.personalSub(count) : kit ? t.intakeSub(kit.name) : t.intakeSubPlain;
  return (
    <div className={'sheet-wrap' + (closing ? ' out' : '')} onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="sheet shd shi" role="dialog" aria-modal="true" aria-label={head} onAnimationEnd={(e) => closing && e.target === e.currentTarget && onClose()}>
        <div className="grabber" />
        <div className="shi-head">
          <span className="shi-mark" style={{ background: personal || !kit ? '#2a2a2e' : kit.colour.bold }} aria-hidden>
            {personal || !kit ? 'P' : (kit.name.trim()[0] ?? '·').toUpperCase()}
          </span>
          <span className="shi-ht">
            <b>{head}</b>
            <small>{sub}</small>
          </span>
          <button className="ghost" onClick={close} aria-label={t.close} disabled={!!busy}>
            ✕
          </button>
        </div>
        <div className="shd-body">
          <div className="shi-cards" role="list">
            {cards.map((c, i) => (
              <button key={c.key} role="listitem" className={'shi-card' + (i === 0 ? ' first' : '')} disabled={!!busy} onClick={() => void c.pick()}>
                <span className="shi-art">
                  <Preview card={c} photos={photos} kit={kit} />
                  {busy === c.key && <span className="shi-spin" aria-label={t.makingPost} />}
                </span>
                <b>{c.title}</b>
                <small>{c.sub}</small>
              </button>
            ))}
          </div>
          {error && (
            <p className="shd-err" role="alert">
              {t.intakeFail}
            </p>
          )}
          {kit && (
            <button className="shi-me" onClick={() => onMode(!personal)} disabled={!!busy}>
              <span className="shi-meic" aria-hidden>
                ☺
              </span>
              <span className="shd-tx">
                <b>{personal ? t.forShop : t.notShop}</b>
                <small>{personal ? kit.name : t.notShopSub}</small>
              </span>
              <span aria-hidden>›</span>
            </button>
          )}
          <button className="secondary wide shi-more" onClick={close} disabled={!!busy}>
            {t.intakeMore}
          </button>
        </div>
      </div>
    </div>
  );
}
/** "Getting your photo…" while the plugin is still copying (cold start with a big photo). */
function GettingPhoto({ t }: { t: DStrings }) {
  useToastHold();
  return (
    <div className="sheet-wrap">
      <div className="sheet shd shi" role="status" aria-live="polite">
        <div className="grabber" />
        <div className="shi-getting">
          <span className="shi-spin on" aria-hidden />
          <b>{t.intakeGetting}</b>
        </div>
      </div>
    </div>
  );
}

export function ShareIntake({ lang, onOpenDraft, idle = true }: { lang: string; onOpenDraft: (id: string) => Promise<void> | void; idle?: boolean }) {
  const L: Lang = lang === 'hi' ? 'hi' : 'en';
  const t = dStrings(L);
  const kit = useKit();
  const [pending, setPending] = useState<SharedBatch[]>([]);
  const [shared, setShared] = useState<Shared[] | null>(null);
  const [personal, setPersonal] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [sharing, setSharing] = useState<Draft | null>(null);
  const acked = useRef(new Set<string>());
  const noticed = useRef(new Set<string>());

  const ack = async (id: string) => {
    acked.current.add(id);
    try {
      await (await shareKit()).ack(id);
    } catch {
      // The next getPending() tells the truth; it is deduped by `acked` meanwhile.
    }
  };
  /** Says why a share left something out, once per share. */
  const notice = (b: SharedBatch) => {
    const n = sharedNotice(b, L);
    if (n && !noticed.current.has(b.id)) {
      noticed.current.add(b.id);
      toast(n);
    }
  };

  /* ---- ask the plugin what is waiting (cold start, nudge, coming back to the app) ---- */
  const look = useCallback(async () => {
    try {
      const list = (await (await shareKit()).getPending()).filter((b) => !acked.current.has(b.id));
      setPending((old) => (old.length === list.length && old.every((o, i) => o.id === list[i].id && o.state === list[i].state) ? old : list));
    } catch {
      // Nothing to show; the next look tries again.
    }
  }, []);
  useEffect(() => {
    void look();
    const again = () => document.visibilityState !== 'hidden' && void look();
    // The plugin's `shared` event is only a nudge: look at the list again.
    let stop = () => {};
    let gone = false;
    void shareKit().then((k) => (gone ? undefined : (stop = k.onShared(() => void look()))));
    document.addEventListener('visibilitychange', again);
    window.addEventListener('focus', again);
    return () => {
      gone = true;
      stop();
      document.removeEventListener('visibilitychange', again);
      window.removeEventListener('focus', again);
    };
  }, [look]);
  // A batch still being copied changes state on its own: look again while one is (visible app only, for at most a minute).
  const copying = pending.some((b) => b.state === 'copying');
  useEffect(() => {
    if (!copying) return;
    const until = Date.now() + 60_000;
    const id = window.setInterval(() => (document.hidden ? undefined : Date.now() > until ? clearInterval(id) : void look()), 700);
    return () => clearInterval(id);
  }, [copying, look]);

  /* ---- a share with nothing usable (a video, a failed copy): say why once, drop it ---- */
  useEffect(() => {
    if (!idle) return;
    for (const b of pending) {
      if (b.state === 'failed' || (b.state === 'ready' && !b.files.length)) {
        notice(b);
        // CI only: the emulator test reads these records from the plugin's side, so a test build can be told to leave them (android/ci/sharein.sh).
        if (!(__PQ_TEST__ && localStorage.getItem('pq.test.holdShareAcks') === '1')) void ack(b.id);
      }
    }
  }, [pending, idle]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---- read the photos of the first ready share (only while the app is free: an open editor finishes first) ---- */
  const batch = pending.find((b) => b.state === 'ready' && b.files.length > 0);
  const batchId = batch?.id;
  useEffect(() => {
    if (!idle || !batch) return;
    let live = true;
    skipOpening();
    void (async () => {
      const out: Shared[] = [];
      for (const f of batch.files.slice(0, MAX_PHOTOS)) {
        const r = await readPending(f);
        if (r) out.push(r);
      }
      if (!live) return;
      if (!out.length) {
        toast(t.intakeFail);
        void ack(batch.id);
        return setPending((p) => p.filter((x) => x.id !== batch.id));
      }
      notice(batch);
      setPersonal(!kitStore.peek());
      setError(false);
      setShared(out);
    })();
    return () => {
      live = false;
    };
  }, [batchId, idle]); // eslint-disable-line react-hooks/exhaustive-deps

  const done = () => {
    if (batch) void ack(batch.id);
    setShared(null);
    setPending((p) => p.filter((x) => x.id !== batch?.id));
    setBusy(null);
    // The next waiting share (if any) follows.
    window.setTimeout(() => void look(), 300);
  };

  /* ---- the Share sheet for a draft opened from outside the editor ---- */
  useEffect(() => {
    const on = (e: Event) => void loadDraft((e as CustomEvent<string>).detail).then((d) => (d ? setSharing(d) : toast(t.shareFailed)));
    bus.addEventListener('share', on);
    return () => bus.removeEventListener('share', on);
  }, [t.shareFailed]);

  const photos = useMemo(() => shared?.map((s) => s.img) ?? [], [shared]);

  /** One tap on a card: make the draft, then ack the photos, then open it. A draft that could not be made leaves the photos waiting. */
  const run = (key: string, create: () => Promise<string>) => async () => {
    if (!shared || busy) return '';
    haptic();
    setBusy(key);
    setError(false);
    try {
      const id = await create();
      done();
      await onOpenDraft(id);
      return id;
    } catch (e) {
      console.error(e);
      setBusy(null);
      setError(true);
      return '';
    }
  };

  const hi = L === 'hi';
  const cards: Card[] = !shared
    ? []
    : kit && !personal
      ? CREATOR_CARDS.flatMap(({ job, title, sub }) => {
          const fmt = JOBS[job].formats[0];
          const tplId = templateFor(job, fmt);
          if (!tplId) return [];
          const text = { [headlineKeyIn(job, templateOf(tplId))]: freshText(postLang(kit)) };
          const create = async () => {
            // The photos reach Recent (A's kit store) as well as the new post.
            if (!ownPhotosOnly(job)) void kitStore.addPhotos(shared.map((s) => s.file), 'creator').catch(() => undefined);
            return createCreatorDraft({ job, fmt, text, photos: shared.map((s) => ({ blob: s.file, ow: s.ow, oh: s.oh, name: s.file.name, img: s.img })) });
          };
          return [{ key: job, tplId, job, text, title: t[title], sub: t[sub], pick: run(job, create) }];
        })
      : personalCards().flatMap(({ tplId, sub }) => (templateOf(tplId) ? [{ key: tplId, tplId, title: templateName(tplId, hi), sub: t[sub], pick: run(tplId, () => createPersonalDraft(tplId, photos)) }] : []));

  return (
    <>
      {idle && copying && !shared && <GettingPhoto t={t} />}
      {idle && shared && !sharing && (
        <IntakeSheet t={t} cards={cards} count={shared.length} kit={kit} personal={personal || !kit} onMode={setPersonal} onClose={done} busy={busy} error={error} photos={photos} />
      )}
      {sharing && <CreatorShare d={sharing} lang={L} onClose={() => setSharing(null)} />}
    </>
  );
}
