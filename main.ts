// Gobble Bolt — make.fun turkey-run-game-01 Node 22 submission entrypoint.
// Copies the self-contained static game/ bundle and screenshots/ into the output directory
// and emits the canonical makefun/dossier/v1 JSON summary via vendor/makefun-game.ts.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const SCORER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });

const screenshotsSrc = join(repoRoot, 'screenshots');
const screenshotsDst = join(outputDir, 'screenshots');
mkdirSync(screenshotsDst, { recursive: true });
if (existsSync(screenshotsSrc)) {
  cpSync(screenshotsSrc, screenshotsDst, { recursive: true });
}

const dossierBytes = buildDossier(outputDir, SCORER_CAPS);
writeFileSync(join(outputDir, 'dossier.json'), dossierBytes);
