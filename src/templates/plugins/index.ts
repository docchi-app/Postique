/*
 * Plugins (S1): the behaviour a doc's JSON cannot say, by NAME (≤150 lines each, Review DA). A doc with an unknown plugin fails validation.
 * A plugin gets the runtime (cx, theme, page, text options), its box in post px and its string/number/boolean args; the engine wraps it in save()/restore().
 */
import type { Rt } from '../../engine/doc/draw';
import type { PBox } from '../../engine/doc/types';

export type Plugin = (rt: Rt, box: PBox, args: Record<string, string | number | boolean>) => void;
const REG = new Map<string, Plugin>();
export const registerPlugin = (name: string, fn: Plugin) => void REG.set(name, fn);
export const getPlugin = (name: string) => REG.get(name);
export const hasPlugin = (name: string) => REG.has(name);
export const PLUGIN_NAMES = () => [...REG.keys()];
