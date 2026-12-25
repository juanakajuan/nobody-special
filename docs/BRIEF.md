# Nobody Special: build brief

*Save the city. Clock in at nine.*

A survivors-like in 2.5D for the browser. You are a superhero with a day job. Each run is one night, 9 pm to 6 am
(15 minutes), against villains who are everyday misery gone super: The Landlord, Gridlock, The Auditor, Happy Harold.
Powers fire by themselves. The one button takes the **mask off**: the crowd loses you and mills around where you vanished,
your powers bank shots, suspicion climbs. Put the mask back on inside the crowd and everything goes off at once (an *ambush*).
Wait too long and your cover is *blown*.

The bar: it must feel like a small talented studio made it. Specific, warm, a bit dry. If a choice looks like the default
an AI would pick (purple gradients, glassy cards, glow on everything, emoji, generic fantasy icons), pick something else.

## Tone of words
Plain British English, dry, short. Numbers first in rules text. No exclamation marks except in shouted names.
No em dashes anywhere in the game. Characters are ordinary people; the joke is never on them.

## Art direction
- **Vinyl toys on a poster.** Chunky rounded figures, about 1.8 m tall with a head a third of that, big hands and feet. No outlines.
- **Two flat tones.** The shader does light and shade. You choose base colours; do not paint shading in.
- **Colour has jobs.** Heroes: one loud saturated colour + one accent. Enemies: mid-to-dark, muted, tied to their district, with ONE
  bright spot (eyes, a tag, a lamp) so a crowd reads as a mass with sparks in it. Hostile shots and warnings: hot red-pink `#ff3b5c`
  with a cream core, and nothing friendly uses that colour. Pickups: small, clean, glowing.
- **Silhouette first.** The game is seen from 48 degrees above at about 60 px per figure. If you cannot tell two enemies apart in
  black at that size, the shapes are wrong. Exaggerate the one defining prop. Skip detail under 4 cm.
- Night palette: ink `#1c1a33`, paper `#f7efe0`, window yellow `#ffc83d`, signal orange `#f2542d`, teal `#1f8a8a`.

## Coordinates
Sim is a plane in metres: +x right, +y towards the camera. The renderer maps sim (x, y) to three.js (x, 0, z = y).
Models face +x and stand on y = 0. Angles are `atan2(dy, dx)`.

## Shared code (read before writing; do not edit files you do not own)
- `src/sim/types.ts`: every id and event. `src/sim/data/*`: all content. `src/sim/world.ts`, `pools.ts`: live state.
- `src/render/kit.ts` (geometry builder), `units.ts` (crowd shader and `UnitBatch`), `atmosphere.ts` (light, fog, lamps).
- `src/render/models/heroes.ts` `courier()`: the style reference.
- `src/app/api.ts`: what the interface may call. `src/meta/*`: save, shop, milestones.
- Colours are display colours. No tone mapping, no colour management, no post-processing.

## Performance budget (a mid-range phone must hold 60 fps)
At most ~60 draw calls in play. Crowd models 300 to 900 triangles, heroes up to 4,000, bosses up to 6,000, props up to 1,200.
No allocation per frame in hot paths. No full-screen passes. No textures over 1024 px; draw them on a canvas at load.

## Tools
- A dev server is ALREADY running on http://127.0.0.1:5173 with hot reload. Do not start, stop or restart it.
- `/viewer.html?set=heroes|enemies|bosses|props|shots|pickups|allies` is a contact sheet with the game's camera angle and shader.
  Options at the top of `tools/viewer.ts`.
- `node tools/shot.mjs "<path>" shots/<yourname>-x.png [w] [h]` takes a screenshot (waits until `document.title === 'ready'`).
  Look at your own screenshots with the Read tool, criticise them honestly, and iterate. This matters more than anything else here.
- `npx tsc --noEmit` must stay clean for your files.

## Rules
- Strict TypeScript: no `any`, no unchecked casts, no `@ts-ignore`.
- Everything is original. No downloaded models, images or trademarks, and nothing that resembles an existing superhero.
- Touch only the files you own. Other agents are working in the same folder right now. Do not run git commands that change
  anything (no commit, stash, checkout, reset). Do not add dependencies. Do not start subagents.
- If something you need from another file is missing or wrong, work around it in your own file and say so in your final report.
- Final report: under 25 lines. What exists, what you verified by looking, known weak spots.
