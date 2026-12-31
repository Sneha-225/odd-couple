# Circuit

![wiring diagram](wiring.svg)

## Pins

| Part | Signal pin | Power |
|---|---|---|
| Salt light sensor | A1 | 5V and GND, with a 10 kΩ resistor |
| Pepper light sensor | A0 | 5V and GND, with a 10 kΩ resistor |
| Salt servo | 8 | 5V and GND |
| Pepper servo | 7 | 5V and GND |
| Salt light ring, IN | 10 | 5V and GND |
| Pepper light ring, IN | 11 | 5V and GND |

## Parts

| Part | How many |
|---|---|
| Arduino UNO R4 WiFi | 1 |
| Micro servo | 2 |
| NeoPixel ring, 12 lights | 2 |
| Light sensor (phototransistor) | 2 |
| Resistor, 10 kΩ | 2 |
| Breadboard | 1 |
| Soft wires, USB cable | |

Use **soft, flexible wires** for the rings and sensors, because they move with the turntable. Stiff wires push the servo out of place.

## Check your sensors first

Open the p5.js page and look at the `sensor` number under each shaker. It must go **up** when you lift the shaker. If it goes down, set `flipReading: true` in `p5js/sketch.js`. This depends on which side of the sensor the resistor is on.

## The first plan in Tinkercad

![Tinkercad plan](tinkercad.png)

**Follow the diagram at the top, not this picture.** In this early plan the 5V and signal wires of the lower ring are swapped.
