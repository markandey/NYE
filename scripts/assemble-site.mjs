import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "_site");

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const name of [
  "index.html",
  "manifest.webmanifest",
  "sw.js",
  "css",
  "js",
  "fonts",
  "icons",
]) {
  cpSync(join(root, name), join(out, name), { recursive: true });
}

writeFileSync(join(out, ".nojekyll"), "");
console.log("Assembled", out);
