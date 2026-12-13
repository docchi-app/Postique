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

/** Home order: personal templates first, a mix of looks; shop templates at the end. */
export const TEMPLATES: Template[] = [
  dumpGridTpl,
  bentoTpl,
  boothTpl,
  scrapbookTpl,
  puzzleTpl,
  dayInLifeTpl,
  flashcutTpl,
  editorialTpl,
  mosaicTpl,
  bestieTpl,
  classicTpl,
  dumpTpl,
  scatterTpl,
  panoramaTpl,
  sideBySideTpl,
  nowPlayingTpl,
  magGridTpl,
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
