import type { Template } from '../engine/types';
import { birthdayTpl } from './birthday';
import { catalogueTpl } from './catalogue';
import { chromeTpl } from './chrome';
import { countdownTpl } from './countdown';
import { coverTpl } from './cover';
import { dropTpl } from './drop';
import { dumpTpl } from './dump';
import { filmrollTpl } from './filmroll';
import { filmstripTpl } from './filmstrip';
import { flashcutTpl } from './flashcut';
import { frameTpl } from './frame';
import { glitchTpl } from './glitch';
import { journalTpl } from './journal';
import { moodboardTpl } from './moodboard';
import { nowPlayingTpl } from './nowplaying';
import { panoramaTpl } from './panorama';
import { recapTpl } from './recap';
import { splitTpl } from './split';
import { ticketTpl } from './ticket';

/** Order on the home screen: a mix of looks, so the first screen already shows the range. */
export const TEMPLATES: Template[] = [
  flashcutTpl,
  dumpTpl,
  panoramaTpl,
  nowPlayingTpl,
  coverTpl,
  filmrollTpl,
  glitchTpl,
  ticketTpl,
  moodboardTpl,
  journalTpl,
  countdownTpl,
  filmstripTpl,
  chromeTpl,
  catalogueTpl,
  recapTpl,
  dropTpl,
  birthdayTpl,
  frameTpl,
  splitTpl,
];
