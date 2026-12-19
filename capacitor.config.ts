import type { CapacitorConfig } from '@capacitor/cli';

// Emulator test of web updates only (android/ci/ota.sh builds with PQ_OTA_TEST=1): plain http to the build machine. Never set for the APK people install.
const otaTest = process.env.PQ_OTA_TEST === '1';

const config: CapacitorConfig = {
  appId: 'app.postique',
  appName: 'Postique',
  // The app build (`npm run build:native`) goes to its own folder, so the Pages build in dist/ keeps its service worker.
  webDir: 'dist-native',
  backgroundColor: '#0b0b0c',
  ...(otaTest ? { android: { allowMixedContent: true } } : {}),
  plugins: {
    // Light icons on the dark bars. The app sits below the status bar (no edge to edge yet; see vite.config.ts).
    SystemBars: { style: 'DARK', insetsHandling: 'native' },
    SplashScreen: {
      // Hides as soon as the first frame is ready (the dark colour itself is set in android/.../values/styles.xml).
      launchShowDuration: 0,
    },
    // Web updates over the air (docs/team/features/ota-updates.md). Manual mode: the app's own code (src/platform/ota.ts) looks for a newer bundle on
    // the website and tells the plugin to download it. Every call to the plugin vendor's cloud is off: no update check, no stats, no channel lookup.
    CapacitorUpdater: {
      autoUpdate: false,
      directUpdate: false,
      updateUrl: '',
      statsUrl: '',
      channelUrl: '',
      // A new APK drops any bundle that came over the air (it carries the newer built-in web app).
      resetWhenUpdate: true,
      // A bundle that has not said "ready" (after Home's first frame) in this time is rolled back.
      // The emulator test gets 30 s: a CI emulator needs 8 s (a slow runner 12 s or more) from the page reload to "ready", so 10 s is a coin flip there
      // (run 50500733526: every good bundle rolled back). The shipped app keeps 10 s.
      appReadyTimeout: otaTest ? 30000 : 10000,
      // Off: a bundle that failed stays on the phone marked as failed (src/platform/ota.ts keeps the newest 3), which is how the app knows not to fetch it again.
      autoDeleteFailed: false,
      autoDeletePrevious: true,
      // https only, for downloads too. Off only in the emulator test.
      httpsOnly: !otaTest,
    },
  },
};

export default config;
