# Nobody Special

*Save the city. Clock in at nine.*

A 2.5D superhero survivors game for the browser. You have powers, and you also have a day job. Each run is one night,
9 pm to 6 am, about 15 minutes.

Your powers fire by themselves. You have one button, and it takes your **mask off**. The crowd loses you and gathers
where you vanished. While you are in cover your powers bank their shots and suspicion climbs. Walk into the crowd, put
the mask back on, and everything goes off at once. Wait too long and your cover is blown.

**[Play it in your browser](https://nobody-special.juanix.workers.dev)**, on a phone or a computer.

## Run it yourself

```sh
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/, works offline once visited over https
npm run preview    # serves dist/
```

`dist/` is plain static files. Any static host will do.

## Deploy

```sh
git commit -am "what changed"
npm run deploy
```

That runs the checks, pushes to GitHub, uploads to Cloudflare and waits until the live site has the new build. Players get
it the next time they open or reload the page, and their saves are kept. The build is shown in the game under Credits. To undo a
release, `git revert` it and deploy again. The first time on a new computer, sign in with `npx cf auth login`.

The sounds are not in this repository, because ElevenLabs lets them ship inside the game but not as loose files. You do not
need to do anything about it: `npm run dev`, `build` and `deploy` fetch them when they are missing, from the main checkout in a
worktree and from the live game in a fresh clone. To add or change a sound, put it in `public/audio` of the main checkout
and deploy from there.

| | Keyboard | Gamepad | Touch |
|---|---|---|---|
| Move | WASD or arrows | Left stick or d-pad | Drag anywhere |
| Mask on or off | Space or left Shift | A, X or right shoulder | The big button |
| Pause | Esc or P | Start | Pause button |

Keys can be changed in Settings.

## Code

- `src/sim/`: the whole game with no graphics. Deterministic, 60 steps a second, runs in Node. Content is in `src/sim/data/`.
- `src/render/`: three.js. Reads the simulation, never writes to it. Models are built in code; a crowd is one draw call per type.
- `src/ui/`: Preact. Talks only to the interface in `src/app/api.ts`.
- `src/audio/`: sound effects and the adaptive music sequencer.
- `src/meta/`: save data, the shop, milestones.
- `src/app/`: the loop, input and glue.

## Checks

```sh
npm run typecheck
npm test
npm run balance -- --runs 3 --journey   # bots play 120 nights and print win rates and damage shares
```

`viewer.html`, `stage.html`, `fx.html`, `ui.html`, `icons.html` and `audio.html` are workbenches for each part. They only exist in development.

## Credits

Sound effects and instrument samples made with [ElevenLabs](https://elevenlabs.io) on the free plan, which requires this
credit and **does not allow commercial use**. To sell or monetise the game, regenerate `audio-src/` on a paid plan with
`tools/elevenlabs-sfx.sh`. Fonts: Overpass and Shantell Sans (SIL Open Font License). Built with three.js and Preact (MIT).
