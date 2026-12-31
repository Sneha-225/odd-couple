# Odd Couple

**A salt and pepper set that notices you.** Salt is calm. Pepper gets jealous.

![Odd Couple](images/hero.gif)

Come close and both shakers wake up, glow and turn to face you. Pick one up and the other one reacts. There is no face, no sound and no screen on the object, only movement and light.

### [▶ Try it live in your browser](https://sneha-225.github.io/odd-couple/p5js/)

No salt or pepper needed. Allow the camera, come close, then press **1** to pick up salt and **2** to pick up pepper. On screen you see the two light rings and how each one turns. Your camera picture stays on your computer.

## Why does this exist?

Think of the things at home that talk to you. The microwave beeps. The phone buzzes. The car shouts until you put on the seatbelt. They all want your attention, and they want it **now**.

A **quiet object** doesn't. It sits in the corner of your eye, does its job, and speaks up only when it matters. It has no screen, no app and no notifications. It just behaves, and you understand.

That was the challenge: **take an everyday object with no technology inside, and give it a temperament.**

So who at home has a personality nobody ever noticed? Salt and pepper. They stand side by side at every meal. They look nothing alike. And every time, you reach for one and leave the other behind.

**What if the one left behind minded?**

That question became Odd Couple. Salt waits politely. Pepper does not. And because they never say a word, you read them the way you read people: by how they move.

### The rules of the challenge

| A quiet object must… | Odd Couple |
|---|---|
| start as an ordinary object | a salt and pepper set |
| have a temperament | calm Salt, jealous Pepper |
| react to a gesture | you look at them, or lift one |
| answer without a screen | only movement and light |
| keep its AI on the spot | your face is read on the laptop and never leaves it |
| know when it isn't sure | it rests instead of guessing |

### Where it was made

Odd Couple was a two-week group project for **Digital and Physical Prototyping**, a course at Domus Academy in Milan, in November 2026. The course teaches how to make an idea real, fast: sketch it, wire it, code it, build it in cardboard, watch it fail, and build it again. This page keeps all of those steps, including the ones that failed.

| Sketch | Real object |
|---|---|
| ![four states sketch](images/four-states.jpg) | ![real object, lit](images/lit.jpg) |

## The five moods

| You do this | Salt | Pepper | |
|---|---|---|---|
| Nobody is looking | rests, light off | rests, light off | ![night](images/night.gif) |
| Come close and look | turns to you, slow glow | turns to you, slow glow | ![closer](images/closer.gif) |
| Pick up salt | in your hand | jealous: fast swings, sharp flashes | ![jealous](images/jealous.gif) |
| Pick up pepper | wants attention: slow sways, soft pulse | in your hand | ![attention](images/attention.gif) |
| Pick up both | happy: lights chase round the ring | happy: lights chase round the ring | ![happy](images/happy.gif) |

*The animations are 3D renders made from the real print files and moved by the project's real formulas.*

## How it works

```
laptop camera → p5.js + ml5 faceMesh → picks a mood → USB → Arduino → 2 servos + 2 light rings
                                            ↑                  │
                                            └── light sensors ─┘
                                             (is a shaker lifted?)
```

The laptop does the thinking and the Arduino does the moving. The camera images are read on the laptop and never leave it.

## What is inside

![parts coming apart](images/explode.gif)

| The finished object |
|---|
| ![finished object](images/final.jpg) |

## Everything in this project

| Folder | What is inside |
|---|---|
| [temperament](temperament) | why the two characters exist, and how a mood became numbers |
| [circuit](circuit) | wiring diagram, pin table and parts list |
| [arduino](arduino) | the code on the board |
| [p5js](p5js) | the camera and mood code, which also runs without the object |
| [3d-print](3d-print) | nine STL files with sizes, colours and assembly |

## Build it

1. Print the parts in [3d-print](3d-print).
2. Wire everything with the table in [circuit](circuit). Test it on the table before closing the box.
3. Upload [arduino/odd_couple](arduino) to the board.
4. Open [p5js](p5js) in Chrome or Edge and click **Connect Arduino**.
5. Measure your own light and distance numbers. Every room is different.

## What went wrong, and what fixed it

| Cardboard version | Wires inside |
|---|---|
| ![cardboard dock](images/cardboard-closed.jpg) | ![inside the dock](images/cardboard-open.jpg) |

| Problem | Fix |
|---|---|
| Stiff wires pushed the motors out of place | Soldered again with soft wires, so the discs turn freely |
| Servos buzzed while standing still | They switch off after half a second without moving |
| Lifting salt also "lifted" pepper | Throw away two sensor readings, then average eight |
| A blink looked like leaving | Wait 2 seconds before going to sleep |
| Parts slipped in the cardboard | Each part got its own holder in the 3D print |

**The code was the easy part.** The hard part was the weight, the wires, and how a small motor sits under a small disc.

## Limits and next step

- It follows one face at a time and needs light from the front.
- When the room light changes, the sensor limits must be measured again.
- It needs a laptop and a USB cable. Next: a small camera board, so the laptop can leave the table.

---

Sneha Biradar · [snehabiradar.com](https://snehabiradar.com)
