# Ember & Tide

[![best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/MusasProhibidas/makefun-card-game-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/MusasProhibidas/makefun-card-game-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A dueling card game for the browser. You are the **Ember Keeper**; across the
felt sits the **Tide Witch**, an AI duelist who plays on curve, chains suits,
saves her removal for real threats, heals when she is low, and goes for your
hero the moment she smells lethal. Outwit her before your flame goes out.

## How it plays

- Both heroes hold **30 life**. Each turn your energy grows by one crystal
  (up to 10) and refills; spend it on creatures and spells from your hand.
- Four suits, each with its own colour and shape: **Ember** (flame, fast and
  hot), **Tide** (wave, patient and mending), **Thorn** (leaf, roots and
  teeth), **Gloom** (moon, the dark between stars).
- **Kindle:** play a card whose suit matches the previous card you played
  that turn and it catches fire — +1/+1 for a creature, +1 to a spell's
  number. Sequencing a hand is a decision every turn.
- Keywords: **Swift** strikes the turn it is played, **Ward** must be faced
  before anything else, **Drain** heals your hero for the damage it deals.
- 18 original cards, a 24-card deck each, fatigue when a deck runs dry, a
  score for pressure and kills, and victory / defeat screens with the duel's
  numbers. Sound is synthesized in the browser — no audio files.

Controls: click a hand card to play it; click a glowing creature, then a
target, to attack. Keys **1–7** select a hand card, **Enter** ends your turn,
**Esc** cancels targeting, **M** toggles sound. `?seed=N` fixes the shuffle.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

The game is plain static files under `game/` — no build step, no network
request, no library. Source is split one job per file: `config.js` (table
geometry and palette), `random.js` (seeded PRNG), `cards.js` (the catalogue),
`duel.js` (the rules engine), `ai.js` (the Tide Witch's brain), `audio.js`
(synthesized sound), `render.js` (all drawing), `input.js`, `shots.js`
(screenshot scenes) and `main.js` (boot, flow, effects).

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` into the output directory and
writes `dossier.json` with the vendored make.fun library. The four
screenshots in `screenshots/` are real renders of the game's own
`?shot=title|table|win|loss` scenes (see `shots.json`), taken headlessly at
1280×800; the same seed always stages the same frame.

## Verification

- The rules engine and AI were exercised headlessly in Node: 60 full duels
  (random player vs the Tide Witch, varied seeds) all terminated with a
  winner and no errors.
- `node main.ts` was run twice into separate output folders; the two
  `dossier.json` files are byte-identical (sha256 checked), and each
  screenshot is a 1280×800 JPEG well under the 256 KiB cap.

## License

MIT — see `LICENSE`.
