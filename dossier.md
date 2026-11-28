# Gobble Bolt — Game Dossier

**Gobble Bolt: The November Breakout** is an original offline 2D HTML5 Canvas turkey escape game built with vanilla HTML, CSS, ES modules, Canvas 2D vector art, and procedural WebAudio sound effects — with zero external libraries, zero network requests, and no build step.

Play as **Barnaby**, a spirited turkey sprinting across three escalating Thanksgiving stages to outrun **Farmer Hank** and escape becoming holiday dinner.

---

## Controls

All menus and HUD icons support **mouse hover and click**, alongside responsive keyboard shortcuts:

| Input | Action |
| --- | --- |
| `ArrowUp` / `ArrowDown` or `W` / `S` | Steer smoothly across the 3 depth lanes |
| `ArrowLeft` / `ArrowRight` or `A` / `D` | Adjust horizontal sprint position (surge ahead of Farmer Hank or ease back to time dodges) |
| `Space` | Jump & hold to wing-flutter over roaring roasting ovens, carving knives, and rolling pins |
| `Shift` or `E` | **Feather Dash** — brief invincible speed burst that pushes Farmer Hank back (consumes stamina, recharged over time and by collecting corn) |
| `C` (or passing cover under threat) | Duck behind **Haystacks**, **Cider Barrels**, or **Flour Crates** to hide and confuse Farmer Hank |
| `P` or `Escape` (or HUD `❚❚` button) | Pause / Resume the run |
| `M` (or HUD speaker button) | Toggle procedural WebAudio SFX and chase rhythm |
| `Enter` / `R` (or on-screen buttons) | Start run (`START ESCAPE`), Restart (`TRY AGAIN` / `RUN AGAIN`), or return to `TITLE SCREEN` |

---

## Mechanics & Escalating Stages

1. **Auto-Run & Escalating Difficulty**
   - Barnaby runs forward automatically, accelerating smoothly from `345 px/s` at `0 m` up to `585 px/s` near the `900 m` Freedom Gate.
   - The escape unfolds across three distinct visual and mechanical stages:
     - **Stage 1 — Autumn Farmyard (`0 m – 300 m`)**: Golden-hour sunset hills, red barns, roadside pumpkins, haystacks, introductory roasting ovens, thrown/chopping carving knives, and corn trails.
     - **Stage 2 — Harvest Barn (`300 m – 600 m`)**: Timber rafters, hanging glowing lanterns, cider barrel cover, faster double-lane hazard pinches, and more frequent thrown carving knives with edge warning triangles.
     - **Stage 3 — Thanksgiving Kitchen (`600 m – 900 m`)**: Terracotta-and-cream checkerboard tiles, hanging copper cookware, moonlit escape windows, rolling pins, dense oven + knife gauntlets, and the `900 m` **Freedom Gate**.

2. **Hazards & Farmer Chase AI**
   - **450°F Roasting Ovens**: Cast-iron ovens with animated flames, rising heat shimmers, and ember sparks. Steer into another lane or vault cleanly over them (`+75` Vault bonus).
   - **Carving Knives**: Both bobbing chopping knives and fast horizontally thrown blades preceded by a right-edge `!` warning triangle.
   - **Rolling Pins (Stage 3)**: Flour-dusted rolling pins barreling down kitchen lanes.
   - **Farmer Hank (Chasing from Behind)**: Continuously pursues Barnaby from the left, waving a two-prong roasting fork. Lingering far left or taking damage increases Farmer Hank's proximity (`FARMER DISTANCE` bar) and triggers a telegraphed cornering lunge (`GOTCHA!`). Ducking into cover (Haystacks, Barrels, Crates) throws Farmer Hank into a confused `? WHERE?` searching state and pushes him back.

3. **Collectibles, Combos & HUD**
   - **Golden Corn Cobs**: Worth `+50` base points, building a streak multiplier up to `x3` (`CORN COMBO`) and refilling Feather Dash stamina.
   - **Golden Acorns**: Rare bonus pickups awarding `+200` points, a full Dash recharge, and a temporary speed boost.
   - **HUD**: Always visible during play, showing **3 Heart Lives**, **Farmer Distance** threat gauge, current **Stage & Escape Progress Bar (`0m – 900m`)**, **Score & Corn Combo**, **Corn Count**, **Feather Dash Stamina**, and clickable **Pause** and **Mute** buttons.

4. **Procedural WebAudio & Modular Source Structure**
   - All sound effects (wing-flap jump, gobble dash, combo-pitched corn chimes, oven roar, knife whoosh, farmer lunge, hide rustle, stage clear fanfare, caught trombone + oven ding, escaped victory melody, and subtle chase groove) are synthesized live via WebAudio in `game/src/audio.js`.
   - Game code is split into focused ES modules: `game/game.js` (loop & state machine), `game/src/config.js`, `game/src/audio.js`, `game/src/input.js`, `game/src/entities.js`, `game/src/world.js`, `game/src/renderer.js`, and `game/src/screens.js`.

---

## Win & Lose Conditions

- **Win (`ESCAPED TO FREEDOM!`)**: Survive all three stages and cross the **`900 m` Freedom Gate**. Remaining lives award a `+250` bonus each, a victory rank badge (`FREE RANGE HERO` or `GOLDEN GOBBLER ★`) is awarded, high score is saved locally, and mouse/keyboard `RUN AGAIN` and `TITLE SCREEN` buttons appear.
- **Lose (`CAUGHT FOR DINNER!`)**: Barnaby loses all **3 lives** from hitting ovens, carving knives, rolling pins, or Farmer Hank's lunges — or allows Farmer Hank's proximity gauge to reach 100%. Displays the comic roasting-pan scene with Farmer Hank, full run stats, and mouse/keyboard `TRY AGAIN` and `TITLE SCREEN` buttons.

---

## Screenshots & Capture Notes

All 4 screenshots under `screenshots/` are raw, unedited PNG captures taken live in a desktop Chromium browser serving `game/` offline at `http://127.0.0.1:8080/` with zero external network requests and zero console errors:

1. **`screenshots/1-gameplay.png`** *(Cover, `1024×640`, 247.9 KiB)* — Captured mid-run in Stage 1 (`FARMYARD`, `262m / 900m`, Score `2,250`, `CORN COMBO x3!`, `21` corn, `2` hearts remaining) while actively steering and dodging with keyboard controls. Shows Barnaby evading a flying carving knife beside glowing `450°F` roasting ovens, golden corn pickups, Farmer Hank chasing from the left, and the complete gameplay HUD.
2. **`screenshots/2-title.png`** *(`1024×576`, 250.2 KiB)* — Captured directly on the loaded Title Screen showing the `GOBBLE BOLT` title banner, subtitle ribbon, live animated farmyard diorama (Farmer Hank, Barnaby, `450°F` oven, golden corn), the `HOW TO ESCAPE` controls panel, `BEST SCORE`, Mute icon, and clickable `START ESCAPE` button.
3. **`screenshots/3-caught.png`** *(`1024×640`, 167.3 KiB)* — Captured after losing all 3 lives during a play-test run (`465m / 900m` in `HARVEST BARN`, Score `2,950`, `27` corn). Shows the `CAUGHT FOR DINNER!` end screen with Barnaby peeking out of the silver roasting pan waving a white flag beside grinning Farmer Hank, full Run Summary, and working `TRY AGAIN` / `TITLE SCREEN` buttons.
4. **`screenshots/4-escaped.png`** *(`1024×763`, 205.1 KiB)* — Captured after completing a full keyboard-controlled escape run across all three stages (`FARMYARD` → `HARVEST BARN` → `THE KITCHEN`) through the `900m` Freedom Gate (Final Score `6,010`, `44` golden corn, `2` vaults, `FREE RANGE HERO` badge). Shows the `ESCAPED TO FREEDOM!` celebration screen with crowned Barnaby hopping over the open gate and working `RUN AGAIN` / `TITLE SCREEN` buttons.
