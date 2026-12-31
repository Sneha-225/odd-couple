# Arduino code

[`odd_couple.ino`](odd_couple/odd_couple.ino) moves the servos and lights the rings the way p5.js tells it, and reports the two light sensors back.

## Upload

1. Install two libraries in the Arduino IDE: **Servo** and **Adafruit NeoPixel**.
2. Open `odd_couple/odd_couple.ino`, choose your board and upload.

It compiles for the UNO R4 WiFi, the UNO R4 Minima and the classic UNO.

## Messages over USB (19200 baud)

| Direction | Message | Meaning |
|---|---|---|
| p5 → Arduino, every 50 ms | `A,90,120,35,70,0,0` | salt angle, pepper angle, salt light, pepper light, salt mode, pepper mode (1 = happy) |
| p5 → Arduino, every second | `C,255,140,0` | light colour |
| Arduino → p5, every 50 ms | `L,140,820` | salt sensor, pepper sensor |

If the messages stop for one second, the lights go off.
