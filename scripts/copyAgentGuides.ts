import { copyFileSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/*
 * Copies the guides for AI agents out of the installed packages, so the site shows the text of the
 * same version. `public` gives each file an address, and the pages read the copy in `src/generated`.
 */

const GUIDES = {
  "harmos-ui": ["AGENTS.md", "EXAMPLES.md", "CUSTOMIZING.md"],
  "harmos-ui-data-table": ["AGENTS.md", "EXAMPLES.md"],
} as const;

const ROOT = join(import.meta.dirname, "..");

for (const [name, files] of Object.entries(GUIDES)) {
  const entry = fileURLToPath(import.meta.resolve(`@romardoinog/${name}`));
  // The entry is `dist/index.js`, and the guides are beside `dist`.
  const source = dirname(dirname(entry));
  for (const folder of [`public/${name}`, `src/generated/agents/${name}`]) {
    const target = join(ROOT, folder);
    rmSync(target, { recursive: true, force: true });
    mkdirSync(target, { recursive: true });
    for (const file of files) {
      copyFileSync(join(source, file), join(target, file));
    }
  }
}
console.log("Copied the agent guides of both packages.");
