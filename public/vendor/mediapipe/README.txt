On-device face finder used by Postique's smart crop. Loaded only when the first photo is added,
and only in browsers without the built-in FaceDetector. Photos never leave the device.

- vision_bundle.js  MediaPipe Tasks Vision 0.10.21 (npm @mediapipe/tasks-vision, vision_bundle.cjs), Apache-2.0.
- blaze_face_short_range.tflite  BlazeFace short-range face detector (float16), Apache-2.0
  https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite
- face-worker.js  Postique's own loader (runs the detector in a Web Worker).
- The wasm runtime (about 9 MB) is fetched from jsDelivr, pinned to 0.10.21:
  https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm/
- LICENSE.txt  Apache License 2.0 (MediaPipe).
