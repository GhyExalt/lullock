// Lullock hand-in (Node 22, standard library only): copies the game's static
// files and the screenshots beside this file to /output and writes
// /output/dossier.json with the vendored make.fun dossier library.
// The dossier is built from the files as they are: no build step, no network.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from "./vendor/makefun-game.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The gate's caps for this bounty: the dossier text cap shapes the bytes;
// the rest refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(source: string, dest: string): void {
  cpSync(source, dest, { recursive: true });
}

function makeReadable(root: string): void {
  // The grader collects /output as another user: every file 0644, every folder 0755.
  const stack = [root];
  while (stack.length > 0) {
    const dir = stack.pop()!;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        chmodSync(path, 0o755);
        stack.push(path);
      } else if (entry.isFile()) {
        chmodSync(path, 0o644);
      }
    }
  }
}

mkdirSync(outDir, { recursive: true });
copyTree(join(repoRoot, "game"), join(outDir, "game"));
mkdirSync(join(outDir, "screenshots"), { recursive: true });
if (existsSync(join(repoRoot, "screenshots"))) {
  copyTree(join(repoRoot, "screenshots"), join(outDir, "screenshots"));
}

try {
  writeFileSync(join(outDir, "dossier.json"), buildDossier(outDir, caps));
  makeReadable(outDir);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(
    "main.ts: the entry's game/ or screenshots/ breaks one of the gate's caps; fix it and run again.",
  );
  process.exitCode = 1;
}
