import type { Template } from '../engine/types';
import { birthdayTpl } from './birthday';
import { coverTpl } from './cover';
import { dropTpl } from './drop';
import { dumpTpl } from './dump';
import { frameTpl } from './frame';
import { recapTpl } from './recap';
import { splitTpl } from './split';
import { ticketTpl } from './ticket';

export const TEMPLATES: Template[] = [coverTpl, dumpTpl, ticketTpl, recapTpl, dropTpl, birthdayTpl, frameTpl, splitTpl];
