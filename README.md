# Tideledger — Glasswater Archipelago

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Mastomy2/best-fishing-game-20261213-1200-entry/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Mastomy2/best-fishing-game-20261213-1200-entry/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200)

An original fishing game for the [make.fun bounty](https://make.fun/c/best-fishing-game-20261213-1200): three waters, one day from 06:00 to 20:00, and every fish counted in the day ledger. Cast into the Mangrove Shallows, unlock the Coral Drop and the Glass Abyss, read the bite, lean against the surge, and spend what the day was worth in the dock shop.

## How to play

Open `game/index.html` from any static server (or run `node serve.ts` and open http://localhost:8080). Desktop keyboard and mouse, no network, no build step.

| Action | Key |
|---|---|
| Charge cast / release to throw | hold + release SPACE (or mouse) |
| Strike when the bobber plunges | SPACE |
| Reel | hold SPACE |
| Lean against the surge | A / D |
| Switch water (unlocks with coins) | 1 · 2 · 3 |
| Dock shop | B |
| Day ledger | L |
| Mute | M |

## The game

- **Three waters, twelve species** — Ember Minnow to the Aurora Leviathan, each with its own body plan, markings, weight range and hours it bites. Dawn and dusk fish are worth fishing for.
- **A fight you read, not mash** — the fish surges left or right with arrow telegraphs; lean against it to bleed tension, feather the reel to keep the line in the green, watch stamina drain, and mind the slack when a big fish jumps.
- **Gear that changes the cast** — rods throw farther into deeper water, lines raise the tension cap, lures make rare and legendary fish bite.
- **The day ledger** — every catch is counted with its weight, rarity and coin value; the ledger shows what the day was worth, and the shop turns it into better gear and new waters.
- **Painted canvas world** — sun-track sky by the hour, god rays, glitter path, mangrove roots, coral, glowing abyss spires, and synthesised surf, splash and catch sounds. No images, no audio files, no network.

## Layout

- `game/` — the playable static game (`index.html` + ES modules in `game/src/`, one job per file: config, scene, fish-art, fight, hud, audio, main)
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the output and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — four real renders of the game (cover fight, the bite, the shop, a record catch)
- `shots.json` — the screenshot scenes (`?shot=cover|bite|shop|catch&seed=1`)
