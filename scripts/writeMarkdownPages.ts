import { createServer } from "vite";

import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/*
 * Writes each page as a Markdown file into `public`, so the page has an address for an AI agent:
 * `/components/button.md`. Run it after `generateApi.ts` and `copyAgentGuides.ts`, because the
 * files hold the API data and the agent guides.
 */

const ROOT = join(import.meta.dirname, "..");
const PUBLIC = join(ROOT, "public");
/** The folders that hold the files. `components` also holds a page that git tracks. */
const FOLDERS = ["components", "data-table", "guides"] as const;

// Bun would run the file of a normal type import, and `import.meta.glob` fails outside of Vite.
type MarkdownPage = import("../src/utils/getMarkdownPages").MarkdownPage;

/** Loads the pages through Vite, because the content uses `import.meta.glob`. */
async function loadPages(): Promise<ReadonlyArray<MarkdownPage>> {
  const server = await createServer({
    root: ROOT,
    // The content needs no plugin, and the one of TanStack Start would write the route tree.
    configFile: false,
    appType: "custom",
    logLevel: "error",
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, ws: false, watch: null },
  });
  try {
    const file = "/src/utils/getMarkdownPages.ts";
    const { getMarkdownPages } = await server.ssrLoadModule(file);
    return await getMarkdownPages();
  } finally {
    await server.close();
  }
}

/** Makes the folders and removes the files of the last run, because a page can have a new address. */
function prepareFolders(): void {
  for (const folder of FOLDERS) {
    const target = join(PUBLIC, folder);
    mkdirSync(target, { recursive: true });
    for (const file of readdirSync(target)) {
      // Only the Markdown files come from this script.
      if (file.endsWith(".md")) rmSync(join(target, file));
    }
  }
}

// The pages load first, so an error in one of them keeps the files of the last run.
const pages = await loadPages();
prepareFolders();
for (const { path, text } of pages) writeFileSync(join(PUBLIC, path), text);
console.log(`Wrote ${pages.length} pages as Markdown.`);
