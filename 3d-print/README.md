# 3D print files

<img src="../images/exploded.png" width="420" alt="all parts, taken apart">

| File | How many | Size (mm) | Colour and finish |
|---|---|---|---|
| [01_Base](01_Base.stl) | 1 | 170 × 120 × 57 | dark brown, slightly see-through |
| [02_Lid](02_Lid_print_upside_down.stl) | 1 | 190 × 120 × 10.6 | dark brown, slightly see-through |
| [03_Servo_Holder](03_Servo_Holder_print_upside_down.stl) | 1 | 152 × 54 × 8 | any, it is hidden |
| [04_Turntable_Top](04_Turntable_Top_x2_WHITE.stl) | 2 | 80 × 80 × 8.5 | milky, see-through, so the light glows through it |
| [05_Turntable_Hub_Plate](05_Turntable_Hub_Plate_x2.stl) | 2 | 80 × 80 × 6.3 | solid white, with a golden strip wrapped round the edge |
| [06_Salt_Body](06_Salt_Body.stl) | 1 | 40 × 40 × 66 | solid white, matt |
| [07_Salt_Cap](07_Salt_Cap_print_upside_down.stl) | 1 | 40 × 40 × 14 | solid white, matt |
| [08_Pepper_Body](08_Pepper_Body.stl) | 1 | 40 × 40 × 66 | solid black, matt |
| [09_Pepper_Cap](09_Pepper_Cap_print_upside_down.stl) | 1 | 36 × 36 × 14 | solid black, matt |

Print the files marked `print_upside_down` upside down. GitHub shows each file in 3D when you click it.

> **Check the lid before printing.** The base file is 170 mm wide, and the finished dock looks 170 mm wide in the photos too. This lid file is 190 mm wide, so it seems to come from another version. Make its outer edge fit the base, and keep the openings where they are.

## Material

![the real object, lit](../images/lit.jpg)

Everything is 3D-printed plastic, built up in thin layers. You can see the fine lines on the parts. The exact filament was not written down; **PLA** is an easy one to start with.

The finish matters more than the brand:

| Part | Choose | Why |
|---|---|---|
| Turntable top | see-through, milky plastic | it turns 12 small lights into one soft glow |
| Hub plate | solid white | it sits under the light ring |
| Salt | matt white, smooth | it looks calm |
| Pepper | matt black, with deep grooves | it looks tense, even when it stands still |
| Dock | dark | it stays in the background, so the light stands out |

## How the parts fit

![annotated parts](../images/annotated.jpg)

From bottom to top:

1. **Base:** Arduino and breadboard inside.
2. **Servo holder:** keeps both servos straight.
3. **Lid:** closes the box, with an opening for each servo.
4. **Hub plate:** two small screws hold it to the servo horn, so it can't slip.
5. **Light ring:** sits inside the turntable.
6. **Turntable top:** turns 2 mm above the lid, so it doesn't rub.
7. **Shaker:** stands on the turntable, held by magnets. Its cap screws on.

## Details that came from mistakes

| Detail | Why |
|---|---|
| 0.6 mm gap around each shaker | it drops back into the same place but lifts out easily |
| Light sensor right under the shaker | dark when the shaker is home, bright when it is lifted |
| Shaker 15 mm in front of the servo | it swings instead of only spinning |
