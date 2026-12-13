# Engine A: the LoopKid video engine

The engine that made the first LoopKid "In this town…" videos (three.js in a headless browser, rendered frame by
frame). **The user chose Engine A for every LoopKid video.** `blocky-studio/` (the skill engine) is the second engine;
use it only when asked.

Each episode is a self-contained folder: the engine files plus that episode's shots, word timings and sound mix.

| Folder | Episode | Characters |
|---|---|---|
| `radio/` | Radio (episode 1) | LoopKid model + restyled cast (current standard) |
| `angel/` | Schutzengel (episode 2) | LoopKid model + own cast (dad, mom, man, officer, mayor, girl); crowds and angels on `model: 'auto'` |
| `sword/` | Das Schwert im Stein (episode 3, King Alden) | LoopKid model + Alden (kid, crown, cape) and a knight on `model: 'auto'`; spoken dialogue in three ElevenLabs voices |

## Files in an episode
- `lib.js`: sets, props, block characters (`makeChar`), animation helpers (`walk`, `idle`, `life`).
- `model.js` (radio): the user's real LoopKid Roblox model (`LoopKid.fbx`, R15). `makeChar({ model: '<style>' })` builds
  a character on it; the block rig's group rotations are copied onto the bones every frame (`ch.apply()`).
  `STYLES` holds the looks:
  - `loopkid`: exactly as the model is (cap, goggles, katanas, own face). His face does not change.
  - everyone else: cap, goggles, katanas and the model's hair hidden; a drawn face projected onto the head
    (expressions and blinking work: `setExpr`, `life`); their own hair taken from the block hair styles
    (`hairStyle` in the character options); clothes split by body part (`parts`: torso, upperArms, forearms,
    hands, legs, feet; `'SKIN'` = the character's skin colour).
  - The user wants **visible variety**: every side character a different hairstyle, face and outfit; the little
    brother smaller (`kid: true` = 0.8).
- `shots.js`: the episode. `SHOTS = [[start, end, () => ({ scene, cam, update(lt, t) })], …]` in seconds of the
  original timing; the cast constants (`ME`, `BRO`, `DAD`, …) at the top pick the style with `model: '<style>'`.
- `main.js`: renderer, post effects, captions; `SPEED` 1.29 (the voice is sped up), `timemap.json` maps the
  recording's time to the scene timing.
- `words.json`: word timings of the narration (captions). `mix.m4a`: the final sound (voice + music + effects).
- `render.mjs`: `node render.mjs frames <a> <b> frames 30` | `caps <a> <b> caps 30` | `stills <t1,t2,…> x st`.

## Render
```
./render.sh radio        # npm install on first use, 4 workers, writes radio/out.mp4
```
About 30–40 minutes for a 51 s episode on 4 CPUs. To check shots first:
`cd radio && node render.mjs stills 4.1,22.7 x st` (times in seconds of the final video).

## A new episode
Copy `radio/` to a new folder, then replace `shots.js` (scenes), `words.json` (align the new narration),
`timemap.json` (`[[0,0],[1,1]]` when the scenes are timed on the same recording as `words.json`; `words.json` is measured on the unsped voice, `SPEED` in `main.js` converts), `script.txt` and `mix.m4a`.
Keep `model.js` and the `model:` cast entries so LoopKid and the varied cast stay.

## On the user's Windows PC
Node.js, ffmpeg (winget) and Playwright's Chromium (`npm install` in the episode folder, then `npx playwright install
chromium`) are installed. Run `render.sh` from Git Bash with Node and ffmpeg on the PATH, e.g.
`PATH="/c/Program Files/nodejs:$PATH" ./render.sh angel`. There it renders on the graphics card (RTX 4060 Ti, `GL=gpu`,
2 workers by default): Schutzengel in under 2 minutes at moderate CPU load. `GL=cpu ./render.sh …` forces SwiftShader
(software rendering, all on the CPU: 25 minutes with 6 workers and the CPU at 100 %).

## Episodes with dialogue (sword/)
The voice comes from ElevenLabs, not a recording: narrator "Adam - Engaging, Friendly and Bright" (the user's Schutzengel
voice), LoopKid "Geno", Alden "Valf" (ids in `sword/audio/takes.json`). One take per speaker; `audio/build.mjs` cuts the
lines out using the word timings ElevenLabs returns, lays them out in scene order with gaps for the action (`lines` in
`takes.json`), puts an echo on the voice from the shaft, adds the cues from `audio/sfx.json` (the user's sound pack in
`blocky-studio/sfx/`) and the Radio music bed, speeds it all up by 1.29 and writes `words.json` and `mix.m4a`.
`audio/lines.json` lists where every line sits (unsped seconds, the time base of `shots.js`). `lib.js` there has extra
faces: `talk`, `talkworried`, `talkhappy` (mouth open while a character speaks) and `shy`; `ch.statue` freezes a
character. `sword.js` holds the episode's props and the town square with the shaft.

## Model cast extras (angel/model.js)
- `model: 'auto'` builds a look from the character's own colours (`autoStyle`): crowds, angels, passers-by.
- Model characters carry `headSlot` (block-head space on the head bone) and `torsoSlot` (block-torso space on the
  body): caps, helmets, halos, life jackets, sashes and wings made for the block rig go there.
- `LK_Shirt_White` colours the collar and the sleeves, so keep it close to the shirt colour.
