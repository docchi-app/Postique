/**
 * Starts the notification side in the app, before React (main.tsx), next to the web-update module: its own try/catch, so a screen that fails to render
 * can never take the tap listener down with it, and a notification tap that STARTED the app is caught (the plugin holds it until a listener exists).
 */
import { Notify, available } from './native';
import { initNotify } from './ask';
import { recordTap, startRun } from './run';
import { getSeen } from './seen';

export async function startNotify(): Promise<void> {
  try {
    // The seen-templates list (and its first-run baseline) is kept on every launch, whatever the switches say.
    getSeen();
    if (!(await available())) return;
    await Notify.addListener('tap', (e) => {
      try {
        recordTap(e);
      } catch {
        // never throw into the bridge
      }
    });
    await initNotify();
    // CI only (PQ_TEST build): the hook the emulator test drives. Not in any other build.
    if (__PQ_TEST__) await import('./testHook');
    startRun();
  } catch (e) {
    console.log('[postique] notify start failed:', String(e));
  }
}
