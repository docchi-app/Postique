# Return freeze (ANR in CI job `sharein`): findings, 2026-12-24. No app code changed, no CI run used.
**Answer:** the freeze is on the cold start, not on hide or return. It is on main too, and feat/next is not shown to make it worse. Why it lasts so long is not proven; no fix made.
Measured in the logcat of 6 `sharein` runs (3 with the ANR: d53050a0 twice, main e2884c30; 3 without: main c18f59ea and a57b6060, feat/next d1149bab):
- Nearly every cold start, in passing runs too, blocks Android's main thread 2 or 3 times; the longest is 5.5-11 s, mostly starting 6-9 s after the process starts.
- "restore after ack" presses HOME 4 s after "home ready", often inside that block. Block left at that press: 6.0, 7.4, 8.3 s = ANR; 1.8, 3.0, 3.3 s = pass. Android's limit is 5 s.
- Longest block per start: main e2884c30 8.3-11.2 s, main c18f59ea 6.7-10.0 s, feat/next d1149bab 5.5-8.1 s, d53050a0 6.6-9.4 s (first start after install left out). Runs differ as much as branches.
- At both d53050a0 ANRs the app's busiest thread, besides the one writing the ANR trace, was WebView's GPU thread (90-95 % of a core, almost all kernel time). Memory and disk were not short.
Measured in Chromium (web build, processor slowed 6x, software GPU, 3 starts each, both branches side by side):
- Long tasks in 14 s: main 12.4 s, feat/next 12.3 s. Longest: main 3.1-3.3 s, feat/next 2.6 s. Canvases on Home: 80 (9.1 Mpx) against 92 (10.4 Mpx).
- Hide + blur + pagehide handlers, sent after 14 s with no draft open: 0.2-2.9 ms (synchronous part only). Not measured during the start itself.
- 26 Dec, d5a08b55: the paper tiles are painted in a worker and the longest freeze at a start on a slow phone (6x CPU, browser) went from 2.2 to 0.4 s; `launch` on Android 14 is green since. So the next line did not hold (measured 24 Dec, with fewer designs on Home). Whether the ANR in `sharein` is gone too is not proven: watch it.
- Suspect ruled out here only: painting paper tiles (`paintTile`, strip-b.ts, 64-83 thousand tiny rectangles). Skipping it or painting on the CPU changed neither GPU time nor long tasks.
Guesses: the main thread is waiting for the GPU thread, and the emulator's software graphics (WebView 113) stretch that wait. A real phone should be much shorter; nobody has measured one.
Next: save `/data/anr` in the `sharein` artifact (it shows what the main thread waits for), and time a cold start then HOME on the S24. Keep the test as it is; expect this job to fail now and then until the cause is found.
