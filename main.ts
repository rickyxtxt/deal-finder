// DealHunt hand-in program (Node 22+, standard library only).
//
// The entry itself is the static site in app/ — plain HTML, CSS and JS with
// the deal data in app/deals.js, no build step and no network loads. This
// program packages it for the judges: it mirrors app/ and screenshots/ into
// the output directory and writes dossier.json there using the vendored
// make.fun frontend library, which must stay untouched (the scorer compares
// the dossier against its own copy of the library, byte for byte).
//
// Run it with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// MAKEFUN_OUTPUT_DIR stands in for the grader's /output mount; without it the
// program writes to /output. The output depends only on the input files, so
// repeated runs produce identical bytes.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const entryRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Mirror a folder into the output, replacing whatever a previous run left.
function mirror(folderName: string): void {
  const from = join(entryRoot, folderName);
  const to = join(outputDir, folderName);
  rmSync(to, { recursive: true, force: true });
  mkdirSync(to, { recursive: true });
  if (existsSync(from)) cpSync(from, to, { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
mirror('app');
mirror('screenshots');

// Gate limits for this competition: the text cap shapes the dossier bytes,
// the rest mirror the scorer's own refusals (at most 4 screenshots of
// 256 KiB each; at most 993 app files / 16 MiB of app content).
const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});

writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(`DealHunt dossier written to ${join(outputDir, 'dossier.json')} (${dossier.length} bytes)`);
