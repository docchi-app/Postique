/**
 * Which buttons the Share sheet shows, in which order, and what each one gets (AC-D1). Pure (unit-tested).
 *  - The lead button is the last target used; the first time it is WhatsApp Status (the shop's habit), else Save.
 *  - Two WhatsApps and no remembered choice: both Status buttons are big (the two buttons ARE the choice, screen 13); after a choice the other one is a tile.
 *  - A format the job does not have has no button (Reel only for jobs with a Reel cut; never "coming soon").
 */
import type { TargetId } from './state';

export type Fmt = 'feed45' | 'status916' | 'reel916' | 'story916';
export type Installed = { wa: boolean; wab: boolean; ig: boolean };

export type Target = {
  id: TargetId;
  /** What the person gets: the format exported for it. */
  fmt: Fmt;
  /** WhatsApp / Business / Instagram package, when the target opens one app. */
  pkg?: 'com.whatsapp' | 'com.whatsapp.w4b' | 'com.instagram.android';
  kind: 'status' | 'post' | 'story' | 'reel' | 'save';
  video?: boolean;
};

const PKG = { wa: 'com.whatsapp', wab: 'com.whatsapp.w4b', ig: 'com.instagram.android' } as const;

/** Every target this job and this phone can do, unordered. */
export function targetsFor(formats: readonly Fmt[], inst: Installed): Target[] {
  const has = (f: Fmt) => formats.includes(f);
  const out: Target[] = [];
  const status: Fmt | null = has('status916') ? 'status916' : null;
  if (status) {
    if (inst.wab) out.push({ id: 'wab', fmt: status, pkg: PKG.wab, kind: 'status' });
    if (inst.wa) out.push({ id: 'wa', fmt: status, pkg: PKG.wa, kind: 'status' });
    // No WhatsApp found (website, or the check failed): Status still works through the system chooser.
    if (!inst.wa && !inst.wab) out.push({ id: 'status', fmt: status, kind: 'status' });
  }
  if (has('feed45')) out.push({ id: 'igpost', fmt: 'feed45', pkg: inst.ig ? PKG.ig : undefined, kind: 'post' });
  const story: Fmt | null = has('story916') ? 'story916' : status;
  if (story) out.push({ id: 'igstory', fmt: story, pkg: inst.ig ? PKG.ig : undefined, kind: 'story' });
  if (has('reel916')) out.push({ id: 'igreel', fmt: 'reel916', pkg: inst.ig ? PKG.ig : undefined, kind: 'reel', video: true });
  out.push({ id: 'save', fmt: formats[0] ?? 'feed45', kind: 'save' });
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

export function layoutFor(all: Target[], last: TargetId | undefined): Layout {
  const byId = (id: TargetId | undefined) => all.find((t) => t.id === id);
  const wapps = all.filter((t) => t.id === 'wa' || t.id === 'wab');
  const two = wapps.length === 2;
  const remembered = byId(last);
  const choose = two && !(remembered && remembered.kind === 'status');
  // Business first when nothing is remembered: the shop's own number lives there.
  const lead = choose ? wapps.find((t) => t.id === 'wab') ?? wapps[0] : remembered ?? all.find((t) => t.kind === 'status') ?? all[all.length - 1];
  const rows = choose ? wapps.filter((t) => t !== lead) : [];
  const tiles = all.filter((t) => t !== lead && !rows.includes(t));
  // Tiles keep a stable order: WhatsApp, Post, Story, Reel, Save.
  const rank = { status: 0, post: 1, story: 2, reel: 3, save: 4 } as const;
  tiles.sort((a, b) => rank[a.kind] - rank[b.kind]);
  return { lead, rows, tiles, choose };
}
