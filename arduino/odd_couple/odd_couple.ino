#include <Servo.h>
#include <Adafruit_NeoPixel.h>

// =====================================================
//  Salt & Pepper — Arduino body
//  Reads the pick-up sensors, moves servos and rings
//  exactly as p5.js tells it.
//  Servos are switched OFF when not moving → no buzzing.
// =====================================================

// ---------------- PINS ----------------
#define SALT_LDR     A1     // swapped: salt sensor is on A1
#define PEP_LDR      A0     // swapped: pepper sensor is on A0
#define SALT_SERVO   8
#define PEP_SERVO    7
#define SALT_RING    10
#define PEP_RING     11
#define SALT_PIXELS  12     // LEDs on salt ring
#define PEP_PIXELS   12     // LEDs on pepper ring

// ---------------- TIMING ----------------
#define BAUD_RATE        19200   // must match CONFIG.baudRate in sketch.js
#define SENSOR_INTERVAL  50      // ms between sensor reports
#define RING_INTERVAL    20      // ms between ring updates
#define LINK_TIMEOUT     1000    // ms without p5 → lights off
#define SERVO_REST_TIME  500     // ms without movement → servo switched off (silent)

// ---------------- HAPPY "LOADING" ANIMATION ----------------
// Windows-style loader: a few small dots chase each other round the ring,
// bunching up and speeding up, then slowing down. Keep these the same as in sketch.js.
#define SPIN_SPEED   0.8      // turns per second
#define SPIN_DOTS    4        // number of dots
#define SPIN_GAP     0.07     // space between dots (fraction of a turn)
#define SPIN_EASE    0.7      // 0 = constant speed, 0.9 = strong speed-up/slow-down

Servo saltServo, pepServo;
Adafruit_NeoPixel saltRing(SALT_PIXELS, SALT_RING, NEO_GRB + NEO_KHZ800);
Adafruit_NeoPixel pepRing(PEP_PIXELS, PEP_RING, NEO_GRB + NEO_KHZ800);

struct Unit {
  Servo *servo;
  int servoPin;
  Adafruit_NeoPixel *ring;
  int angle;
  int bright;
  int mode;                 // 0 = solid, 1 = happy chase
  bool attached;
  unsigned long lastMove;
  int shownBright;          // what the ring currently shows
  int shownMode;
};

Unit salt   = { &saltServo, SALT_SERVO, &saltRing, 90, 0, 0, false, 0, -1, -1 };
Unit pepper = { &pepServo,  PEP_SERVO,  &pepRing,  90, 0, 0, false, 0, -1, -1 };

// Default colour — the real colour comes from CONFIG.colour in p5.js
uint8_t colR = 255, colG = 140, colB = 0;
bool colourChanged = true;

char lineBuf[48];
byte lineLen = 0;
unsigned long lastCommand = 0, lastSensor = 0, lastRing = 0;

// -----------------------------------------------------
// Light reading, reversed so MORE LIGHT = HIGHER number.
// The first readings after switching pins still "remember" the OTHER sensor
// (the ADC is shared), so they are thrown away before averaging.
// This stops one sensor's value rising when the other shaker is lifted.
int readLight(int pin) {
  analogRead(pin);                 // throw away: still settling from the other pin
  delayMicroseconds(300);
  analogRead(pin);                 // throw away again
  delayMicroseconds(300);
  long sum = 0;
  for (int i = 0; i < 8; i++) {
    sum += analogRead(pin);
    delayMicroseconds(100);
  }
  return 1023 - (int)(sum / 8);
}

void setServo(Unit &u, int a) {
  a = constrain(a, 0, 180);
  if (a == u.angle) return;              // no change → don't touch the servo
  u.angle = a;
  if (!u.attached) {
    u.servo->attach(u.servoPin);
    u.attached = true;
  }
  u.servo->write(a);
  u.lastMove = millis();
}

// Switch the servo off once it has been still for a while → no humming / jitter
void restServo(Unit &u, unsigned long now) {
  if (u.attached && now - u.lastMove > SERVO_REST_TIME) {
    u.servo->detach();
    u.attached = false;
  }
}

// Same formula as pixelLevel() in sketch.js
void drawRing(Unit &u, unsigned long now) {
  // nothing changed and no animation → don't update (less interference with servos)
  if (u.mode == 0 && u.bright == u.shownBright && u.mode == u.shownMode && !colourChanged) return;

  int n = u.ring->numPixels();
  for (int i = 0; i < n; i++) {
    float level = u.bright;
    if (u.mode == 1) {
      // Windows-style loader: each dot is one small LED, softly blended between neighbours
      float k = 0;
      float t0 = now / 1000.0 * SPIN_SPEED;
      for (int j = 0; j < SPIN_DOTS; j++) {
        float t = t0 - j * SPIN_GAP;
        t = t - floor(t);                                         // 0..1 around the ring
        float f = t - SPIN_EASE / TWO_PI * sin(TWO_PI * t);       // speed up / slow down
        float pos = f * n;
        float d = fabs(pos - i);
        if (d > n / 2.0) d = n - d;                               // distance around the circle
        float v = 1.0 - d;                                        // only the 1–2 nearest LEDs light
        if (v > k) k = v;
      }
      if (k < 0) k = 0;
      level = u.bright * k;
    }
    u.ring->setPixelColor(i, u.ring->Color(colR * level / 255, colG * level / 255, colB * level / 255));
  }
  u.ring->show();
  u.shownBright = u.bright;
  u.shownMode = u.mode;
}

void handleLine(const char *line) {
  int v[6];
  // A,<saltAngle>,<pepperAngle>,<saltBright>,<pepperBright>,<saltMode>,<pepperMode>
  if (sscanf(line, "A,%d,%d,%d,%d,%d,%d", &v[0], &v[1], &v[2], &v[3], &v[4], &v[5]) == 6) {
    setServo(salt, v[0]);
    setServo(pepper, v[1]);
    salt.bright   = constrain(v[2], 0, 255);
    pepper.bright = constrain(v[3], 0, 255);
    salt.mode   = v[4];
    pepper.mode = v[5];
    lastCommand = millis();
  }
  // C,<r>,<g>,<b>
  else if (sscanf(line, "C,%d,%d,%d", &v[0], &v[1], &v[2]) == 3) {
    if (v[0] != colR || v[1] != colG || v[2] != colB) colourChanged = true;
    colR = constrain(v[0], 0, 255);
    colG = constrain(v[1], 0, 255);
    colB = constrain(v[2], 0, 255);
  }
}

void readSerial() {
  while (Serial.available()) {
    char c = Serial.read();
    if (c == '\n') {
      lineBuf[lineLen] = '\0';
      handleLine(lineBuf);
      lineLen = 0;
    } else if (c != '\r') {
      if (lineLen < sizeof(lineBuf) - 1) lineBuf[lineLen++] = c;
      else lineLen = 0;   // too long → throw away
    }
  }
}

// -----------------------------------------------------
void setup() {
  Serial.begin(BAUD_RATE);

  // move both to the middle once, then they switch off after SERVO_REST_TIME
  saltServo.attach(SALT_SERVO);  salt.attached = true;
  pepServo.attach(PEP_SERVO);    pepper.attached = true;
  saltServo.write(salt.angle);
  pepServo.write(pepper.angle);
  salt.lastMove = pepper.lastMove = millis();

  saltRing.begin(); saltRing.clear(); saltRing.show();
  pepRing.begin();  pepRing.clear();  pepRing.show();
}

void loop() {
  readSerial();
  unsigned long now = millis();

  // Failsafe: if p5 stops talking, lights off
  if (now - lastCommand > LINK_TIMEOUT) {
    salt.bright = pepper.bright = 0;
    salt.mode = pepper.mode = 0;
  }

  // Servos that are not moving get switched off → silent
  restServo(salt, now);
  restServo(pepper, now);

  // Report sensors to p5:  L,<salt>,<pepper>
  if (now - lastSensor >= SENSOR_INTERVAL) {
    lastSensor = now;
    Serial.print(F("L,"));
    Serial.print(readLight(SALT_LDR));
    Serial.print(',');
    Serial.println(readLight(PEP_LDR));
  }

  if (now - lastRing >= RING_INTERVAL) {
    lastRing = now;
    drawRing(salt, now);
    drawRing(pepper, now);
    colourChanged = false;
  }
}