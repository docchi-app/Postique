/** Set by vite.config.ts: package version plus the short commit, e.g. `0.1.0+abc1234`. */
declare const __APP_BUILD__: string;
/** The native API number this build was made with (native-api.json). A bundle runs only on an APK whose number is at least this. */
declare const __NATIVE_API__: number;
/** When this build's commit was made (unix seconds; 0 when unknown). A web update is only taken if its commit is newer. */
declare const __COMMIT_TIME__: number;
/** True only in the app build (`vite build --mode native`). */
declare const __NATIVE_BUILD__: boolean;
/** True only in the CI test build of the app (`PQ_TEST=1 vite build --mode native`). */
declare const __PQ_TEST__: boolean;
declare const __PQ_LOG__: boolean;
