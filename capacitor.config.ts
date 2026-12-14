import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.postique',
  appName: 'Postique',
  // The app build (`npm run build:native`) goes to its own folder, so the Pages build in dist/ keeps its service worker.
  webDir: 'dist-native',
  backgroundColor: '#0b0b0c',
  android: {
    backgroundColor: '#0b0b0c',
  },
  plugins: {
    // Light icons on the dark bars. The app sits below the status bar (no edge to edge yet; see vite.config.ts).
    SystemBars: { style: 'DARK', insetsHandling: 'native' },
    SplashScreen: {
      // Hides as soon as the first frame is ready; the dark colour is also the WebView and window background.
      launchShowDuration: 0,
      launchAutoHide: true,
      backgroundColor: '#0b0b0c',
      showSpinner: false,
    },
  },
};

export default config;
