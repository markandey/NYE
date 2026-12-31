import { build } from "esbuild";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const stripVersionQuery = {
  name: "strip-version-query",
  setup(buildApi) {
    buildApi.onResolve({ filter: /\?v=/ }, (args) => {
      const cleaned = args.path.replace(/\?.*$/, "");
      return buildApi.resolve(cleaned, {
        resolveDir: args.resolveDir,
        kind: args.kind,
      });
    });
  },
};

await build({
  absWorkingDir: root,
  entryPoints: ["js/app.js"],
  bundle: true,
  format: "iife",
  target: ["chrome53"],
  outfile: "js/app.bundle.js",
  legalComments: "none",
  logLevel: "info",
  plugins: [stripVersionQuery],
});

console.log("Built js/app.bundle.js for Chromium 53+");
