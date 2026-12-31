# Hands-free navigation
[Gesture detection](recognition.mjs) checks finger extension and thumb displacement along the palm’s lateral axis. A rolling vote smooths noisy frames. [Camera and navigation](../studio.js) run locally on demand. No frames are uploaded. Hold a command for 650 ms and release for 300 ms before the next one.

MediaPipe Tasks Vision 0.10.22-rc.20250304, Google, Apache 2.0. See LICENSE.txt and https://www.npmjs.com/package/@mediapipe/tasks-vision. Hand Landmarker float16 v1 model from https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker.

Run `node tests/gestures.mjs` at the repository root to check mirrored and rotated poses, noisy frames, repeated holds and release behavior. For camera use, keep your palm facing the camera, with the thumb extended sideways to count it or folded in to exclude it. The colored dots mark detected raised fingertips. The number shows the filtered count, so a rapid change can take several frames to appear.
