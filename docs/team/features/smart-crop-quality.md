# Smart crop + soft-photo hint (Phase 3)
Status: live · Tier: T2 · Merged: 8d1367b · Sheets: https://claude.ai/artifact/BJfge8JHFthuDNVyovWwV6
## What
Face-aware crop eased ~0.25 s after load; keeps all faces if possible else biggest, with headroom; no-face photos unchanged.
Detector order + MediaPipe gating: see architecture.md (data cost gate was a DA/owner requirement).
Soft hint: amber dot + Save sheet note; thresholds in `quality.ts` (scale >2.4, or 1.6–2.4 with Laplacian <40 or blocky >1.2), measured in a worker.
Key code: `crop.ts`, `focus.ts`, `quality.ts`, `probe.ts`, `softphotos.ts`, `marks.ts`, `public/vendor/mediapipe`.
