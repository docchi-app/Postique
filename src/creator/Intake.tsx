/*
 * MOUNT POINT (owner: builder D). App.tsx renders `<ShareIntake/>` once, gated on `creatorR1()`:
 *  - "Make a post with this photo" (AC-D5, screens 17/18/20), fed by ShareKit `getPending()`;
 *  - hosts the Share sheet for a draft shared from outside the editor (the Today card): `openShare(draftId)`.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lang } from '../i18n';
import { useBack } from '../platform/back';
import { toast } from '../platform/toast';
import { haptic } from '../ui/motion';
import { useScrollLock } from '../ui/useScrollLock';
import { useToastHold } from '../ui/useToastHold';
import { renderFrame, STILL_TIME } from '../engine/render';
import { isCarousel, SLIDE_W, type Img } from '../engine/types';
import { templateOf } from '../drafts/codec';
import type { Draft } from '../ui/Editor';
import { createCreatorDraft } from './draft';
import { JOBS, templateFor } from './jobs';
import { liveKit, useKit } from './live';
import { kitStore } from './kitStore';
import { dStrings } from './strings-d';
import type { JobId, Kit } from './contract';
import { shareKit } from './share/kit';
import type { SharedBatch } from '../platform/shareKit';
import { createPersonalDraft, MAX_PHOTOS, readPending, type Shared } from './share/intake';
import { CreatorShare } from './share/CreatorShare';
import { loadDraft } from './share/render';
import './share/share.css';

/** Today card (A) and anything else outside the editor: opens the Share sheet for a saved Creator draft. */
const bus = new EventTarget();

/** The one-line note for a share that left something out (a video, more than 10 photos, a photo that could not be read); null when it was clean. */
function noticeOf(b: SharedBatch, lang: Lang): string | null {
  const t = dStrings(lang);
  if (!b.files.length) return b.videos > 0 ? t.noticeVideos : t.noticeFailed;
  return b.videos > 0 ? t.noticeVideos : b.over > 0 ? t.noticeOver : b.failed > 0 ? t.noticeFailed : null;
}
export const openShare = (draftId: string) => bus.dispatchEvent(new CustomEvent('share', { detail: draftId }));

/** The three photo-led jobs a shared photo can become, in the order shown (the first is today's pick). Price list needs no photo, so it is not offered here. */
const INTAKE_JOBS: JobId[] = ['cr-newin', 'cr-offer', 'cr-restock'];
const PERSONAL: { id: string; en: string; hi: string; sub: [string, string] }[] = [
  { id: 'w0-dump', en: 'Photo dump', hi: 'फ़ोटो डंप', sub: ['3–10 slides', '3–10 स्लाइड'] },
  { id: 'w2-beatdump', en: 'Photo dump reel', hi: 'फ़ोटो डंप रील', sub: ['On the beat', 'बीट पर'] },
  { id: 'w1-trip', en: 'Trip', hi: 'ट्रिप', sub: ['Long weekend', 'लंबा वीकेंड'] },
];

/** The headline a post made from a shared photo carries until an item is picked: only a true thing (the photo is from today). */
export const freshText = (lang: Lang) => dStrings(lang).freshToday;
/** The field that holds a job's headline (B's templates keep `name`; a template without it falls back to its first field). */
export function headlineKey(tplId: string): string | undefined {
  const t = templateOf(tplId);
  return t ? (t.fields.find((f) => f.key === 'name') ?? t.fields[0])?.key : undefined;
}

/** A small preview of a post made from the shared photo, drawn like the app draws any card. */
function Preview({ tplId, job, photos, kit, text }: { tplId: string; job?: JobId; photos: Img[]; kit: Kit; text?: Record<string, string> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    const t = templateOf(tplId);
    if (!c || !t || !photos.length) return;
    const carousel = isCarousel(t);
    const w = 240;
    const h = carousel ? 300 : 427;
    c.width = w * 2;
    c.height = h * 2;
    const slots = Array.from({ length: Math.max(1, t.slots) }, (_, i) => photos[i % photos.length]);
    const look = job ? JOBS[job].defaults(kit) : undefined;
    const fmt = job ? (carousel ? 'feed45' : 'status916') : undefined;
    // A frame later, so three previews never block one frame together.
    const id = requestAnimationFrame(() => {
      try {
        renderFrame(
          c,
          {
            template: t,
            photos: slots,
            text: { ...Object.fromEntries(t.fields.map((f) => [f.key, f.value])), ...text },
            accent: t.accents[0],
            watermark: false,
            creator: job && look && fmt ? { kit, look, fmt, sharp: slots.map(() => false) } : undefined,
          },
          STILL_TIME,
          carousel ? { x: 0, w: SLIDE_W } : undefined,
        );
      } catch (e) {
        console.warn('[postique] intake preview', e);
      }
    });
    return () => cancelAnimationFrame(id);
  }, [tplId, job, photos, kit, text]);
  return <canvas ref={ref} aria-hidden />;
}

type Item = { key: string; tplId: string; job?: JobId; title: string; sub: string; pick: () => Promise<string> };

function IntakeSheet({ lang, items, count, shop, kit, mode, onMode, forMe, onClose, busy, error, photos, text }: {
  lang: Lang;
  items: Item[];
  count: number;
  shop: string | null;
  kit: Kit;
  mode: 'creator' | 'personal';
  onMode: (m: 'creator' | 'personal') => void;
  forMe: boolean;
  onClose: () => void;
  busy: string | null;
  error: boolean;
  photos: Img[];
  text: Record<string, string> | undefined;
}) {
  const t = dStrings(lang);
  const [closing, setClosing] = useState(false);
  const close = () => !busy && setClosing(true);
  useBack(true, close);
  useScrollLock();
  useToastHold();
  const hi = lang === 'hi';
  const personal = mode === 'personal';
  const head = personal ? (count > 1 ? t.personalHeadMany(count) : t.personalHead) : count > 1 ? t.intakeHeadMany(count) : t.intakeHead;
  const sub = personal ? t.personalSub(count) : shop ? t.intakeSub(shop) : t.intakeSubPlain;
  return (
    <div className={'sheet-wrap' + (closing ? ' out' : '')} onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="sheet shd shi" role="dialog" aria-modal="true" aria-label={head} onAnimationEnd={(e) => closing && e.target === e.currentTarget && onClose()}>
        <div className="grabber" />
        <div className="shi-head">
          <span className="shi-mark" style={{ background: personal ? '#2a2a2e' : kit.colour.bold }} aria-hidden>
            {personal ? 'P' : (kit.name.trim()[0] ?? '·').toUpperCase()}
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
            {items.map((it, i) => (
              <button key={it.key} role="listitem" className={'shi-card' + (i === 0 ? ' first' : '')} disabled={!!busy} onClick={() => void it.pick()}>
                <span className="shi-art">
                  <Preview tplId={it.tplId} job={it.job} photos={photos} kit={kit} text={it.job ? text : undefined} />
                  {busy === it.key && <span className="shi-spin" aria-label={t.makingPost} />}
                </span>
                <b>{it.title}</b>
                <small>{it.sub}</small>
              </button>
            ))}
          </div>
          {error && <p className="shd-err" role="alert">{t.intakeFail}</p>}
          {forMe && (
            <button className="shi-me" onClick={() => onMode(personal ? 'creator' : 'personal')} disabled={!!busy}>
              <span className="shi-meic" aria-hidden>
                ☺
              </span>
              <span className="shd-tx">
                <b>{personal ? (hi ? 'दुकान के लिए' : 'For the shop') : t.notShop}</b>
                <small>{personal ? shop ?? '' : t.notShopSub}</small>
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

export function ShareIntake({ lang, onOpenDraft, idle = true }: { lang: string; onOpenDraft: (id: string) => Promise<void> | void; idle?: boolean }) {
  const L: Lang = lang === 'hi' ? 'hi' : 'en';
  const t = dStrings(L);
  const kit = useKit();
  const [pending, setPending] = useState<SharedBatch[]>([]);
  const [shared, setShared] = useState<Shared[] | null>(null);
  const [mode, setMode] = useState<'creator' | 'personal'>('creator');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [sharing, setSharing] = useState<Draft | null>(null);
  const reading = useRef<string>('');
  const acked = useRef(new Set<string>());
  const noticed = useRef(new Set<string>());

  /* ---- ask the plugin what is waiting (cold start, nudge, coming back to the app) ---- */
  const look = useCallback(async () => {
    try {
      const k = await shareKit();
      const list = (await k.getPending()).filter((b) => !acked.current.has(b.id));
      setPending((old) => (old.length === list.length && old.every((o, i) => o.id === list[i].id && o.state === list[i].state) ? old : list));
    } catch {
      // Nothing to show; the next look tries again.
    }
  }, []);
  useEffect(() => {
    void look();
    const again = () => document.visibilityState !== 'hidden' && void look();
    // The plugin's `shared` event is only a nudge: look at the list again (a batch still being copied shows "Getting your photo…").
    let stop = () => {};
    void shareKit().then((k) => (stop = k.onShared(() => void look())));
    document.addEventListener('visibilitychange', again);
    window.addEventListener('focus', again);
    // A batch that is still copying changes state on its own: look again while one is.
    return () => {
      stop();
      document.removeEventListener('visibilitychange', again);
      window.removeEventListener('focus', again);
    };
  }, [look]);
  const copying = pending.some((b) => b.state === 'copying');
  useEffect(() => {
    if (!copying) return;
    const id = window.setInterval(() => void look(), 700);
    return () => clearInterval(id);
  }, [copying, look]);

  const ack = async (id: string) => {
    acked.current.add(id);
    try {
      await (await shareKit()).ack(id);
    } catch {
      // The next getPending() tells the truth; it is deduped by `acked` meanwhile.
    }
  };

  /* ---- read the files (only while the app is free: an open editor finishes first) ---- */
  const batch = pending.find((b) => b.state === 'ready' && b.files.length > 0);
  const key = batch?.id ?? '';
  useEffect(() => {
    if (!idle) return;
    // A share that gave nothing usable (a video, a failed copy): say why once, and drop it.
    for (const b of pending) {
      if (b.state === 'failed' || (b.state === 'ready' && !b.files.length)) {
        if (!noticed.current.has(b.id)) {
          noticed.current.add(b.id);
          const n = noticeOf(b, L);
          if (n) toast(n);
        }
        void ack(b.id);
      }
    }
    if (!batch || reading.current === key) return;
    reading.current = key;
    let live = true;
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
        setPending((p) => p.filter((x) => x.id !== batch.id));
        reading.current = '';
        return;
      }
      // Some photos were left out (a video, more than 10, one that could not be read): one line, once.
      const n = noticeOf(batch, L);
      if (n && !noticed.current.has(batch.id)) {
        noticed.current.add(batch.id);
        toast(n);
      }
      setMode(kitStore.peek() ? 'creator' : 'personal');
      setError(false);
      setShared(out);
    })();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, idle]);

  const done = () => {
    if (batch) void ack(batch.id);
    setShared(null);
    setPending((p) => p.filter((x) => x.id !== batch?.id));
    reading.current = '';
    setBusy(null);
    // The next waiting share (if any) follows.
    window.setTimeout(() => void look(), 300);
  };

  /* ---- the Share sheet for a draft opened from outside the editor ---- */
  useEffect(() => {
    const on = (e: Event) => {
      void loadDraft((e as CustomEvent<string>).detail).then((d) => (d ? setSharing(d) : toast(t.shareFailed)));
    };
    bus.addEventListener('share', on);
    return () => bus.removeEventListener('share', on);
  }, [t.shareFailed]);

  const photos = shared?.map((s) => s.img) ?? [];
  const hasKit = !!kit;
  const effective = hasKit ? mode : 'personal';
  const fresh = freshText(L);

  const makeCreator = (job: JobId) => async () => {
    if (!shared || busy) return '';
    haptic();
    setBusy(job);
    setError(false);
    try {
      const fmt = JOBS[job].formats[0];
      const tplId = templateFor(job, fmt);
      const hk = tplId ? headlineKey(tplId) : undefined;
      const id = await createCreatorDraft({ job, fmt, photos: shared.map((s) => ({ blob: s.file, ow: s.ow, oh: s.oh, name: s.file.name })), ...(hk ? { text: { [hk]: fresh } } : {}) });
      // Acked only now: a draft that could not be made leaves the photos waiting.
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
  const makePersonal = (tplId: string) => async () => {
    if (!shared || busy) return '';
    haptic();
    setBusy(tplId);
    setError(false);
    try {
      const id = await createPersonalDraft({ tplId, photos: shared });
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

  const k = kit ?? liveKit();
  const hi = L === 'hi';
  const items: Item[] =
    effective === 'creator'
      ? INTAKE_JOBS.flatMap((job) => {
          const tplId = templateFor(job, JOBS[job].formats[0]);
          if (!tplId) return [];
          const names = { 'cr-newin': t.jobNewin, 'cr-offer': t.jobOffer, 'cr-restock': t.jobRestock, 'cr-prices': t.jobPrices }[job];
          const sub = job === 'cr-newin' ? t.freshToday : job === 'cr-offer' ? t.jobOfferSub : t.jobRestock;
          return [{ key: job, tplId, job, title: names, sub, pick: makeCreator(job) }];
        })
      : PERSONAL.flatMap((p) => (templateOf(p.id) ? [{ key: p.id, tplId: p.id, title: hi ? p.hi : p.en, sub: p.sub[hi ? 1 : 0], pick: makePersonal(p.id) }] : []));

  const sheetOpen = idle && !!shared && !sharing;
  return (
    <>
      {idle && copying && !shared && <GettingPhoto lang={L} />}
      {sheetOpen && (
        <IntakeSheet
          lang={L}
          items={items}
          count={shared!.length}
          shop={hasKit ? k.name : null}
          kit={k}
          mode={effective}
          onMode={setMode}
          forMe={hasKit}
          // Dismissing is an answer: the photos are acked, not offered again.
          onClose={done}
          busy={busy}
          error={error}
          photos={photos}
          text={{ [headlineKeyOf(items)]: fresh }}
        />
      )}
      {sharing && <CreatorShare d={sharing} lang={L} onClose={() => setSharing(null)} />}
    </>
  );
}

/** The headline field key of the first Creator card (previews of all three say "Fresh today" like the posts will). */
function headlineKeyOf(items: Item[]): string {
  const first = items.find((i) => i.job);
  return (first && headlineKey(first.tplId)) || 'name';
}
/** "Getting your photo…" while the plugin is still copying (cold start with a big photo). */
function GettingPhoto({ lang }: { lang: Lang }) {
  const t = dStrings(lang);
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
