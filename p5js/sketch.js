// noprotect
// =====================================================================
//  SALT & PEPPER — p5.js brain
//  Camera finds the person → p5 decides the mood → Arduino moves & lights
// =====================================================================

const CONFIG = {
  // ---------- LIGHT COLOUR (change here — it is sent to the Arduino) ----------
  colour: [255, 140, 0],      // R, G, B  → calm warm yellow

  // ---------- BRIGHTNESS (0–255, lower = softer) ----------
  maxBright: 70,
  minBright: 5,
  holdBright: 35,             // shaker is in someone's hand
  idleBright: 0,              // nobody looking (0 = lights off)
  happyBright: 200,           // both picked up: brightness of the loading spinner (brighter = more visible)

  // ---------- HAPPY "LOADING" ANIMATION (keep the same in the Arduino code) ----------
  spinSpeed: 0.8,             // turns per second
  spinDots: 4,                // number of dots
  spinGap: 0.07,              // space between dots (fraction of a turn)
  spinEase: 0.7,              // 0 = constant speed, 0.9 = strong speed-up/slow-down

  // ---------- DISTANCE (how close a person must be) ----------
  nearDistanceCm: 100,        // <-- CHANGE THIS: person closer than this (cm) = "at the table"
  cameraCalibration: 7500,    // face width (px) x distance (cm). Calibrate once, see the notes at the bottom

  // ---------- CAMERA / FACE & EYES ----------
  eyeOpen: 0.2,               // eye openness (height ÷ width): below this = eyes closed
  presenceOnDelay: 500,       // ms someone must be looking before waking up
  presenceOffDelay: 2000,     // ms after they stop looking before going to sleep
  invertTracking: false,      // true if the servos turn the wrong way when you move
  angleMin: 20,               // servo range used for following the person
  angleMax: 160,
  eyeSmoothing: 0.2,          // how fast the head position is smoothed (lower = smoother)
  angleStep: 5,               // ignore head movements smaller than this (degrees) — no fidgeting

  // ---------- SERVO SPEEDS (degrees per second — lower = slower) ----------
  trackSpeed: 25,             // calm following of the face
  attentionSpeed: 40,         // salt seeking attention
  aggressiveSpeed: 120,       // pepper being aggressive

  // ---------- PICK-UP SENSORS (salt A1, pepper A0) ----------
  // MORE LIGHT = HIGHER number. Measured values (room lit properly):
  //   salt   in place ~140, lifted 800+  -> picked only above 780
  //   pepper in place ~30,  lifted 800+  -> picked only above 780
  saltThreshold: 750,         // salt light above 750+30 = salt picked up
  pepperThreshold: 750,       // pepper light above 750+30 = pepper picked up
  hysteresis: 30,             // picked above threshold+30, back in place below threshold-30
  flipReading: false,         // set true if the 'sensor' numbers on screen go DOWN when you lift a shaker
  swapSensors: false,         // keep false: A0/A1 are already swapped in the Arduino code

  // ---------- SERIAL ----------
  baudRate: 19200,            // must match BAUD_RATE in the Arduino code
  sendInterval: 50,           // ms between messages to the Arduino
};

const MOODS = {
  IDLE:          'Nobody looking — resting',
  WATCHING:      'Watching you — both follow calmly',
  SALT_PICKED:   'Salt in use — Pepper is jealous!',
  PEPPER_PICKED: 'Pepper in use — Salt wants attention',
  BOTH_PICKED:   'Both in use — happy!',
};

// ---------------------------------------------------------------------
let video, faceMesh, faces = [];
let present = false, nearStart = null, lastNear = 0;
let rawNear = false, nearness = 0, personX = 0.5, personAngle = 90, distanceCm = null;
let faceInfo = null;    // what the camera sees this frame (for drawing)
let useMouse = false;
let state = 'IDLE';

const salt   = { name: 'SALT',   angle: 90, goal: 90, bright: 0, mode: 0, picked: false, testPicked: false, raw: null, phase: 0 };
const pepper = { name: 'PEPPER', angle: 90, goal: 90, bright: 0, mode: 0, picked: false, testPicked: false, raw: null, phase: Math.PI };

let port = null, writer = null, reader = null, serialConnected = false, sending = false;
let serialStatus = 'Not connected (keys 1 / 2 simulate pick-ups)';
let lastSend = 0, lastColourSend = 0;

const VID = { x: 20, y: 20, w: 480, h: 360 };

// ---------------------------------------------------------------------
function preload() {
  faceMesh = ml5.faceMesh({ maxFaces: 1, refineLandmarks: false, flipped: true });
}

function setup() {
  createCanvas(1000, 560);
  video = createCapture(VIDEO, { flipped: true });
  video.size(640, 480);
  video.hide();
  faceMesh.detectStart(video, (results) => { faces = results; });

  const btn = createButton('Connect Arduino');
  btn.position(20, height + 10);
  btn.mousePressed(connectSerial);

  textFont('sans-serif');
}

function draw() {
  const now = millis();
  const t = now / 1000;
  const dt = min(deltaTime, 100) / 1000;   // seconds since last frame

  updatePerson(now);
  updatePicked(salt);
  updatePicked(pepper);
  state = decideState();

  switch (state) {
    case 'IDLE':          behave(salt, 'idle', t, dt);       behave(pepper, 'idle', t, dt);       break;
    case 'WATCHING':      behave(salt, 'track', t, dt);      behave(pepper, 'track', t, dt);      break;
    case 'SALT_PICKED':   behave(salt, 'hold', t, dt);       behave(pepper, 'aggressive', t, dt); break;
    case 'PEPPER_PICKED': behave(salt, 'attention', t, dt);  behave(pepper, 'hold', t, dt);       break;
    case 'BOTH_PICKED':   behave(salt, 'happy', t, dt);      behave(pepper, 'happy', t, dt);      break;
  }

  sendToArduino(now);
  render(now);
}

// =====================================================================
//  PERSON DETECTION
// =====================================================================
function updatePerson(now) {
  let x = null;
  nearness = 0;
  faceInfo = null;
  distanceCm = null;

  if (useMouse) {
    const inside = mouseX > VID.x && mouseX < VID.x + VID.w && mouseY > VID.y && mouseY < VID.y + VID.h;
    if (inside) {
      nearness = 1;
      x = (mouseX - VID.x) / VID.w;
      faceInfo = {
        l: { x: mouseX - 15, y: mouseY }, r: { x: mouseX + 15, y: mouseY },
        eyesOpen: true, leftOpen: 1, rightOpen: 1, near: true, label: { x: mouseX - 30, y: mouseY - 20 },
      };
    }
    rawNear = inside;
  } else if (faces.length > 0 && video.width > 0) {
    const f = faces[0];
    const k = f.keypoints;

    // How open is each eye: eyelid gap ÷ eye width
    const leftOpen  = dist(k[159].x, k[159].y, k[145].x, k[145].y) / dist(k[33].x, k[33].y, k[133].x, k[133].y);
    const rightOpen = dist(k[386].x, k[386].y, k[374].x, k[374].y) / dist(k[362].x, k[362].y, k[263].x, k[263].y);
    const eyesOpen = leftOpen > CONFIG.eyeOpen && rightOpen > CONFIG.eyeOpen;
    distanceCm = CONFIG.cameraCalibration / f.box.width;   // estimated distance to the face
    const near = distanceCm <= CONFIG.nearDistanceCm;

    nearness = CONFIG.nearDistanceCm / distanceCm;        // 1.0 = exactly at the threshold
    rawNear = near && eyesOpen;                      // close AND looking
    if (rawNear) x = (f.box.xMin + f.box.width / 2) / video.width;

    // eye centres, converted to screen position
    const sx = VID.w / video.width, sy = VID.h / video.height;
    faceInfo = {
      l: { x: VID.x + ((k[33].x + k[133].x) / 2) * sx,  y: VID.y + ((k[159].y + k[145].y) / 2) * sy },
      r: { x: VID.x + ((k[362].x + k[263].x) / 2) * sx, y: VID.y + ((k[386].y + k[374].y) / 2) * sy },
      eyesOpen, leftOpen, rightOpen, near,
      label: { x: VID.x + f.box.xMin * sx, y: VID.y + f.box.yMin * sy },
    };
  } else {
    rawNear = false;
  }

  updatePresence(now);

  if (rawNear && x !== null) personX = lerp(personX, x, CONFIG.eyeSmoothing);
  let a = CONFIG.invertTracking
    ? map(personX, 0, 1, CONFIG.angleMin, CONFIG.angleMax)
    : map(personX, 0, 1, CONFIG.angleMax, CONFIG.angleMin);
  personAngle = round(a / CONFIG.angleStep) * CONFIG.angleStep;   // small head wobbles don't count
}

function lookStatus() {
  if (useMouse) return 'mouse test';
  if (!faceInfo) return 'nobody here';
  if (!faceInfo.near) return 'someone far away';
  if (!faceInfo.eyesOpen) return 'eyes closed — not looking';
  return 'someone is looking';
}

function updatePresence(now) {
  if (rawNear) {
    if (nearStart === null) nearStart = now;
    lastNear = now;
    if (!present && now - nearStart >= CONFIG.presenceOnDelay) present = true;
  } else {
    nearStart = null;
    if (present && now - lastNear >= CONFIG.presenceOffDelay) present = false;
  }
}

// =====================================================================
//  PICK-UP SENSORS
// =====================================================================
function updatePicked(u) {
  if (!serialConnected) { u.picked = u.testPicked; return; }
  if (u.raw === null) { u.picked = false; return; }
  const th = (u === salt) ? CONFIG.saltThreshold : CONFIG.pepperThreshold;
  const h = CONFIG.hysteresis;
  // more light = higher number: picked when light rises above the threshold
  if (!u.picked && u.raw > th + h) u.picked = true;
  else if (u.picked && u.raw < th - h) u.picked = false;
}

function decideState() {
  if (salt.picked && pepper.picked) return 'BOTH_PICKED';
  if (salt.picked) return 'SALT_PICKED';
  if (pepper.picked) return 'PEPPER_PICKED';
  if (present) return 'WATCHING';
  return 'IDLE';
}

// =====================================================================
//  BEHAVIOURS  (angle + light for one unit)
// =====================================================================
function behave(u, kind, t, dt) {
  const lo = CONFIG.minBright, hi = CONFIG.maxBright;
  u.mode = kind === 'happy' ? 1 : 0;

  switch (kind) {
    case 'idle':        // nobody looking: stay completely still, lights off
      u.goal = u.angle;
      u.bright = CONFIG.idleBright;
      break;

    case 'track':       // slowly turn to the person; stop completely once there
      u.goal = personAngle;
      u.angle = approach(u.angle, u.goal, CONFIG.trackSpeed * dt);
      u.bright = lo + (hi - lo) * 0.5 * (1 - cos(TWO_PI * 0.2 * t + u.phase));
      break;

    case 'aggressive':  // quicker shaking around the person + sharp flashes
      u.goal = personAngle + 40 * sin(t * 4);
      u.angle = approach(u.angle, u.goal, CONFIG.aggressiveSpeed * dt);
      u.bright = lo + (hi - lo) * pow(abs(sin(t * 6)), 3);
      break;

    case 'attention':   // slow wide sways toward the person + strong breathing
      u.goal = personAngle + 30 * sin(t * 1.0);
      u.angle = approach(u.angle, u.goal, CONFIG.attentionSpeed * dt);
      u.bright = lo + (hi - lo) * (0.5 + 0.5 * sin(t * 2.5));
      break;

    case 'hold':        // in someone's hand: stay still, soft steady glow
      u.goal = u.angle;
      u.bright = CONFIG.holdBright;
      break;

    case 'happy':       // both in use: no movement, bright loading-spinner light
      u.goal = u.angle;
      u.bright = CONFIG.happyBright;
      break;
  }
  u.angle = constrain(u.angle, CONFIG.angleMin, CONFIG.angleMax);
}

// Move 'current' toward 'target' by at most 'maxStep' degrees
function approach(current, target, maxStep) {
  return current + constrain(target - current, -maxStep, maxStep);
}

// Same formula as drawRing() on the Arduino
function pixelLevel(u, i, n, now) {
  if (u.mode === 1) {
    // Windows-style loader: each dot is one small LED, softly blended between neighbours
    let k = 0;
    const t0 = (now / 1000) * CONFIG.spinSpeed;
    for (let j = 0; j < CONFIG.spinDots; j++) {
      let t = t0 - j * CONFIG.spinGap;
      t = t - floor(t);                                              // 0..1 around the ring
      const f = t - CONFIG.spinEase / TWO_PI * sin(TWO_PI * t);      // speed up / slow down
      let d = abs(f * n - i);
      if (d > n / 2) d = n - d;                                      // distance around the circle
      k = max(k, 1 - d);                                             // only the 1–2 nearest LEDs light
    }
    return u.bright * max(k, 0);
  }
  return u.bright;
}

// =====================================================================
//  SERIAL (Web Serial — Chrome / Edge)
// =====================================================================
async function connectSerial() {
  if (!('serial' in navigator)) {
    serialStatus = 'Web Serial not supported — use Chrome or Edge';
    return;
  }
  try {
    port = await navigator.serial.requestPort();
    await port.open({ baudRate: CONFIG.baudRate });

    const encoder = new TextEncoderStream();
    encoder.readable.pipeTo(port.writable);
    writer = encoder.writable.getWriter();

    const decoder = new TextDecoderStream();
    port.readable.pipeTo(decoder.writable);
    reader = decoder.readable.getReader();

    serialConnected = true;
    serialStatus = 'Connected to Arduino';
    readLoop();
  } catch (err) {
    serialStatus = 'Serial error: ' + err.message;
  }
}

let serialBuffer = '';

function readLoop() {
  reader.read()
    .then(({ value, done }) => {
      if (done) { serialConnected = false; return; }
      serialBuffer += value;
      const lines = serialBuffer.split('\n');
      serialBuffer = lines.pop();
      for (const line of lines) handleLine(line.trim());
      readLoop();   // read the next piece
    })
    .catch((err) => {
      serialStatus = 'Disconnected: ' + err.message;
      serialConnected = false;
    });
}

function handleLine(line) {
  // Arduino sends:  L,<saltLight>,<pepperLight>
  if (!line.startsWith('L,')) return;
  const parts = line.split(',');
  const s = parseInt(parts[1]), p = parseInt(parts[2]);
  if (!isNaN(s) && !isNaN(p)) {
    const fs = CONFIG.flipReading ? 1023 - s : s;               // make MORE LIGHT = HIGHER number
    const fp = CONFIG.flipReading ? 1023 - p : p;
    if (CONFIG.swapSensors) { salt.raw = fp; pepper.raw = fs; } // sensors wired the other way round
    else                    { salt.raw = fs; pepper.raw = fp; }
  }
}

function sendToArduino(now) {
  if (!serialConnected || now - lastSend < CONFIG.sendInterval) return;
  lastSend = now;

  // A,<saltAngle>,<pepperAngle>,<saltBright>,<pepperBright>,<saltMode>,<pepperMode>
  let msg = `A,${round(salt.angle)},${round(pepper.angle)},${round(salt.bright)},${round(pepper.bright)},${salt.mode},${pepper.mode}\n`;

  // colour is re-sent every second (Arduino resets when the port opens)
  if (now - lastColourSend > 1000) {
    lastColourSend = now;
    msg = `C,${CONFIG.colour.join(',')}\n` + msg;
  }
  sendText(msg);
}

async function sendText(text) {
  if (!writer || sending) return;
  sending = true;
  try { await writer.write(text); }
  catch (err) { serialConnected = false; serialStatus = 'Write failed: ' + err.message; }
  sending = false;
}

// =====================================================================
//  SCREEN
// =====================================================================
function render(now) {
  background(17);
  drawCamera();
  drawUnit(salt, 660, 200, now);
  drawUnit(pepper, 870, 200, now);
  drawStatus();
}

function drawCamera() {
  image(video, VID.x, VID.y, VID.w, VID.h);
  noFill(); stroke(60); rect(VID.x, VID.y, VID.w, VID.h);

  // eye dots (orange = eyes open, grey = closed)
  if (faceInfo) {
    noStroke();
    fill(faceInfo.eyesOpen ? color(224, 166, 74) : color(150));
    circle(faceInfo.l.x, faceInfo.l.y, 12);
    circle(faceInfo.r.x, faceInfo.r.y, 12);
    if (!useMouse) {
      fill(255); textSize(12); textAlign(LEFT, BOTTOM);
      text(`≈ ${round(distanceCm)} cm   eyes ${nf(faceInfo.leftOpen, 1, 2)} / ${nf(faceInfo.rightOpen, 1, 2)}`, faceInfo.label.x, faceInfo.label.y - 4);
    }
  }

  // nearness bar (white line = the nearDistanceCm limit)
  const barY = VID.y + VID.h + 12, barW = VID.w;
  noStroke(); fill(40); rect(VID.x, barY, barW, 10, 5);
  fill(faceInfo && faceInfo.near ? color(224, 166, 74) : color(120));
  rect(VID.x, barY, barW * constrain(nearness / 2, 0, 1), 10, 5);
  stroke(255); line(VID.x + barW / 2, barY - 3, VID.x + barW / 2, barY + 13);
  noStroke(); fill(170); textSize(12); textAlign(LEFT, TOP);
  text('Camera: ' + lookStatus() + (distanceCm ? `   (≈ ${round(distanceCm)} cm, near = under ${CONFIG.nearDistanceCm} cm)` : ''), VID.x, barY + 16);
}

function drawUnit(u, cx, cy, now) {
  const [r, g, b] = CONFIG.colour;
  const n = 12, R = 70;

  // LEDs (shown relative to max brightness so they are visible on screen)
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TWO_PI - HALF_PI;
    const k = constrain(pixelLevel(u, i, n, now) / (u.mode === 1 ? CONFIG.happyBright : CONFIG.maxBright), 0, 1);
    noStroke();
    fill(25 + r * k * 0.9, 25 + g * k * 0.9, 25 + b * k * 0.9);
    circle(cx + cos(a) * R, cy + sin(a) * R, 16);
  }

  // base + servo arm (0° = right, 180° = left)
  fill(35); circle(cx, cy, 90);
  const a = map(u.angle, 0, 180, 0, PI);
  stroke(230); strokeWeight(5);
  line(cx, cy, cx + cos(a) * 40, cy - sin(a) * 40);
  strokeWeight(1); noStroke();

  fill(240); textAlign(CENTER, TOP); textSize(16);
  text(u.name, cx, cy + R + 22);
  textSize(12); fill(u.picked ? color(255, 200, 0) : 150);
  text(u.picked ? 'PICKED UP' : 'in place', cx, cy + R + 44);
  fill(130);
  text(u.raw === null ? '' : 'sensor ' + u.raw + '   (limit ' + (u === salt ? CONFIG.saltThreshold : CONFIG.pepperThreshold) + ')', cx, cy + R + 60);
}

function drawStatus() {
  const x = 560, y = 400;
  noStroke(); textAlign(LEFT, TOP);
  fill(255, 200, 0); textSize(20);
  text(MOODS[state], x, y);

  fill(170); textSize(13);
  text('Person: ' + (present ? 'looking at them' : 'not looking') + (useMouse ? '  (mouse test)' : ''), x, y + 34);
  text('Serial: ' + serialStatus, x, y + 54);
  fill(110); textSize(12);
  text('Keys:  1 = salt pick (test)   2 = pepper pick (test)   M = mouse as person', x, y + 84);
}

function keyPressed() {
  if (key === '1') salt.testPicked = !salt.testPicked;
  if (key === '2') pepper.testPicked = !pepper.testPicked;
  if (key === 'm' || key === 'M') useMouse = !useMouse;
}

// =====================================================================
//  HOW TO CALIBRATE THE DISTANCE (do this once)
//  1. Sit exactly 50 cm from the camera (use a tape measure).
//  2. Read the "≈ .. cm" number shown above your face.
//  3. New cameraCalibration = cameraCalibration x 50 / (number shown).
//     Example: it shows 40 cm  ->  7500 x 50 / 40 = 9375
//  After that, nearDistanceCm is in real centimetres.
// =====================================================================