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
| `loop/`, `refund/` | The 7:12 loop, Refund (episodes 4, 5) | Adam narrates everything |
| `duel/`, `ouroboros/`, `ouroboros2/`, `ouroboros3/` | The screaming swords; Ouroboros parts 1–3 | Adam; `world.js` sets |
| `gojo/`, `naruto/` | Gojo and Geto; Naruto's shadow clones | franchise characters in the model style (`city.js`, `ninja.js`) |
| `laptop/` | God's laptop, EARTH.EXE | heaven and the laptop UI (`godlab.js`, `screen.js`) |
| `moon/` | The moon's health bar | moon, bars, missiles, observatory, creature (`moonlab.js`) |
| `gfx/` | Graphics test, the template for new episodes | upgraded renderer, varied cast (`cast.js`, `faces.js`), `ambient.js` |

The step-by-step routine for a new episode (voice, pauses, stills with `tools/sheet.sh`, quiet sound effects,
render with `GL=gpu`) is in `../HANDOFF.md`.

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

## Narrator-only episodes (loop/, refund/)
Adam (ElevenLabs voice s3TPKV1kjDlVtZbl4Ksh, eleven_v4) reads the whole script, dialogue included. **The voice must sound
like the Schutzengel video:** `audio/build.mjs` speeds it up AND pitches it up by 1.29 (`asetrate`), not `atempo`
(which keeps the pitch; that is why the sword narration sounds lower). Takes are `audio/n*.mp3` with word timings
`audio/w*.json` from ElevenLabs Scribe (free); `PAUSES` inserts gaps for the action; `audio/sections.json` lists every
sentence in unsped seconds (the time base of `shots.js`). Music is the user's "In this town" track (`audio/music.mp3`).
Without his cap LoopKid needs hair: `capOff()` in `refund/shots.js` hides cap and goggles and puts spiky block hair in
`headSlot` (the model has none on top). Shot overlays only draw in the default style when the shot sets `always: true`.

## Model cast extras (angel/model.js)
- `model: 'auto'` builds a look from the character's own colours (`autoStyle`): crowds, angels, passers-by.
- Model characters carry `headSlot` (block-head space on the head bone) and `torsoSlot` (block-torso space on the
  body): caps, helmets, halos, life jackets, sashes and wings made for the block rig go there.
- `LK_Shirt_White` colours the collar and the sleeves, so keep it close to the shirt colour.
