/*
 * The Share sheet for a Creator draft: from the editor (App shows it in place of the Save sheet, `onSaved` marks the draft "Saved ✓" like the old
 * Save sheet did) and from the Today card (`openShare(draftId)`, hosted by <ShareIntake/>).
 */
import { useMemo } from 'react';
import type { Lang } from '../../i18n';
import type { Draft } from '../../ui/Editor';
import { templateOf } from '../../drafts/codec';
import { kitStore } from '../kitStore';
import { liveKit } from '../live';
import { templateFor } from '../jobs';
import { JOBS } from '../jobs';
import { ShareSheet, type ShareSubject } from './ShareSheet';
import { factsOf, renderDraft } from './render';
import { shareKit } from './kit';

export function subjectOf(d: Draft, onShared?: () => void): ShareSubject {
  const c = d.creator!;
  const feedId = templateFor(c.job, 'feed45');
  const feed = feedId ? templateOf(feedId) : undefined;
  return {
    rev: String(Date.now()),
    formats: JOBS[c.job].formats,
    feedSlides: feed?.pages ?? 1,
    facts: factsOf(d),
    number: liveKit().wa?.number,
    async saveNumber(digits) {
      const k = kitStore.peek();
      // No kit made yet (the neutral kit): the number still goes on this share's posts; there is nothing to store it in.
      if (!k) return;
      const i = await shareKit().then((x) => x.installed()).catch(() => null);
      const app = i?.wa && i.wab ? 'both' : i?.wab ? 'wab' : 'wa';
      await kitStore.put({ ...k, wa: { number: digits, app } });
    },
    render: (fmt, o) => renderDraft(d, fmt, o),
    onShared,
  };
}

export function CreatorShare({ d, lang, onClose, onSaved }: { d: Draft; lang: Lang; onClose: () => void; onSaved?: () => void }) {
  const subject = useMemo(() => subjectOf(d, onSaved), [d]); // eslint-disable-line react-hooks/exhaustive-deps
  return <ShareSheet subject={subject} lang={lang} onClose={onClose} />;
}
