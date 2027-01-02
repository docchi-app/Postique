/** Wave 5: any-occasion photo carousels (D-100). Registered first in src/templates/index.ts; Home lists them in src/ui/homeSplit.ts. */
import type { Template } from '../../engine/types';
import { albumCopy, albumTpl } from './album';
import { byHandCopy, byHandTpl } from './byhand';
import { contactCopy, contactTpl } from './contact';
import { gutterCopy, gutterTpl } from './gutter';
import { insetCopy, insetSafeTpl, insetTpl } from './inset';
import { longViewCopy, longViewSafeTpl, longViewTpl } from './longview';
import { magazineCopy, magazineTpl } from './magazine';
import { overCopy, overSafeTpl, overTpl } from './over';
import { ribbonCopy, ribbonTpl } from './ribbon';
import { toneCopy, toneTpl } from './tone';
import { tornCopy, tornTpl } from './torn';
import { whiteRoomCopy, whiteRoomTpl } from './whiteroom';

export const WAVE5: Template[] = [
  albumTpl, tornTpl, toneTpl, ribbonTpl, magazineTpl, gutterTpl, overTpl, contactTpl, whiteRoomTpl, longViewTpl, byHandTpl, insetTpl,
  overSafeTpl, longViewSafeTpl, insetSafeTpl,
];

/** Example copy per template (Hinglish and Hindi sets), for the QA harness. */
export const DRAFT_COPY: Record<string, { hinglish: Record<string, string>; hindi: Record<string, string> }> = {
  [albumTpl.id]: albumCopy,
  [tornTpl.id]: tornCopy,
  [toneTpl.id]: toneCopy,
  [ribbonTpl.id]: ribbonCopy,
  [magazineTpl.id]: magazineCopy,
  [gutterTpl.id]: gutterCopy,
  [overTpl.id]: overCopy,
  [contactTpl.id]: contactCopy,
  [whiteRoomTpl.id]: whiteRoomCopy,
  [longViewTpl.id]: longViewCopy,
  [byHandTpl.id]: byHandCopy,
  [insetTpl.id]: insetCopy,
  [overSafeTpl.id]: overCopy,
  [longViewSafeTpl.id]: longViewCopy,
  [insetSafeTpl.id]: insetCopy,
};
