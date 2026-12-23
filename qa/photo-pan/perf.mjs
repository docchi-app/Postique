/* Part `perf`: frame times while a finger drags a zoomed photo, with the CPU slowed 4 times. Run it alone. */
import * as P from './ui.mjs';

export async function run(check) {
  for (const kind of ['carousel', 'story']) {
    const s = await P.open({ reduce: false, dpr: +(process.env.DPR || 2) });
    const { page } = s;
    const files = [];
    for (let i = 0; i < 6; i++) files.push(await P.makePhoto(page, `${P.SC}/p${i}.jpg`, 3000, 2000, true));
    await P.post(s, kind, files);
    await P.sleep(2000);
    // IDLE=1: only the screen at rest, with no photo picked (also run on a build from before the feature, to compare).
    if (process.env.IDLE) {
      await s.cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await P.sleep(8000);
      const f = await page.evaluate(() => new Promise((done) => {
        const f = [];
        let last = performance.now();
        const t0 = last;
        const tick = (t) => (f.push(t - last), (last = t), t - t0 < 4000 ? requestAnimationFrame(tick) : done(f.slice(1).sort((a, b) => a - b)));
        requestAnimationFrame(tick);
      }));
      console.log(`     ${kind} 4x CPU, idle, none picked: median ${f[f.length >> 1].toFixed(1)} ms, worst ${f[f.length - 1].toFixed(1)}`);
      await s.close();
      continue;
    }
    const at = await P.pickOnCard(s);
    await P.pinch(s, at, 2);
    await P.sleep(1500);
    await s.cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await P.sleep(1500);
    const start = () =>
      page.evaluate(() => {
        window.__f = [];
        let last = performance.now();
        const tick = (t) => (window.__f.push(t - last), (last = t), (window.__r = requestAnimationFrame(tick)));
        window.__r = requestAnimationFrame(tick);
      });
    const stop = async () => {
      const f = (await page.evaluate(() => (cancelAnimationFrame(window.__r), window.__f.slice(1)))).sort((a, b) => a - b);
      return { n: f.length, median: f[f.length >> 1], p95: f[Math.floor(f.length * 0.95)], worst: f[f.length - 1] };
    };
    const say = (r) => `median ${r.median.toFixed(1)} ms, 95th ${r.p95.toFixed(1)}, worst ${r.worst.toFixed(1)}, ${r.n} frames`;
    await start();
    await P.sleep(2000);
    const idle = await stop();
    const before = await P.pic(page);
    let after, drag;
    // A circle round the start, so the photo moves on every step.
    const send = (type, pts) => s.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x, y, id: 1 })) });
    await send('touchStart', [at]);
    if (process.env.PROF) await s.cdp.send('Profiler.enable'), await s.cdp.send('Profiler.start');
    await start();
    for (let i = 1; i <= 180; i++) {
      await P.sleep(16);
      await send('touchMove', [[at[0] + 40 * Math.sin(i / 10), at[1] + 40 * (1 - Math.cos(i / 10))]]);
      if (i === 45) after = await P.pic(page);
    }
    drag = await stop();
    if (process.env.PROF) {
      // Where the time goes: self time by function, over the drag.
      const { profile } = await s.cdp.send('Profiler.stop');
      const self = {};
      const byId = Object.fromEntries(profile.nodes.map((n) => [n.id, n.callFrame]));
      profile.samples.forEach((id, i) => {
        const f = byId[id];
        const k = `${f.functionName || '(anon)'} ${f.url.split('/').pop()}:${f.lineNumber}`;
        self[k] = (self[k] ?? 0) + profile.timeDeltas[i] / 1000;
      });
      console.log(Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `     ${Math.round(v)} ms ${k.slice(0, 70)}`).join('\n'));
    }
    await send('touchEnd', []);
    console.log(`     ${kind} 4x CPU, idle: ${say(idle)}`);
    check(`${kind} 4x CPU, dragging: median frame under 34 ms`, P.dist(before, after) > 1 && drag.median < 34, say(drag));
    await s.close();
  }
}
