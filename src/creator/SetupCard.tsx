/*
 * First run on Creator (AC-A1, AC-A2): one card in the song card's slot, no wizard. Who's this for? -> name (kind guessed, 6 chips) -> 3 photos.
 * It only collects; `Home` owns the kit and passes what to do with the answers. Screens 01-03 and 06-08 (screens2).
 */
import { useEffect, useRef, useState } from 'react';
import type { Lang } from '../i18n';
import { guessKind, guessLang, KINDS, type ShopKind } from './kindGuess';
import { STRINGS_A } from './strings-a';
import './creator.css';

export type SetupPhase = 'choose' | 'name' | 'photos' | 'busy';

type Props = {
  lang: Lang;
  phase: SetupPhase;
  /** Phase "photos": the name and kind already saved. */
  name?: string;
  kind?: ShopKind;
  onPersonal: () => void;
  onCreator: () => void;
  /** The name step is done: the kit exists from here on. */
  onName: (name: string, kind: ShopKind, kindTouched: boolean) => void;
  onFiles: (files: File[]) => void;
  onLater: () => void;
  /** Phase "photos": edit the name again. */
  onEditName: () => void;
};

const IcoPerson = () => (
  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <circle cx="12" cy="8" r="3.6" />
    <path d="M4.5 20c.8-3.6 3.8-5.6 7.5-5.6s6.700 2 7.500 5.600" />
  </svg>
);
const IcoShop = () => (
  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M4 9.500 5.500 4h13L20 9.500" />
    <path d="M4 9.500c0 1.400 1.100 2.500 2.500 2.500S9 10.900 9 9.500c0 1.400 1.100 2.500 3 2.500s3-1.100 3-2.500c0 1.400 1.100 2.500 2.500 2.500S20 10.900 20 9.500" />
    <path d="M5.500 12v8h13v-8M10 20v-4.500h4V20" />
  </svg>
);
const Arrow = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);
const Check = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="m5 12.500 4.500 4.500L19 7.500" />
  </svg>
);
const Plus = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

/** The word of the name that decided the kind ("Bakes"), for "Guessed from “Bakes”". */
function reasonWord(name: string, kind: ShopKind): string {
  if (kind === 'creator' && name.trim().startsWith('@')) return '@';
  const words = name.trim().split(/\s+/);
  for (const w of words) if (w.length > 1 && guessKind(w) === kind) return w;
  return words[0] ?? '';
}

export function SetupCard({ lang, phase, name: saved, kind: savedKind, onPersonal, onCreator, onName, onFiles, onLater, onEditName }: Props) {
  const t = STRINGS_A[lang];
  const [name, setName] = useState(saved ?? '');
  const [kind, setKind] = useState<ShopKind>(savedKind ?? 'other');
  const [touched, setTouched] = useState(false);
  const inp = useRef<HTMLInputElement>(null);
  const files = useRef<HTMLInputElement>(null);
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (phase === 'name') {
      inp.current?.focus({ preventScroll: true });
      root.current?.scrollIntoView({ block: 'start' });
    }
  }, [phase]);
  const change = (v: string) => {
    setName(v);
    if (!touched) setKind(guessKind(v));
  };
  const ok = name.trim().length > 0;
  const go = () => ok && onName(name.trim(), kind, touched);
  if (phase === 'choose')
    return (
      <section className="cr-card" ref={root} aria-label={t.whoFor}>
        <h2 className="cr-h">{t.whoFor}</h2>
        <div className="cr-who">
          <button className="cr-tile" onClick={onPersonal}>
            <IcoPerson />
            <b>{t.personal}</b>
            <span>{t.personalSub}</span>
          </button>
          <button className="cr-tile cr-tile-c" onClick={onCreator}>
            <IcoShop />
            <b>{t.creator}</b>
            <span>{t.creatorSub}</span>
          </button>
        </div>
      </section>
    );
  if (phase === 'name')
    return (
      <section className="cr-card" ref={root} aria-label={t.nameTitle}>
        <div className="cr-row">
          <h2 className="cr-h">{t.nameTitle}</h2>
          <span className="cr-tag">{t.creator}</span>
        </div>
        <form
          className="cr-field"
          onSubmit={(e) => {
            e.preventDefault();
            go();
          }}
        >
          <input
            ref={inp}
            value={name}
            maxLength={40}
            enterKeyHint="next"
            autoComplete="off"
            autoCapitalize="words"
            spellCheck={false}
            placeholder={t.namePlaceholder}
            aria-label={t.nameTitle}
            onChange={(e) => change(e.target.value)}
          />
          <button type="submit" className="cr-go" disabled={!ok} aria-label={t.nameGo}>
            <Arrow />
          </button>
        </form>
        <div className="cr-kinds" role="group" aria-label={t.fKind}>
          {KINDS.map((k) => (
            <button
              key={k}
              type="button"
              className={'cr-kind' + (k === kind ? ' on' : '')}
              aria-pressed={k === kind}
              onClick={() => {
                setKind(k);
                setTouched(true);
              }}
            >
              {k === kind && <Check />}
              {t.kinds[k]}
            </button>
          ))}
        </div>
        <p className="cr-note">
          {!touched && ok && kind !== 'other' ? t.guessed(reasonWord(name, kind)) : t.guessedNone}
          {guessLang(name) === 'hi' && t.hindiNote ? ' ' + t.hindiNote : ''}
        </p>
      </section>
    );
  const busy = phase === 'busy';
  return (
    <section className={'cr-card' + (busy ? ' busy' : '')} ref={root} aria-label={t.photosTitle} aria-busy={busy}>
      <div className="cr-named">
        <span className="cr-tick" aria-hidden>
          <Check />
        </span>
        <b>{saved}</b>
        <button className="cr-edit" onClick={onEditName} disabled={busy}>
          {t.kinds[savedKind ?? kind]} · {t.edit}
        </button>
      </div>
      <h2 className="cr-h">{t.photosTitle}</h2>
      <p className="cr-sub">{busy ? t.working : t.photosSub}</p>
      <input
        ref={files}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          const f = Array.from(e.target.files ?? []).slice(0, 3);
          e.target.value = '';
          if (f.length) onFiles(f);
        }}
      />
      <div className="cr-btns">
        <button className="cr-add" onClick={() => files.current?.click()} disabled={busy}>
          <Plus />
          {t.addPhotos}
        </button>
        <button className="cr-later" onClick={onLater} disabled={busy}>
          {t.later}
        </button>
      </div>
    </section>
  );
}
