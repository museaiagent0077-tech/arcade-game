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
import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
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
// The output directory itself is never removed: on the grader it is a mount
// point owned by root, which the program may write inside but may not remove,
// rename or chmod — so only the entries inside it are cleared.
mkdirSync(outputDir, { recursive: true });
for (const entry of readdirSync(outputDir)) {
  rmSync(join(outputDir, entry), { recursive: true, force: true });
}

// Copy both trees verbatim, sorted, so the run is reproducible.
for (const name of ['game', 'screenshots']) {
  cpSync(join(repoRoot, name), join(outputDir, name), { recursive: true });
}

// The copies inherit the repository's read-only modes (0444 files, 0555
// directories on the grader), which would stop a later run from clearing
// them — and would leave fresh files unreadable by the grader's other user
// under a strict umask — so every copied file is made 0644 and every
// directory 0755. Only entries inside the output directory are touched,
// never the output directory itself.
for (const name of ['game', 'screenshots']) {
  const stack = [join(outputDir, name)];
  while (stack.length > 0) {
    const path = stack.pop()!;
    if (lstatSync(path).isDirectory()) {
      chmodSync(path, 0o755);
      for (const entry of readdirSync(path)) stack.push(join(path, entry));
    } else {
      chmodSync(path, 0o644);
    }
  }
}

const dossier = buildDossier(outputDir, DOSSIER_CAPS);
writeFileSync(join(outputDir, 'dossier.json'), dossier);
chmodSync(join(outputDir, 'dossier.json'), 0o644);

console.log(`prism-panic: wrote ${outputDir} (dossier.json ${dossier.length} bytes)`);
