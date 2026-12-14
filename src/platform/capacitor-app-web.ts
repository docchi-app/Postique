/**
 * Stands in for `@capacitor/app` in the website build (see vite.config.ts), which has no hardware back button.
 * It only keeps the back listener and counts `minimizeApp` calls on `window.__capApp`, so qa/back.mjs can press "back".
 */
type Hook = { backButton?: () => void; minimized: number };
const hook = () => ((window as unknown as { __capApp?: Hook }).__capApp ??= { minimized: 0 });

export const App = {
  addListener: async (event: string, fn: () => void) => {
    if (event === 'backButton') hook().backButton = fn;
    return { remove: async () => void (hook().backButton === fn && delete hook().backButton) };
  },
  minimizeApp: async () => void hook().minimized++,
};
