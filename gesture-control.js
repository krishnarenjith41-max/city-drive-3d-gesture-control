/*
 * gesture-control.js - control ANY keyboard web game with your hand
 * ==================================================================
 * HOW TO USE (no changes to your game needed):
 *   1. Put this file in the same folder as your game's HTML file.
 *   2. Add this line just before </body> in your HTML:
 *          <script src="gesture-control.js"></script>
 *   3. Open the game (on GitHub Pages, or with: python -m http.server).
 *      Allow the camera. A small webcam box appears in the corner.
 *   4. Hold your open hand still while the box counts down -> that spot is the CENTRE.
 *
 * YOUR HAND IS A JOYSTICK:
 *   move left / right / up / down from the centre -> arrow keys (held while you stay there)
 *   pinch (thumb touches index finger)            -> SPACE
 *   click the webcam box                          -> set the centre again
 *
 * Your game must use the keyboard (arrow keys / space, or the keys you set below).
 * It works by sending the same keyboard events a real keyboard sends.
 */
(function () {
  "use strict";

  // =====================================================================
  //  SETTINGS - change these if your game uses other keys
  //  Key names: "ArrowLeft", " " (space), "Enter", "Escape", "Shift", "w", "a", "1" ...
  // =====================================================================
  const SETTINGS = {
    keys: { left: "ArrowLeft", right: "ArrowRight", up: "ArrowUp", down: "ArrowDown" },
    // For WASD games use:  { left: "a", right: "d", up: "w", down: "s" }
    deadZone: 0.08,      // how far to move the hand before a key is pressed (fraction of the camera width)
    releaseZone: 0.05,   // come back closer than this to let go
    countdown: 3,        // seconds to hold your hand still to set the centre
    previewWidth: 240,   // size of the webcam box in pixels
    repeat: true,        // repeat a held key like a real keyboard does
  };

  // =====================================================================
  //  GESTURES - type a key to switch a gesture on, leave "" to keep it off
  // =====================================================================
  const GESTURES = {
    pinch: " ",          // 🤏 SPACE
    thumbsUp: "U",        // 👍
    thumbsDown: "X",      // 👎
    fist: "",            // ✊
    openPalm: "",        // ✋
    point: "",           // ☝️
    peace: "T",           // ✌️
    three: "",           // 🤟 (3 fingers)
    rock: "",            // 🤘
    callMe: "",          // 🤙
    ok: "",              // 👌 (also counts as pinch)
  };

  const MEDIAPIPE = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0";
  const MODEL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

  // ---------------------------------------------------------------------
  //  Gesture detection (same ideas as the Python version)
  //  Hand points: 0 wrist, 4 thumb tip, 8 index tip, 12 middle tip, 16 ring tip, 20 pinky tip, 9 palm
  // ---------------------------------------------------------------------
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const handSize = (h) => dist(h[0], h[9]);

  function fingersUp(h) {      // [index, middle, ring, pinky] straight?
    return [[8, 6], [12, 10], [16, 14], [20, 18]].map(([tip, pip]) => dist(h[tip], h[0]) > dist(h[pip], h[0]) * 1.1);
  }
  const same = (a, b) => a.every((v, i) => v === b[i]);
  const fingersFolded = (h) => !fingersUp(h).some(Boolean);
  const thumbOut = (h) => dist(h[4], h[9]) > dist(h[3], h[9]) * 1.1;

  const DETECT = {
    pinch: (h) => dist(h[4], h[8]) < handSize(h) * 0.35 && dist(h[8], h[9]) > handSize(h) * 0.5,
    thumbsUp: (h) => h[4].y < h[3].y && h[3].y < h[2].y && h[4].y < h[5].y && fingersFolded(h),
    thumbsDown: (h) => h[4].y > h[3].y && h[3].y > h[2].y && h[4].y > h[17].y && fingersFolded(h),
    fist: (h) => fingersFolded(h) && !thumbOut(h),
    openPalm: (h) => fingersUp(h).every(Boolean),
    point: (h) => same(fingersUp(h), [true, false, false, false]) && !DETECT.pinch(h),
    peace: (h) => same(fingersUp(h), [true, true, false, false]),
    three: (h) => same(fingersUp(h), [true, true, true, false]),
    rock: (h) => same(fingersUp(h), [true, false, false, true]),
    callMe: (h) => same(fingersUp(h), [false, false, false, true]) && thumbOut(h),
    ok: (h) => DETECT.pinch(h) && same(fingersUp(h).slice(1), [true, true, true]),
  };

  // ---------------------------------------------------------------------
  //  Fake keyboard: sends the same events a real keyboard does
  // ---------------------------------------------------------------------
  const SPECIAL = {
    ArrowLeft: ["ArrowLeft", 37], ArrowUp: ["ArrowUp", 38], ArrowRight: ["ArrowRight", 39], ArrowDown: ["ArrowDown", 40],
    " ": ["Space", 32], Enter: ["Enter", 13], Escape: ["Escape", 27], Shift: ["ShiftLeft", 16], Tab: ["Tab", 9],
  };
  function keyInfo(key) {
    if (SPECIAL[key]) return SPECIAL[key];
    const up = key.toUpperCase();
    if (/^[A-Z]$/.test(up)) return ["Key" + up, up.charCodeAt(0)];
    if (/^[0-9]$/.test(key)) return ["Digit" + key, key.charCodeAt(0)];
    return [key, 0];
  }
  function send(type, key, repeat) {
    const [code, keyCode] = keyInfo(key);
    const event = new KeyboardEvent(type, { key, code, repeat: !!repeat, bubbles: true, cancelable: true });
    Object.defineProperty(event, "keyCode", { get: () => keyCode });   // for older games
    Object.defineProperty(event, "which", { get: () => keyCode });
    (document.activeElement || document.body).dispatchEvent(event);
  }

  const held = new Map();      // key -> { why: Set of reasons, timer }
  function hold(key, why) {
    if (!key) return;
    let entry = held.get(key);
    if (entry) { entry.why.add(why); return; }
    entry = { why: new Set([why]), timer: null };
    held.set(key, entry);
    send("keydown", key, false);
    if (SETTINGS.repeat) {
      entry.timer = setTimeout(function again() {
        send("keydown", key, true);
        entry.timer = setTimeout(again, 50);
      }, 350);
    }
  }
  function letGo(key, why) {
    const entry = held.get(key);
    if (!entry || !entry.why.has(why)) return;
    entry.why.delete(why);
    if (entry.why.size) return;           // something else still holds this key
    clearTimeout(entry.timer);
    held.delete(key);
    send("keyup", key, false);
  }
  function letGoAll() {
    for (const [key, entry] of [...held]) {
      clearTimeout(entry.timer);
      held.delete(key);
      send("keyup", key, false);
    }
  }

  // ---------------------------------------------------------------------
  //  Joystick + gestures: called with the hand's 21 points every frame
  // ---------------------------------------------------------------------
  let centre = null;
  let calibrateUntil = 0;
  let recentPalms = [];
  let status = "Starting...";

  function recalibrate() {
    letGoAll();
    centre = null;
    recentPalms = [];
    calibrateUntil = performance.now() + SETTINGS.countdown * 1000;
  }

  function handleHand(hand, width) {        // hand = 21 {x, y} points in pixels, or null
    const now = performance.now();
    if (now < calibrateUntil) {                                    // still counting down
      if (hand) recentPalms = recentPalms.concat([hand[9]]).slice(-15);
      status = "Hold hand still " + Math.ceil((calibrateUntil - now) / 1000);
      return;
    }
    if (!centre) {
      centre = recentPalms.length
        ? { x: recentPalms.reduce((s, p) => s + p.x, 0) / recentPalms.length,
            y: recentPalms.reduce((s, p) => s + p.y, 0) / recentPalms.length }
        : null;
      if (!centre) { recalibrate(); return; }                      // no hand seen: try again
    }
    if (!hand) { letGoAll(); status = "Show your hand"; return; }

    const dx = (hand[9].x - centre.x) / width;                     // + = right of centre
    const dy = (hand[9].y - centre.y) / width;                     // + = below centre
    const offsets = { right: dx, left: -dx, down: dy, up: -dy };
    for (const dir of ["left", "right", "up", "down"]) {
      const key = SETTINGS.keys[dir];
      const isHeld = held.has(key) && held.get(key).why.has(dir);
      const limit = isHeld ? SETTINGS.releaseZone : SETTINGS.deadZone;
      if (offsets[dir] > limit) hold(key, dir); else letGo(key, dir);
    }
    for (const name in GESTURES) {
      const key = GESTURES[name];
      if (!key) continue;
      if (DETECT[name](hand)) hold(key, name); else letGo(key, name);
    }
    const names = [...held.keys()].map((k) => (k === " " ? "SPACE" : k.replace("Arrow", "").toUpperCase()));
    status = names.length ? names.join(" + ") : "centre";
  }

  // ---------------------------------------------------------------------
  //  Webcam box, MediaPipe and the main loop
  // ---------------------------------------------------------------------
  const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
    [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]];

  async function start() {
    const box = document.createElement("div");
    box.title = "Gesture control - click to set the centre again";
    box.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:2147483647;background:#000;" +
      "border:2px solid #0f0;border-radius:8px;overflow:hidden;cursor:pointer;font:bold 14px sans-serif;color:#0f0";
    const canvas = document.createElement("canvas");
    canvas.style.display = "block";
    const video = document.createElement("video");
    video.playsInline = true;
    video.muted = true;
    box.appendChild(canvas);
    document.body.appendChild(box);
    box.addEventListener("click", recalibrate);
    const ctx = canvas.getContext("2d");
    canvas.width = SETTINGS.previewWidth;
    canvas.height = Math.round(SETTINGS.previewWidth * 0.75);

    function message(text) {
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#0f0"; ctx.fillText(text, 8, 20);
    }
    ctx.font = "bold 14px sans-serif";
    message("Loading hand tracking...");

    let landmarker;
    try {
      video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      await video.play();
      const { FilesetResolver, HandLandmarker } = await import(MEDIAPIPE + "/vision_bundle.mjs");
      const files = await FilesetResolver.forVisionTasks(MEDIAPIPE + "/wasm");
      const options = (delegate) => ({
        baseOptions: { modelAssetPath: MODEL, delegate },
        runningMode: "VIDEO", numHands: 1,
        minHandDetectionConfidence: 0.5, minTrackingConfidence: 0.5,
      });
      try { landmarker = await HandLandmarker.createFromOptions(files, options("GPU")); }
      catch (e) { landmarker = await HandLandmarker.createFromOptions(files, options("CPU")); }
    } catch (err) {
      console.error("[gesture-control]", err);
      const why = !navigator.mediaDevices ? "Camera blocked: open via https or localhost" :
        err && err.name === "NotAllowedError" ? "Camera permission denied" : "Could not start (see console)";
      message(why);
      status = why;
      return;
    }

    recalibrate();
    let lastVideoTime = -1;
    let hand = null;

    (function loop() {
      const w = video.videoWidth, h = video.videoHeight;
      if (w && video.currentTime !== lastVideoTime) {
        lastVideoTime = video.currentTime;
        const result = landmarker.detectForVideo(video, performance.now());
        const lm = result.landmarks && result.landmarks[0];
        // mirror x so moving your hand right = right
        hand = lm ? lm.map((p) => ({ x: (1 - p.x) * w, y: p.y * h })) : null;
        handleHand(hand, w);
      }

      // draw the webcam box (mirrored)
      if (w) {
        canvas.height = Math.round(SETTINGS.previewWidth * h / w);
        const s = canvas.width / w;
        ctx.save(); ctx.scale(-1, 1); ctx.drawImage(video, -canvas.width, 0, canvas.width, canvas.height); ctx.restore();
        if (hand) {
          ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
          for (const [a, b] of BONES) {
            ctx.beginPath(); ctx.moveTo(hand[a].x * s, hand[a].y * s); ctx.lineTo(hand[b].x * s, hand[b].y * s); ctx.stroke();
          }
          ctx.fillStyle = "#0f0"; ctx.beginPath(); ctx.arc(hand[9].x * s, hand[9].y * s, 7, 0, 7); ctx.fill();
        }
        if (centre) {
          ctx.strokeStyle = "#ff0"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(centre.x * s, centre.y * s, SETTINGS.deadZone * canvas.width, 0, 7); ctx.stroke();
        }
        ctx.font = "bold 14px sans-serif"; ctx.lineWidth = 4; ctx.strokeStyle = "#000";
        ctx.strokeText(status, 8, 20); ctx.fillStyle = "#0f0"; ctx.fillText(status, 8, 20);
      }
      requestAnimationFrame(loop);
    })();
  }

  // Let students change settings from their own script too:  GestureControl.gestures.fist = "Enter";
  window.GestureControl = {
    settings: SETTINGS, gestures: GESTURES, recalibrate,
    simulate: handleHand,                 // for testing without a camera
    get status() { return status; },
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
