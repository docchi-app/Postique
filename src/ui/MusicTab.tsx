import type { Strings } from '../i18n';
import '../music/player'; // registers the player (and the QA hook)
import { GearIcon } from './DraftRow';
import { NoteIcon } from './TabBar';

/** The Music tab, a placeholder until the music work (W3) lands. Only reachable with the flag on (shellFlags.ts), which users do not have yet. */
export function MusicTab({ s, onSettings }: { s: Strings; onSettings: () => void }) {
  return (
    <div className="music-tab">
      <header className="top music-top">
        <h1>{s.musicTitle}</h1>
        <button className="gb" onClick={onSettings} aria-label={s.settingsBtn}>
          <GearIcon />
        </button>
      </header>
      <div className="music-empty">
        <span className="music-ic" aria-hidden>
          <NoteIcon size={28} />
        </span>
        <p>{s.musicSoon}</p>
      </div>
    </div>
  );
}
