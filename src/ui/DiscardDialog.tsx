import type { Strings } from '../i18n';
import { Confirm } from './Confirm';

/**
 * Asked when the editor is left with changes that were not saved. With autosave (drafts) it only comes up when the draft could not be
 * written (`fail`: the phone is out of space, or this browser window does not allow drafts), or for a post the person chose not to keep.
 * Back (the phone's or the browser's) and Esc mean "Keep editing".
 */
export function DiscardDialog({ s, onKeep, onDiscard, fail, onFree }: { s: Strings; onKeep: () => void; onDiscard: () => void; fail?: 'quota' | 'unavailable'; onFree?: () => void }) {
  return (
    <Confirm
      title={fail ? s.failTitle : s.discardTitle}
      body={fail ? (fail === 'quota' ? s.failFull : s.failPriv) : s.discardBody}
      no={s.keepEditing}
      yes={s.discard}
      onNo={onKeep}
      onYes={onDiscard}
      extra={fail === 'quota' && onFree ? { label: s.freeUp, onClick: onFree } : undefined}
      danger={false}
    />
  );
}
