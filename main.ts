// Ember Court — hand-in program for the make.fun card-game bounty.
//
// Copies this entry's game/ and screenshots/ into the output directory
// (MAKEFUN_OUTPUT_DIR when set, otherwise /output) and writes dossier.json
// with the vendored buildDossier, under the scorer's caps. Deterministic:
// the same entry files always produce the same output bytes.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps: only text_max_bytes shapes the dossier bytes; the rest
// refuse entries the scorer would refuse (screenshot count/size, game tree
// entry count, total game bytes, longest path under game/).
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`Ember Court hand-in written to ${out} (dossier ${dossier.length} bytes)`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier refused (${err.limit ?? 'rule'}): ${err.message}`);
    console.error('Fix the named file, then run again — no dossier.json was written.');
    process.exitCode = 1;
  } else {
    throw err;
  }
}
