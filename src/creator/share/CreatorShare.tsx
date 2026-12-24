/*
 * The Share sheet for a Creator draft: from the editor (App shows it in place of the Save sheet, `onSaved` marks the draft "Saved ✓" like the old
 * Save sheet did) and from the Today card (`openShare(draftId)`, hosted by <ShareIntake/>).
 */
import { useMemo } from 'react';
import type { Lang } from '../../i18n';
import type { Draft } from '../../ui/Editor';
import { kitStore } from '../kitStore';
import { liveKit } from '../live';
import { JOBS } from '../jobs';
import { shareKit } from './kit';
import { feedSlidesOf } from './headline';
import { factsOf, renderDraft, variantOf } from './render';
import { inputPages } from '../../engine/render';
import { GOTO, missingOf } from '../missing';
import { motionLevel } from '../../engine/doc/motion';
import { ShareSheet, type ShareSubject } from './ShareSheet';

function subjectOf(d: Draft, lang: Lang, onShared?: () => void): ShareSubject {
  const job = d.creator!.job;
  return {
    formats: JOBS[job].formats,
    onScreen: d.creator!.fmt,
    // the 4:5 post's slides RIGHT NOW: this draft's own items and words (a doc template's count follows its items, its "How to order" tail and the rows' height)
    feedSlides: () => {
      const dv = variantOf(d, 'feed45');
      return dv?.seq ? inputPages({ template: dv.tpl, seq: dv.seq, text: dv.text }) : feedSlidesOf(job);
    },
    facts: factsOf(d),
    creator: kitStore.peek()?.kind === 'creator',
    number: liveKit().wa?.number,
    async saveNumber(digits) {
      const k = kitStore.peek();
      // No kit made yet (the neutral kit): the number still goes on this share's posts; there is nothing to store it in.
      if (!k) return;
      const i = await shareKit().then((x) => x.installed()).catch(() => null);
      await kitStore.put({ ...k, wa: { number: digits, app: i?.wa && i.wab ? 'both' : i?.wab ? 'wab' : 'wa' } });
    },
    // S3/S4: the song, its start, volume, the Look Motion strength and the reel's transition join the render cache key.
    mkey: [d.reel?.music ? `${d.reel.music.src}:${d.reel.music.id}:${d.reel.music.start}:${d.reel.music.vol}:${d.reel.music.sync}` : '', d.creator?.look.motion ?? ''].join('|'),
    render: (fmt, o) => renderDraft(d, fmt, o),
    canMotion: (fmt) => {
      const dv = variantOf(d, fmt);
      return fmt !== 'reel916' && !!dv?.tpl.seq && !!dv.creator && motionLevel(dv.creator.look) !== 'none';
    },
    onShared,
    missing: missingOf(d, lang === 'hi') ?? undefined,
    // only the editor's sheet has a box to go to (the Today card's has no editor under it: `onSaved` is the editor's)
    goTo: onShared && ((to) => void window.dispatchEvent(new CustomEvent(GOTO, { detail: to }))),
  };
}

export function CreatorShare({ d, lang, onClose, onSaved }: { d: Draft; lang: Lang; onClose: () => void; onSaved?: () => void }) {
  const subject = useMemo(() => subjectOf(d, lang, onSaved), [d, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  return <ShareSheet subject={subject} lang={lang} onClose={onClose} />;
}
