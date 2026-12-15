// A static file server for the emulator test of web updates (android/ci/ota.sh): stands in for GitHub Pages.
// Usage: node ota-server.mjs <root dir> <port> <request log>
// It answers like Pages does (CORS for any origin, Range for resumed downloads), and writes one line per request ("GET /ota/dev/v1/manifest.json 200")
// so the test can tell which files the app asked for (a blocked or discarded bundle's zip must not have been fetched, or must have been rejected).
import { appendFileSync, createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, normalize, relative } from 'node:path';

const [root, port, logFile] = process.argv.slice(2);
createServer((req, res) => {
  const path = decodeURIComponent((req.url ?? '/').split('?')[0]);
  const file = join(root, normalize(path));
  const log = (code) => appendFileSync(logFile, `${req.method} ${path} ${code}\n`);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'GET, HEAD' }).end();
    return log(204);
  }
  if (relative(root, file).startsWith('..') || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404).end('not found');
    return log(404);
  }
  const size = statSync(file).size;
  const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '');
  const type = file.endsWith('.json') ? 'application/json' : 'application/zip';
  res.setHeader('Accept-Ranges', 'bytes');
  if (m) {
    const start = Number(m[1]);
    const end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    res.writeHead(206, { 'Content-Type': type, 'Content-Length': end - start + 1, 'Content-Range': `bytes ${start}-${end}/${size}` });
    log(206);
    return req.method === 'HEAD' ? res.end() : createReadStream(file, { start, end }).pipe(res);
  }
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': size });
  log(200);
  if (req.method === 'HEAD') res.end();
  else createReadStream(file).pipe(res);
// Only this machine: the emulator reaches it as 10.0.2.2.
}).listen(Number(port), '127.0.0.1', () => console.log(`ota test server on ${port}, root ${root}`));
