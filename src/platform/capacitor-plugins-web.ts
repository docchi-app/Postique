/**
 * Stands in for `@capacitor/filesystem` and `@capacitor/share` in the website build (see vite.config.ts). Only `platform/nativeSave.ts`
 * uses them, and nothing in the website build ever reaches that file; this just lets the bundler resolve its imports.
 */
const never = async (): Promise<never> => {
  throw new Error('Native files are only available in the app');
};

export const Directory = { Cache: 'CACHE' } as const;
export const Filesystem = { writeFile: never, appendFile: never, getUri: never, rmdir: never, readdir: never };
export const Share = { share: never };
