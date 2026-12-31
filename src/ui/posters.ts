/*
 * The ready-made picture of each template's card (src/posters/<id>.webp, made by scripts/posters.mjs). The build gives each
 * a hashed name, so a new picture is a new address and the service worker may keep the files for good.
 */
const FILES = import.meta.glob('../posters/*.webp', { eager: true, query: '?url&no-inline', import: 'default' }) as Record<string, string>;

export const posterOf = (id: string): string | undefined => FILES[`../posters/${id}.webp`];
