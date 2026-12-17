// Runs one JavaScript expression in the app's WebView over the Chrome DevTools socket and prints the result as JSON.
// Usage: node cdp.mjs <port> '<expression>' [--await] [--timeout <seconds>]      (an expression starting with @ is a file to read it from: a command line cannot carry megabytes)
// The caller forwards the port first: adb forward tcp:<port> localabstract:webview_devtools_remote_<pid>. Needs Node 22 (global WebSocket).
import { readFileSync } from 'node:fs';
const [port, given, ...flags] = process.argv.slice(2);
const expression = given.startsWith('@') ? readFileSync(given.slice(1), 'utf8') : given;
const awaitPromise = flags.includes('--await');
const t = flags.indexOf('--timeout');
const seconds = t >= 0 ? Number(flags[t + 1]) : 60;

const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const page = targets.find((x) => x.type === 'page' && /^https?:\/\/localhost/.test(x.url)) ?? targets.find((x) => x.type === 'page');
if (!page) {
  console.error('no page target in the WebView', JSON.stringify(targets));
  process.exit(2);
}

const ws = new WebSocket(page.webSocketDebuggerUrl);
const timer = setTimeout(() => {
  console.error(`timeout after ${seconds} s`);
  process.exit(4);
}, seconds * 1000);
ws.onerror = (e) => {
  console.error('websocket error', e.message ?? e);
  process.exit(2);
};
ws.onopen = () =>
  ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, awaitPromise, returnByValue: true, userGesture: true } }));
ws.onmessage = (m) => {
  const msg = JSON.parse(m.data);
  if (msg.id !== 1) return;
  clearTimeout(timer);
  if (msg.error || msg.result?.exceptionDetails) {
    console.error('evaluation failed', JSON.stringify(msg.error ?? msg.result.exceptionDetails));
    process.exit(3);
  }
  console.log(JSON.stringify(msg.result.result.value ?? null));
  process.exit(0);
};
