# p5.js: the eyes and the mood

[`sketch.js`](sketch.js) finds your face with ml5 faceMesh, checks that you are near and that your eyes are open, picks a mood and sends it to the Arduino.

**[Try it live](https://sneha-225.github.io/odd-couple/p5js/)** in Chrome or Edge on a laptop.

## Run it on your own computer

Web cameras only work from a real address, not from a double-clicked file.

1. Open a terminal in this folder and run `python3 -m http.server`.
2. Open `http://localhost:8000` in **Chrome or Edge**.
3. Allow the camera.
4. Click **Connect Arduino**, if you have one.

## Try it without the object

| Key | What it does |
|---|---|
| `1` | lift salt, or put it back |
| `2` | lift pepper, or put it back |
| `M` | the mouse becomes the person; move it over the camera picture |

## Set it up for your room

All numbers are in the `CONFIG` block at the top of the sketch.

| Setting | Value | Meaning |
|---|---|---|
| `nearDistanceCm` | 100 | how close you must be |
| `cameraCalibration` | 7500 | measure once at 50 cm; the steps are at the end of the file |
| `eyeOpen` | 0.2 | below this, the eyes count as closed |
| `saltThreshold`, `pepperThreshold` | 750 | above this, a shaker counts as lifted |

Measured in the original room: salt about 140 in place, pepper about 30, and both above 800 when lifted.
