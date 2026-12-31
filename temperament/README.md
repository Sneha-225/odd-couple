# Why salt is calm and pepper is jealous

![first sketch](../images/sketch.jpg)

## Three shapes and a door

The course began with no code at all, only a short film from 1944 by Heider and Simmel. Two triangles and a circle move around a box with a door. That is the whole film.

Yet everyone in the room told the same story, about a bully and a couple. Nobody had said a word, and nothing on the screen had a face. The movement was enough.

That became the idea behind Odd Couple: **how it moves is who it is.**

## Why salt and pepper

A washing machine rings when it is done. That small bell started a search for another everyday object that could speak up.

Two ideas were left at the end: a key holder that is happy when you come home, and a salt and pepper set. Salt and pepper won because **two characters can react to each other**, not only to you. They are on the table every day, always together and nothing alike.

| | Salt | Pepper |
|---|---|---|
| Character | calm | jealous, grumpy |
| Shape | smooth and straight | fluted, pinched at the waist |
| Colour | white | black |
| Asks for you | slowly | quickly |

## From a feeling to numbers

Both shakers have the same motor and the same light. Only the timing is different.

| Mood | Swing | Speed | Light |
|---|---|---|---|
| Watching you (both) | turns to your face | 25° per second | slow breathing |
| Salt wants attention | ± 30° | 40° per second | soft pulse |
| Pepper is jealous | ± 40° | 120° per second | sharp flashes |
| Both happy | none | none | 4 dots chase round the ring |

These are the real lines that make pepper jealous:

```js
u.goal   = personAngle + 40 * sin(t * 4);
u.angle  = approach(u.angle, u.goal, CONFIG.aggressiveSpeed * dt);
u.bright = lo + (hi - lo) * pow(abs(sin(t * 6)), 3);
```

- `sin(t * 4)` swings it fast around the person.
- `pow(..., 3)` keeps the light low most of the time, then makes it jump. That turns a soft glow into a flash.

Salt uses `sin(t)` and a plain sine for its light, so it never jumps.

## Small choices that matter

- **Each shaker stands 15 mm off centre.** It swings instead of only spinning, so a small turn is easy to read.
- **It rests when it is not sure.** No face, closed eyes or someone far away all mean rest.
- **It waits.** Half a second before waking up, two seconds before going to sleep.
- **It goes dark if the cable drops.**

## Where the ideas come from

- Heider, F., & Simmel, M. (1944). *An experimental study of apparent behavior.* People see characters in moving shapes.
- Braitenberg, V. (1984). *Vehicles: Experiments in synthetic psychology.* Simple wiring can look like temperament.
- Weiser, M., & Brown, J. S. (1996). *The coming age of calm technology.* A quiet object stays at the edge of your attention.
- Ju, W., & Takayama, L. (2009). *Approachability: How people interpret automatic door movement as gesture.* Timing is a gesture.
