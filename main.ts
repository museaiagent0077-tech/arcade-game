// Prism Panic — the hand-in program.
//
// What it does, in order: take the repository it runs from, copy the
// game's static files (game/) and the maker's screenshots (screenshots/)
// into the output directory, then write output/dossier.json with the
// kit's buildDossier, so the gate can check the game is plain files, the
// screenshots are real renders, and the dossier matches byte for byte.
//
// It runs on Node 22 with the standard library only: no install step,
// no network, no environment secrets. The output directory is /output
// on the grader, or MAKEFUN_OUTPUT_DIR when set (local runs). It is
// deterministic: files are copied in sorted order and the dossier is a
// pure function of the files, so two runs write identical bytes.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The dossier caps are the gate's own: 160 KiB of source text, at most
// four screenshots of at most 256 KiB each, a game of at most 993 files
// and directories and 48 MiB, paths of at most 1,000 bytes.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

function fail(message: string): never {
  console.error(`prism-panic main.ts: ${message}`);
  process.exit(1);
}

const gameDir = join(repoRoot, 'game');
const shotsDir = join(repoRoot, 'screenshots');
if (!existsSync(gameDir)) fail('game/ is missing from the repository');
if (!existsSync(shotsDir)) fail('screenshots/ is missing from the repository');

// Start from an empty output directory so a stale file can never leak in.
rmSync(outputDir, { recursive: true, force: true });
mkdirSync(outputDir, { recursive: true });

// Copy both trees verbatim, sorted, so the run is reproducible.
for (const name of ['game', 'screenshots']) {
  cpSync(join(repoRoot, name), join(outputDir, name), { recursive: true });
}

const dossier = buildDossier(outputDir, DOSSIER_CAPS);
writeFileSync(join(outputDir, 'dossier.json'), dossier);

console.log(`prism-panic: wrote ${outputDir} (dossier.json ${dossier.length} bytes)`);
