# QA report — radio.mp4

Measured style score: **66.4 / 100** (statistics only; the visual review is added separately).

| Category | Score | Weight | This video vs target |
|---|---|---|---|
| detail | 20 | 10 | edge density 4.5 % vs 13.6 % |
| camera | 37 | 15 | frame-to-frame change median 1.36 vs 9.62; nearly still frames 11 % vs 0 % |
| colour | 69 | 25 | brightness 0.77, saturation 0.76, hue 0.54 (1 = same spread); mean luma 75 vs 101, warmth 1.47 vs 1.71 |
| arc | 74 | 10 | last third vs first third: brightness x0.71 (target x0.74), warmth x0.92 (target x1.69) |
| pacing | 86 | 15 | shot length mean 1.45 s vs 1.46, median 1.37 vs 1.30; 40 cuts/min vs 40 |
| captions | 97 | 10 | centre x 0.500 vs 0.500, baseline 0.709 vs 0.709, height 0.068 vs 0.068, on screen 100 % vs 100 %, 4.0 word changes/s vs 4.6 |
| sound | 98 | 5 | silent hold 1.06 s vs 1.08; level just before the stop -19 dBFS (a hard stop is above -40) |

Not measured: narration.

## Where to improve (weakest first)

- **detail** (20): Too little edge density = surfaces too plain or shots too wide and empty: add crowds, props, relief materials. Too much = textures too contrasty.
- **camera** (37): Too many still frames = shots without a push-in: give every shot a creep-in. Too much motion = moves too fast or shake too long.
- **colour** (69): Compare the storyboard with the target sheet look by look. Adjust the looks used (lookOverrides or the preset): exposure and fill for brightness, grade saturation, sky and fog colour for hue.
- **arc** (74): The target goes from bright and cool to dark and warm. Order the looks that way: day, then dusk, then night.
