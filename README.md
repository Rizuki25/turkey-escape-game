# Gobble Bolt — Turkey Escape Game

[![make.fun turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)
[![Rank](https://make.fun/badge/turkey-run-game-01/Rizuki25/turkey-escape-game/rank.svg)](https://make.fun/c/turkey-run-game-01)
[![Reward](https://make.fun/badge/turkey-run-game-01/Rizuki25/turkey-escape-game/reward.svg)](https://make.fun/c/turkey-run-game-01)

**Gobble Bolt** is an original offline 2D HTML5 Canvas turkey escape game built for the [make.fun `turkey-run-game-01`](https://make.fun/c/turkey-run-game-01) bounty.

Play as **Barnaby**, a plucky autumn turkey sprinting for freedom before Thanksgiving dinner. Steer across the farmyard, barn, and farmhouse kitchen, leap over roaring roasting ovens, dodge gleaming carving knives, duck behind cover to throw off the chasing farmer, collect golden corn for combo points, and burst through the 900 m Freedom Gate!

## Features
- **100% Offline & Zero Dependencies**: Pure vanilla HTML, CSS, ES modules, Canvas 2D art, and procedural WebAudio SFX/music.
- **3 Escalating Stages**: Autumn Farmyard → Harvest Barn → Thanksgiving Kitchen Gauntlet.
- **Responsive Controls**: Arrow keys / WASD to steer, `Space` to jump & flutter-boost, `Shift` / `E` to Feather Dash, plus full mouse support for every menu and HUD button.
- **Dynamic Farmer AI**: Farmer Hank chases from behind, speeds up on hits, searches with confusion when you hide in haystacks/barrels, and lunges if you get cornered.

## Run Locally
```bash
node serve.ts
# Open http://127.0.0.1:8080 in a desktop browser
```

## Build Dossier Output
```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

See [dossier.md](./dossier.md) for full gameplay mechanics, controls, win/lose conditions, and screenshot documentation.
