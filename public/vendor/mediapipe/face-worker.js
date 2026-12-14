/*
 * Finds faces off the main thread with MediaPipe BlazeFace (short range). Classic worker, because the
 * MediaPipe loader uses importScripts. See README.txt for the files and licences.
 *
 * In:  { id, bitmap }  (an ImageBitmap, long edge about 1024 px)
 * Out: { id, faces: [{ x, y, w, h, score }] }  boxes in 0..1 of the bitmap, or { id, error }
 */
const VERSION = '0.10.21';
// The website fetches the runtime from jsDelivr. The app (focus.ts adds ?wasm=local) has it in the bundle, so it never goes online.
const LOCAL = new URL(self.location.href).searchParams.get('wasm') === 'local';
const WASM = LOCAL ? new URL('wasm', self.location.href).href : 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@' + VERSION + '/wasm';

let loading = null;
let det = null;

// The runtime logs progress notes ("INFO: Created TensorFlow Lite XNNPACK delegate") through console.error.
// They are not errors; keep them out of the console so real problems stand out.
const NOISE = /^(INFO:|W\d{4} |I\d{4} )|XNNPACK|inference_feedback_manager|gl_context/;
for (const k of ['error', 'warn', 'info', 'log']) {
  const orig = console[k].bind(console);
  console[k] = (...a) => (typeof a[0] === 'string' && NOISE.test(a[0]) ? undefined : orig(...a));
}

async function init() {
  self.exports = {}; // the bundle is CommonJS
  importScripts(new URL('vision_bundle.js', self.location.href).href);
  const { FaceDetector, FilesetResolver } = self.exports;
  const files = await FilesetResolver.forVisionTasks(WASM);
  det = await FaceDetector.createFromOptions(files, {
    baseOptions: { modelAssetPath: new URL('blaze_face_short_range.tflite', self.location.href).href, delegate: 'CPU' },
    runningMode: 'IMAGE',
    minDetectionConfidence: 0.5,
  });
}

function boxes(res, sx, sy, sw, sh, W, H) {
  return res.detections.map((d) => {
    const b = d.boundingBox;
    return { x: (sx + b.originX) / W, y: (sy + b.originY) / H, w: b.width / W, h: b.height / H, score: d.categories?.[0]?.score ?? 1 };
  });
}

/** Overlap of two boxes, and how much of the smaller one lies inside the other. */
const overlap = (a, b) => {
  const x0 = Math.max(a.x, b.x);
  const y0 = Math.max(a.y, b.y);
  const x1 = Math.min(a.x + a.w, b.x + b.w);
  const y1 = Math.min(a.y + a.h, b.y + b.h);
  const i = Math.max(0, x1 - x0) * Math.max(0, y1 - y0);
  const A = a.w * a.h;
  const B = b.w * b.h;
  return { iou: i / (A + B - i || 1), inside: i / (Math.min(A, B) || 1) };
};

/**
 * The model sees a 128-px square, so a face that is a small part of a group shot is easy to miss. Also look
 * at overlapping parts of the picture (2×2 and 3×3), where the same face is bigger in the model's view.
 */
async function find(bitmap) {
  const W = bitmap.width;
  const H = bitmap.height;
  const all = boxes(det.detect(bitmap), 0, 0, W, H, W, H);
  const parts = [];
  for (const [n, f] of [[2, 0.58], [3, 0.4]]) {
    const cw = Math.round(W * f);
    const ch = Math.round(H * f);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) parts.push([Math.round((i * (W - cw)) / (n - 1)), Math.round((j * (H - ch)) / (n - 1)), cw, ch]);
  }
  for (const [sx, sy, cw, ch] of parts) {
    const part = await createImageBitmap(bitmap, sx, sy, cw, ch);
    all.push(...boxes(det.detect(part), sx, sy, cw, ch, W, H));
    part.close();
  }
  all.sort((a, b) => b.score - a.score);
  const kept = [];
  for (const f of all) {
    if (kept.some((k) => {
      const o = overlap(k, f);
      return o.iou > 0.35 || o.inside > 0.7;
    })) continue;
    kept.push(f);
  }
  return kept;
}

self.onmessage = async (e) => {
  const { id, bitmap } = e.data;
  try {
    await (loading ??= init());
    const faces = await find(bitmap);
    bitmap.close();
    self.postMessage({ id, faces });
  } catch (err) {
    loading = loading && det ? loading : null;
    self.postMessage({ id, error: String((err && err.message) || err) });
  }
};
