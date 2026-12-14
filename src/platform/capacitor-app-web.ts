/**
 * Stands in for `@capacitor/app` in the website build (see vite.config.ts). The website has no hardware back button, so nothing
 * here runs for a visitor; it only keeps the listener and counts `minimizeApp` calls on `window.__capApp`, so qa/back.mjs can press "back".
 */
type Hook = { listeners: Record<string, () => void>; minimized: number };
const hook = (): Hook => {
  const w = window as unknown as { __capApp?: Hook };
  return (w.__capApp ??= { listeners: {}, minimized: 0 });
};

export const App = {
  addListener: async (event: string, fn: () => void) => {
    hook().listeners[event] = fn;
    return { remove: async () => void delete hook().listeners[event] };
  },
  minimizeApp: async () => void hook().minimized++,
};
