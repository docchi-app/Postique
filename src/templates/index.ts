import type { Template } from '../engine/types';
import { bestieTpl } from './bestie';
import { bentoTpl } from './bento';
import { birthdayTpl } from './birthday';
import { boothTpl } from './booth';
import { catalogueTpl } from './catalogue';
import { chromeTpl } from './chrome';
import { countdownTpl } from './countdown';
import { coverTpl } from './cover';
import { dayInLifeTpl } from './dayinlife';
import { dropTpl } from './drop';
import { dumpTpl } from './dump';
import { dumpGridTpl } from './dumpgrid';
import { editorialTpl } from './editorial';
import { filmrollTpl } from './filmroll';
import { filmstripTpl } from './filmstrip';
import { flashcutTpl } from './flashcut';
import { frameTpl } from './frame';
import { glitchTpl } from './glitch';
import { journalTpl } from './journal';
import { monthRecapTpl } from './monthrecap';
import { moodboardTpl } from './moodboard';
import { nowPlayingTpl } from './nowplaying';
import { panoramaTpl } from './panorama';
import { polaroidWallTpl } from './polaroidwall';
import { recapTpl } from './recap';
import { scrapbookTpl } from './scrapbook';
import { splitTpl } from './split';
import { ticketTpl } from './ticket';
import { classicTpl } from './classic';
import { magGridTpl } from './magrid';
import { mosaicTpl } from './mosaic';
import { puzzleTpl } from './puzzle';
import { puzzleMixTpl } from './puzzlemix';
import { scatterTpl } from './scatter';
import { sideBySideTpl } from './sidebyside';
import { stripsTpl } from './strips';
import { cutoutsTpl } from './cutouts';
import { framesTpl } from './frames';
import { gridRunTpl } from './gridrun';
import { shorelineTpl } from './shoreline';
import { dumpW0Tpl } from './wave0/dump';
import { tipsTpl } from './wave0/tips';
import { wrappedTpl } from './wave0/wrapped';
import { WAVE1 } from './wave1';

/**
 * Home order: personal templates first, a mix of looks; shop templates at the end.
 * The three wave-0 templates (owner OK 2026-12-15) lead: the 4-slide photo dump, the 5-slide year wrapped, the 5-slide tips carousel.
 */
export const TEMPLATES: Template[] = [
  dumpW0Tpl,
  wrappedTpl,
  tipsTpl,
  ...WAVE1,
  dumpGridTpl,
  bentoTpl,
  shorelineTpl,
  boothTpl,
  scrapbookTpl,
  puzzleTpl,
  dayInLifeTpl,
  flashcutTpl,
  editorialTpl,
  mosaicTpl,
  gridRunTpl,
  bestieTpl,
  classicTpl,
  dumpTpl,
  scatterTpl,
  framesTpl,
  panoramaTpl,
  sideBySideTpl,
  nowPlayingTpl,
  magGridTpl,
  cutoutsTpl,
  polaroidWallTpl,
  puzzleMixTpl,
  stripsTpl,
  monthRecapTpl,
  coverTpl,
  filmrollTpl,
  glitchTpl,
  moodboardTpl,
  ticketTpl,
  journalTpl,
  countdownTpl,
  filmstripTpl,
  chromeTpl,
  recapTpl,
  birthdayTpl,
  frameTpl,
  splitTpl,
  dropTpl,
  catalogueTpl,
];

/**
 * What Home lists: every template except the hidden ones (near-duplicates, see docs/team/research/audit-1a.md).
 * A hidden template keeps its file and id, and its editor still opens (QA scripts use TEMPLATES, which has them all).
 */
export const HOME_TEMPLATES: Template[] = TEMPLATES.filter((t) => !t.hidden);
