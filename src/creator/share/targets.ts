/**
 * Which buttons the Share sheet shows, in which order, and what each one gets (AC-D1). Pure (unit-tested).
 *  - The lead button is the last target used; the first time it is WhatsApp Status (the shop's habit), else Save.
 *  - Two WhatsApps and no remembered choice: both Status buttons are big (the two buttons ARE the choice, screen 13); after a choice the other one is a tile.
 *  - Save writes the format that was on screen when the sheet opened (D-108); none, or one the job lacks = the job's first. The other targets keep their own.
 *  - A format the job does not have has no button (Reel only for jobs with a Reel cut; never "coming soon").
 *  - Instagram Story has no direct hand-off in R1 (no Facebook App ID): the 9:16 image goes to Instagram like any other and the person picks Story there.
 */
import type { Fmt } from '../contract';
import { PKG, type Installed } from '../../platform/shareKit';
import type { TargetId } from './state';

export type Target = {
  id: TargetId;
  /** What the person gets: the format exported for it. */
  fmt: Fmt;
  /** WhatsApp / Business / Instagram package, when the target opens one app; none = the system chooser. */
  pkg?: string;
  kind: 'status' | 'post' | 'story' | 'reel' | 'save';
};

/** Every target this job and this phone can do, in the order the tiles show (WhatsApp, Post, Story, Reel, Save). `onScreen`: what the person is looking at. */
export function targetsFor(formats: readonly Fmt[], inst: Installed, onScreen?: Fmt): Target[] {
  const has = (f: Fmt) => formats.includes(f);
  const ig = inst.ig ? PKG.ig : undefined;
  const out: Target[] = [];
  if (has('status916')) {
    if (inst.wab) out.push({ id: 'wab', fmt: 'status916', pkg: PKG.wab, kind: 'status' });
    if (inst.wa) out.push({ id: 'wa', fmt: 'status916', pkg: PKG.wa, kind: 'status' });
    // No WhatsApp found (website, or the check failed): Status still works through the system chooser.
    if (!inst.wa && !inst.wab) out.push({ id: 'status', fmt: 'status916', kind: 'status' });
  }
  if (has('feed45')) out.push({ id: 'igpost', fmt: 'feed45', pkg: ig, kind: 'post' });
  const story: Fmt | null = has('story916') ? 'story916' : has('status916') ? 'status916' : null;
  if (story) out.push({ id: 'igstory', fmt: story, pkg: ig, kind: 'story' });
  if (has('reel916')) out.push({ id: 'igreel', fmt: 'reel916', pkg: ig, kind: 'reel' });
  out.push({ id: 'save', fmt: onScreen && has(onScreen) ? onScreen : (formats[0] ?? 'feed45'), kind: 'save' });
  return out;
}

export type Layout = {
  /** The big lime button. */
  lead: Target;
  /** More big buttons under it (the second WhatsApp when nothing is remembered yet). */
  rows: Target[];
  /** The small tiles. */
  tiles: Target[];
  /** True when two WhatsApps are on the phone and the person has not chosen one yet ("Status goes on:"). */
  choose: boolean;
};

/** `creator`: an @handle creator posts to Instagram first (screen 37): with nothing remembered the Instagram post leads and the two-WhatsApp question waits for a WhatsApp tap. */
export function layoutFor(all: Target[], last: TargetId | undefined, creator = false): Layout {
  const remembered = all.find((t) => t.id === last);
  const post = creator && !remembered ? all.find((t) => t.kind === 'post') : undefined;
  if (post) return { lead: post, rows: [], tiles: all.filter((t) => t !== post), choose: false };
  const wapps = all.filter((t) => t.id === 'wa' || t.id === 'wab');
  const choose = wapps.length === 2 && remembered?.kind !== 'status';
  // Business first when nothing is remembered: the shop's own number lives there (`targetsFor` lists it first).
  const lead = choose ? wapps[0] : (remembered ?? all.find((t) => t.kind === 'status') ?? all[all.length - 1]);
  const rows = choose ? wapps.slice(1) : [];
  return { lead, rows, tiles: all.filter((t) => t !== lead && !rows.includes(t)), choose };
}
